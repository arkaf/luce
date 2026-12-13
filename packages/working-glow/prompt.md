Put a light running round my input while the agent works, in a gradient, in my React Native / Expo app, with WorkingGlow from @luce-ui/working-glow.

Install:
  npx expo install @shopify/react-native-skia react-native-reanimated react-native-worklets
  npm install @luce-ui/working-glow

Requires: Expo SDK 54 or later (Skia 2.2.4 or later, Reanimated 4, the New Architecture); on an older SDK, upgrade it first rather than pinning older peers.

Use:
  import { WorkingGlow } from '@luce-ui/working-glow';
  <WorkingGlow active={isGenerating}>
    <TextInput style={{ height: 48, borderRadius: 999 }} />
  </WorkingGlow>

Props:
  active: boolean             show the glow while the agent works
  children: ReactNode         the input, card or button it goes round
  radius?: number             the child's corner radius, default 999 (clamped to half the height)
  colors?: string[]           the light's gradient from its tail to its head, 1–4 colours. Default sky, violet and pink, ['#5AC8FA', '#AF52DE', '#FF375F'], in light and dark mode
  color?: string              one colour instead of the gradient; colors wins if both are given
  strokeWidth?: number        default 1.5
  spread?: number             how far the soft glow spreads, default 10
  wash?: number               how much of the light's colour washes into the child, strongest at the edge where the light is, fading inward, 0–1. Default 0.5; 0 for none
  duration?: number           ms per lap, default 3600
  colorScheme?: 'light' | 'dark'  kept for apps that pass it; since 0.5.0 the defaults are the same in both, so it changes nothing
  style?: ViewStyle

Rules:
  - Match radius to the child's borderRadius.
  - Leave room for spread around it: the glow draws outside the child's bounds.
  - The wash is drawn over the child, so it tints what is near its edge, text included: keep it low (or 0) over busy content.
  - It fades on its own canvas, so it is safe round Liquid Glass views.
  - Light and dark mode: the default sky, violet and pink read on both. Colours you pass are the same in both: on light, pick ones that read on white, very pale ones vanish there.
