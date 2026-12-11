import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Text,
  View,
  useColorScheme,
  type LayoutChangeEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import {
  Atlas,
  Canvas,
  Circle,
  FilterMode,
  Group,
  Image,
  ImageShader,
  MipmapMode,
  Path,
  RadialGradient,
  Skia,
  TileMode,
  rrect,
  rect,
  useColorBuffer,
  useImage,
  useRSXformBuffer,
  type SkImage,
} from '@shopify/react-native-skia';
import {
  Easing,
  cancelAnimation,
  useDerivedValue,
  useFrameCallback,
  useReducedMotion,
  useSharedValue,
  withTiming,
  type DerivedValue,
} from 'react-native-reanimated';

export type ImageGeneratorProps = {
  /**
   * How far the image is, 0–1: shown as a percentage in a pill at the
   * bottom right, and the lights grow with it. Leave it out for no pill.
   */
  progress?: number;
  /**
   * The finished image: a URI or a require(). When it has loaded, the dots
   * open into it, from the middle out. Leave it out (or null) while it is
   * being made.
   */
  image?: string | number | null;
  /** Called once the image is fully shown. */
  onRevealed?: () => void;
  /**
   * The lights' colours, 1–4: one light drifting over the dots for each.
   * Default ['#5AC8FA', '#AF52DE', '#FF375F'], ListeningWave's own.
   */
  colors?: string[];
  /** Points between dots, 6–24. Default 10. */
  dotSpacing?: number;
  /** Width. Default: the width its parent gives it. */
  width?: number;
  /** Width over height. Default 1, a square. */
  aspectRatio?: number;
  /** Corner radius. Default 24. */
  radius?: number;
  /** Stop, and hold the lights still. */
  paused?: boolean;
  /**
   * Light or dark: the card's own background, and how the dots are inked.
   * Default: the system's appearance, from useColorScheme.
   */
  colorScheme?: 'light' | 'dark';
  /** What the finished image shows, for screen readers. Default 'Generated image'. */
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
};

const DEFAULT_COLORS = ['#5AC8FA', '#AF52DE', '#FF375F'];
// Each light's path: a slow figure in x and y, in radians a second.
const SPEED_X = [0.45, 0.6, 0.36, 0.52];
const SPEED_Y = [0.55, 0.34, 0.63, 0.4];
const PHASE_X = [0, 2.1, 4.2, 1.1];
const PHASE_Y = [1.6, 3.9, 0.4, 5.2];
// The dot every sprite is drawn from, white and soft-edged.
const DOT = 24;
// Most dots drawn: past this the spacing widens.
const MOST = 4200;
const REVEAL = 1800;

let dotImage: SkImage | null | undefined;
/** Made once, on first use: on the web Skia loads after the module. */
function dot(): SkImage | null {
  if (dotImage !== undefined) return dotImage;
  const surface = Skia.Surface.Make(DOT, DOT);
  if (!surface) return (dotImage = null);
  const paint = Skia.Paint();
  paint.setAntiAlias(true);
  paint.setShader(
    Skia.Shader.MakeRadialGradient(
      { x: DOT / 2, y: DOT / 2 },
      DOT / 2,
      [Skia.Color('#ffffffff'), Skia.Color('#ffffffff'), Skia.Color('#ffffff00')],
      [0, 0.7, 1],
      TileMode.Clamp,
    ),
  );
  surface.getCanvas().drawCircle(DOT / 2, DOT / 2, DOT / 2, paint);
  surface.flush();
  dotImage = surface.makeImageSnapshot();
  return dotImage;
}

/** The grid: [x, y, twinkle phase, reveal delay] each, in points. */
function grid(width: number, height: number, spacing: number) {
  const cols = Math.max(1, Math.floor(width / spacing));
  const rows = Math.max(1, Math.floor(height / spacing));
  const ox = (width - cols * spacing) / 2 + spacing / 2;
  const oy = (height - rows * spacing) / 2 + spacing / 2;
  const half = Math.hypot(width, height) / 2;
  const pts = new Float32Array(cols * rows * 4);
  let i = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = ox + c * spacing;
      const y = oy + r * spacing;
      const n = Math.sin((c + 1) * 12.9898 + (r + 1) * 78.233) * 43758.5453;
      const hash = n - Math.floor(n);
      pts[i++] = x;
      pts[i++] = y;
      pts[i++] = hash * Math.PI * 2;
      pts[i++] = Math.min(1, (Math.hypot(x - width / 2, y - height / 2) / half) * 0.85 + hash * 0.15);
    }
  }
  return pts;
}

/** Up to four colours as RGB, 0–1. */
function rgbOf(colors: string[]) {
  return (colors.length ? colors : DEFAULT_COLORS)
    .slice(0, 4)
    .flatMap((c) => {
      const v = Skia.Color(c);
      return [v[0], v[1], v[2]];
    });
}

/** A colour at an alpha, as #rrggbbaa. */
function fade(color: string, alpha: number) {
  const v = Skia.Color(color);
  const hex = (n: number) => Math.round(Math.min(1, Math.max(0, n)) * 255).toString(16).padStart(2, '0');
  return `#${hex(v[0])}${hex(v[1])}${hex(v[2])}${hex(alpha)}`;
}

/**
 * A card of dots under drifting lights, for an image being made: the dots
 * swell and take the lights' colours where they pass, a pill counts the
 * percentage, and the finished image opens out of the dots.
 *
 * Everything on the UI thread is inline maths on shared values: no call to
 * a plain JS function from a worklet, which aborts a release build. Honours
 * the system's Reduce Motion setting: the lights hold still and the image
 * fades in.
 */
export function ImageGenerator({
  progress,
  image: source,
  onRevealed,
  colors = DEFAULT_COLORS,
  dotSpacing = 10,
  width: widthProp,
  aspectRatio = 1,
  radius = 24,
  paused = false,
  colorScheme,
  accessibilityLabel = 'Generated image',
  style,
}: ImageGeneratorProps) {
  const system = useColorScheme();
  const light = (colorScheme ?? (system === 'light' ? 'light' : 'dark')) === 'light';
  const reduceMotion = useReducedMotion();

  // Without a width, the parent's.
  const [measured, setMeasured] = useState(0);
  const width = widthProp ?? measured;
  const height = width > 0 ? Math.round(width / Math.max(0.2, aspectRatio)) : 0;
  const onLayout =
    widthProp === undefined ? (e: LayoutChangeEvent) => setMeasured(Math.round(e.nativeEvent.layout.width)) : undefined;

  // The finished image, once loaded, and how far it is shown.
  const image = useImage(source ?? null);
  const reveal = useSharedValue(0);
  const [shown, setShown] = useState(false);
  const told = useRef(onRevealed);
  told.current = onRevealed;
  useEffect(() => {
    cancelAnimation(reveal);
    if (!image) {
      reveal.value = 0;
      setShown(false);
      return;
    }
    // A new image opens over the dots again, even after another.
    const ms = reduceMotion ? 400 : REVEAL;
    setShown(false);
    reveal.value = 0;
    reveal.value = withTiming(1, { duration: ms, easing: reduceMotion ? Easing.linear : Easing.inOut(Easing.cubic) });
    const timer = setTimeout(() => {
      setShown(true);
      told.current?.();
    }, ms + 30);
    return () => clearTimeout(timer);
  }, [image, reduceMotion, reveal]);

  // The clock, and the progress eased towards the one given.
  const goal = useSharedValue(progress ?? 0.5);
  useEffect(() => {
    goal.value = typeof progress === 'number' ? Math.min(1, Math.max(0, progress)) : 0.5;
  }, [progress, goal]);
  // Each card starts at its own point of the lights' paths, so several
  // side by side do not move in step.
  const [start] = useState(() => Math.random() * 600);
  const time = useSharedValue(start);
  const eased = useSharedValue(goal.value);
  const moving = !paused && !reduceMotion && !shown;
  const clock = useFrameCallback((info) => {
    const dt = Math.min(0.05, (info.timeSincePreviousFrame ?? 16) / 1000);
    time.value += dt;
    eased.value += (goal.value - eased.value) * (1 - Math.exp(-dt / 0.6));
  }, false);
  useEffect(() => {
    clock.setActive(moving);
    if (!moving) eased.value = goal.value;
    return () => clock.setActive(false);
  }, [moving, clock, eased, goal, progress]);

  const spacing = Math.max(
    Math.min(24, Math.max(6, dotSpacing)),
    width > 0 ? Math.sqrt((width * height) / MOST) : 0,
  );
  const pts = useMemo(() => (width > 0 ? grid(width, height, spacing) : new Float32Array(0)), [width, height, spacing]);
  const count = pts.length / 4;
  const palette = colors.length ? colors.slice(0, 4) : DEFAULT_COLORS;
  const key = palette.join(',');
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const rgb = useMemo(() => rgbOf(palette), [key]);
  const lights = rgb.length / 3;

  // Where each light is, and how far it reaches: [x, y] each, then the reach.
  const where = useDerivedValue(() => {
    const t = time.value;
    const out = new Float32Array(lights * 2 + 1);
    for (let i = 0; i < lights; i++) {
      out[i * 2] = width * (0.5 + 0.34 * Math.sin(t * SPEED_X[i] + PHASE_X[i]));
      out[i * 2 + 1] = height * (0.5 + 0.34 * Math.sin(t * SPEED_Y[i] + PHASE_Y[i]));
    }
    out[lights * 2] = Math.min(width, height) * 0.27 * (0.75 + 0.5 * eased.value);
    return out;
  }, [lights, width, height]);

  const frame = useDerivedValue(() => {
    const xf = new Float32Array(count * 4);
    const tone = new Float32Array(count * 4);
    const t = time.value;
    const at = where.value;
    const reach = at[lights * 2];
    const inv = 1 / Math.max(1, reach * reach);
    const v = reveal.value;
    const small = spacing * 0.15;
    const big = spacing * 0.44;
    const base = light ? 0 : 1;
    for (let i = 0; i < count; i++) {
      const x = pts[i * 4];
      const y = pts[i * 4 + 1];
      const phase = pts[i * 4 + 2];
      const delay = pts[i * 4 + 3];
      // Each light's share of this dot, its edge wavering so the patches
      // of light are not round.
      let sum = 0;
      let red = 0;
      let green = 0;
      let blue = 0;
      for (let k = 0; k < lights; k++) {
        const dx = x - at[k * 2];
        const dy = y - at[k * 2 + 1];
        const waver = 1 + 0.32 * Math.sin(3 * Math.atan2(dy, dx) + t * 0.7 + k * 2.3);
        const e = Math.exp(-(dx * dx + dy * dy) * inv * 1.7 * waver);
        sum += e;
        red += rgb[k * 3] * e;
        green += rgb[k * 3 + 1] * e;
        blue += rgb[k * 3 + 2] * e;
      }
      const lit0 = Math.min(1, sum);
      const lit = lit0 * lit0 * (3 - 2 * lit0);
      const twinkle = 0.5 + 0.5 * Math.sin(t * 2.4 + phase * 3);
      if (sum > 0.0001) {
        red /= sum;
        green /= sum;
        blue /= sum;
      }
      const mix = Math.min(1, lit * 1.5);
      red = base + (red - base) * mix;
      green = base + (green - base) * mix;
      blue = base + (blue - base) * mix;
      if (!light) {
        // The middle of a light runs to white.
        const core = Math.max(0, lit - 0.62) * 1.4;
        red += (1 - red) * core;
        green += (1 - green) * core;
        blue += (1 - blue) * core;
      }
      // Each dot gives way to the image as its circle opens.
      const local = Math.min(1, Math.max(0, (v - delay * 0.6) / 0.4));
      const s = (small + (big - small) * lit * (0.85 + 0.15 * twinkle)) / DOT;
      xf[i * 4] = s;
      xf[i * 4 + 1] = 0;
      xf[i * 4 + 2] = x - (s * DOT) / 2;
      xf[i * 4 + 3] = y - (s * DOT) / 2;
      tone[i * 4] = red;
      tone[i * 4 + 1] = green;
      tone[i * 4 + 2] = blue;
      tone[i * 4 + 3] =
        (0.18 + 0.82 * lit * (0.8 + 0.2 * twinkle)) * (1 - local);
    }
    return { xf, tone };
  }, [pts, count, rgb, lights, spacing, light]);

  const transforms = useRSXformBuffer(count, (val, i) => {
    'worklet';
    const f = frame.value.xf;
    const j = i * 4;
    val.set(f[j], f[j + 1], f[j + 2], f[j + 3]);
  });
  const tones = useColorBuffer(count, (val, i) => {
    'worklet';
    const f = frame.value.tone;
    const j = i * 4;
    val[0] = f[j];
    val[1] = f[j + 1];
    val[2] = f[j + 2];
    val[3] = f[j + 3];
  });
  const sprites = useMemo(() => new Array(count).fill(0).map(() => Skia.XYWHRect(0, 0, DOT, DOT)), [count]);

  // The image shows in circles round the dots, opening from the middle
  // out: the circles are painted with it. With Reduce Motion it fades in
  // whole.
  const open = spacing * 0.75;
  const half = Math.hypot(width, height) / 2;
  const opening = !reduceMotion;
  // A derived value of its own, not Skia's usePathValue: Reanimated reruns
  // a derived value when a shared value it reads changes, and does not see
  // the ones read inside usePathValue's callback, so that path never moved.
  // What has fully opened is one circle in the middle; only the dots still
  // opening round its edge are circles of their own.
  const holes = useDerivedValue(() => {
    const b = Skia.PathBuilder.Make();
    const v = reveal.value;
    if (opening && v > 0) {
      const cx = width / 2;
      const cy = height / 2;
      const done = (v - 0.4) / 0.6;
      const inner = done > 0.15 ? ((done - 0.15) / 0.85) * half : 0;
      if (inner > 0) b.addCircle(cx, cy, inner);
      for (let i = 0; i < count; i++) {
        const x = pts[i * 4];
        const y = pts[i * 4 + 1];
        if (Math.hypot(x - cx, y - cy) + open < inner) continue;
        const local = Math.min(1, Math.max(0, (v - pts[i * 4 + 3] * 0.6) / 0.4));
        if (local <= 0) continue;
        b.addCircle(x, y, local * local * (3 - 2 * local) * open);
      }
    }
    return b.build();
  }, [opening, count, pts, open, width, height, half]);
  const imageOpacity = useDerivedValue(() => (opening ? 1 : reveal.value));

  const card = useMemo(() => rrect(rect(0, 0, width, height), radius, radius), [width, height, radius]);
  const sprite = width > 0 ? dot() : null;
  const background = light ? '#EDEDF0' : '#0C0C0E';
  const percent = typeof progress === 'number' ? Math.round(Math.min(1, Math.max(0, progress)) * 100) : null;
  const generating = !image;

  return (
    <View
      style={[
        {
          width: widthProp,
          height: height || undefined,
          aspectRatio: height ? undefined : aspectRatio,
          alignSelf: widthProp === undefined ? 'stretch' : undefined,
          borderRadius: radius,
          overflow: 'hidden',
          backgroundColor: background,
        },
        style,
      ]}
      onLayout={onLayout}
      accessible
      accessibilityRole={generating ? 'progressbar' : 'image'}
      accessibilityLabel={generating ? 'Generating image' : accessibilityLabel}
      accessibilityValue={generating && percent !== null ? { min: 0, max: 100, now: percent } : undefined}
    >
      {width > 0 ? (
        <Canvas style={{ width, height }}>
          <Group clip={card}>
            {!shown ? (
              <>
                {Array.from({ length: lights }, (_, k) => (
                  <Halo key={k} index={k} where={where} lights={lights} color={palette[k]} light={light} />
                ))}
                {sprite ? (
                  <Atlas
                    image={sprite}
                    sprites={sprites}
                    transforms={transforms}
                    colors={tones}
                    colorBlendMode="modulate"
                    sampling={{ filter: FilterMode.Linear, mipmap: MipmapMode.Linear }}
                  />
                ) : null}
              </>
            ) : null}
            {image ? (
              shown || !opening ? (
                <Image image={image} x={0} y={0} width={width} height={height} fit="cover" opacity={imageOpacity} />
              ) : (
                <Path path={holes}>
                  <ImageShader image={image} fit="cover" rect={rect(0, 0, width, height)} />
                </Path>
              )
            ) : null}
          </Group>
        </Canvas>
      ) : null}
      {generating && percent !== null ? (
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            right: 12,
            bottom: 12,
            paddingHorizontal: 10,
            paddingVertical: 5,
            borderRadius: 999,
            backgroundColor: light ? 'rgba(255,255,255,0.86)' : 'rgba(22,22,24,0.78)',
          }}
        >
          <Text
            style={{
              fontSize: 13,
              fontWeight: '600',
              fontVariant: ['tabular-nums'],
              color: light ? 'rgba(0,0,0,0.78)' : '#FFFFFF',
            }}
          >
            {percent}%
          </Text>
        </View>
      ) : null}
    </View>
  );
}

/** The soft glow under a light, so the dots read as lit. */
function Halo({
  index,
  where,
  lights,
  color,
  light,
}: {
  index: number;
  where: DerivedValue<Float32Array<ArrayBuffer>>;
  lights: number;
  color: string;
  light: boolean;
}) {
  const c = useDerivedValue(() => ({ x: where.value[index * 2], y: where.value[index * 2 + 1] }));
  const r = useDerivedValue(() => Math.max(1, where.value[lights * 2] * 1.5));
  const glow = useMemo(
    () => [fade(color, light ? 0.14 : 0.2), fade(color, light ? 0.05 : 0.07), fade(color, 0)],
    [color, light],
  );
  return (
    <Circle c={c} r={r}>
      <RadialGradient c={c} r={r} colors={glow} />
    </Circle>
  );
}
