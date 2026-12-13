# @luce-ui/input-bar

The input bar of an AI chat, for React Native and Expo: a + and the pills for
the model and its effort on the left, a microphone and one round button on the right that turns
between voice, send and stop. The pills move; the icons stay still.

![A chat input bar typing a message, with model and effort menus, voice and send](https://raw.githubusercontent.com/arkaf/luce/main/media/input-bar.gif)

Try it live and tune it: https://luceui.dev/components/input-bar

Needs Expo SDK 54 or later (Reanimated 4, react-native-svg 15, the New Architecture). Bare React Native: 0.79 or later with the same.

```bash
npx expo install react-native-reanimated react-native-worklets react-native-svg
npm install @luce-ui/input-bar
```

```tsx
import { InputBar } from '@luce-ui/input-bar';
const [text, setText] = useState('');
<InputBar value={text} onChangeText={setText} onSend={send} model="Fast" effort="Medium" onPlusPress={openAttachments} />
```

Props and usage rules: [prompt.md](./prompt.md), the same text the docs
site's "Copy prompt" copies; paste it to a coding agent as it is.

Its icons are [Lucide](https://lucide.dev)'s (ISC), drawn with react-native-svg.

Part of [Luce](https://github.com/arkaf/luce), animated components for AI apps. MIT © Arcangelo Fiore.
