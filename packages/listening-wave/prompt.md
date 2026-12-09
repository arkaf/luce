Add a waveform that ripples while my React Native / Expo app listens to the microphone, with ListeningWave from @luce-ui/listening-wave.

Install:
  npx expo install react-native-reanimated react-native-worklets
  npm install @luce-ui/listening-wave

Use:
  import { ListeningWave } from '@luce-ui/listening-wave';
  const level = useSharedValue(0);           // feed it 0–1 from your audio meter
  <ListeningWave level={level} />

Props:
  level?: number | SharedValue<number>  input level 0–1; leave out for an idle wave
  bars?: number               default 9
  height?: number             tallest bar, default 36
  barWidth?: number           default 4
  gap?: number                default 4
  color?: string              default '#FFFFFF' in dark mode, '#1C1C1E' in light
  duration?: number           ms for one ripple, default 1100
  paused?: boolean            stop and show short bars
  colorScheme?: 'light' | 'dark'   which default colours; default: the system's appearance (useColorScheme)
  style?: ViewStyle

Rules:
  - Feed the level as a shared value from the meter callback; do not set React state per frame.
  - Smooth raw meter values (e.g. withTiming over 100–150 ms) before writing them.
  - Unmount or pause it when the microphone stops.
  - Light and dark mode: with no colour props it follows the system's appearance. If the app has its own theme setting, pass colorScheme from it. Colours you pass win in both modes.
