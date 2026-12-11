import { useEffect, useMemo, useState } from 'react';
import { View, useColorScheme, type LayoutChangeEvent, type StyleProp, type ViewStyle } from 'react-native';
import {
  Atlas,
  Canvas,
  FilterMode,
  MipmapMode,
  Skia,
  TileMode,
  useColorBuffer,
  useRSXformBuffer,
  type SkImage,
} from '@shopify/react-native-skia';
import {
  isSharedValue,
  useDerivedValue,
  useFrameCallback,
  useReducedMotion,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated';

/**
 * How the field moves. ripple: the middle rises with the voice and every
 * word sends a ring out to the rim. dome: a hill that swells with the
 * voice, its top giving a little at the loudest. funnel: the middle sinks
 * with the voice, a lip round it rocking. drum: the field shakes in lobes,
 * as a drumhead does, harder with the voice. ribbon: for a bar, not a
 * field: a ribbon of dots across the whole width that opens with the voice
 * and twists as each word runs from the middle out to both ends.
 */
export type ListeningWaveEffect = 'ripple' | 'dome' | 'funnel' | 'drum' | 'ribbon';

export type ListeningWaveProps = {
  /**
   * Input level, 0–1. A number, or a shared value fed from your audio
   * meter so the wave follows the voice without re-rendering React.
   * Leave it out for an idle wave that breathes on its own.
   */
  level?: number | SharedValue<number>;
  /**
   * How the field moves: 'ripple', 'dome', 'funnel' or 'drum'; or
   * 'ribbon', a ribbon of dots across the width, for a horizontal bar.
   * Default 'drum'.
   */
  effect?: ListeningWaveEffect;
  /**
   * The gradient across the field, from the middle out to the rim: two to
   * four colours. Default: sky, violet, pink (['#5AC8FA', '#AF52DE', '#FF375F']).
   */
  colors?: string[];
  /** Rings of dots from the middle to the rim, 8–36: how dense the field is. Default 24. The ribbon spaces its dots by dotSize instead. */
  rings?: number;
  /** A dot's size, in points, halfway back. Default 2. */
  dotSize?: number;
  /** Width. Default: the width its parent gives it. */
  width?: number;
  /** Height. Default 120. The field fits in both. */
  height?: number;
  /**
   * Milliseconds for one slow beat of the field: a ripple's way from the
   * middle to the rim, a swell, a shake. 1500–6000, default 3600.
   */
  duration?: number;
  /** Stop, and hold the field still. */
  paused?: boolean;
  /**
   * Light or dark: how the dots are laid down. On dark they add up as
   * light, crests brightest; on light they are inked. Default: the
   * system's appearance, from useColorScheme.
   */
  colorScheme?: 'light' | 'dark';
  style?: StyleProp<ViewStyle>;
};

const DEFAULT_COLORS = ['#5AC8FA', '#AF52DE', '#FF375F'];
const EFFECTS: ListeningWaveEffect[] = ['ripple', 'dome', 'funnel', 'drum', 'ribbon'];
// The ribbon's strands, edge to edge across it.
const STRANDS = 5;
// The voice's level, kept for the last 6.4 s, one sample every 40 ms: a
// ring at radius r carries the level from r × duration ago.
const STEP = 0.04;
const HISTORY = 160;
// The dot every sprite is drawn from, white and soft-edged.
const DOT = 24;
// How the field is seen: the disc squashed to this much of its width,
// heights stood up at this much of theirs, the near side this much larger.
const SQUASH = 0.42;
const STAND = 0.9;
const NEAR = 0.22;

let dotImage: SkImage | null | undefined;
/** Made once, on first use: on the web Skia loads after the module. */
function dot(): SkImage | null {
  if (dotImage !== undefined) return dotImage;
  const surface = Skia.Surface.Make(DOT, DOT);
  if (!surface) return (dotImage = null);
  const paint = Skia.Paint();
  paint.setAntiAlias(true);
  paint.setShader(
    Skia.Shader.MakeRadialGradient(
      { x: DOT / 2, y: DOT / 2 },
      DOT / 2,
      [Skia.Color('#ffffffff'), Skia.Color('#ffffffff'), Skia.Color('#ffffff00')],
      [0, 0.66, 1],
      TileMode.Clamp,
    ),
  );
  surface.getCanvas().drawCircle(DOT / 2, DOT / 2, DOT / 2, paint);
  surface.flush();
  dotImage = surface.makeImageSnapshot();
  return dotImage;
}

/** The dots of the field: rings from the middle out, each as dense as the last. [x, y, r, angle] each, on the unit disc. */
function field(rings: number) {
  const pts: number[] = [];
  for (let i = 0; i < rings; i++) {
    const r = (i + 0.5) / rings;
    const n = Math.max(6, Math.round(Math.PI * 2 * (i + 0.5)));
    const turn = (i % 2) * (Math.PI / n);
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2 + turn;
      pts.push(Math.cos(a) * r, Math.sin(a) * r, r, a);
    }
  }
  return new Float32Array(pts);
}

/** The ribbon's dots: columns across the width, strands across the ribbon. [x, s, |x|, 0] each, x and s from -1 to 1. */
function strip(columns: number) {
  const pts: number[] = [];
  for (let i = 0; i < columns; i++) {
    const x = columns === 1 ? 0 : (i / (columns - 1)) * 2 - 1;
    for (let j = 0; j < STRANDS; j++) pts.push(x, (j / (STRANDS - 1)) * 2 - 1, Math.abs(x), 0);
  }
  return new Float32Array(pts);
}

/** Up to four colours as RGB, 0–1, the last repeated to fill four. */
function rgbOf(colors: string[]) {
  const list = (colors.length ? colors : DEFAULT_COLORS).slice(0, 4).map((c) => {
    const v = Skia.Color(c);
    return [v[0], v[1], v[2]];
  });
  if (list.length === 1) list.push(list[0]);
  const count = list.length;
  while (list.length < 4) list.push(list[list.length - 1]);
  return { flat: list.flat(), count };
}

/**
 * A field of dots seen from a little above, rippling with the microphone,
 * for "listening" states: the middle rises with the voice and every word
 * sends a ring out to the rim, in a gradient you choose.
 *
 * Everything on the UI thread is inline maths on shared values: no call to
 * a plain JS function from a worklet, which aborts a release build. Honours
 * the system's Reduce Motion setting by holding the field still.
 */
export function ListeningWave({
  level,
  effect = 'drum',
  colors = DEFAULT_COLORS,
  rings = 24,
  dotSize = 2,
  width: widthProp,
  height = 120,
  duration = 3600,
  paused = false,
  colorScheme,
  style,
}: ListeningWaveProps) {
  const system = useColorScheme();
  const light = (colorScheme ?? (system === 'light' ? 'light' : 'dark')) === 'light';
  const reduceMotion = useReducedMotion();
  const still = paused || reduceMotion;

  // Without a width, the parent's.
  const [measured, setMeasured] = useState(0);
  const width = widthProp ?? measured;
  const onLayout =
    widthProp === undefined ? (e: LayoutChangeEvent) => setMeasured(Math.round(e.nativeEvent.layout.width)) : undefined;

  // -1: no level given, the field makes up a gentle one of its own.
  const ownLevel = useSharedValue(typeof level === 'number' ? level : -1);
  useEffect(() => {
    ownLevel.value = typeof level === 'number' ? level : -1;
  }, [level, ownLevel]);
  const target = isSharedValue<number>(level) ? level : ownLevel;

  // The clock, the level eased towards the voice's, and its history.
  const time = useSharedValue(0);
  const smooth = useSharedValue(0);
  const since = useSharedValue(0);
  const head = useSharedValue(0);
  const history = useSharedValue<number[]>(new Array(HISTORY).fill(0));
  const clock = useFrameCallback((info) => {
    const dt = Math.min(0.05, (info.timeSincePreviousFrame ?? 16) / 1000);
    const t = time.value + dt;
    time.value = t;
    const given = target.value;
    const goal =
      given < 0
        ? 0.22 + 0.3 * (0.5 + 0.5 * Math.sin(t * 1.1)) * (0.5 + 0.5 * Math.sin(t * 0.45 + 1))
        : Math.min(1, Math.max(0, given));
    // Eased over about a fifth of a second: the field follows the voice's
    // swell, not every flicker of the meter.
    smooth.value += (goal - smooth.value) * (1 - Math.exp(-dt / 0.22));
    let acc = since.value + dt;
    while (acc >= STEP) {
      acc -= STEP;
      const at = (head.value + 1) % HISTORY;
      const v = smooth.value;
      head.value = at;
      history.modify((list) => {
        'worklet';
        list[at] = v;
        return list;
      });
    }
    since.value = acc;
  }, false);
  useEffect(() => {
    clock.setActive(!still);
    return () => clock.setActive(false);
  }, [still, clock]);

  const ringCount = Math.min(36, Math.max(8, Math.round(rings)));
  const fx = Math.max(0, EFFECTS.indexOf(effect));
  const size = Math.max(0.5, dotSize);
  // The ribbon: a column every 2.6 dots across the width.
  const columns = Math.min(160, Math.max(16, Math.round(width / Math.max(3, size * 2.6))));
  const pts = useMemo(() => (fx === 4 ? strip(columns) : field(ringCount)), [fx, columns, ringCount]);
  const count = pts.length / 4;
  const key = colors.join(',');
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const rgb = useMemo(() => rgbOf(colors), [key]);
  const travel = Math.min(6, Math.max(1.5, duration / 1000));

  // The field's place in the canvas: as wide as it allows, its depth and
  // its heights from the height, its middle a little above centre.
  const rx = width * 0.47;
  const unit = height / 1.25;
  const cx = width / 2;
  const cy = height * 0.47;

  const frame = useDerivedValue(() => {
    const xf = new Float32Array(count * 4);
    const tone = new Float32Array(count * 4);
    const t = time.value;
    const now = smooth.value;
    const past = history.value;
    const h0 = head.value;
    const c = rgb.flat;
    const stops = rgb.count - 1;
    // One slow beat, in radians a second.
    const beat = (Math.PI * 2) / travel;
    for (let i = 0; i < count; i++) {
      const x = pts[i * 4];
      const y = pts[i * 4 + 1];
      const r = pts[i * 4 + 2];
      if (fx === 4) {
        // Ribbon: each column carries the level from when it left the
        // middle; the ribbon opens with it, tapering to the ends, and turns
        // about its length, the turn running outward. Its near edge is
        // larger and brighter, and at a turn's node it is seen edge on.
        const back = (r * travel * 0.5) / STEP;
        const b0 = Math.floor(back);
        const f = back - b0;
        const ia = (((h0 - b0) % HISTORY) + HISTORY) % HISTORY;
        const ib = (ia - 1 + HISTORY) % HISTORY;
        const carried = Math.max(past[ia] * (1 - f) + past[ib] * f, now * Math.exp(-(r * r) / 0.04));
        const taper = Math.pow(Math.cos(r * Math.PI * 0.5), 1.4);
        const open = (0.12 + 0.88 * carried) * taper;
        const turn = Math.PI * 2 * (1.1 * r - t / travel);
        const tilt = Math.cos(turn);
        const depth = y * Math.sin(turn);
        const reach = Math.max(0, height / 2 - size * 1.5);
        const px = cx + x * width * 0.48;
        const py = height / 2 + y * tilt * open * reach;
        const s = (size * (1 + 0.3 * depth)) / DOT;
        xf[i * 4] = s;
        xf[i * 4 + 1] = 0;
        xf[i * 4 + 2] = px - (s * DOT) / 2;
        xf[i * 4 + 3] = py - (s * DOT) / 2;
        const g = r * stops;
        const k = Math.min(stops - 1, Math.floor(g));
        const m = Math.min(1, g - k);
        let red = c[k * 3] * (1 - m) + c[k * 3 + 3] * m;
        let green = c[k * 3 + 1] * (1 - m) + c[k * 3 + 4] * m;
        let blue = c[k * 3 + 2] * (1 - m) + c[k * 3 + 5] * m;
        const lift = Math.min(1, open * Math.abs(tilt) * 1.6);
        if (!light) {
          red += (1 - red) * lift * 0.4;
          green += (1 - green) * lift * 0.4;
          blue += (1 - blue) * lift * 0.4;
        }
        const end = r < 0.8 ? 1 : Math.max(0, 1 - (r - 0.8) / 0.2);
        tone[i * 4] = red;
        tone[i * 4 + 1] = green;
        tone[i * 4 + 2] = blue;
        tone[i * 4 + 3] = Math.min(1, (0.4 + 0.35 * (0.5 + 0.5 * depth) + 0.25 * lift) * end * (light ? 1.4 : 1));
        continue;
      }
      let z = 0;
      if (fx === 0) {
        // Ripple: the level each ring carries, from when it left the middle.
        const back = (r * travel) / STEP;
        const b0 = Math.floor(back);
        const f = back - b0;
        const ia = (((h0 - b0) % HISTORY) + HISTORY) % HISTORY;
        const ib = (ia - 1 + HISTORY) % HISTORY;
        const carried = past[ia] * (1 - f) + past[ib] * f;
        const ripple = carried * Math.cos(Math.PI * 2 * 2 * (r - t / travel)) * (1 - 0.6 * r * r);
        const bump = now * Math.exp(-(r * r) / 0.09);
        const swell = 0.04 * Math.cos(Math.PI * 2 * 1.2 * r - t * beat * 0.5);
        z = 0.3 * ripple + 0.48 * bump + swell;
      } else if (fx === 1) {
        // Dome: a hill breathing with the voice, its top giving at the loudest.
        const breathe = 0.5 + 0.5 * Math.sin(t * beat);
        const hill = (0.22 + 0.55 * now) * Math.exp(-(r * r) / 0.3) * (0.88 + 0.12 * breathe);
        const give = 0.2 * now * now * Math.exp(-(r * r) / 0.02);
        const roll = 0.03 * Math.cos(Math.PI * 2 * 1.5 * r - t * beat * 0.7) * (1 - r);
        z = hill - give + roll;
      } else if (fx === 2) {
        // Funnel: the middle sinking with the voice, a lip round it rocking.
        const sink = (0.12 + 0.48 * now) * Math.exp(-(r * r) / 0.07);
        const lip = (0.05 + 0.12 * now) * Math.exp(-((r - 0.42) * (r - 0.42)) / 0.012) * Math.cos(t * beat);
        z = -sink + lip + 0.02 * Math.cos(Math.PI * 2 * 2 * r - t * beat);
      } else {
        // Drum: two modes of a drumhead, pinned at the rim, in lobes round it.
        const a = pts[i * 4 + 3];
        const strength = 0.3 + 0.7 * now;
        const m1 = Math.sin(Math.PI * 2 * r) * Math.cos(3 * a + t * beat * 0.25) * Math.cos(t * beat);
        const m2 = Math.sin(Math.PI * 3 * r) * Math.cos(2 * a - t * beat * 0.18) * Math.sin(t * beat * 1.37);
        z = strength * (0.2 * m1 + 0.14 * m2) * (1 - 0.5 * r) + 0.06 * now * Math.exp(-(r * r) / 0.05);
      }

      const near = 1 / (1 - NEAR * y);
      const px = cx + x * rx * near;
      const py = cy + (y * SQUASH - z * STAND) * unit * near;
      const s = (size * near) / DOT;
      xf[i * 4] = s;
      xf[i * 4 + 1] = 0;
      xf[i * 4 + 2] = px - (s * DOT) / 2;
      xf[i * 4 + 3] = py - (s * DOT) / 2;

      // The gradient from the middle out.
      const g = r * stops;
      const k = Math.min(stops - 1, Math.floor(g));
      const m = Math.min(1, g - k);
      let red = c[k * 3] * (1 - m) + c[k * 3 + 3] * m;
      let green = c[k * 3 + 1] * (1 - m) + c[k * 3 + 4] * m;
      let blue = c[k * 3 + 2] * (1 - m) + c[k * 3 + 5] * m;
      // Crests catch the light (the funnel's floor, in the funnel); the rim
      // and the far side fade.
      const lift = Math.min(1, Math.max(0, (fx === 2 ? -z : z) * 1.8));
      const rim = r < 0.7 ? 1 : Math.max(0, 1 - (r - 0.7) / 0.3);
      const depth = 0.5 + 0.5 * (y + 1) * 0.5;
      if (!light) {
        red += (1 - red) * lift * 0.45;
        green += (1 - green) * lift * 0.45;
        blue += (1 - blue) * lift * 0.45;
      }
      tone[i * 4] = red;
      tone[i * 4 + 1] = green;
      tone[i * 4 + 2] = blue;
      tone[i * 4 + 3] = Math.min(1, (0.6 + 0.4 * lift) * rim * rim * depth * (light ? 1.5 : 1.15));
    }
    return { xf, tone };
  }, [pts, count, fx, rgb, travel, rx, unit, cx, cy, size, light, width, height]);

  const transforms = useRSXformBuffer(count, (val, i) => {
    'worklet';
    const f = frame.value.xf;
    const j = i * 4;
    val.set(f[j], f[j + 1], f[j + 2], f[j + 3]);
  });
  const tones = useColorBuffer(count, (val, i) => {
    'worklet';
    const f = frame.value.tone;
    const j = i * 4;
    val[0] = f[j];
    val[1] = f[j + 1];
    val[2] = f[j + 2];
    val[3] = f[j + 3];
  });
  const sprites = useMemo(() => new Array(count).fill(0).map(() => Skia.XYWHRect(0, 0, DOT, DOT)), [count]);
  const image = width > 0 ? dot() : null;

  return (
    <View
      style={[{ height, width: widthProp, alignSelf: widthProp === undefined ? 'stretch' : undefined }, style]}
      onLayout={onLayout}
      accessible
      accessibilityRole="image"
      accessibilityLabel="Listening"
    >
      {image ? (
        <Canvas style={{ width, height }}>
          <Atlas
            image={image}
            sprites={sprites}
            transforms={transforms}
            colors={tones}
            colorBlendMode="modulate"
            blendMode={light ? 'srcOver' : 'plus'}
            sampling={{ filter: FilterMode.Linear, mipmap: MipmapMode.Linear }}
          />
        </Canvas>
      ) : null}
    </View>
  );
}
