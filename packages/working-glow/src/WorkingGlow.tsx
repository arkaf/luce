import { useEffect, useState, type ReactNode } from 'react';
import { View, useColorScheme, type LayoutChangeEvent, type StyleProp, type ViewStyle } from 'react-native';
import { BlurMask, Canvas, Group, RoundedRect, SweepGradient } from '@shopify/react-native-skia';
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
  /** Colour of the light. Default '#FFFFFF' in dark, '#1C1C1E' in light. */
  color?: string;
  /** Width of the sharp line. Default 1.5. */
  strokeWidth?: number;
  /** How far the soft glow spreads. Default 10. */
  spread?: number;
  /** Milliseconds for one lap. Default 2400. */
  duration?: number;
  /**
   * Light or dark: which default colours to use. Default: the system's
   * appearance, from useColorScheme. Colours you pass win in both.
   */
  colorScheme?: 'light' | 'dark';
  style?: StyleProp<ViewStyle>;
};

const COLORS = { dark: '#FFFFFF', light: '#1C1C1E' };

/**
 * A light running round the edge of its child while `active`, with a soft
 * glow under it. Fades in and out on the Skia canvas, never through a
 * view's opacity (which would strip Liquid Glass from a glass child).
 * The default colour follows light and dark mode.
 */
export function WorkingGlow({
  active,
  children,
  radius = 999,
  color: colorProp,
  strokeWidth = 1.5,
  spread = 10,
  duration = 2400,
  colorScheme,
  style,
}: WorkingGlowProps) {
  const system = useColorScheme();
  const color = colorProp ?? COLORS[colorScheme ?? (system === 'light' ? 'light' : 'dark')];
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
  const transparent = 'rgba(0,0,0,0)';
  const colors = [transparent, transparent, color, transparent];
  const positions = [0, 0.55, 0.85, 1];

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
              <SweepGradient c={centre} colors={colors} positions={positions} transform={transform} origin={centre} />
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
              <SweepGradient c={centre} colors={colors} positions={positions} transform={transform} origin={centre} />
            </RoundedRect>
          </Group>
        </Canvas>
      ) : null}
      {children}
    </View>
  );
}
