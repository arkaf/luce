import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { View, useColorScheme, type LayoutChangeEvent, type StyleProp, type ViewStyle } from 'react-native';
import { BlurMask, Canvas, Group, RoundedRect, Skia, SweepGradient, TileMode, rect, rrect } from '@shopify/react-native-skia';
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
    };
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
  // The wash: the same turning light as a wide soft stroke on the edge,
  // inside the child's shape only, so the colour sits at the edge and
  // fades toward the middle. A band, not the whole face: the sweep's
  // colours meet in a point at the middle, which draws a hard line there.
  // How deep it reaches follows the child's size.
  const amount = Math.max(0, Math.min(1, wash));
  const washOpacity = useDerivedValue(() => shown.value * amount, [amount]);
  const depth = Math.max(4, Math.min(width, height) * 0.22);
  const middle = { x: width / 2, y: height / 2 };
  // Blurred as a picture, colour and all, so where the light ends along
  // the edge it melts instead of stopping on a line.
  const soft = useMemo(() => {
    const paint = Skia.Paint();
    paint.setImageFilter(Skia.ImageFilter.MakeBlur(depth * 0.8, depth * 0.8, TileMode.Decal, null));
    return paint;
  }, [depth]);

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
            <Group layer={soft}>
              <RoundedRect x={0} y={0} width={width} height={height} r={r} style="stroke" strokeWidth={depth * 2}>
                <SweepGradient c={middle} colors={light.colors} positions={light.positions} transform={transform} origin={middle} />
              </RoundedRect>
            </Group>
          </Group>
        </Canvas>
      ) : null}
    </View>
  );
}
