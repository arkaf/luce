Give my AI assistant a face in my React Native / Expo app with BotAvatar from @luce-ui/bot-avatar: a small 3D bot with eyes that shows what the assistant is doing.

Install:
  npx expo install @shopify/react-native-skia react-native-reanimated react-native-worklets
  npm install @luce-ui/bot-avatar

Requires: Expo SDK 56 or later (Skia 2.6 or later, Reanimated 4, the New Architecture); on an older SDK, upgrade it first rather than pinning older peers.

Use:
  import { BotAvatar } from '@luce-ui/bot-avatar';
  <BotAvatar shape="cube" state={botState} />

Props:
  shape?: 'star' | 'cube' | 'pyramid' | 'hexagon' | 'sphere' | 'drop' | 'cloud' | 'heart'
        | 'ghost' | 'flame' | 'flower' | 'bear' | 'bunny' | 'monster'   default 'cube'
                              hexagon: a thick tile, a point up; drop: a drop, its point up; cloud: six round puffs, a cushion; heart: plump, a round tip;
                              ghost: a dome over a scalloped hem; flame: a round belly rising to a tip that leans right, a flick off its left;
                              flower: six round petals; bear: a round head, two round ears; bunny: a round head, two long upright ears;
                              monster: a tall oval head, wider at its foot, two ivory horns curving out and up, and a mouth;
                              by default blue-to-violet fur and dark round eyes
  color?: string | string[]   the body's colour; faces are shaded from it, default '#F5F5F5' in dark mode, '#2C2C2E' in light; glass is clear ('#FFFFFF') in both.
                              'rainbow': on the flower each petal a colour of the rainbow round it and the middle yellow (the flower's default);
                              top to bottom on the other shapes. The monster's default is blue to violet; its horns keep their ivory.
                              Two or three colours are a gradient from the top of the body to its foot, painted on so it turns with the body:
                              color={['#1638D8', '#3E8FE8', '#86E3DA']}. Every material takes it; glass is tinted with the colours' average
  material?: 'matte' | 'satin' | 'glossy' | 'carbon' | 'metal' | 'chrome' | 'pearl' | 'glass' | 'fur'   default 'glossy' ('fur' on the monster)
                              matte: soft, no shine; satin: a gentle sheen; glossy: plastic with sharp highlights;
                              carbon: carbon fibre, a diagonal twill under a glossy coat; metal: brushed and matte, fine streaks, in its own colour;
                              chrome: a mirror in its colour; pearl: glossy, colours shifting at the edges;
                              glass: see-through glass in its colour: what is behind shows through, the rim bends the room into view, the edges mirror, a solid shows its far side, its shadow is pale and coloured;
                              fur: short, dense plush fur, the outline soft. Every material takes the colour
  eyes?: 'pill' | 'round' | 'dots' | 'sleepy' | 'happy'   default 'pill' ('round' on the monster); round: big with a catch of light;
                              dots: small dots; sleepy: heavy lids, a pupil under each;
                              happy: shut in a smile, two round domes, each on two feet with a narrow slit between them
  mouth?: boolean             an open mouth under the eyes, a tongue in it and one tooth: half open at rest, nearly shut while thinking,
                              opening and closing with the voice while speaking. Default true on the monster, false on the rest
  eyeColor?: string           default: dark or light, whichever reads against the face as the material lights it; on the heart, always dark
  roundness?: number          how round the edges and corners are, 0 (sharp) to 1, default 0.6;
                              on the drop, how blunt its tip; on the cloud, how soft the folds between its puffs;
                              on the heart, how soft the notch between its lobes; on the ghost, flame, flower, bear and bunny,
                              how soft the joins between their parts
  size?: number               width and height in points, default 96
  state?: 'idle' | 'thinking' | 'listening' | 'speaking'   default 'idle'
  motion?: 'none' | 'float' | 'hop' | 'approach' | 'wobble' | 'look'   a movement on a loop, on top of the state, default 'none'
                              float: drifts slowly up and down; hop: jumps and spins round once, fast;
                              approach: comes up close to the screen, growing, and goes back; wobble: rocks on its base;
                              look: turns to look up to the right, then up to the left, and back to you.
                              It blinks on the motion's beats
  level?: number | SharedValue<number>   voice level 0–1 for listening and speaking; leave out for a made-up rhythm
  name?: string               the assistant's name on a pill of clear glass under the avatar, which stands on it: as wide as the body
                              or the name, its rim catching the light, a soft glow in the avatar's colour behind it. The avatar is then
                              taller (its size plus the pill) and has no ground shadow unless shadow is set. Leave out for none
  nameStyle?: TextStyle       the name's font, size or colour; its size sets the pill's. Keep the name short, a word: the pill grows with it
  shadow?: boolean            its soft shadow on the ground, default true (false with a name); false when it stands on a card of yours
  speed?: number              1 = normal
  paused?: boolean            hold still
  colorScheme?: 'light' | 'dark'   which default colours, and how light the page seen through glass is; default: the system's appearance (useColorScheme)
  accessibilityLabel?: string default "Assistant, <state>"
  style?: ViewStyle

Rules:
  - Drive state from the assistant: 'thinking' while waiting for the model, 'speaking' while the answer streams or is read aloud, 'listening' while the microphone is open, 'idle' otherwise. Changes blend on their own.
  - For voice, pass the microphone or playback level as a shared value so it moves without re-rendering React.
  - The shapes are drawn in code with Skia on the UI thread: no 3D models, no WebGL. Colour, material and shape can change at any time.
  - Leave a little room round it: the shadow sits under the body inside its square, and hop and approach move it within it.
  - Reduced Motion holds it still in its idle pose.
  - Light and dark mode: with no color it follows the system's appearance, white on dark, graphite on light. If the app has its own theme setting, pass colorScheme from it. A colour you pass is kept in both modes; the eyes always pick their own contrast.
