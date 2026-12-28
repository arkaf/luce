# @luce-ui/bot-avatar

A small 3D assistant with eyes (pill, round, dots, sleepy or happy) for AI apps: a star, a cube, a pyramid, a hexagon, a sphere, a drop, a cloud, a heart, a ghost, a flame, a flower, a bear, a bunny or a horned monster in your colour (a gradient of two or three, or a rainbow) and material (matte, satin, glossy, carbon fibre, brushed metal, chrome, pearl, glass or fur), with a mouth that talks and its name on a glass pill if you like, its corners as round as you like, that sways and blinks, turns round while it thinks, leans in to listen and bounces when it speaks; it can float, hop, come up to the screen, wobble or look up to either side on a loop as well. For React Native and Expo.

![Eight bot avatars in different shapes and materials, blinking and looking around](https://raw.githubusercontent.com/arkaf/luce/main/media/bot-avatar.gif)

Try it live and tune it: https://luceui.dev/components/bot-avatar

Needs Expo SDK 56 or later (Skia 2.6 or later, Reanimated 4, the New Architecture). Bare React Native: 0.79 or later with the same.

```bash
npx expo install @shopify/react-native-skia react-native-reanimated react-native-worklets
npm install @luce-ui/bot-avatar
```

```tsx
import { BotAvatar } from '@luce-ui/bot-avatar';
<BotAvatar shape="pyramid" color="#7C8CF8" state={isThinking ? 'thinking' : 'idle'} />
```

Props and usage rules: [prompt.md](./prompt.md), the same text the docs
site's "Copy prompt" copies; paste it to a coding agent as it is.

Part of [Luce](https://github.com/arkaf/luce), animated components for AI apps. MIT © Arcangelo Fiore.
