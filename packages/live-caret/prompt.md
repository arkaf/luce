Add a blinking caret at the end of an AI answer being written, in my React Native / Expo app, with LiveCaret from @luce-ui/live-caret.

Install:
  npx expo install react-native-reanimated react-native-worklets
  npm install @luce-ui/live-caret

Use:
  import { LiveCaret } from '@luce-ui/live-caret';
  <LiveCaret text={answerSoFar} active={isStreaming} textStyle={{ fontSize: 16 }} />

Props:
  text: string                the answer so far
  active?: boolean            show the caret, default true
  caretColor?: string         defaults to the text colour
  caretWidth?: number         default half the font size
  blink?: number              ms per blink, default 1000
  textStyle?: TextStyle       its colour, if any, is the text's; without one '#F5F5F5' in dark mode, '#1C1C1E' in light
  colorScheme?: 'light' | 'dark'   which default colours; default: the system's appearance (useColorScheme)

Rules:
  - Set active to false when the answer is complete: the caret disappears.
  - The caret holds steady while text arrives and blinks once it pauses.
  - Light and dark mode: with no colour props it follows the system's appearance. If the app has its own theme setting, pass colorScheme from it. Colours you pass win in both modes.
