import { useEffect, useMemo, useState } from 'react';
import { Platform, Pressable, View, useColorScheme, type StyleProp, type ViewStyle } from 'react-native';
import {
  BlurMask,
  Canvas,
  Circle,
  Group,
  LinearGradient,
  Path,
  RadialGradient,
  Skia,
  SweepGradient,
  Text,
  matchFont,
  TileMode,
  rect,
  type SkFont,
  type SkTypeface,
} from '@shopify/react-native-skia';
import {
  Easing,
  cancelAnimation,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

export type ShimmerFontWeight =
  | 'normal'
  | 'bold'
  | '100'
  | '200'
  | '300'
  | '400'
  | '500'
  | '600'
  | '700'
  | '800'
  | '900';

/**
 * How it moves. bloom: the light gathers into a point, then blooms out as
 * a soft halo, and a wave runs through the letters. comet: a bright head
 * running round a ring, its trail sharp in front and melting behind; the
 * text's light has the same shape. dots: three points of the gradient
 * circling, drawn together until they melt into one bright point, then
 * let go; a light crosses the text as they part. sweep: a band of light
 * across the text, nothing else.
 */
export type ShimmerVariant = 'bloom' | 'comet' | 'dots' | 'sweep';

export type ShimmerTextProps = {
  /** The text to draw. One line. */
  text: string;
  /** How it moves. Default 'dots'. */
  variant?: ShimmerVariant;
  /**
   * When the work began (Date.now() then): the row shows the time since,
   * ticking every second, its digits rolling up. Leave out for no time.
   */
  startedAt?: number;
  /** How the time reads. Default 19s, 7m 19s, 1h 4m. */
  formatElapsed?: (seconds: number) => string;
  /** Makes the row a button, with a chevron after it: open the reasoning. */
  onPress?: () => void;
  /**
   * The colours of the dots, the bloom and the comet, 1–3. Default: the
   * light on the text, white in dark and '#1C1C1E' in light. For a gradient,
   * ListeningWave's own is ['#5AC8FA', '#AF52DE', '#FF375F'].
   */
  colors?: string[];
  /**
   * A Skia font. Without one, `typeface` at `fontSize`, else the system
   * font. On web give one or the other: Skia cannot match system fonts there.
   */
  font?: SkFont;
  /** A Skia typeface (your app's font, from Skia's `useTypeface`), sized by `fontSize`. */
  typeface?: SkTypeface;
  /** Used only when `font` is not given. Default 17. */
  fontSize?: number;
  /** Used only when `font` is not given. Default: Helvetica on iOS, sans-serif elsewhere. */
  fontFamily?: string;
  /** Used only when `font` is not given. Default '600'. */
  fontWeight?: ShimmerFontWeight;
  /** Colour of the text and the time at rest. Default '#8E8E93' in light and dark. */
  baseColor?: string;
  /** Colour of the light on the text. Default '#FFFFFF' in dark, '#1C1C1E' in light. */
  highlightColor?: string;
  /**
   * Light or dark: which default colours to use. Default: the system's
   * appearance, from useColorScheme. Colours you pass win in both.
   */
  colorScheme?: 'light' | 'dark';
  /** Milliseconds for one round. Default 2200 bloom, 1800 comet, 2400 dots, 1600 sweep. */
  duration?: number;
  /** sweep only: width of the light as a fraction of the text's width, 0–1. Default 0.35. */
  bandWidth?: number;
  /**
   * A light from below: a soft hill of light at the foot of the screen,
   * its crest a bright edge banded in the colours that sways from side to
   * side and breathes, with tall soft columns of colour rising behind the
   * row while it thinks.
   * `true` takes the glyph's colours when `colors` is given, else a cool
   * to warm set of its own; or pass the light its own colours. Drawn round
   * the row, it takes no room. Default false.
   */
  glow?: boolean | string[];
  /** Stop moving and show it at rest. The time still counts. */
  paused?: boolean;
  style?: StyleProp<ViewStyle>;
  /** Defaults to the text, and the time if shown. */
  accessibilityLabel?: string;
};

const DEFAULT_FAMILY = Platform.select({ ios: 'Helvetica', default: 'sans-serif' });
const ROUND: Record<ShimmerVariant, number> = { bloom: 2200, comet: 1800, dots: 3200, sweep: 1600 };

// On dark, a white light over grey; on light, a dark one.
const COLORS = {
  dark: { base: '#8E8E93', highlight: '#FFFFFF' },
  light: { base: '#8E8E93', highlight: '#1C1C1E' },
};

function formatTime(s: number) {
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ${s % 60}s`;
  return `${Math.floor(m / 60)}h ${m % 60}m`;
}

/** Whole seconds since `startedAt`, changing state only when the second does. */
function useSeconds(startedAt: number | undefined) {
  const read = () => (startedAt === undefined ? undefined : Math.max(0, Math.floor((Date.now() - startedAt) / 1000)));
  const [seconds, setSeconds] = useState(read);
  useEffect(() => {
    setSeconds(read());
    if (startedAt === undefined) return;
    const id = setInterval(() => setSeconds(read()), 250);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [startedAt]);
  return seconds;
}

/** A colour with its alpha scaled, the colour itself kept: nothing greys on the way to transparent. */
function fade(c: Float32Array, a: number) {
  return Float32Array.of(c[0], c[1], c[2], c[3] * a);
}

/**
 * A "Thinking" row for an AI app: a glyph that moves, the text with its own
 * light, the time since the work began and a chevron to open the reasoning.
 * Or, as `sweep`, the text alone with a band of light across it.
 *
 * Everything that runs on the UI thread is inline maths on shared values:
 * no call to a plain JS function from a worklet, which aborts a release build.
 * Honours the system's Reduce Motion setting by holding everything at rest,
 * and its appearance: the default colours follow light and dark mode.
 */
export function ShimmerText({
  text,
  variant = 'dots',
  startedAt,
  formatElapsed = formatTime,
  onPress,
  colors,
  font: fontProp,
  typeface,
  fontSize = 17,
  fontFamily = DEFAULT_FAMILY,
  fontWeight = '600',
  baseColor: baseProp,
  highlightColor: highlightProp,
  duration: durationProp,
  bandWidth = 0.35,
  glow = false,
  paused = false,
  colorScheme,
  style,
  accessibilityLabel,
}: ShimmerTextProps) {
  const system = useColorScheme();
  const dark = (colorScheme ?? (system === 'light' ? 'light' : 'dark')) === 'dark';
  const palette = COLORS[dark ? 'dark' : 'light'];
  const baseColor = baseProp ?? palette.base;
  const highlightColor = highlightProp ?? palette.highlight;
  const duration = durationProp ?? ROUND[variant] ?? 1600;
  const glyph = variant !== 'sweep';

  // Order: the font given, the typeface given, the system's font.
  const font = useMemo(
    () =>
      fontProp ??
      (typeface ? Skia.Font(typeface, fontSize) : matchFont({ fontFamily, fontSize, fontWeight })),
    [fontProp, typeface, fontFamily, fontSize, fontWeight],
  );

  const seconds = useSeconds(startedAt);
  const timeText = seconds === undefined ? undefined : formatElapsed(seconds);

  // The time as it was and as it is: the digits that changed roll up.
  const [time, setTime] = useState({ from: timeText ?? '', to: timeText ?? '' });
  useEffect(() => {
    setTime((t) => (t.to === (timeText ?? '') ? t : { from: t.to, to: timeText ?? '' }));
  }, [timeText]);

  // The glyph's colours: those given, else the light on the text.
  const glyphColors = colors?.length ? colors : [highlightColor];
  const colorKey = glyphColors.join(',');
  const tones = useMemo(() => {
    const list = glyphColors.slice(0, 3).map((c) => Skia.Color(c));
    while (list.length < 3) list.push(list[list.length - 1]);
    return list;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [colorKey]);
  // The brightest point of a glyph: white on dark. On light a white centre
  // reads as a hole, so the point keeps its own colour.
  const spark = useMemo(() => (dark ? Skia.Color('#FFFFFF') : tones[2]), [dark, tones]);
  // The light from below: its own colours, else the glyph's when given,
  // else a cool to warm set.
  const glowColors = Array.isArray(glow) && glow.length ? glow : colors?.length ? colors : GLOW_COLORS;
  const glowKey = glowColors.join(',');
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const glowTones = useMemo(() => glowColors.map((c) => Skia.Color(c)), [glowKey]);

  const layout = useMemo(() => {
    const s = font.getSize() / 17;
    const metrics = font.getMetrics();
    const widthOf = (str: string) => font.getGlyphWidths(font.getGlyphIDs(str)).reduce((a, b) => a + b, 0);
    // The wider of the advance (where the next glyph would start) and the ink
    // (bounds.x + width: an ellipsis or italic can reach past the advance).
    const bounds = font.measureText(text);
    const labelW = Math.ceil(Math.max(widthOf(text), bounds.x + bounds.width)) + 1;
    const textH = Math.ceil(metrics.descent - metrics.ascent);
    const g = glyph ? Math.round(18 * s) : 0;
    const gap = 10 * s;
    const height = Math.max(textH, g);
    const top = (height - textH) / 2;
    // ascent is negative in Skia: the baseline sits that far below the top.
    const baseline = top - metrics.ascent;
    const labelX = glyph ? g + gap : 0;
    // Every digit gets the widest digit's room, so the row does not jiggle.
    const slot = Math.max(...'0123456789'.split('').map(widthOf));
    const cells: { ch: string; x: number; w: number; digit: boolean }[] = [];
    let x = labelX + labelW + gap;
    for (const ch of time.to) {
      const digit = ch >= '0' && ch <= '9';
      const w = digit ? slot : widthOf(ch);
      cells.push({ ch, x: digit ? x + (slot - widthOf(ch)) / 2 : x, w, digit });
      x += w;
    }
    const timeEnd = cells.length ? x : labelX + labelW;
    const chevX = timeEnd + gap - 2 * s;
    const width = Math.ceil(onPress ? chevX + 8 * s + 1 : timeEnd);
    const letters: { ch: string; x: number }[] = [];
    let lx = labelX;
    for (const ch of Array.from(text)) {
      letters.push({ ch, x: lx });
      lx += widthOf(ch);
    }
    // Room round the row for the glyph's glow and the bloom's halo.
    const pad = variant === 'bloom' ? Math.ceil(12 * s) : glyph ? Math.ceil(6 * s) : 0;
    const chevTop = (height - 13 * s) / 2;
    const chevron = Skia.Path.MakeFromSVGString(
      `M${chevX + 1.5 * s} ${chevTop + 1.5 * s} L${chevX + 6.5 * s} ${chevTop + 6.5 * s} L${chevX + 1.5 * s} ${chevTop + 11.5 * s}`,
    );
    return { s, g, labelX, labelW, height, top, textH, baseline, cells, width, letters, pad, chevron };
  }, [font, text, time.to, glyph, onPress, variant]);

  const reduceMotion = useReducedMotion();
  const still = paused || reduceMotion;
  const progress = useSharedValue(0);

  useEffect(() => {
    if (still) {
      cancelAnimation(progress);
      // At rest the bloom shows its halo going out, the others their start.
      progress.value = variant === 'bloom' ? 0.6 : 0;
      return;
    }
    const easing =
      variant === 'sweep'
        ? Easing.inOut(Easing.quad)
        : variant === 'comet'
          ? Easing.bezier(0.7, 0, 0.25, 1)
          : Easing.linear;
    progress.value = 0;
    progress.value = withRepeat(withTiming(1, { duration, easing }), -1, false);
    return () => cancelAnimation(progress);
  }, [still, duration, variant, progress]);

  // The light from below: it comes up once, in 1.4 s, then sways on a
  // 16 s clock that every light's motion divides into whole turns, so the
  // loop has no seam.
  const lit = Boolean(glow);
  const rise = useSharedValue(0);
  const sway = useSharedValue(0);
  useEffect(() => {
    if (!lit || still) {
      cancelAnimation(rise);
      cancelAnimation(sway);
      rise.value = 1;
      sway.value = 0.1;
      return;
    }
    rise.value = withTiming(1, { duration: 1400, easing: Easing.out(Easing.cubic) });
    sway.value = 0;
    sway.value = withRepeat(withTiming(1, { duration: 16000, easing: Easing.linear }), -1, false);
    return () => {
      cancelAnimation(rise);
      cancelAnimation(sway);
    };
  }, [lit, still, rise, sway]);

  const roll = useSharedValue(1);
  useEffect(() => {
    if (time.from === time.to || time.from.length !== time.to.length || reduceMotion) {
      roll.value = 1;
      return;
    }
    roll.value = 0;
    roll.value = withTiming(1, { duration: 450, easing: Easing.bezier(0.3, 1.3, 0.5, 1) });
  }, [time, roll, reduceMotion]);

  const { s, g, labelX, labelW, height, top, textH, baseline, cells, width, letters, pad, chevron } = layout;
  const band = Math.max(0.05, Math.min(1, bandWidth)) * labelW;

  // sweep: the band travels from fully off the left edge to fully off the right.
  // Plain object literals, not Skia's vec(): nothing but inline maths in a worklet.
  const sweepStart = useDerivedValue(() => {
    const centre = -band + progress.value * (labelW + band * 2);
    return { x: labelX + centre - band, y: 0 };
  }, [band, labelW, labelX]);
  const sweepEnd = useDerivedValue(() => {
    const centre = -band + progress.value * (labelW + band * 2);
    return { x: labelX + centre + band, y: 0 };
  }, [band, labelW, labelX]);
  // comet: a light three times the text's width slides across it, a sharp
  // front and a long soft tail, on the glyph's own easing.
  const leadStart = useDerivedValue(
    () => ({ x: labelX - 2 * labelW + progress.value * 2 * labelW, y: 0 }),
    [labelX, labelW],
  );
  const leadEnd = useDerivedValue(() => ({ x: labelX + labelW + progress.value * 2 * labelW, y: 0 }), [labelX, labelW]);
  // dots: the same light, crossing softly as the points part.
  const partStart = useDerivedValue(() => {
    const u = Math.min(1, Math.max(0, (progress.value - 0.48) / 0.48));
    const e = u * u * (3 - 2 * u);
    return { x: labelX - 2 * labelW + e * 2 * labelW, y: 0 };
  }, [labelX, labelW]);
  const partEnd = useDerivedValue(() => {
    const u = Math.min(1, Math.max(0, (progress.value - 0.48) / 0.48));
    const e = u * u * (3 - 2 * u);
    return { x: labelX + labelW + e * 2 * labelW, y: 0 };
  }, [labelX, labelW]);

  const rolling = time.from.length === time.to.length && time.from !== time.to;
  const label = accessibilityLabel ?? (timeText ? `${text}, ${timeText}` : text);
  const cx = g / 2;
  const cy = height / 2;
  const wave = variant === 'bloom' && !still;

  const canvas = (
    <Canvas
      pointerEvents="none"
      // One flat object: Skia's web Canvas cannot take a style array.
      style={{ position: 'absolute', left: -pad, top: -pad, width: width + pad * 2, height: height + pad * 2 }}
    >
      <Group transform={[{ translateX: pad }, { translateY: pad }]}>
        {variant === 'comet' ? <Comet cx={cx} cy={cy} size={g} tones={tones} spark={spark} progress={progress} /> : null}
        {variant === 'bloom' ? <Bloom cx={cx} cy={cy} size={g} tones={tones} spark={spark} t={progress} /> : null}
        {variant === 'dots' ? <Dots cx={cx} cy={cy} size={g} tones={tones} spark={spark} t={progress} /> : null}

        {wave ? (
          letters.map((l, i) => (
            <WaveLetter
              key={`${i}${l.ch}`}
              ch={l.ch}
              x={l.x}
              y={baseline}
              font={font}
              base={baseColor}
              hi={highlightColor}
              t={progress}
              delay={0.4318 + i * 0.025}
              lift={2.5 * s}
            />
          ))
        ) : (
          <Text x={labelX} y={baseline} text={text} font={font} color={baseColor}>
            {still || variant === 'bloom' ? null : variant === 'comet' || variant === 'dots' ? (
              <LinearGradient
                start={variant === 'comet' ? leadStart : partStart}
                end={variant === 'comet' ? leadEnd : partEnd}
                colors={[baseColor, baseColor, highlightColor, baseColor, baseColor]}
                positions={[0, 0.28, 0.61, 0.635, 1]}
              />
            ) : (
              <LinearGradient
                start={sweepStart}
                end={sweepEnd}
                colors={[baseColor, highlightColor, baseColor]}
                positions={[0, 0.5, 1]}
              />
            )}
          </Text>
        )}

        {cells.map((c, i) =>
          rolling && c.digit && time.from[i] !== c.ch ? (
            <RollDigit
              key={`r${i}${c.ch}`}
              from={time.from[i]}
              to={c.ch}
              x={c.x}
              cellX={c.x - 1}
              w={c.w + 2}
              top={top}
              h={textH}
              y={baseline}
              font={font}
              color={baseColor}
              roll={roll}
            />
          ) : (
            <Text key={`t${i}${c.ch}`} x={c.x} y={baseline} text={c.ch} font={font} color={baseColor} />
          ),
        )}

        {onPress && chevron ? (
          <Path path={chevron} style="stroke" strokeWidth={1.6 * s} strokeCap="round" strokeJoin="round" color={baseColor} />
        ) : null}
      </Group>
    </Canvas>
  );

  // The light from below, the way a voice assistant's comes up from the
  // foot of the screen: a soft hill of light standing on a floor eighteen
  // rows under the row, its crest a bright edge banded in the colours that
  // sways from side to side and breathes, and tall soft columns of colour
  // rising above it. Everything fades to nothing inside its canvas, so no
  // edge shows; the screen's own edge cuts the floor where it falls.
  const reachX = Math.round(Math.max(width, height * 8));
  const glowW = width + reachX * 2;
  const glowTop = -height;
  const glowH = height * 33;
  const floor = height * 18 - glowTop;
  const glowOpacity = useDerivedValue(() => rise.value);
  const light = lit ? (
    <Canvas
      pointerEvents="none"
      style={{ position: 'absolute', left: -reachX, top: glowTop, width: glowW, height: glowH }}
    >
      <Group opacity={glowOpacity}>
        {LIGHTS.map((l, i) => {
          const c = glowTones[i % glowTones.length];
          return (
            <GlowLight
              key={i}
              sway={sway}
              rise={rise}
              x={glowW / 2}
              floor={floor}
              reach={glowW * l.reach}
              rx={glowW * l.rx}
              ry={height * l.ry}
              pace={l.pace}
              phase={l.phase}
              colors={[fade(c, dark ? 0.34 : 0.3), fade(c, 0.12), fade(c, 0)]}
              dark={dark}
            />
          );
        })}
        <GlowHill sway={sway} rise={rise} width={glowW} floor={floor} row={height} tones={glowTones} spark={spark} dark={dark} />
      </Group>
    </Canvas>
  ) : null;

  const box = { width, height };
  return onPress ? (
    <Pressable style={[box, style]} onPress={onPress} accessibilityRole="button" accessibilityLabel={label} hitSlop={8}>
      {light}
      {canvas}
    </Pressable>
  ) : (
    <View style={[box, style]} accessible accessibilityRole="text" accessibilityLabel={label}>
      {light}
      {canvas}
    </View>
  );
}

/** The light from below when no colours are given: cyan, indigo, pink and yellow. */
const GLOW_COLORS = ['#64D2FF', '#5E5CE6', '#FF375F', '#FFD60A'];

/**
 * The four columns of the light from below, rising above the hill. `pace` is whole turns on the
 * 16 s clock, so each comes back where it began; `reach` and `rx` are
 * fractions of the canvas's width and never add up to more than half of
 * it, so no light ever touches a side; `ry` is in rows.
 */
const LIGHTS = [
  { pace: 2, phase: 0, reach: 0.24, rx: 0.17, ry: 11 },
  { pace: 3, phase: 2.1, reach: 0.28, rx: 0.15, ry: 13 },
  { pace: 2, phase: 4.2, reach: 0.22, rx: 0.18, ry: 9.5 },
  { pace: 4, phase: 1, reach: 0.2, rx: 0.14, ry: 12 },
];

/** One column of the light from below: an upright ellipse standing on the floor, swaying and breathing. */
function GlowLight({
  sway,
  rise,
  x,
  floor,
  reach,
  rx,
  ry,
  pace,
  phase,
  colors,
  dark,
}: {
  sway: SharedValue<number>;
  rise: SharedValue<number>;
  x: number;
  floor: number;
  reach: number;
  rx: number;
  ry: number;
  pace: number;
  phase: number;
  colors: Float32Array[];
  dark: boolean;
}) {
  const transform = useDerivedValue(() => {
    const a = 2 * Math.PI * sway.value;
    const tall = ry * (0.72 + 0.28 * Math.sin((pace + 1) * a + phase * 1.7)) * (0.35 + 0.65 * rise.value);
    return [
      { translateX: x + reach * Math.sin(pace * a + phase) },
      { translateY: floor + (1 - rise.value) * ry * 0.8 },
      { scaleY: tall / rx },
    ];
  }, [x, floor, reach, rx, ry, pace, phase]);
  return (
    <Group transform={transform}>
      {/* On dark the colours add up as light does; on light they lie over the page. */}
      <Circle cx={0} cy={0} r={rx} blendMode={dark ? 'screen' : 'srcOver'}>
        <RadialGradient c={{ x: 0, y: 0 }} r={rx} colors={colors} positions={[0, 0.45, 1]} />
      </Circle>
    </Group>
  );
}

/**
 * The hill of the light from below: a bell-shaped crest on the floor, its
 * middle swaying a tenth of the canvas each way every 4 s and its height
 * breathing, drawn as four thin blurred bands of the colours, one under the
 * other, each fading out toward the sides, and a white line on top on dark;
 * under the crest, a soft fill of the colours fading downward and outward.
 */
function GlowHill({
  sway,
  rise,
  width: w,
  floor,
  row,
  tones,
  spark,
  dark,
}: {
  sway: SharedValue<number>;
  rise: SharedValue<number>;
  width: number;
  floor: number;
  row: number;
  tones: Float32Array[];
  spark: Float32Array;
  dark: boolean;
}) {
  const sigma = w * 0.15;
  // Derived values of their own, not Skia's usePathValue: Reanimated
  // reruns a derived value when a shared value it reads changes, and does
  // not see the ones read inside usePathValue's callback, so the crest
  // stood still.
  const crest = useDerivedValue(() => {
    const b = Skia.PathBuilder.Make();
    const a = 2 * Math.PI * sway.value;
    const cx = w / 2 + w * 0.1 * Math.sin(4 * a);
    const peak = row * 4 * (0.82 + 0.18 * Math.sin(7 * a + 1)) * rise.value;
    for (let i = 0; i <= 64; i++) {
      const x = (w * i) / 64;
      const u = (x - cx) / sigma;
      const y = floor - peak * Math.exp(-u * u);
      if (i === 0) b.moveTo(x, y);
      else b.lineTo(x, y);
    }
    return b.build();
  }, [w, floor, row, sigma]);
  const body = useDerivedValue(() => {
    const b = Skia.PathBuilder.Make();
    const a = 2 * Math.PI * sway.value;
    const cx = w / 2 + w * 0.1 * Math.sin(4 * a);
    const peak = row * 4 * (0.82 + 0.18 * Math.sin(7 * a + 1)) * rise.value;
    for (let i = 0; i <= 64; i++) {
      const x = (w * i) / 64;
      const u = (x - cx) / sigma;
      const y = floor - peak * Math.exp(-u * u);
      if (i === 0) b.moveTo(x, y);
      else b.lineTo(x, y);
    }
    b.lineTo(w, floor + row * 5);
    b.lineTo(0, floor + row * 5);
    b.close();
    return b.build();
  }, [w, floor, row, sigma]);
  const left = useDerivedValue(() => ({ x: w / 2 + w * 0.1 * Math.sin(8 * Math.PI * sway.value) - sigma * 1.7, y: 0 }));
  const right = useDerivedValue(() => ({ x: w / 2 + w * 0.1 * Math.sin(8 * Math.PI * sway.value) + sigma * 1.7, y: 0 }));
  const middle = useDerivedValue(() => ({ x: w / 2 + w * 0.1 * Math.sin(8 * Math.PI * sway.value), y: floor }));
  const n = tones.length;
  // Top to bottom: the third colour, the first, the fourth, the second.
  const bands = [tones[2 % n], tones[0], tones[3 % n], tones[1 % n]];
  const mid = tones[1 % n];
  return (
    <Group>
      <Path path={body} blendMode={dark ? 'screen' : 'srcOver'}>
        <RadialGradient c={middle} r={sigma * 2} colors={[fade(mid, dark ? 0.34 : 0.28), fade(mid, 0.12), fade(mid, 0)]} positions={[0, 0.5, 1]} />
      </Path>
      {bands.map((c, k) => (
        <Path
          key={k}
          path={crest}
          style="stroke"
          strokeWidth={row * 0.18}
          transform={[{ translateY: row * 0.2 * k }]}
          blendMode={dark ? 'screen' : 'srcOver'}
        >
          <LinearGradient start={left} end={right} colors={[fade(c, 0), fade(c, dark ? 0.95 : 0.75), fade(c, 0)]} />
          <BlurMask blur={row * 0.11} style="normal" />
        </Path>
      ))}
      {dark ? (
        <Path path={crest} style="stroke" strokeWidth={row * 0.05}>
          <LinearGradient start={left} end={right} colors={[fade(spark, 0), fade(spark, 0.45), fade(spark, 0)]} />
        </Path>
      ) : null}
    </Group>
  );
}

type GlyphProps = { cx: number; cy: number; size: number; tones: Float32Array[]; spark: Float32Array };

/** A: a bright head running round a ring, the trail sharp in front and melting behind. */
function Comet({ cx, cy, size, tones, spark, progress }: GlyphProps & { progress: SharedValue<number> }) {
  const [c1, c2, c3] = tones;
  const r = size * 0.41;
  // The ring turns a lap per round; its zero, Skia's three o'clock, starts at the top.
  const transform = useDerivedValue(() => [{ rotate: progress.value * Math.PI * 2 - Math.PI / 2 }]);
  const centre = { x: cx, y: cy };
  const head = { x: cx + r, y: cy };
  return (
    <Group transform={transform} origin={centre}>
      <Circle cx={cx} cy={cy} r={r} style="stroke" strokeWidth={size * 0.16}>
        <SweepGradient
          c={centre}
          colors={[fade(c1, 0), fade(c1, 0), fade(c1, 0.5), c2, c3, fade(c3, 0)]}
          positions={[0, 120 / 360, 220 / 360, 310 / 360, 356 / 360, 1]}
        />
      </Circle>
      <Circle cx={head.x} cy={head.y} r={size * 0.2} color={fade(c3, 0.7)}>
        <BlurMask blur={size * 0.18} style="normal" />
      </Circle>
      <Circle cx={head.x} cy={head.y} r={size * 0.122}>
        <RadialGradient c={head} r={size * 0.122} colors={[spark, spark, c3]} positions={[0, 0.35, 1]} />
      </Circle>
    </Group>
  );
}

/** B: the light gathers into a bright point, then blooms out as a soft halo. */
function Bloom({ cx, cy, size, tones, spark, t }: GlyphProps & { t: SharedValue<number> }) {
  const [c1, c2, c3] = tones;
  const centre = { x: cx, y: cy };
  const halo = size * 0.89;
  const core = size * 0.222;
  // The core: drawn in (0–36%), springs past its size as it lets go (to
  // 46%), settles by 70%. A white flash at the tightest.
  const coreScale = useDerivedValue(() => {
    const p = t.value;
    if (p < 0.36) {
      const u = p / 0.36;
      return [{ scale: 1 - 0.55 * u * u * (3 - 2 * u) }];
    }
    if (p < 0.46) {
      const u = (p - 0.36) / 0.1;
      return [{ scale: 0.45 + 0.7 * (1 - (1 - u) * (1 - u) * (1 - u)) }];
    }
    if (p < 0.7) {
      const u = (p - 0.46) / 0.24;
      return [{ scale: 1.15 - 0.15 * u * u * (3 - 2 * u) }];
    }
    return [{ scale: 1 }];
  });
  const flash = useDerivedValue(() => {
    const p = t.value;
    if (p < 0.36) {
      const u = p / 0.36;
      return 0.55 * u * u * u;
    }
    if (p < 0.46) return 0.55 * (1 - (p - 0.36) / 0.1);
    return 0;
  });
  // The halo: nothing until 38%, a quick swell to 44%, then out and away.
  const haloScale = useDerivedValue(() => {
    const p = t.value;
    if (p < 0.38) return [{ scale: 0.25 }];
    if (p < 0.44) {
      const u = (p - 0.38) / 0.06;
      return [{ scale: 0.25 + 0.15 * (1 - (1 - u) * (1 - u)) }];
    }
    const u = (p - 0.44) / 0.56;
    return [{ scale: 0.4 + 0.8 * (1 - (1 - u) * (1 - u) * (1 - u)) }];
  });
  const haloOpacity = useDerivedValue(() => {
    const p = t.value;
    if (p < 0.38) return 0;
    if (p < 0.44) {
      const u = (p - 0.38) / 0.06;
      return 0.95 * (1 - (1 - u) * (1 - u));
    }
    const u = (p - 0.44) / 0.56;
    return 0.95 * (1 - u) * (1 - u) * (1 - u);
  });
  // The halo's middle: the last colour, a little toward white.
  const warm = Float32Array.of(c3[0] * 0.85 + 0.15, c3[1] * 0.85 + 0.15, c3[2] * 0.85 + 0.15, 1);
  return (
    <Group>
      <Group transform={haloScale} origin={centre} opacity={haloOpacity}>
        <Circle cx={cx} cy={cy} r={halo}>
          <RadialGradient c={centre} r={halo} colors={[warm, c2, fade(c1, 0.6), fade(c1, 0)]} positions={[0, 0.38, 0.66, 1]} />
        </Circle>
      </Group>
      <Group transform={coreScale} origin={centre}>
        <Circle cx={cx} cy={cy} r={core}>
          <RadialGradient c={centre} r={core} colors={[spark, spark, c3, c2]} positions={[0, 0.25, 0.55, 1]} />
        </Circle>
        <Circle cx={cx} cy={cy} r={core} color={spark} opacity={flash} />
      </Group>
    </Group>
  );
}

/**
 * Three points circling, eased together until they melt into one soft
 * point, then eased back out to their ring, without a stop or a bounce.
 * They melt where they touch: drawn blurred, their edge
 * made sharp again by a threshold on alpha.
 */
function Dots({ cx, cy, size, tones, spark, t }: GlyphProps & { t: SharedValue<number> }) {
  const ring = size * 0.3;
  const dot = size * 0.15;
  const goo = useMemo(() => {
    const paint = Skia.Paint();
    const blur = Math.max(0.6, size * 0.09);
    paint.setImageFilter(Skia.ImageFilter.MakeBlur(blur, blur, TileMode.Decal, null));
    paint.setColorFilter(
      Skia.ColorFilter.MakeMatrix([1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 20, -8]),
    );
    return paint;
  }, [size]);
  // The light where they meet: a soft swell either side of the middle.
  const flash = useDerivedValue(() => {
    const d = Math.abs(t.value - 0.5);
    return d < 0.14 ? 0.35 + 0.35 * Math.cos((Math.PI * d) / 0.14) : 0;
  });
  return (
    <Group>
      <Group layer={goo}>
        {tones.map((c, i) => (
          <Point key={i} i={i} cx={cx} cy={cy} ring={ring} dot={dot} color={c} t={t} />
        ))}
      </Group>
      <Circle cx={cx} cy={cy} r={dot * 0.9} color={spark} opacity={flash}>
        <BlurMask blur={dot * 0.4} style="normal" />
      </Circle>
    </Group>
  );
}

/** One of the three points: its place on the ring, how far drawn in, how far turned. */
function Point({
  i,
  cx,
  cy,
  ring,
  dot,
  color,
  t,
}: {
  i: number;
  cx: number;
  cy: number;
  ring: number;
  dot: number;
  color: Float32Array;
  t: SharedValue<number>;
}) {
  const place = useDerivedValue(() => {
    const p = t.value;
    // Eased in together (0–45%), one point a moment (to 55%), eased back
    // out to the ring (to 100%): never a stop, never past the ring.
    let g = 1;
    if (p < 0.45) {
      const u = p / 0.45;
      g = u < 0.5 ? 4 * u * u * u : 1 - ((2 - 2 * u) * (2 - 2 * u) * (2 - 2 * u)) / 2;
    } else if (p > 0.55) {
      const u = (p - 0.55) / 0.45;
      g = 1 - (u < 0.5 ? 4 * u * u * u : 1 - ((2 - 2 * u) * (2 - 2 * u) * (2 - 2 * u)) / 2);
    }
    // A whole turn a round, so each point comes back to its own place:
    // slow while apart, quickest as they meet, with no change of pace.
    const turn = Math.PI * 2 * p - 0.5 * Math.sin(Math.PI * 2 * p);
    const a = turn + (i * Math.PI * 2) / 3 - Math.PI / 2;
    const r = ring * (1 - g);
    return { x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r };
  }, [i, cx, cy, ring]);
  const x = useDerivedValue(() => place.value.x);
  const y = useDerivedValue(() => place.value.y);
  return <Circle cx={x} cy={y} r={dot} color={color} />;
}

/** One letter of the bloom's wave: lifted and lit as the wave passes. */
function WaveLetter({
  ch,
  x,
  y,
  font,
  base,
  hi,
  t,
  delay,
  lift,
}: {
  ch: string;
  x: number;
  y: number;
  font: SkFont;
  base: string;
  hi: string;
  t: SharedValue<number>;
  delay: number;
  lift: number;
}) {
  const k = useDerivedValue(() => {
    let d = t.value - delay;
    d -= Math.floor(d);
    if (d < 0.08) {
      const u = d / 0.08;
      return u * u * (3 - 2 * u);
    }
    if (d < 0.22) {
      const u = (d - 0.08) / 0.14;
      return 1 - u * u * (3 - 2 * u);
    }
    return 0;
  });
  const transform = useDerivedValue(() => [{ translateY: -lift * k.value }]);
  return (
    <Group transform={transform}>
      <Text x={x} y={y} text={ch} font={font} color={base} />
      <Text x={x} y={y} text={ch} font={font} color={hi} opacity={k} />
    </Group>
  );
}

/** A digit of the time that changed: the old one rolls up and out, the new one up and in. */
function RollDigit({
  from,
  to,
  x,
  cellX,
  w,
  top,
  h,
  y,
  font,
  color,
  roll,
}: {
  from: string;
  to: string;
  x: number;
  cellX: number;
  w: number;
  top: number;
  h: number;
  y: number;
  font: SkFont;
  color: string;
  roll: SharedValue<number>;
}) {
  const out = useDerivedValue(() => [{ translateY: -roll.value * h }]);
  const into = useDerivedValue(() => [{ translateY: (1 - roll.value) * h }]);
  const outOpacity = useDerivedValue(() => Math.max(0, 1 - roll.value * 1.5));
  const inOpacity = useDerivedValue(() => Math.min(1, Math.max(0, roll.value * 1.5)));
  // The old digit, centred in the same slot by its own width.
  const widthOf = (str: string) => font.getGlyphWidths(font.getGlyphIDs(str))[0] ?? 0;
  const fromX = x + (widthOf(to) - widthOf(from)) / 2;
  return (
    <Group clip={rect(cellX, top, w, h)}>
      <Group transform={out} opacity={outOpacity}>
        <Text x={fromX} y={y} text={from} font={font} color={color} />
      </Group>
      <Group transform={into} opacity={inOpacity}>
        <Text x={x} y={y} text={to} font={font} color={color} />
      </Group>
    </Group>
  );
}
