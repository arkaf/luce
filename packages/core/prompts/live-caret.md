Add a blinking caret at the end of an AI answer being written, in my React Native / Expo app, with LiveCaret from @luce-ui/core.

Install:
  npx expo install @shopify/react-native-skia react-native-reanimated react-native-worklets
  npm install @luce-ui/core

Use:
  import { LiveCaret } from '@luce-ui/core';
  <LiveCaret text={answerSoFar} active={isStreaming} textStyle={{ color: '#fff', fontSize: 16 }} />

Props:
  text: string                the answer so far
  active?: boolean            show the caret, default true
  caretColor?: string         defaults to the text colour
  caretWidth?: number         default half the font size
  blink?: number              ms per blink, default 1000
  textStyle?: TextStyle

Rules:
  - Set active to false when the answer is complete: the caret disappears.
  - The caret holds steady while text arrives and blinks once it pauses.
