import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { View, type LayoutChangeEvent, type StyleProp, type ViewStyle } from 'react-native';
import { BlurMask, Canvas, Group, RoundedRect, Skia, SweepGradient } from '@shopify/react-native-skia';
import {
  Easing,
  cancelAnimation,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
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
   * ['#5AC8FA', '#AF52DE', '#FF375F'], ListeningWave's own.
   */
  colors?: string[];
  /** One colour instead of the gradient. `colors` wins if both are given. */
  color?: string;
  /** Width of the sharp line. Default 1.5. */
  strokeWidth?: number;
  /** How far the soft glow spreads. Default 10. */
  spread?: number;
  /** Milliseconds for one lap. Default 2400. */
  duration?: number;
  /**
   * @deprecated The light is the same gradient in light and dark mode now.
   * Still accepted, so code written for 0.2 compiles; it changes nothing.
   */
  colorScheme?: 'light' | 'dark';
  style?: StyleProp<ViewStyle>;
};

const DEFAULT_COLORS = ['#5AC8FA', '#AF52DE', '#FF375F'];

/**
 * The light round the edge, as a sweep: one colour rises from nothing to
 * full at its head; a gradient fades in at the tail and runs through its
 * colours, brightening to the head. Faded stops keep their colour, so
 * nothing greys on the way to transparent.
 */
function trail(list: string[]) {
  const cs = (list.length ? list : DEFAULT_COLORS).slice(0, 4).map((c) => Skia.Color(c));
  const fade = (c: Float32Array, a: number) => Float32Array.of(c[0], c[1], c[2], c[3] * a);
  const head = cs[cs.length - 1];
  if (cs.length === 1) {
    return { colors: [fade(head, 0), fade(head, 0), head, fade(head, 0)], positions: [0, 0.55, 0.85, 1] };
  }
  const last = cs.length - 1;
  return {
    colors: [fade(cs[0], 0), fade(cs[0], 0), ...cs.map((c, i) => fade(c, 0.55 + (0.45 * i) / last)), fade(head, 0)],
    positions: [0, 0.45, ...cs.map((_, i) => 0.6 + (0.25 * i) / last), 1],
  };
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
  duration = 2400,
  style,
}: WorkingGlowProps) {
  const list = colors ?? (color ? [color] : DEFAULT_COLORS);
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
    </View>
  );
}
