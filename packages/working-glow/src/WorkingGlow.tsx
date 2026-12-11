import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { View, useColorScheme, type LayoutChangeEvent, type StyleProp, type ViewStyle } from 'react-native';
import { BlurMask, Canvas, Circle, Group, RoundedRect, Skia, SweepGradient, rect, rrect } from '@shopify/react-native-skia';
import {
  Easing,
  cancelAnimation,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

export type WorkingGlowProps = {
  /** Show the glow: true while the agent works. */
  active: boolean;
  /** What the glow goes round: an input, a card, a button. */
  children: ReactNode;
  /** Corner radius of the child. Default 999 (a pill); clamped to half the height. */
  radius?: number;
  /**
   * The light's gradient, from its tail to its head, 1–4 colours. Default
   * red to white in dark mode, ['#FF3B30', '#FFFFFF']; red alone in light,
   * ['#FF3B30'], where a white head would not show and an ink one greys
   * the child.
   */
  colors?: string[];
  /** One colour instead of the gradient. `colors` wins if both are given. */
  color?: string;
  /** Width of the sharp line. Default 1.5. */
  strokeWidth?: number;
  /** How far the soft glow spreads. Default 10. */
  spread?: number;
  /**
   * How much of the light's colour washes into the child, strongest at the
   * edge where the light is and fading inward, 0–1. Drawn over the child,
   * so it tints whatever is there. Default 0.5; 0 for none.
   */
  wash?: number;
  /** Milliseconds for one lap. Default 3600. */
  duration?: number;
  /** Light or dark: which default colours. Default: the system's. */
  colorScheme?: 'light' | 'dark';
  style?: StyleProp<ViewStyle>;
};

// Red to white on dark; on light, where white would not show, red alone.
const DEFAULT_COLORS = { dark: ['#FF3B30', '#FFFFFF'], light: ['#FF3B30'] };

/**
 * The light round the edge, as a sweep: one colour rises from nothing to
 * full at its head; a gradient fades in at the tail and runs through its
 * colours, brightening to the head. Faded stops keep their colour, so
 * nothing greys on the way to transparent.
 */
function trail(list: string[]) {
  const cs = list.slice(0, 4).map((c) => Skia.Color(c));
  const fade = (c: Float32Array, a: number) => Float32Array.of(c[0], c[1], c[2], c[3] * a);
  const head = cs[cs.length - 1];
  if (cs.length === 1) {
    return {
      colors: [fade(head, 0), fade(head, 0), head, fade(head, 0)],
      positions: [0, 0.55, 0.85, 1],
      // The wash's lights: where along the sweep, and how bright.
      spots: [
        { at: 0.72, color: fade(head, 0.5) },
        { at: 0.85, color: head },
      ],
    };
  }
  const last = cs.length - 1;
  return {
    colors: [fade(cs[0], 0), fade(cs[0], 0), ...cs.map((c, i) => fade(c, 0.55 + (0.45 * i) / last)), fade(head, 0)],
    positions: [0, 0.45, ...cs.map((_, i) => 0.6 + (0.25 * i) / last), 1],
    spots: cs.map((c, i) => ({ at: 0.6 + (0.25 * i) / last, color: fade(c, 0.55 + (0.45 * i) / last) })),
  };
}

/**
 * One light of the wash: a soft disc on the child's edge, at the place
 * the sweep puts its colour, turning with it. Where a ray from the middle
 * at that angle leaves the child's box.
 */
function Spot({
  at,
  color,
  size,
  width,
  height,
  angle,
}: {
  at: number;
  color: Float32Array;
  size: number;
  width: number;
  height: number;
  angle: SharedValue<number>;
}) {
  const point = useDerivedValue(() => {
    const a = angle.value + at * Math.PI * 2;
    const dx = Math.cos(a);
    const dy = Math.sin(a);
    const t = Math.min(width / 2 / Math.max(Math.abs(dx), 1e-6), height / 2 / Math.max(Math.abs(dy), 1e-6));
    return { x: width / 2 + dx * t, y: height / 2 + dy * t };
  }, [at, width, height]);
  const cx = useDerivedValue(() => point.value.x);
  const cy = useDerivedValue(() => point.value.y);
  return (
    <Circle cx={cx} cy={cy} r={size} color={color}>
      <BlurMask blur={size * 0.6} style="normal" />
    </Circle>
  );
}

/**
 * A light running round the edge of its child while `active`, with a soft
 * glow under it, in a gradient you choose. Fades in and out on the Skia
 * canvas, never through a view's opacity (which would strip Liquid Glass
 * from a glass child).
 */
export function WorkingGlow({
  active,
  children,
  radius = 999,
  colors,
  color,
  strokeWidth = 1.5,
  spread = 10,
  wash = 0.5,
  duration = 3600,
  colorScheme,
  style,
}: WorkingGlowProps) {
  const system = useColorScheme();
  const fallback = DEFAULT_COLORS[(colorScheme ?? system) === 'light' ? 'light' : 'dark'];
  const list = colors?.length ? colors : color ? [color] : fallback;
  const key = list.join(',');
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const light = useMemo(() => trail(list), [key]);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    if (width !== size.width || height !== size.height) setSize({ width, height });
  };

  const reduceMotion = useReducedMotion();
  const angle = useSharedValue(0);
  const shown = useSharedValue(active ? 1 : 0);

  useEffect(() => {
    shown.value = withTiming(active ? 1 : 0, { duration: active ? 260 : 200 });
  }, [active, shown]);

  useEffect(() => {
    if (!active || reduceMotion) {
      cancelAnimation(angle);
      return;
    }
    angle.value = withRepeat(
      withTiming(angle.value + Math.PI * 2, { duration, easing: Easing.linear }),
      -1,
      false,
    );
    return () => cancelAnimation(angle);
  }, [active, reduceMotion, duration, angle]);

  const { width, height } = size;
  const r = Math.min(radius, height / 2);
  const centre = { x: width / 2 + spread, y: height / 2 + spread };
  const transform = useDerivedValue(() => [{ rotate: angle.value }]);
  // The wash: soft lights on the child's edge, one per colour of the
  // trail, turning with it, inside the child's shape. Discs, not a wide
  // sweep: a sweep's colours meet in a point at the middle and drew a hard
  // edge across a long pill. How far in they reach follows the child's size.
  const amount = Math.max(0, Math.min(1, wash));
  const washOpacity = useDerivedValue(() => shown.value * amount, [amount]);
  const reach = Math.max(spread, Math.min(width, height) * 0.36);

  return (
    <View style={style} onLayout={onLayout}>
      {width > 0 ? (
        <Canvas
          pointerEvents="none"
          // One flat object: Skia's web Canvas cannot take a style array.
          style={{
            position: 'absolute',
            left: -spread,
            top: -spread,
            width: width + spread * 2,
            height: height + spread * 2,
          }}
        >
          <Group opacity={shown}>
            <RoundedRect
              x={spread}
              y={spread}
              width={width}
              height={height}
              r={r}
              style="stroke"
              strokeWidth={strokeWidth * 3}
            >
              <SweepGradient c={centre} colors={light.colors} positions={light.positions} transform={transform} origin={centre} />
              <BlurMask blur={spread * 0.6} style="normal" />
            </RoundedRect>
            <RoundedRect
              x={spread}
              y={spread}
              width={width}
              height={height}
              r={r}
              style="stroke"
              strokeWidth={strokeWidth}
            >
              <SweepGradient c={centre} colors={light.colors} positions={light.positions} transform={transform} origin={centre} />
            </RoundedRect>
          </Group>
        </Canvas>
      ) : null}
      {children}
      {width > 0 && amount > 0 ? (
        <Canvas pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, width, height }}>
          <Group opacity={washOpacity} clip={rrect(rect(0, 0, width, height), r, r)}>
            {light.spots.map((p, i) => (
              <Spot key={i} at={p.at} color={p.color} size={reach} width={width} height={height} angle={angle} />
            ))}
          </Group>
        </Canvas>
      ) : null}
    </View>
  );
}
