Add a field of dots that moves with the microphone while my React Native / Expo app listens, with ListeningWave from @luce-ui/listening-wave, in one of four field effects: drum (the field shakes in lobes with the voice, as a drumhead does), ripple, dome or funnel; or, in a horizontal bar, ribbon.

Install:
  npx expo install @shopify/react-native-skia react-native-reanimated react-native-worklets
  npm install @luce-ui/listening-wave

Requires: Expo SDK 56 or later (Skia 2.6 or later, Reanimated 4, the New Architecture); on an older SDK, upgrade it first rather than pinning older peers.

Use:
  import { ListeningWave } from '@luce-ui/listening-wave';
  const level = useSharedValue(0);           // feed it 0–1 from your audio meter
  <ListeningWave level={level} colors={['#5AC8FA', '#AF52DE', '#FF375F']} />

Props:
  level?: number | SharedValue<number>  input level 0–1; leave out for an idle field that breathes on its own
  effect?: 'ripple' | 'dome' | 'funnel' | 'drum' | 'ribbon'
                              ripple: the middle rises with the voice and every word sends a ring out to the rim;
                              dome: a hill that swells with the voice, its top giving a little at the loudest;
                              funnel: the middle sinks with the voice, a lip round it rocking;
                              drum: the field shakes in lobes, as a drumhead does, harder with the voice;
                              ribbon: for a horizontal bar: a ribbon of dots across the whole width that opens with the voice and twists as each word runs from the middle out to both ends. Default 'drum'
  colors?: string[]           the gradient from the middle out to the rim, 2–4 colours. Default ['#5AC8FA', '#AF52DE', '#FF375F']
  rings?: number              rings of dots from the middle to the rim, 8–36, default 24 (the ribbon spaces its dots by dotSize instead)
  dotSize?: number            a dot's size in points, default 2
  width?: number              default: the width its parent gives it
  height?: number             default 120; the field fits in width and height
  duration?: number           ms for one slow beat of the field (a ripple's way to the rim, a swell, a shake), 1500–6000, default 3600
  paused?: boolean            stop and hold the field still
  colorScheme?: 'light' | 'dark'   on dark the dots add up as light, crests brightest; on light they are inked. Default: the system's appearance (useColorScheme)
  style?: ViewStyle

Rules:
  - Feed the level as a shared value from the meter callback; do not set React state per frame. The field eases it on its own (about 200 ms), following the voice's swell rather than every flicker.
  - Unmount or pause it when the microphone stops.
  - Give it a width, or a parent with one: without a width it fills its parent's.
  - Light and dark mode: pass colorScheme if the app has its own theme setting. On light, pick colours that read on white: very pale ones vanish there.
  - In a horizontal bar (a dictation pill, a voice row in an input), use effect 'ribbon' at the bar's height (32–44): the field effects need a taller box.
  - Reduce Motion holds the field still.
