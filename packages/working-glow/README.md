# @luce-ui/working-glow

A light running round an input or card while an AI agent works, in a gradient you choose, for React Native and Expo.

![A gradient light running round an input bar and a card while the agent works](https://raw.githubusercontent.com/arkaf/luce/main/media/working-glow.gif)

Try it live and tune it: https://luceui.dev/components/working-glow

Needs Expo SDK 54 or later (Skia 2.2.4 or later, Reanimated 4, the New Architecture). Bare React Native: 0.79 or later with the same.

```bash
npx expo install @shopify/react-native-skia react-native-reanimated react-native-worklets
npm install @luce-ui/working-glow
```

```tsx
import { WorkingGlow } from '@luce-ui/working-glow';
<WorkingGlow active={isGenerating}>
  <TextInput style={{ height: 48, borderRadius: 999 }} />
</WorkingGlow>
```

Props and usage rules: [prompt.md](./prompt.md), the same text the docs
site's "Copy prompt" copies; paste it to a coding agent as it is.

Part of [Luce](https://github.com/arkaf/luce), animated components for AI apps. MIT © Arcangelo Fiore.
