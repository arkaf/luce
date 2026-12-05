# @luce-ui/working-glow

A light running round an input or card while an AI agent works, for React Native and Expo.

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

Part of [Luce](https://github.com/arkaf/luce), animated components for AI apps. MIT © JAG Studio Ltd.
