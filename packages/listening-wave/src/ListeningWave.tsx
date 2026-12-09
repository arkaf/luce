import { useEffect } from 'react';
import { StyleSheet, View, useColorScheme, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  isSharedValue,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

export type ListeningWaveProps = {
  /**
   * Input level, 0–1. A number, or a shared value fed from your audio
   * meter so the bars follow the voice without re-rendering React.
   * Leave it out for an idle wave.
   */
  level?: number | SharedValue<number>;
  /** Number of bars. Default 9. */
  bars?: number;
  /** Height of the tallest bar. Default 36. */
  height?: number;
  /** Bar width. Default 4. */
  barWidth?: number;
  /** Space between bars. Default 4. */
  gap?: number;
  /** Bar colour. Default '#FFFFFF' in dark, '#1C1C1E' in light. */
  color?: string;
  /** Milliseconds for one ripple across the bars. Default 1100. */
  duration?: number;
  /** Stop and show short bars at rest. */
  paused?: boolean;
  /**
   * Light or dark: which default colours to use. Default: the system's
   * appearance, from useColorScheme. Colours you pass win in both.
   */
  colorScheme?: 'light' | 'dark';
  style?: StyleProp<ViewStyle>;
};

const IDLE_LEVEL = 0.55;
const COLORS = { dark: '#FFFFFF', light: '#1C1C1E' };

/**
 * A row of bars rippling with the microphone, for "listening" states.
 * The default colour follows light and dark mode.
 */
export function ListeningWave({
  level,
  bars = 9,
  height = 36,
  barWidth = 4,
  gap = 4,
  color: colorProp,
  duration = 1100,
  paused = false,
  colorScheme,
  style,
}: ListeningWaveProps) {
  const system = useColorScheme();
  const color = colorProp ?? COLORS[colorScheme ?? (system === 'light' ? 'light' : 'dark')];
  const phase = useSharedValue(0);
  const ownLevel = useSharedValue(typeof level === 'number' ? level : IDLE_LEVEL);
  const levelValue = isSharedValue<number>(level) ? level : ownLevel;
  const reduceMotion = useReducedMotion();
  const still = paused || reduceMotion;

  useEffect(() => {
    if (typeof level === 'number') ownLevel.value = withTiming(level, { duration: 120 });
    else if (level === undefined) ownLevel.value = IDLE_LEVEL;
  }, [level, ownLevel]);

  useEffect(() => {
    if (still) {
      cancelAnimation(phase);
      phase.value = 0;
      return;
    }
    phase.value = 0;
    phase.value = withRepeat(withTiming(1, { duration, easing: Easing.linear }), -1, false);
    return () => cancelAnimation(phase);
  }, [still, duration, phase]);

  return (
    <View
      style={[styles.row, { height, gap }, style]}
      accessible
      accessibilityRole="image"
      accessibilityLabel="Listening"
    >
      {Array.from({ length: bars }, (_, i) => (
        <Bar
          key={i}
          index={i}
          count={bars}
          phase={phase}
          level={levelValue}
          still={still}
          width={barWidth}
          height={height}
          color={color}
        />
      ))}
    </View>
  );
}

type BarProps = {
  index: number;
  count: number;
  phase: SharedValue<number>;
  level: SharedValue<number>;
  still: boolean;
  width: number;
  height: number;
  color: string;
};

function Bar({ index, count, phase, level, still, width, height, color }: BarProps) {
  const animated = useAnimatedStyle(() => {
    // Inline maths only: this runs on the UI thread.
    const wave = 0.5 + 0.5 * Math.sin((phase.value - index / count) * Math.PI * 2);
    // Bars near the middle reach higher, like a voice's envelope.
    const centre = 1 - Math.abs(index - (count - 1) / 2) / count;
    const l = Math.max(0, Math.min(1, level.value));
    const scale = still ? 0.2 : 0.15 + 0.85 * l * centre * (0.35 + 0.65 * wave);
    return { transform: [{ scaleY: Math.max(0.12, scale) }] };
  });
  return (
    <Animated.View
      style={[{ width, height, borderRadius: 999, backgroundColor: color }, animated]}
    />
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
});
