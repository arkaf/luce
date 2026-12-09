Add a shimmering "Thinking…" label to my React Native / Expo app with @luce-ui/shimmer-text.

Install:
  npx expo install @shopify/react-native-skia react-native-reanimated react-native-worklets
  npm install @luce-ui/shimmer-text

Use:
  import { ShimmerText } from '@luce-ui/shimmer-text';
  <ShimmerText text="Thinking…" />

Props (all optional except text):
  text: string                 the line to draw (one line)
  font?: SkFont                a Skia font (on web give font or typeface: Skia cannot match system fonts there)
  typeface?: SkTypeface        your app's font as a Skia typeface (useTypeface), sized by fontSize
  fontSize?: number            default 17 (ignored when font is set)
  fontFamily?: string          default Helvetica on iOS, sans-serif elsewhere
  fontWeight?: '100'…'900' | 'normal' | 'bold'   default '600'
  baseColor?: string           text colour at rest, default '#8E8E93'
  highlightColor?: string      colour of the passing light, default '#FFFFFF' in dark mode, '#1C1C1E' in light
  duration?: number            ms per sweep, default 1600
  bandWidth?: number           light width as a fraction of the text, 0–1, default 0.35
  paused?: boolean             stop and show the text at rest
  colorScheme?: 'light' | 'dark'   which default colours; default: the system's appearance (useColorScheme)
  style?: ViewStyle
  accessibilityLabel?: string  defaults to text

Rules:
  - Show it only while something is actually loading; unmount it when done.
  - Light and dark mode: with no colour props it follows the system's appearance. If the app has its own theme setting, pass colorScheme from it. Colours you pass win in both modes.
  - It respects Reduce Motion by itself: do not add your own check.
  - Do not wrap it in an Animated view that changes its opacity every frame; fade it in once if you must.
