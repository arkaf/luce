import { useEffect, useMemo } from 'react';
import { Platform, View, useColorScheme, type StyleProp, type ViewStyle } from 'react-native';
import {
  Canvas,
  LinearGradient,
  Text,
  Skia,
  matchFont,
  type SkFont,
  type SkTypeface,
} from '@shopify/react-native-skia';
import {
  Easing,
  cancelAnimation,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

export type ShimmerFontWeight =
  | 'normal'
  | 'bold'
  | '100'
  | '200'
  | '300'
  | '400'
  | '500'
  | '600'
  | '700'
  | '800'
  | '900';

export type ShimmerTextProps = {
  /** The text to draw. One line. */
  text: string;
  /**
   * A Skia font. Without one, `typeface` at `fontSize`, else the system
   * font. On web give one or the other: Skia cannot match system fonts there.
   */
  font?: SkFont;
  /** A Skia typeface (your app's font, from Skia's `useTypeface`), sized by `fontSize`. */
  typeface?: SkTypeface;
  /** Used only when `font` is not given. Default 17. */
  fontSize?: number;
  /** Used only when `font` is not given. Default: Helvetica on iOS, sans-serif elsewhere. */
  fontFamily?: string;
  /** Used only when `font` is not given. Default '600'. */
  fontWeight?: ShimmerFontWeight;
  /** Colour of the text at rest. Default '#8E8E93' in light and dark. */
  baseColor?: string;
  /** Colour of the light passing over it. Default '#FFFFFF' in dark, '#1C1C1E' in light. */
  highlightColor?: string;
  /**
   * Light or dark: which default colours to use. Default: the system's
   * appearance, from useColorScheme. Colours you pass win in both.
   */
  colorScheme?: 'light' | 'dark';
  /** Milliseconds for one sweep. Default 1600. */
  duration?: number;
  /** Width of the light as a fraction of the text's width, 0–1. Default 0.35. */
  bandWidth?: number;
  /** Stop the sweep and show the text at rest. */
  paused?: boolean;
  style?: StyleProp<ViewStyle>;
  /** Defaults to `text`. */
  accessibilityLabel?: string;
};

const DEFAULT_FAMILY = Platform.select({ ios: 'Helvetica', default: 'sans-serif' });

// On dark, a white light over grey; on light, a dark one.
const COLORS = {
  dark: { base: '#8E8E93', highlight: '#FFFFFF' },
  light: { base: '#8E8E93', highlight: '#1C1C1E' },
};

/**
 * Text with a band of light sweeping across it.
 *
 * Everything that runs on the UI thread is inline maths on shared values:
 * no call to a plain JS function from a worklet, which aborts a release build.
 * Honours the system's Reduce Motion setting by showing the text at rest,
 * and its appearance: the default colours follow light and dark mode.
 */
export function ShimmerText({
  text,
  font: fontProp,
  typeface,
  fontSize = 17,
  fontFamily = DEFAULT_FAMILY,
  fontWeight = '600',
  baseColor: baseProp,
  highlightColor: highlightProp,
  duration = 1600,
  bandWidth = 0.35,
  paused = false,
  colorScheme,
  style,
  accessibilityLabel,
}: ShimmerTextProps) {
  const system = useColorScheme();
  const palette = COLORS[colorScheme ?? (system === 'light' ? 'light' : 'dark')];
  const baseColor = baseProp ?? palette.base;
  const highlightColor = highlightProp ?? palette.highlight;

  // Order: the font given, the typeface given, the system's font.
  const font = useMemo(
    () =>
      fontProp ??
      (typeface ? Skia.Font(typeface, fontSize) : matchFont({ fontFamily, fontSize, fontWeight })),
    [fontProp, typeface, fontFamily, fontSize, fontWeight],
  );

  const { width, height, baseline } = useMemo(() => {
    const metrics = font.getMetrics();
    // The wider of the advance (where the next glyph would start) and the ink
    // (bounds.x + width: an ellipsis or italic can reach past the advance).
    // measureText's width alone is the ink's width from its own left edge,
    // which clipped the last character.
    const bounds = font.measureText(text);
    const advance = font.getGlyphWidths(font.getGlyphIDs(text)).reduce((a, b) => a + b, 0);
    const w = Math.ceil(Math.max(advance, bounds.x + bounds.width)) + 1;
    // ascent is negative in Skia: the baseline sits that far below the top.
    return {
      width: w,
      height: Math.ceil(metrics.descent - metrics.ascent),
      baseline: -metrics.ascent,
    };
  }, [font, text]);

  const reduceMotion = useReducedMotion();
  const still = paused || reduceMotion;
  const progress = useSharedValue(0);

  useEffect(() => {
    if (still) {
      cancelAnimation(progress);
      progress.value = 0;
      return;
    }
    progress.value = 0;
    progress.value = withRepeat(
      withTiming(1, { duration, easing: Easing.inOut(Easing.quad) }),
      -1,
      false,
    );
    return () => cancelAnimation(progress);
  }, [still, duration, progress]);

  const band = Math.max(0.05, Math.min(1, bandWidth)) * width;

  // Plain object literals, not Skia's vec(): nothing but inline maths in a worklet.
  // The band travels from fully off the left edge to fully off the right.
  const start = useDerivedValue(() => {
    const centre = -band + progress.value * (width + band * 2);
    return { x: centre - band, y: 0 };
  }, [band, width]);
  const end = useDerivedValue(() => {
    const centre = -band + progress.value * (width + band * 2);
    return { x: centre + band, y: 0 };
  }, [band, width]);

  return (
    <View
      style={style}
      accessible
      accessibilityRole="text"
      accessibilityLabel={accessibilityLabel ?? text}
    >
      <Canvas style={{ width, height }}>
        <Text x={0} y={baseline} text={text} font={font} color={baseColor}>
          {still ? null : (
            <LinearGradient
              start={start}
              end={end}
              colors={[baseColor, highlightColor, baseColor]}
              positions={[0, 0.5, 1]}
            />
          )}
        </Text>
      </Canvas>
    </View>
  );
}
