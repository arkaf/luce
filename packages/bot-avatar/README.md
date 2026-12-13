# @luce-ui/bot-avatar

A small 3D assistant with eyes (pill, round, dots or sleepy) for AI apps: a star, a cube, a pyramid, a hexagon, a sphere, a drop, a cloud or a heart in your colour and material (matte, satin, glossy, carbon fibre, brushed metal, chrome, pearl, glass or fur), its corners as round as you like, that sways and blinks, turns round while it thinks, leans in to listen and bounces when it speaks; it can float, hop, come up to the screen or wobble on a loop as well. For React Native and Expo.

![Eight bot avatars in different shapes and materials, blinking and looking around](https://raw.githubusercontent.com/arkaf/luce/main/media/bot-avatar.gif)

Try it live and tune it: https://luce-90o.pages.dev/components/bot-avatar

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

Part of [Luce](https://github.com/arkaf/luce), animated components for AI apps. MIT © JAG Studio Ltd.
