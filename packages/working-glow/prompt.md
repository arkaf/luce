Put a light running round my input while the agent works, in my React Native / Expo app, with WorkingGlow from @luce-ui/working-glow.

Install:
  npx expo install @shopify/react-native-skia react-native-reanimated react-native-worklets
  npm install @luce-ui/working-glow

Use:
  import { WorkingGlow } from '@luce-ui/working-glow';
  <WorkingGlow active={isGenerating}>
    <TextInput style={{ height: 48, borderRadius: 999 }} />
  </WorkingGlow>

Props:
  active: boolean             show the glow while the agent works
  children: ReactNode         the input, card or button it goes round
  radius?: number             the child's corner radius, default 999 (clamped to half the height)
  color?: string              default '#FFFFFF' in dark mode, '#1C1C1E' in light
  strokeWidth?: number        default 1.5
  spread?: number             how far the soft glow spreads, default 10
  duration?: number           ms per lap, default 2400
  colorScheme?: 'light' | 'dark'   which default colours; default: the system's appearance (useColorScheme)
  style?: ViewStyle

Rules:
  - Match radius to the child's borderRadius.
  - Leave room for spread around it: the glow draws outside the child's bounds.
  - It fades on its own canvas, so it is safe round Liquid Glass views.
  - Light and dark mode: with no colour props it follows the system's appearance. If the app has its own theme setting, pass colorScheme from it. Colours you pass win in both modes.
