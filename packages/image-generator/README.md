# @luce-ui/image-generator

The card an AI app shows while it makes an image: a grid of dots under soft lights that drift across it, the dots swelling and taking the lights' colours where they pass, a pill counting the percentage, then the finished image opening out of the dots from the middle. For React Native and Expo.

![Dots under drifting lights with a percentage, then product shots opening out of them](https://raw.githubusercontent.com/arkaf/luce/main/media/image-generator.gif)

Try it live and tune it: https://luceui.dev/components/image-generator

Needs Expo SDK 56 or later (Skia 2.6 or later, Reanimated 4, the New Architecture). Bare React Native: 0.79 or later with the same.

```bash
npx expo install @shopify/react-native-skia react-native-reanimated react-native-worklets
npm install @luce-ui/image-generator
```

```tsx
import { ImageGenerator } from '@luce-ui/image-generator';
<ImageGenerator progress={progress} image={imageUri} />
```

Props and usage rules: [prompt.md](./prompt.md), the same text the docs
site's "Copy prompt" copies; paste it to a coding agent as it is.

Part of [Luce](https://github.com/arkaf/luce), animated components for AI apps. MIT © Arcangelo Fiore.
