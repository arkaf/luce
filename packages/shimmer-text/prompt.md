Add a "Thinking" row to my React Native / Expo app with ShimmerText from @luce-ui/shimmer-text: a glyph that moves, the text with its own light, the time since the work began and a chevron to open the reasoning. Or, as `sweep`, the text alone with a band of light across it.

Install:
  npx expo install @shopify/react-native-skia react-native-reanimated react-native-worklets
  npm install @luce-ui/shimmer-text

Requires: Expo SDK 56 or later (Skia 2.6 or later, Reanimated 4, the New Architecture); on an older SDK, upgrade it first rather than pinning older peers.

Use:
  import { ShimmerText } from '@luce-ui/shimmer-text';
  const [startedAt] = useState(Date.now());   // when the model started thinking
  <ShimmerText text="Thinking" startedAt={startedAt} onPress={openReasoning} />

Props (all optional except text):
  text: string                 the line to draw (one line)
  variant?: 'dots' | 'bloom' | 'comet' | 'sweep'
                               dots: three points circling, eased together until they melt into one soft point, then eased back out, with no stop or bounce; a light crosses the text as they part;
                               bloom: the light gathers into a point, then blooms out as a soft halo, and a wave runs through the letters;
                               comet: a bright head running round a ring, its trail sharp in front and melting behind; the text's light has the same shape;
                               sweep: a band of light across the text, nothing else. Default 'dots'
  startedAt?: number           Date.now() when the work began: the row shows the time since, ticking every second, digits rolling up. Leave out for no time
  formatElapsed?: (seconds: number) => string   how the time reads; default 19s, 7m 19s, 1h 4m
  onPress?: () => void         makes the row a button, with a chevron after it: open the reasoning
  colors?: string[]            the dots', bloom's and comet's colours, 1–3. Default sky, violet and pink, ['#5AC8FA', '#AF52DE', '#FF375F'], the gradient every Luce component starts from
  font?: SkFont                a Skia font (on web give font or typeface: Skia cannot match system fonts there)
  typeface?: SkTypeface        your app's font as a Skia typeface (useTypeface), sized by fontSize
  fontSize?: number            default 17 (ignored when font is set); the glyph and the gaps scale with it
  fontFamily?: string          default Helvetica on iOS, sans-serif elsewhere
  fontWeight?: '100'…'900' | 'normal' | 'bold'   default '600'
  baseColor?: string           the text and the time at rest, default '#8E8E93'
  highlightColor?: string      the light on the text, default '#FFFFFF' in dark mode, '#1C1C1E' in light
  duration?: number            ms per round; default 3200 dots, 2200 bloom, 1800 comet, 1600 sweep
  bandWidth?: number           sweep only: the light's width as a fraction of the text, 0–1, default 0.35
  glow?: boolean | string[]    a light from below: a soft hill of light at the foot of the screen, its crest a bright edge banded in the colours that sways side to side and breathes, with tall soft columns of colour rising behind the row while it thinks. true takes the glyph's colours (colors, else the default sky, violet and pink); or pass the light its own colours. It takes no room. Default false
  paused?: boolean             stop moving and show it at rest; the time still counts
  colorScheme?: 'light' | 'dark'   which default colours; default: the system's appearance (useColorScheme)
  style?: ViewStyle
  accessibilityLabel?: string  defaults to the text, and the time if shown

Rules:
  - Show it only while the model is actually working; unmount it when the answer starts.
  - Keep startedAt fixed for one piece of work (useState or a ref): a new value restarts the time.
  - The glyph's glow and the bloom's halo reach a little outside the row: leave it some room, do not clip its parent.
  - With glow, the light stands on a floor about eighteen rows below the row: place the row so that floor falls at the bottom of the screen, and keep overflow visible on its parents, or the light is cut.
  - Light and dark mode: with no colour props the text follows the system's appearance. If the app has its own theme setting, pass colorScheme from it. Colours you pass win in both modes.
  - It respects Reduce Motion by itself: do not add your own check.
  - Do not wrap it in an Animated view that changes its opacity every frame; fade it in once if you must.
