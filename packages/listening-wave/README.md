# @luce-ui/listening-wave

Bars rippling with the microphone while a voice AI listens, for React Native and Expo.

Try it live and tune it: https://luce-90o.pages.dev/components/listening-wave

```bash
npx expo install react-native-reanimated react-native-worklets
npm install @luce-ui/listening-wave
```

```tsx
import { ListeningWave } from '@luce-ui/listening-wave';
const level = useSharedValue(0);           // feed it 0–1 from your audio meter
<ListeningWave level={level} />
```

Props and usage rules: [prompt.md](./prompt.md), the same text the docs
site's "Copy prompt" copies; paste it to a coding agent as it is.

Part of [Luce](https://github.com/arkaf/luce), animated components for AI apps. MIT © JAG Studio Ltd.
