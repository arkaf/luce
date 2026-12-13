# @luce-ui/magic-lasso

Circle part of an image to choose it, the way an AI app lets you ask about one thing in a picture: a shiny trail in your colours while you draw, then the rest dims and a glowing frame closes round what you circled. For React Native and Expo.

![Circling a jar in a product photo: a shiny trail, then a glowing frame](https://raw.githubusercontent.com/arkaf/luce/main/media/magic-lasso.gif)

Try it live and tune it: https://luceui.dev/components/magic-lasso

Needs Expo SDK 56 or later (Skia 2.6 or later, Reanimated 4, the New Architecture). Bare React Native: 0.79 or later with the same.

```bash
npx expo install @shopify/react-native-skia react-native-reanimated react-native-worklets
npm install @luce-ui/magic-lasso
```

```tsx
import { MagicLasso } from '@luce-ui/magic-lasso';
<MagicLasso onSelect={(area) => openAskSheet(area)}>
  <Image source={photo} style={{ width: 360, height: 480 }} />
</MagicLasso>
```

Props and usage rules: [prompt.md](./prompt.md), the same text the docs
site's "Copy prompt" copies; paste it to a coding agent as it is.

Part of [Luce](https://github.com/arkaf/luce), animated components for AI apps. MIT © Arcangelo Fiore.
