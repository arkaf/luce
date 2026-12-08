# @luce-ui/live-caret

The blinking caret at the end of an AI answer being written, for React Native and Expo.

Try it live and tune it: https://luce-90o.pages.dev/components/live-caret

```bash
npx expo install react-native-reanimated react-native-worklets
npm install @luce-ui/live-caret
```

```tsx
import { LiveCaret } from '@luce-ui/live-caret';
<LiveCaret text={answerSoFar} active={isStreaming} textStyle={{ color: '#fff', fontSize: 16 }} />
```

Props and usage rules: [prompt.md](./prompt.md), the same text the docs
site's "Copy prompt" copies; paste it to a coding agent as it is.

Part of [Luce](https://github.com/arkaf/luce), animated components for AI apps. MIT © JAG Studio Ltd.
