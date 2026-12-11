import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  Platform,
  View,
  type AccessibilityActionEvent,
  type GestureResponderEvent,
  type LayoutChangeEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import {
  BlurMask,
  Canvas,
  Circle,
  DashPathEffect,
  FillType,
  Group,
  LinearGradient,
  Path,
  Rect,
  RoundedRect,
  Skia,
  SweepGradient,
  rect,
  rrect,
  type SkPath,
} from '@shopify/react-native-skia';
import {
  Easing,
  cancelAnimation,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

/** The part chosen, in the child's own points. */
export type LassoArea = { x: number; y: number; width: number; height: number };

export type MagicLassoProps = {
  /** What is circled: an image, usually. The lasso is drawn over it. */
  children: ReactNode;
  /**
   * Called when a circle is finished, with the frame round it. Open your
   * own sheet or search from here: the lasso shows no sheet itself.
   */
  onSelect?: (area: LassoArea) => void;
  /** Called when the frame is put away with a tap. */
  onClear?: () => void;
  /**
   * The light's colours, 1–3: the trail while drawing and the light that
   * runs round the frame. Default ['#5AC8FA', '#AF52DE', '#FF375F'],
   * ListeningWave's own.
   */
  colors?: string[];
  /** How dark the rest gets round the frame, 0–1. Default 0.45. */
  dim?: number;
  /** Corner radius of the frame. Default 18. */
  radius?: number;
  /** Room added round the drawn shape to make the frame. Default 10. */
  padding?: number;
  /** Ignore touches: the child shows as it is. Default false. */
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
};

const DEFAULT_COLORS = ['#5AC8FA', '#AF52DE', '#FF375F'];
type Point = { x: number; y: number };

function tonesOf(list: string[]) {
  const cs = (list.length ? list : DEFAULT_COLORS).slice(0, 3).map((c) => Skia.Color(c));
  while (cs.length < 3) cs.push(cs[cs.length - 1]);
  return cs;
}

function fade(c: Float32Array, a: number) {
  return Float32Array.of(c[0], c[1], c[2], c[3] * a);
}

/** The finger's way as a smooth line: through the middle of each step. */
function trailOf(points: Point[]): SkPath {
  const b = Skia.PathBuilder.Make();
  if (!points.length) return b.detach();
  b.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length - 1; i++) {
    const p = points[i];
    const n = points[i + 1];
    b.quadTo(p.x, p.y, (p.x + n.x) / 2, (p.y + n.y) / 2);
  }
  const last = points[points.length - 1];
  b.lineTo(last.x, last.y);
  return b.detach();
}

/** Everything outside the frame, to dim: the whole box less the frame. */
function outsideOf(width: number, height: number, a: LassoArea, r: number): SkPath {
  return Skia.PathBuilder.Make()
    .addRect(rect(0, 0, width, height))
    .addRRect(rrect(rect(a.x, a.y, a.width, a.height), r, r))
    .setFillType(FillType.EvenOdd)
    .detach();
}

/** The four white corners of the frame, each following its curve. */
function cornersOf(a: LassoArea, r: number): SkPath {
  const { x, y, width: w, height: h } = a;
  const l = Math.min(22, w / 4, h / 4);
  return Skia.PathBuilder.Make()
    .moveTo(x, y + r + l)
    .lineTo(x, y + r)
    .arcToTangent(x, y, x + r, y, r)
    .lineTo(x + r + l, y)
    .moveTo(x + w - r - l, y)
    .lineTo(x + w - r, y)
    .arcToTangent(x + w, y, x + w, y + r, r)
    .lineTo(x + w, y + r + l)
    .moveTo(x + w, y + h - r - l)
    .lineTo(x + w, y + h - r)
    .arcToTangent(x + w, y + h, x + w - r, y + h, r)
    .lineTo(x + w - r - l, y + h)
    .moveTo(x + r + l, y + h)
    .lineTo(x + r, y + h)
    .arcToTangent(x, y + h, x, y + h - r, r)
    .lineTo(x, y + h - r - l)
    .detach();
}

/**
 * Circle part of an image to choose it, the way an AI app lets you ask
 * about one thing in a picture. While the finger draws, a bright point
 * leads a soft trail in your colours, a glint running along it. Let go and
 * the rest dims, the drawn shape becomes a rounded frame with white
 * corners, a light runs round it and a sheen crosses it once. `onSelect`
 * gets the frame; the app opens its own sheet. A tap puts the frame away.
 *
 * Everything that runs on the UI thread is inline maths on shared values.
 * Honours Reduce Motion: no glint, no running light, no sheen, the frame
 * fading in. Screen readers get an action that selects the whole child.
 */
export function MagicLasso({
  children,
  onSelect,
  onClear,
  colors = DEFAULT_COLORS,
  dim = 0.45,
  radius = 18,
  padding = 10,
  disabled = false,
  style,
}: MagicLassoProps) {
  const [size, setSize] = useState({ width: 0, height: 0 });
  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    if (width !== size.width || height !== size.height) setSize({ width, height });
  };
  const { width, height } = size;

  const colorKey = colors.join(',');
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const tones = useMemo(() => tonesOf(colors), [colorKey]);
  const [c1, c2, c3] = tones;

  // The finger's points, kept off React's state; a tick redraws them.
  const points = useRef<Point[]>([]);
  const travel = useRef(0);
  const frame = useRef(0);
  const [tick, setTick] = useState(0);
  const [area, setArea] = useState<LassoArea | null>(null);
  const [drawing, setDrawing] = useState(false);

  const reduceMotion = useReducedMotion();
  const trailShown = useSharedValue(0);
  const glint = useSharedValue(0);
  const frameShown = useSharedValue(0);
  const settle = useSharedValue(1);
  const lap = useSharedValue(0);
  const sheen = useSharedValue(1);

  // The glint runs tail to tip while drawing.
  useEffect(() => {
    if (!drawing || reduceMotion) {
      cancelAnimation(glint);
      return;
    }
    glint.value = 0;
    glint.value = withRepeat(withTiming(1, { duration: 900, easing: Easing.inOut(Easing.quad) }), -1, false);
    return () => cancelAnimation(glint);
  }, [drawing, reduceMotion, glint]);

  // The light round the frame, a lap every 2.8 s while it shows.
  useEffect(() => {
    if (!area || reduceMotion) {
      cancelAnimation(lap);
      return;
    }
    lap.value = withRepeat(withTiming(lap.value + Math.PI * 2, { duration: 2800, easing: Easing.linear }), -1, false);
    return () => cancelAnimation(lap);
  }, [area, reduceMotion, lap]);

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  // Where a touch is, in the child's points. On the web a scaled parent
  // (a phone drawn smaller) scales the reading too: undo it.
  const local = (e: GestureResponderEvent): Point => {
    let x = e.nativeEvent.locationX;
    let y = e.nativeEvent.locationY;
    if (Platform.OS === 'web' && width > 0) {
      const box = (e.currentTarget as unknown as { getBoundingClientRect?: () => { width: number } })
        .getBoundingClientRect?.();
      if (box && box.width > 0) {
        const k = box.width / width;
        x /= k;
        y /= k;
      }
    }
    return { x: Math.min(width, Math.max(0, x)), y: Math.min(height, Math.max(0, y)) };
  };

  const redraw = () => {
    if (frame.current) return;
    frame.current = requestAnimationFrame(() => {
      frame.current = 0;
      setTick((t) => t + 1);
    });
  };

  const show = (a: LassoArea) => {
    setArea(a);
    frameShown.value = withTiming(1, { duration: reduceMotion ? 200 : 260 });
    if (reduceMotion) {
      settle.value = 1;
      sheen.value = 1;
    } else {
      settle.value = 0;
      settle.value = withSpring(1, { damping: 14, stiffness: 180 });
      sheen.value = 0;
      sheen.value = withTiming(1, { duration: 900, easing: Easing.out(Easing.cubic) });
    }
    onSelect?.(a);
  };

  const clear = () => {
    frameShown.value = withTiming(0, { duration: 180 });
    if (area) {
      setArea(null);
      onClear?.();
    }
  };

  const onGrant = (e: GestureResponderEvent) => {
    const p = local(e);
    points.current = [p];
    travel.current = 0;
    trailShown.value = 1;
    frameShown.value = withTiming(0, { duration: 140 });
    setDrawing(true);
    redraw();
  };

  const onMove = (e: GestureResponderEvent) => {
    const p = local(e);
    const last = points.current[points.current.length - 1];
    const d = last ? Math.hypot(p.x - last.x, p.y - last.y) : 0;
    if (d < 2) return;
    travel.current += d;
    points.current.push(p);
    redraw();
  };

  const onRelease = () => {
    setDrawing(false);
    trailShown.value = withTiming(0, { duration: 240 });
    const pts = points.current;
    let x0 = Infinity;
    let y0 = Infinity;
    let x1 = -Infinity;
    let y1 = -Infinity;
    for (const p of pts) {
      x0 = Math.min(x0, p.x);
      y0 = Math.min(y0, p.y);
      x1 = Math.max(x1, p.x);
      y1 = Math.max(y1, p.y);
    }
    // A tap, or a scribble too small to frame: put the frame away.
    if (travel.current < 12 || (x1 - x0 < 24 && y1 - y0 < 24)) {
      clear();
      return;
    }
    const left = Math.max(0, x0 - padding);
    const top = Math.max(0, y0 - padding);
    const right = Math.min(width, x1 + padding);
    const bottom = Math.min(height, y1 + padding);
    show({ x: left, y: top, width: right - left, height: bottom - top });
  };

  // The trail: its path, its length (for the glint) and its middle (for
  // the colours, which go round it).
  const trail = useMemo(() => {
    const pts = points.current;
    const path = trailOf(pts);
    const it = Skia.ContourMeasureIter(path, false, 1);
    const contour = it.next();
    const length = contour ? contour.length() : 0;
    let sx = 0;
    let sy = 0;
    for (const p of pts) {
      sx += p.x;
      sy += p.y;
    }
    const n = Math.max(1, pts.length);
    return { path, length, centre: { x: sx / n, y: sy / n }, tip: pts[pts.length - 1] ?? { x: 0, y: 0 } };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tick]);

  // One bright stretch of the trail, running from its tail to its tip.
  const seg = 36;
  const period = trail.length + seg * 2;
  const glintPhase = useDerivedValue(
    () => period + seg - glint.value * (trail.length + seg),
    [period, trail.length],
  );
  const glintOpacity = useDerivedValue(() => (reduceMotion ? 0 : trailShown.value), [reduceMotion]);

  const r = area ? Math.min(radius, area.width / 2, area.height / 2) : radius;
  const shapes = useMemo(
    () => (area ? { outside: outsideOf(width, height, area, r), corners: cornersOf(area, r) } : null),
    [area, width, height, r],
  );
  const middle = area ? { x: area.x + area.width / 2, y: area.y + area.height / 2 } : { x: 0, y: 0 };
  const scale = useDerivedValue(() => [{ scale: 1.06 - 0.06 * settle.value }]);
  const turn = useDerivedValue(() => [{ rotate: lap.value }]);
  const dimOpacity = useDerivedValue(() => frameShown.value * Math.max(0, Math.min(1, dim)), [dim]);
  // The sheen: a diagonal band of light crossing the frame once.
  const ax = area?.x ?? 0;
  const aw = area?.width ?? 0;
  const ay = area?.y ?? 0;
  const ah = area?.height ?? 0;
  const sheenStart = useDerivedValue(() => ({ x: ax - aw * 0.6 + sheen.value * aw * 1.8, y: ay }), [ax, aw, ay]);
  const sheenEnd = useDerivedValue(
    () => ({ x: ax - aw * 0.6 + sheen.value * aw * 1.8 + aw * 0.5, y: ay + ah }),
    [ax, aw, ay, ah],
  );
  const sheenOpacity = useDerivedValue(() => (sheen.value < 1 ? 1 : 0));

  const ring = [fade(c1, 0), fade(c1, 0), fade(c1, 0.6), c2, c3, fade(c3, 0)];
  const ringAt = [0, 0.35, 0.55, 0.75, 0.92, 1];
  const round = [c1, c2, c3, c1];

  // On the web, a drag must draw rather than scroll the page.
  const webTouch = Platform.OS === 'web' ? ({ touchAction: 'none', cursor: 'crosshair' } as unknown as ViewStyle) : null;

  return (
    <View style={style} onLayout={onLayout}>
      {children}
      {width > 0 ? (
        <View
          style={[{ position: 'absolute', left: 0, top: 0, width, height }, webTouch]}
          pointerEvents={disabled ? 'none' : 'auto'}
          onStartShouldSetResponder={() => !disabled}
          onMoveShouldSetResponder={() => !disabled}
          onResponderTerminationRequest={() => false}
          onResponderGrant={onGrant}
          onResponderMove={onMove}
          onResponderRelease={onRelease}
          onResponderTerminate={onRelease}
          accessible
          accessibilityLabel="Circle part of the image to select it"
          accessibilityActions={[{ name: 'activate', label: 'Select the whole image' }]}
          onAccessibilityAction={(e: AccessibilityActionEvent) => {
            if (e.nativeEvent.actionName === 'activate') show({ x: 0, y: 0, width, height });
          }}
        >
          <Canvas pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, width, height }}>
            {area && shapes ? (
              <Group>
                <Path path={shapes.outside} color="#000000" opacity={dimOpacity} />
                <Group opacity={frameShown} transform={scale} origin={middle}>
                  {/* A faint line all round, the light running on it. */}
                  <RoundedRect x={area.x} y={area.y} width={area.width} height={area.height} r={r} style="stroke" strokeWidth={1.5} color="#FFFFFF" opacity={0.35} />
                  <RoundedRect x={area.x} y={area.y} width={area.width} height={area.height} r={r} style="stroke" strokeWidth={6}>
                    <SweepGradient c={middle} colors={ring} positions={ringAt} transform={turn} origin={middle} />
                    <BlurMask blur={8} style="normal" />
                  </RoundedRect>
                  <RoundedRect x={area.x} y={area.y} width={area.width} height={area.height} r={r} style="stroke" strokeWidth={2}>
                    <SweepGradient c={middle} colors={ring} positions={ringAt} transform={turn} origin={middle} />
                  </RoundedRect>
                  <Path path={shapes.corners} style="stroke" strokeWidth={4} strokeCap="round" strokeJoin="round" color="#FFFFFF" />
                  <Group clip={rrect(rect(area.x, area.y, area.width, area.height), r, r)} opacity={sheenOpacity}>
                    <Rect x={area.x} y={area.y} width={area.width} height={area.height}>
                      <LinearGradient start={sheenStart} end={sheenEnd} colors={['#FFFFFF00', '#FFFFFF59', '#FFFFFF00']} />
                    </Rect>
                  </Group>
                </Group>
              </Group>
            ) : null}
            {points.current.length > 1 ? (
              <Group opacity={trailShown}>
                {/* Wide and soft near the finger, narrower toward the tail. */}
                <Path path={trail.path} start={0.55} end={1} style="stroke" strokeWidth={20} strokeCap="round" strokeJoin="round" opacity={0.55}>
                  <SweepGradient c={trail.centre} colors={round} />
                  <BlurMask blur={10} style="normal" />
                </Path>
                <Path path={trail.path} start={0.15} end={1} style="stroke" strokeWidth={11} strokeCap="round" strokeJoin="round" opacity={0.75}>
                  <SweepGradient c={trail.centre} colors={round} />
                  <BlurMask blur={4} style="normal" />
                </Path>
                <Path path={trail.path} style="stroke" strokeWidth={3.5} strokeCap="round" strokeJoin="round" color="#FFFFFF" opacity={0.9} />
                <Path path={trail.path} style="stroke" strokeWidth={5} strokeCap="round" color="#FFFFFF" opacity={glintOpacity}>
                  <DashPathEffect intervals={[seg, Math.max(1, period - seg)]} phase={glintPhase} />
                  <BlurMask blur={2.5} style="solid" />
                </Path>
                {/* The point under the finger. */}
                <Circle cx={trail.tip.x} cy={trail.tip.y} r={16} color={fade(c3, 0.55)}>
                  <BlurMask blur={10} style="normal" />
                </Circle>
                <Circle cx={trail.tip.x} cy={trail.tip.y} r={6} color="#FFFFFF" />
              </Group>
            ) : null}
          </Canvas>
        </View>
      ) : null}
    </View>
  );
}
