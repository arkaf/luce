Show an AI answer that streams in word by word in my React Native / Expo app with StreamText from @luce-ui/stream-text.

Install:
  npx expo install react-native-reanimated react-native-worklets
  npm install @luce-ui/stream-text

Requires: Expo SDK 54 or later (Reanimated 4, the New Architecture); on an older SDK, upgrade it first rather than pinning older peers.

Use:
  import { StreamText } from '@luce-ui/stream-text';
  <StreamText text={answerSoFar} textStyle={{ fontSize: 16, lineHeight: 23 }} />

Props:
  text: string                the answer so far; pass the growing string as tokens arrive
  duration?: number           ms each new word takes to land, default 260
  rise?: number               points a new word rises from, default 6
  textStyle?: TextStyle       style for the words; without a colour, '#F5F5F5' in dark mode, '#1C1C1E' in light
  colorScheme?: 'light' | 'dark'   which default colours; default: the system's appearance (useColorScheme)
  style?: ViewStyle           style for the wrapping row

Rules:
  - Append to text; never replace earlier words, or they re-animate.
  - Keep the same component mounted for the whole answer.
  - For very long answers (thousands of words) switch to plain Text once streaming ends.
  - Reduce Motion is honoured by Reanimated itself.
  - Light and dark mode: with no colour props it follows the system's appearance. If the app has its own theme setting, pass colorScheme from it. Colours you pass win in both modes.
