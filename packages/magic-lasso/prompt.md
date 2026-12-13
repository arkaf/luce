Let people circle part of an image to ask about it, with a shiny trail and a glowing frame, in my React Native / Expo app, with MagicLasso from @luce-ui/magic-lasso.

Install:
  npx expo install @shopify/react-native-skia react-native-reanimated react-native-worklets
  npm install @luce-ui/magic-lasso

Requires: Expo SDK 56 or later (Skia 2.6 or later, Reanimated 4, the New Architecture); on an older SDK, upgrade it first rather than pinning older peers.

Use:
  import { MagicLasso, type LassoArea } from '@luce-ui/magic-lasso';
  <MagicLasso onSelect={(area) => openAskSheet(area)} onClear={closeAskSheet}>
    <Image source={photo} style={{ width: 360, height: 480 }} />
  </MagicLasso>

Props:
  children: ReactNode          what is circled, usually an Image; the lasso is drawn over it
  onSelect?: (area: LassoArea) => void   a circle was finished; area is { x, y, width, height } in the child's points, the frame round the drawn shape
  onClear?: () => void         the frame was put away with a tap
  colors?: string[]            the light's colours, 1–3: the trail and the light running round the frame. Default ['#5AC8FA', '#AF52DE', '#FF375F'] (ListeningWave's)
  dim?: number                 how dark the rest gets round the frame, 0–1. Default 0.45
  radius?: number              the frame's corner radius, default 18
  padding?: number             room added round the drawn shape to make the frame, default 10
  disabled?: boolean           ignore touches, default false
  style?: ViewStyle

What it does:
  - While the finger draws: a bright point under it, a soft trail in the colours behind it, wide near the finger and narrow at the tail, a glint running along it.
  - On release: the trail fades, the rest dims, the drawn shape becomes a rounded frame with white corners, a light runs round it and a sheen crosses it once. Then onSelect.
  - A tap, or a scribble too small to frame, puts the frame away (onClear). Drawing again replaces it.

Rules:
  - The lasso shows no sheet or search itself: open your own from onSelect (a bottom sheet with an input works well), and close it from onClear.
  - To crop what was chosen, scale area from the child's points to the image's pixels.
  - It takes every touch on the child: do not put it inside a ScrollView that must scroll from the image, or give the image its own screen.
  - Reduce Motion is handled inside (no glint, no running light, no sheen, the frame fades in); do not add your own check.
  - Screen readers get an action, "Select the whole image", that selects all of it: keep onSelect working for a full-size area.
