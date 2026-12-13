# @luce-ui/stream-text

An AI answer landing word by word as it streams, for React Native and Expo.

![An answer landing word by word in a chat bubble](https://raw.githubusercontent.com/arkaf/luce/main/media/stream-text.gif)

Try it live and tune it: https://luceui.dev/components/stream-text

Needs Expo SDK 54 or later (Reanimated 4, the New Architecture). Bare React Native: 0.79 or later with the same.

```bash
npx expo install react-native-reanimated react-native-worklets
npm install @luce-ui/stream-text
```

```tsx
import { StreamText } from '@luce-ui/stream-text';
<StreamText text={answerSoFar} textStyle={{ fontSize: 16, lineHeight: 23 }} />
```

Props and usage rules: [prompt.md](./prompt.md), the same text the docs
site's "Copy prompt" copies; paste it to a coding agent as it is.

Part of [Luce](https://github.com/arkaf/luce), animated components for AI apps. MIT © Arcangelo Fiore.
