Add a field of dots that ripples with the microphone while my React Native / Expo app listens, with ListeningWave from @luce-ui/listening-wave: the middle rises with the voice and every word sends a ring out to the rim.

Install:
  npx expo install @shopify/react-native-skia react-native-reanimated react-native-worklets
  npm install @luce-ui/listening-wave

Use:
  import { ListeningWave } from '@luce-ui/listening-wave';
  const level = useSharedValue(0);           // feed it 0–1 from your audio meter
  <ListeningWave level={level} colors={['#5AC8FA', '#AF52DE', '#FF375F']} />

Props:
  level?: number | SharedValue<number>  input level 0–1; leave out for an idle field that breathes on its own
  colors?: string[]           the gradient from the middle out to the rim, 2–4 colours. Default ['#5AC8FA', '#AF52DE', '#FF375F']
  rings?: number              rings of dots from the middle to the rim, 8–36, default 24
  dotSize?: number            a dot's size in points, default 2
  width?: number              default: the width its parent gives it
  height?: number             default 120; the field fits in width and height
  duration?: number           ms for a ripple to travel from the middle to the rim, 600–2400, default 1600
  paused?: boolean            stop and hold the field still
  colorScheme?: 'light' | 'dark'   on dark the dots add up as light, crests brightest; on light they are inked. Default: the system's appearance (useColorScheme)
  style?: ViewStyle

Rules:
  - Feed the level as a shared value from the meter callback; do not set React state per frame. The field eases it on its own (about 80 ms).
  - Unmount or pause it when the microphone stops.
  - Give it a width, or a parent with one: without a width it fills its parent's.
  - Light and dark mode: pass colorScheme if the app has its own theme setting. On light, pick colours that read on white: very pale ones vanish there.
  - Reduce Motion holds the field still.
