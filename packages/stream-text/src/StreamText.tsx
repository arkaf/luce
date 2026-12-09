import { useMemo } from 'react';
import { Platform, StyleSheet, Text, View, useColorScheme, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import Animated, { FadeIn, withTiming, type EntryAnimationsValues, type LayoutAnimation } from 'react-native-reanimated';

export type StreamTextProps = {
  /** The text so far. Pass the growing string as tokens arrive. */
  text: string;
  /** Milliseconds each new word takes to land. Default 260. */
  duration?: number;
  /** Points a new word rises from. Default 6. */
  rise?: number;
  /** Text colour comes from here; without one, '#F5F5F5' in dark and '#1C1C1E' in light. */
  textStyle?: StyleProp<TextStyle>;
  /**
   * Light or dark: which default colours to use. Default: the system's
   * appearance, from useColorScheme. Colours you pass win in both.
   */
  colorScheme?: 'light' | 'dark';
  style?: StyleProp<ViewStyle>;
};

const INK = { dark: '#F5F5F5', light: '#1C1C1E' };

/**
 * Text that grows word by word, each new word fading up into place.
 * Words already on screen never re-animate: they are keyed by position.
 * Reanimated's layout animations follow the system's Reduce Motion setting.
 * Without a colour of yours, the text follows light and dark mode.
 */
export function StreamText({ text, duration = 260, rise = 6, textStyle, colorScheme, style }: StreamTextProps) {
  const system = useColorScheme();
  const ink = StyleSheet.flatten(textStyle)?.color ?? INK[colorScheme ?? (system === 'light' ? 'light' : 'dark')];
  // Each word keeps its trailing space, so the row wraps where text would.
  const words = useMemo(() => text.match(/\S+\s*/g) ?? [], [text]);

  const entering = useMemo(() => {
    // Reanimated on web runs only its predefined layout animations: fade there.
    if (Platform.OS === 'web') return FadeIn.duration(duration);
    const animation = (_: EntryAnimationsValues): LayoutAnimation => {
      'worklet';
      return {
        initialValues: { opacity: 0, transform: [{ translateY: rise }] },
        animations: {
          opacity: withTiming(1, { duration }),
          transform: [{ translateY: withTiming(0, { duration }) }],
        },
      };
    };
    return animation;
  }, [duration, rise]);

  return (
    <View style={[styles.row, style]} accessible accessibilityRole="text" accessibilityLabel={text}>
      {words.map((word, i) => (
        <Animated.View key={i} entering={entering}>
          <Text style={[textStyle, { color: ink }]}>{word}</Text>
        </Animated.View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap' },
});
