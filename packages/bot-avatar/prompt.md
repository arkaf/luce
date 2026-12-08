Give my AI assistant a face in my React Native / Expo app with BotAvatar from @luce-ui/bot-avatar: a small 3D bot with eyes that shows what the assistant is doing.

Install:
  npx expo install @shopify/react-native-skia react-native-reanimated react-native-worklets
  npm install @luce-ui/bot-avatar

Use:
  import { BotAvatar } from '@luce-ui/bot-avatar';
  <BotAvatar shape="cube" color="#F5F5F5" state={botState} />

Props:
  shape?: 'triangle' | 'cube' | 'pyramid' | 'sphere'   default 'cube'
  color?: string              the body's colour; faces are shaded from it, default '#F5F5F5'
  material?: 'matte' | 'satin' | 'glossy' | 'metal' | 'chrome' | 'pearl' | 'fur'   default 'glossy'
                              matte: soft, no shine; satin: a gentle sheen; glossy: plastic with sharp highlights;
                              metal: mirrors the room in its own colour; chrome: a mirror; pearl: glossy, colours shifting at the edges;
                              fur: covered in short hairs that sway, the outline fuzzy
  eyeColor?: string           default: dark or light, whichever reads against the face as the material lights it
  roundness?: number          how round the edges and corners are, 0 (sharp) to 1, default 0.6
  size?: number               width and height in points, default 96
  state?: 'idle' | 'thinking' | 'listening' | 'speaking'   default 'idle'
  level?: number | SharedValue<number>   voice level 0–1 for listening and speaking; leave out for a made-up rhythm
  speed?: number              1 = normal
  paused?: boolean            hold still
  accessibilityLabel?: string default "Assistant, <state>"
  style?: ViewStyle

Rules:
  - Drive state from the assistant: 'thinking' while waiting for the model, 'speaking' while the answer streams or is read aloud, 'listening' while the microphone is open, 'idle' otherwise. Changes blend on their own.
  - For voice, pass the microphone or playback level as a shared value so it moves without re-rendering React.
  - The shapes are drawn in code with Skia on the UI thread: no 3D models, no WebGL. Colour, material and shape can change at any time.
  - Leave a little room round it: the shadow sits under the body inside its square.
  - Reduced Motion holds it still in its idle pose.
