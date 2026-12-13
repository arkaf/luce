# @luce-ui/listening-wave

A field of dots rippling with the microphone while a voice AI listens, in a
gradient you choose, or a ribbon of dots for a horizontal bar, for React
Native and Expo.

![A field of dots rippling in a sky-violet-pink gradient while the app listens](https://raw.githubusercontent.com/arkaf/luce/main/media/listening-wave.gif)

Try it live and tune it: https://luceui.dev/components/listening-wave

Needs Expo SDK 56 or later (Skia 2.6 or later, Reanimated 4, the New Architecture). Bare React Native: 0.79 or later with the same.

```bash
npx expo install @shopify/react-native-skia react-native-reanimated react-native-worklets
npm install @luce-ui/listening-wave
```

```tsx
import { ListeningWave } from '@luce-ui/listening-wave';
const level = useSharedValue(0);           // feed it 0–1 from your audio meter
<ListeningWave level={level} />
```

Props and usage rules: [prompt.md](./prompt.md), the same text the docs
site's "Copy prompt" copies; paste it to a coding agent as it is.

Part of [Luce](https://github.com/arkaf/luce), animated components for AI apps. MIT © Arcangelo Fiore.
