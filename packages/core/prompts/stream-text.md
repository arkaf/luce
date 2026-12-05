Show an AI answer that streams in word by word in my React Native / Expo app with StreamText from @luce-ui/core.

Install:
  npx expo install @shopify/react-native-skia react-native-reanimated react-native-worklets
  npm install @luce-ui/core

Use:
  import { StreamText } from '@luce-ui/core';
  <StreamText text={answerSoFar} textStyle={{ color: '#fff', fontSize: 16, lineHeight: 23 }} />

Props:
  text: string                the answer so far; pass the growing string as tokens arrive
  duration?: number           ms each new word takes to land, default 260
  rise?: number               points a new word rises from, default 6
  textStyle?: TextStyle       style for the words
  style?: ViewStyle           style for the wrapping row

Rules:
  - Append to text; never replace earlier words, or they re-animate.
  - Keep the same component mounted for the whole answer.
  - For very long answers (thousands of words) switch to plain Text once streaming ends.
  - Reduce Motion is honoured by Reanimated itself.
