# @luce-ui/shimmer-text

The "Thinking" row of an AI app: a moving glyph (dots, bloom or comet) in the text's light or your gradient, the text's own light, the time since it began and a chevron to open the reasoning. Or the text alone with a band of light across it. For React Native and Expo.

!["Thinking" lines with a moving glyph and a timer, for one agent and for several](https://raw.githubusercontent.com/arkaf/luce/main/media/shimmer-text.gif)

Try it live and tune it: https://luceui.dev/components/shimmer-text

Needs Expo SDK 56 or later (Skia 2.6 or later, Reanimated 4, the New Architecture). Bare React Native: 0.79 or later with the same.

```bash
npx expo install @shopify/react-native-skia react-native-reanimated react-native-worklets
npm install @luce-ui/shimmer-text
```

```tsx
import { ShimmerText } from '@luce-ui/shimmer-text';
<ShimmerText text="Thinking" startedAt={startedAt} onPress={openReasoning} />
```

Props and usage rules: [prompt.md](./prompt.md), the same text the docs
site's "Copy prompt" copies; paste it to a coding agent as it is.

Part of [Luce](https://github.com/arkaf/luce), animated components for AI apps. MIT © Arcangelo Fiore.
