import { useEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { BlurMask, Canvas, Circle, Group, LinearGradient, Oval, Path, Rect, RoundedRect, Skia, vec, type SkTypeface } from '@shopify/react-native-skia';
import { Text, TextInput, View } from 'react-native';
import { useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import { BotAvatar, type BotEyes, type BotMaterial, type BotMotion, type BotShape, type BotState } from '@luce-ui/bot-avatar';
import { ImageGenerator } from '@luce-ui/image-generator';
import { InputBar } from '@luce-ui/input-bar';
import { ListeningWave } from '@luce-ui/listening-wave';
import { MagicLasso, type LassoArea } from '@luce-ui/magic-lasso';
import { ShimmerText } from '@luce-ui/shimmer-text';
import { StreamText } from '@luce-ui/stream-text';
import { WorkingGlow } from '@luce-ui/working-glow';
import ArrowUp from 'lucide-react-native/icons/arrow-up';
import Square from 'lucide-react-native/icons/square';
import interUrl from '@expo-google-fonts/inter/600SemiBold/Inter_600SemiBold.ttf?url';
// The owner's own product shot, the image every generation demo makes, and
// made-up landscapes, drawn for the grid of takes.
import creamUrl from './samples/peony-cream.jpg?url';
import duskUrl from './samples/dusk.jpg?url';
import seaUrl from './samples/sea.jpg?url';
import dunesUrl from './samples/dunes.jpg?url';
import lakeUrl from './samples/lake.jpg?url';

type Props = Record<string, string | number | boolean>;
type Scheme = 'light' | 'dark';

// A colour left on 'auto' is not passed: the component picks it for the scheme.
const col = (v: unknown) => (!v || v === 'auto' ? undefined : String(v));
// The phone's appearance, light or dark, as the page sets it.
const scheme = (p: Props): Scheme => (p.scheme === 'light' ? 'light' : 'dark');
// The thinking glyph's colours, those picked; none left on auto.
const glyph = (p: Props) => {
  const list = [p.from, p.via, p.to].map(col).filter((c): c is string => !!c);
  return list.length ? list : undefined;
};
// The glow's two colours, or none while they are the playground's own
// red and white: the component then picks its own for light or dark.
const glowColors = (p: Props) => (p.from === '#FF3B30' && p.to === '#FFFFFF' ? undefined : [String(p.from), String(p.to)]);
// Text colour inside a textStyle, only when one is picked.
const ink = (p: Props) => (col(p.color) ? { color: col(p.color) } : {});

// The thinking row's clock: as if the work began 7m 12s before the page opened.
const THINKING_SINCE = Date.now() - (7 * 60 + 12) * 1000;

// Each demo gets the playground's props and plays its own story around them.
// Skia cannot match system fonts on web, so text drawn with Skia gets Inter.
const DEMOS: Record<string, (p: Props, typeface: SkTypeface) => React.JSX.Element> = {
  'shimmer-text': (p, typeface) => (
    <ShimmerText
      typeface={typeface}
      text={String(p.text) || ' '}
      variant={String(p.variant) as 'dots'}
      startedAt={THINKING_SINCE}
      onPress={() => {}}
      colors={glyph(p)}
      fontSize={Number(p.fontSize)}
      baseColor={col(p.baseColor)}
      highlightColor={col(p.highlightColor)}
      glow={Boolean(p.glow)}
      paused={Boolean(p.paused)}
      colorScheme={scheme(p)}
    />
  ),
  'stream-text': (p) => <StreamDemo {...p} />,
  'listening-wave': (p) => <WaveDemo {...p} />,
  'bot-avatar': (p) => <BotDemo {...p} />,
  'input-bar': (p) => <InputDemo {...p} />,
  'magic-lasso': (p) => <LassoDemo {...p} />,
  'image-generator': (p) => <ImagineDemo {...p} />,
  // The showcases above the playgrounds: each component where it would
  // live in an app, on a loop. The page draws the card around it.
  'show/shimmer-chat': (p, typeface) => <ShimmerChat p={p} typeface={typeface} />,
  'show/shimmer-line': (p, typeface) => (
    <ShimmerText typeface={typeface} text={String(p.text)} fontSize={Number(p.fontSize ?? 15)} paused={Boolean(p.hold)} colorScheme={scheme(p)} />
  ),
  'show/stream': (p) => <StreamScene {...p} />,
  'show/wave': (p) => <WaveScene {...p} />,
  'show/input': (p) => <InputDemo {...p} bare />,
  'show/glow-field': (p) => <GlowField {...p} />,
  'show/glow-card': (p) => <GlowCard {...p} />,
  'show/lasso': (p) => <LassoScene {...p} />,
  'show/imagine': (p) => (p.mode === 'grid' ? <ImagineGrid {...p} /> : <ImagineScene {...p} />),
  'working-glow': (p) => (
    <WorkingGlow
      active={Boolean(p.active)}
      radius={Number(p.radius)}
      colors={glowColors(p)}
      colorScheme={scheme(p)}
      strokeWidth={Number(p.strokeWidth)}
      spread={Number(p.spread)}
      wash={Number(p.wash)}
      duration={Number(p.duration)}
    >
      <TextInput
        placeholder="Ask anything"
        placeholderTextColor={scheme(p) === 'light' ? '#8E8E93' : '#636366'}
        style={{
          width: 250,
          height: 52,
          borderRadius: Number(p.radius),
          backgroundColor: scheme(p) === 'light' ? '#FFFFFF' : '#1C1C1E',
          color: scheme(p) === 'light' ? '#1C1C1E' : '#FFFFFF',
          paddingHorizontal: 20,
          fontSize: 16,
          outlineStyle: 'none',
        } as object}
      />
    </WorkingGlow>
  ),
};

/**
 * A clock that ticks every `ms` while `on`, restarting from 0 when `key`
 * changes; `hold` stops it where it is (the playground's Pause).
 */
function useTick(ms: number, on = true, key: unknown = null, hold = false) {
  const [tick, setTick] = useState(0);
  useEffect(() => setTick(0), [ms, on, key]);
  useEffect(() => {
    if (!on || hold) return;
    const id = setInterval(() => setTick((t) => t + 1), ms);
    return () => clearInterval(id);
  }, [ms, on, hold]);
  return tick;
}

// The text demos take the phone's width, with a margin, as a chat would.
const COLUMN = { width: '100%', maxWidth: 340, paddingHorizontal: 22 } as const;

/** A fake voice: a level that jumps about while `on`, and rests at 0 when not. */
function useVoice(on: boolean): SharedValue<number> {
  const level = useSharedValue(0);
  useEffect(() => {
    if (!on) {
      level.value = withTiming(0, { duration: 300 });
      return;
    }
    const id = setInterval(() => {
      // Speech has pauses: now and then the level drops for a beat.
      const v = Math.random() < 0.15 ? 0.05 : 0.25 + Math.random() * 0.75;
      level.value = withTiming(v, { duration: 130 });
    }, 140);
    return () => clearInterval(id);
  }, [on, level]);
  return level;
}

function StreamDemo(p: Props) {
  const words = String(p.answer).split(/\s+/).filter(Boolean);
  const tick = useTick(1000 / Number(p.speed), true, String(p.answer), Boolean(p.hold));
  // Stream the answer, hold it for two seconds, start again.
  const cycle = words.length + Math.round(2 * Number(p.speed));
  const shown = words.slice(0, tick % cycle).join(' ');
  return (
    <View style={COLUMN}>
      <StreamText
        key={Math.floor(tick / cycle)}
        text={shown}
        duration={Number(p.duration)}
        rise={Number(p.rise)}
        textStyle={{ fontSize: Number(p.fontSize), lineHeight: Number(p.fontSize) * 1.45, ...ink(p) }}
        colorScheme={scheme(p)}
      />
    </View>
  );
}

function WaveDemo(p: Props) {
  const level = useVoice(Boolean(p.voice));
  return (
    <ListeningWave
      level={p.voice ? level : undefined}
      effect={String(p.effect) as 'ripple'}
      colors={[String(p.from), String(p.via), String(p.to)]}
      rings={Number(p.rings)}
      dotSize={Number(p.dotSize)}
      width={Number(p.width)}
      height={Number(p.height)}
      duration={Number(p.duration)}
      paused={Boolean(p.paused)}
      colorScheme={scheme(p)}
    />
  );
}

/**
 * The bar at the foot of the screen, as in a chat. Typing by itself, it
 * plays a turn on a loop: the prompt is typed, sent and answered (the stop
 * button), then the model changes. Otherwise it is
 * yours to type in: send, and it answers for a moment.
 */
const LEVELS = ['Low', 'Medium', 'High'];

function InputDemo(p: Props & { bare?: boolean }) {
  const prompt = String(p.prompt);
  const auto = Boolean(p.typing);
  const tick = useTick(45, auto, prompt, Boolean(p.hold));
  const model = String(p.model);
  const models = model ? [model, model === 'Thinking' ? 'Fast' : 'Thinking'] : [];
  // The effort goes round Low, Medium, High from the one given.
  const effort = String(p.effort ?? '');
  const at = LEVELS.indexOf(effort);
  const efforts = !effort ? [] : at < 0 ? [effort, ...LEVELS] : [...LEVELS.slice(at), ...LEVELS.slice(0, at)];

  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [modelAt, setModelAt] = useState(0);
  const [effortAt, setEffortAt] = useState(0);
  useEffect(() => {
    if (!busy) return;
    const id = setTimeout(() => setBusy(false), 2600);
    return () => clearTimeout(id);
  }, [busy]);
  // A suggestion picked on the page lands in the bar.
  useEffect(() => {
    if (p.seed) setText(String(p.seed));
  }, [p.seed, p.seedAt]);

  // The script, in ticks of 45 ms.
  const typedFrom = 26;
  const typedTo = typedFrom + prompt.length;
  const sentAt = typedTo + 16;
  const answeredAt = sentAt + 64;
  const loop = answeredAt + 30;
  const t = tick % loop;
  const turn = Math.floor(tick / loop);
  const shown = auto
    ? {
        text: t < typedFrom ? '' : t < typedTo ? prompt.slice(0, t - typedFrom) : t < sentAt ? prompt : '',
        busy: t >= sentAt && t < answeredAt,
        model: models.length ? models[(turn + (t >= answeredAt + 10 ? 1 : 0)) % models.length] : undefined,
        effort: efforts.length ? efforts[(turn + (t >= answeredAt + 20 ? 1 : 0)) % efforts.length] : undefined,
      }
    : {
        text,
        busy,
        model: models.length ? models[modelAt % models.length] : undefined,
        effort: efforts.length ? efforts[effortAt % efforts.length] : undefined,
      };

  return (
    // On the phone the bar is pinned to the foot of the screen, so a second
    // line takes it upwards, as a chat's does: pinned by position, which no
    // browser lays out any other way, rather than by flex.
    <View style={p.bare ? { flex: 1, width: '100%', justifyContent: 'flex-end' } : { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }}>
      <View style={p.bare ? { width: '100%' } : { position: 'absolute', left: 16, right: 16, bottom: 34 }}>
        <InputBar
          value={shown.text}
          onChangeText={auto ? () => {} : setText}
          onSend={() => {
            setText('');
            setBusy(true);
          }}
          busy={shown.busy}
          onStop={() => setBusy(false)}
          placeholder={String(p.placeholder)}
          model={shown.model}
          onModelPress={() => setModelAt((i) => i + 1)}
          effort={shown.effort}
          onEffortPress={() => setEffortAt((i) => i + 1)}
          onPlusPress={() => {}}
          onMicPress={() => {}}
          onVoicePress={() => {}}
          radius={Number(p.radius)}
          maxLines={Number(p.maxLines)}
          backgroundColor={col(p.backgroundColor)}
          accentColor={col(p.accentColor)}
          colorScheme={scheme(p)}
        />
      </View>
    </View>
  );
}

// The showcases' text is the page's: its words wrap where the card's
// stand-in did, so the card keeps its height as they arrive.
const PAGE_FONT = { fontFamily: 'inherit' } as object;

/** A clock for the showcase loops: the step it is on, held still by `hold`. */
function useLoop(p: Props, ms: number) {
  return useTick(ms, true, null, Boolean(p.hold));
}

/**
 * A reply being worked on: the label shimmers through what the assistant
 * is doing, then the answer streams in under it, rests, and it starts over.
 */
function ShimmerChat({ p, typeface }: { p: Props; typeface: SkTypeface }) {
  const steps = String(p.lines).split('|');
  const words = String(p.answer).split(/\s+/);
  const tick = useLoop(p, 100);
  const stepTicks = 16;
  const thinking = steps.length * stepTicks;
  const answered = thinking + words.length;
  const loop = answered + 40;
  const t = tick % loop;
  const size = Number(p.fontSize ?? 15);
  // The thinking row's clock starts again with every round.
  const round = Math.floor(tick / loop);
  const since = useMemo(() => Date.now(), [round]);
  return (
    <View style={{ flex: 1 }}>
      {t < thinking ? (
        <ShimmerText
          typeface={typeface}
          text={steps[Math.floor(t / stepTicks)]}
          startedAt={since}
          onPress={() => {}}
          fontSize={size}
          paused={Boolean(p.hold)}
          colorScheme={scheme(p)}
        />
      ) : (
        <StreamText
          key={Math.floor(tick / loop)}
          text={words.slice(0, t - thinking + 1).join(' ')}
          textStyle={{ fontSize: size, lineHeight: size * 1.45, ...PAGE_FONT }}
          colorScheme={scheme(p)}
        />
      )}
    </View>
  );
}

/** An answer streaming in, held for a few seconds, then again. */
function StreamScene(p: Props) {
  const words = String(p.answer).split(/\s+/).filter(Boolean);
  const speed = Number(p.speed ?? 9);
  const tick = useLoop(p, 1000 / speed);
  const loop = words.length + Math.round(Number(p.rest ?? 3.5) * speed);
  const size = Number(p.fontSize ?? 15);
  return (
    <StreamText
      key={Math.floor(tick / loop)}
      text={words.slice(0, (tick % loop) + 1).join(' ')}
      textStyle={{ fontSize: size, lineHeight: size * 1.45, ...PAGE_FONT }}
      colorScheme={scheme(p)}
    />
  );
}

/** A wave fed by a voice that talks for a few seconds, then pauses. */
function WaveScene(p: Props) {
  const tick = useLoop(p, 100);
  const level = useVoice(!p.hold && tick % 46 < 34);
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
      <ListeningWave
        level={level}
        width={p.width === undefined ? undefined : Number(p.width)}
        height={Number(p.height)}
        rings={p.rings === undefined ? undefined : Number(p.rings)}
        effect={(p.effect as 'ripple') ?? undefined}
        paused={Boolean(p.hold)}
        colorScheme={scheme(p)}
      />
    </View>
  );
}

// The glow scenes draw their own field and card, in the page's colours.
const SURFACE = {
  dark: { card: '#141414', line: '#262626', fg: '#F5F5F5', muted: '#8E8E93', skeleton: '#232323', button: '#F5F5F5', buttonInk: '#141414' },
  light: { card: '#FFFFFF', line: '#E5E5E7', fg: '#141416', muted: '#6E6E73', skeleton: '#EFEFF1', button: '#141416', buttonInk: '#FFFFFF' },
};

/** Works for about five seconds, rests for two: the glow's loop. */
function useWorking(p: Props) {
  const tick = useLoop(p, 100);
  return tick % 72 < 50;
}

/** The prompt field while the agent works on what was sent from it. */
function GlowField(p: Props) {
  const working = useWorking(p);
  const c = SURFACE[scheme(p)];
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 }}>
      <WorkingGlow active={working} colorScheme={scheme(p)} style={{ width: '100%', maxWidth: 340 }}>
        <View style={{ height: 52, borderRadius: 999, backgroundColor: c.card, borderWidth: 1, borderColor: c.line, flexDirection: 'row', alignItems: 'center', paddingLeft: 20, paddingRight: 8 }}>
          <Text numberOfLines={1} style={{ flex: 1, fontSize: 15, color: working ? c.fg : c.muted, ...PAGE_FONT }}>
            {working ? String(p.prompt) : 'Ask anything'}
          </Text>
          <View style={{ width: 36, height: 36, borderRadius: 999, backgroundColor: c.button, alignItems: 'center', justifyContent: 'center', opacity: working ? 1 : 0.35 }}>
            {working ? <Square size={15} color={c.buttonInk} fill={c.buttonInk} strokeWidth={0} /> : <ArrowUp size={20} color={c.buttonInk} strokeWidth={2.5} />}
          </View>
        </View>
      </WorkingGlow>
    </View>
  );
}

/** A card the agent is rewriting, its lines greyed while it works. */
function GlowCard(p: Props) {
  const working = useWorking(p);
  const c = SURFACE[scheme(p)];
  const lines = [1, 0.92, 0.96, 0.6];
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 }}>
      <WorkingGlow active={working} radius={22} colorScheme={scheme(p)} style={{ width: '100%', maxWidth: 300 }}>
        <View style={{ borderRadius: 22, backgroundColor: c.card, borderWidth: 1, borderColor: c.line, padding: 20, gap: 12 }}>
          <Text style={{ fontSize: 16, fontWeight: '600', color: c.fg, ...PAGE_FONT }}>{String(p.title)}</Text>
          <Text style={{ fontSize: 13, color: c.muted, marginTop: -6, ...PAGE_FONT }}>{working ? String(p.status) : String(p.done)}</Text>
          <View style={{ gap: 9, marginTop: 4 }}>
            {lines.map((w, i) => (
              <View key={i} style={{ height: 8, width: `${w * 100}%`, borderRadius: 999, backgroundColor: c.skeleton, opacity: working && i > 0 ? 0.5 : 1 }} />
            ))}
          </View>
        </View>
      </WorkingGlow>
    </View>
  );
}

// The sizes an avatar is put at in an app, from a list row to a hero, side by side.
const BOT_SIZES = [24, 32, 48, 64, 96, 128];

function BotDemo(p: Props) {
  const bot = (size: number) => (
    <BotAvatar
      shape={String(p.shape) as BotShape}
      state={String(p.state) as BotState}
      motion={String(p.motion) as BotMotion}
      material={String(p.material) as BotMaterial}
      color={col(p.color)}
      colorScheme={scheme(p)}
      // 'auto': the avatar picks its own eyes.
      eyeColor={col(p.eyeColor)}
      eyes={String(p.eyes ?? 'pill') as BotEyes}
      roundness={Number(p.roundness)}
      size={size}
      speed={Number(p.speed)}
      paused={Boolean(p.paused)}
      // Off only where a page asks: the chat's bot stands on its name pill.
      shadow={p.shadow !== false}
    />
  );
  if (!p.sizes) return bot(Number(p.size));
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end', justifyContent: 'center', gap: 20, paddingHorizontal: 16 }}>
      {BOT_SIZES.map((size) => (
        <View key={size} style={{ alignItems: 'center', gap: 8 }}>
          {bot(size)}
          <Text style={{ color: '#8E8E93', fontSize: 12, fontVariant: ['tabular-nums'] }}>{size}</Text>
        </View>
      ))}
    </View>
  );
}

// Magic lasso: a made-up still life to circle, drawn here so that no photo
// ships with the site. Where each thing sits, as fractions of the picture:
// a finger's circle picks the nearest, and the demo circles them in turn.
const THINGS = [
  { name: 'mug', x: 0.59, y: 0.56, rx: 0.19, ry: 0.18 },
  { name: 'plant', x: 0.22, y: 0.52, rx: 0.2, ry: 0.23 },
  { name: 'lemon', x: 0.83, y: 0.65, rx: 0.13, ry: 0.09 },
];
const ANSWERS: Record<string, string> = {
  mug: 'A stoneware mug, glazed in cream, the coffee still warm.',
  plant: 'A monstera in a terracotta pot: bright, indirect light, water weekly.',
  lemon: 'A lemon with its leaf still on, picked this week.',
};
const LASSO_LABEL = 'Circle part of the image to select it';

function StillLife({ width: w, height: h }: { width: number; height: number }) {
  const table = h * 0.7;
  const u = w / 353;
  const leaf = (x: number, y: number, rx: number, ry: number, deg: number, color: string) => (
    <Group transform={[{ translateX: x }, { translateY: y }, { rotate: (deg * Math.PI) / 180 }]}>
      <Oval x={-rx * u} y={-ry * u} width={rx * 2 * u} height={ry * 2 * u} color={color} />
    </Group>
  );
  const plant = w * 0.22;
  const mug = w * 0.56;
  const lemon = w * 0.83;
  const steam = Skia.PathBuilder.Make()
    .moveTo(mug - 10 * u, table - 92 * u)
    .quadTo(mug - 20 * u, table - 104 * u, mug - 10 * u, table - 116 * u)
    .quadTo(mug, table - 128 * u, mug - 10 * u, table - 140 * u)
    .moveTo(mug + 12 * u, table - 94 * u)
    .quadTo(mug + 2 * u, table - 106 * u, mug + 12 * u, table - 118 * u)
    .detach();
  return (
    <Canvas style={{ width: w, height: h }}>
      <Rect x={0} y={0} width={w} height={table}>
        <LinearGradient start={vec(0, 0)} end={vec(w, table)} colors={['#F3E7D7', '#D9C1A5']} />
      </Rect>
      <Rect x={0} y={table} width={w} height={h - table}>
        <LinearGradient start={vec(0, table)} end={vec(0, h)} colors={['#A06A47', '#6B4129']} />
      </Rect>
      <Rect x={0} y={table} width={w} height={3 * u} color="#B98762" />
      {/* Shadows on the table. */}
      {[
        [plant, 84],
        [mug + 8 * u, 96],
        [lemon, 66],
      ].map(([x, s], i) => (
        <Oval key={i} x={x - (s * u) / 2} y={table - 5 * u} width={s * u} height={14 * u} color="#00000047">
          <BlurMask blur={6 * u} style="normal" />
        </Oval>
      ))}
      {/* The plant: leaves over a terracotta pot. */}
      {leaf(plant - 22 * u, table - 110 * u, 16, 34, -32, '#3E7A4B')}
      {leaf(plant + 24 * u, table - 112 * u, 16, 34, 30, '#3E7A4B')}
      {leaf(plant - 6 * u, table - 130 * u, 15, 36, -8, '#4F9159')}
      {leaf(plant + 12 * u, table - 96 * u, 14, 28, 58, '#5DA466')}
      {leaf(plant - 30 * u, table - 86 * u, 13, 26, -64, '#5DA466')}
      <RoundedRect x={plant - 32 * u} y={table - 60 * u} width={64 * u} height={60 * u} r={10 * u} color="#C9663D" />
      <RoundedRect x={plant - 37 * u} y={table - 66 * u} width={74 * u} height={14 * u} r={6 * u} color="#B4552F" />
      {/* The mug, its handle and its steam. */}
      <Circle cx={mug + 38 * u} cy={table - 42 * u} r={16 * u} style="stroke" strokeWidth={9 * u} color="#EDE7DD" />
      <RoundedRect x={mug - 36 * u} y={table - 80 * u} width={72 * u} height={80 * u} r={14 * u}>
        <LinearGradient start={vec(mug - 36 * u, 0)} end={vec(mug + 36 * u, 0)} colors={['#FBF9F5', '#E4DDD1']} />
      </RoundedRect>
      <Oval x={mug - 30 * u} y={table - 84 * u} width={60 * u} height={11 * u} color="#5A3A22" />
      <Path path={steam} style="stroke" strokeWidth={4 * u} strokeCap="round" color="#FFFFFF" opacity={0.6} />
      {/* The lemon and its leaf. */}
      {leaf(lemon + 22 * u, table - 46 * u, 9, 18, 52, '#4F9159')}
      <Oval x={lemon - 30 * u} y={table - 44 * u} width={60 * u} height={44 * u} color="#F2C230" />
      <Oval x={lemon - 18 * u} y={table - 38 * u} width={18 * u} height={10 * u} color="#FFE68A" opacity={0.8} />
    </Canvas>
  );
}

/** The thing nearest the middle of a frame. */
const nearest = (a: LassoArea, w: number, h: number) =>
  THINGS.reduce((best, t) =>
    Math.hypot(t.x * w - (a.x + a.width / 2), t.y * h - (a.y + a.height / 2)) <
    Math.hypot(best.x * w - (a.x + a.width / 2), best.y * h - (a.y + a.height / 2))
      ? t
      : best,
  ).name;

/**
 * The lasso demos draw with mouse events of their own, and react-native-web
 * has one responder for the whole page: so one stroke at a time, page-wide,
 * and a real hand always wins. A real press or drag anywhere ends the stroke
 * in progress before the page sees it, and none starts for four seconds;
 * a real hover is kept from the page while a stroke runs, or it would join it.
 */
const strokes = { busy: false, end: null as null | (() => void), quietUntil: 0, guarded: false };
function guardStrokes() {
  if (strokes.guarded || typeof window === 'undefined') return;
  strokes.guarded = true;
  const real = (e: Event) => {
    if (!e.isTrusted) return;
    if (e.type === 'mousemove' && (e as MouseEvent).buttons === 0) {
      if (strokes.busy) e.stopPropagation();
      return;
    }
    strokes.quietUntil = Date.now() + 4000;
    strokes.end?.();
  };
  for (const t of ['mousedown', 'mousemove', 'touchstart', 'touchmove']) window.addEventListener(t, real, true);
}

/**
 * The still life under a lasso. Until someone draws on it, it circles its
 * things in turn by itself; a real touch on it stops that for good.
 */
function LassoStill({
  p,
  width,
  height,
  onPick,
}: {
  p: Props;
  width: number;
  height: number;
  onPick: (thing: string | null) => void;
}) {
  const host = useRef<View>(null);
  const hold = Boolean(p.hold);
  useEffect(() => {
    const root = host.current as unknown as HTMLElement | null;
    if (hold || !root?.querySelector) return;
    guardStrokes();
    let off = false;
    let touched = false;
    const pad = () => root.querySelector<HTMLElement>(`[aria-label="${LASSO_LABEL}"]`);
    const fire = (type: string, at: { clientX: number; clientY: number }) =>
      pad()?.dispatchEvent(new MouseEvent(type, { ...at, bubbles: true, cancelable: true, button: 0, buttons: type === 'mouseup' ? 0 : 1 }));
    const mine = (e: Event) => {
      if (e.isTrusted) touched = true;
    };
    root.addEventListener('mousedown', mine, true);
    root.addEventListener('touchstart', mine, true);
    const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));
    const free = () => !strokes.busy && Date.now() > strokes.quietUntil;
    (async () => {
      await wait(1200);
      for (let i = 0; !off && !touched; ) {
        const el = pad();
        const box = el?.getBoundingClientRect();
        // Its turn, and on screen: else look again shortly.
        if (!el || !box || !free() || box.bottom < 0 || box.top > innerHeight) {
          await wait(250);
          continue;
        }
        const t = THINGS[i++ % THINGS.length];
        const k = box.width / width;
        const at = (x: number, y: number) => ({ clientX: box.left + x * k, clientY: box.top + y * k });
        const steps = 52;
        const begin = -Math.PI * 0.65;
        const way = Array.from({ length: steps + 1 }, (_, n) => {
          const a = begin + (n / steps) * Math.PI * 2.12;
          const wobble = 1 + 0.05 * Math.sin(n * 0.55);
          return at(t.x * width + Math.cos(a) * t.rx * width * wobble, t.y * height + Math.sin(a) * t.ry * height * wobble);
        });
        let last = way[0];
        let cut = false;
        strokes.busy = true;
        strokes.end = () => {
          cut = true;
          strokes.busy = false;
          strokes.end = null;
          fire('mouseup', last);
        };
        fire('mousedown', last);
        for (const q of way.slice(1)) {
          await wait(18);
          if (cut || off) break;
          last = q;
          fire('mousemove', q);
        }
        if (cut) continue;
        strokes.end = null;
        strokes.busy = false;
        fire('mouseup', last);
        await wait(3800);
        // A tap puts the frame away, once nothing else is drawing.
        while (!off && !touched && !free()) await wait(150);
        if (!off && !touched) {
          const tap = at(width * 0.5, height * 0.08);
          fire('mousedown', tap);
          fire('mouseup', tap);
        }
        await wait(1200);
      }
    })();
    return () => {
      off = true;
      root.removeEventListener('mousedown', mine, true);
      root.removeEventListener('touchstart', mine, true);
    };
  }, [hold, width, height]);

  return (
    <View ref={host}>
      <MagicLasso
        colors={[String(p.from ?? '#5AC8FA'), String(p.via ?? '#AF52DE'), String(p.to ?? '#FF375F')]}
        dim={p.dim === undefined ? undefined : Number(p.dim)}
        radius={p.radius === undefined ? undefined : Number(p.radius)}
        padding={p.padding === undefined ? undefined : Number(p.padding)}
        onSelect={(a) => onPick(nearest(a, width, height))}
        onClear={() => onPick(null)}
        style={{ width, height, borderRadius: 28, overflow: 'hidden' }}
      >
        <StillLife width={width} height={height} />
      </MagicLasso>
    </View>
  );
}

function LassoDemo(p: Props) {
  const [picked, setPicked] = useState<string | null>(null);
  const [text, setText] = useState('');
  const ink = scheme(p) === 'light' ? '#6E6E73' : '#8E8E93';
  return (
    <View style={{ alignItems: 'center', gap: 18, paddingHorizontal: 20 }}>
      <LassoStill p={p} width={353} height={420} onPick={setPicked} />
      <View style={{ width: 353, height: 92, justifyContent: 'center' }}>
        {picked ? (
          <InputBar value={text} onChangeText={setText} onSend={() => setText('')} placeholder="Ask about this" radius={28} colorScheme={scheme(p)} />
        ) : (
          <Text style={{ color: ink, fontSize: 15, textAlign: 'center', ...PAGE_FONT }}>Circle something to ask about it</Text>
        )}
      </View>
    </View>
  );
}

/** The showcase: circled, then asked about (`ask`) or answered (`answer`). */
function LassoScene(p: Props) {
  const [picked, setPicked] = useState<string | null>(null);
  const [text, setText] = useState('');
  const light = scheme(p) === 'light';
  const s = SURFACE[light ? 'light' : 'dark'];
  const w = Number(p.width ?? 300);
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14 }}>
      <LassoStill p={p} width={w} height={Number(p.height ?? 240)} onPick={setPicked} />
      <View style={{ width: w, height: 92, justifyContent: 'center' }}>
        {p.mode === 'answer' ? (
          picked ? (
            <View style={{ backgroundColor: s.card, borderColor: s.line, borderWidth: 1, borderRadius: 20, paddingHorizontal: 16, paddingVertical: 10 }}>
              <Text style={{ color: s.fg, fontSize: 14, lineHeight: 19, ...PAGE_FONT }}>{ANSWERS[picked]}</Text>
            </View>
          ) : (
            <Text style={{ color: s.muted, fontSize: 14, textAlign: 'center', ...PAGE_FONT }}>Circle something to look it up</Text>
          )
        ) : picked ? (
          <InputBar value={text} onChangeText={setText} onSend={() => setText('')} placeholder={`Ask about the ${picked}`} radius={28} colorScheme={scheme(p)} />
        ) : (
          <Text style={{ color: s.muted, fontSize: 14, textAlign: 'center', ...PAGE_FONT }}>Circle something to ask about it</Text>
        )}
      </View>
    </View>
  );
}

const SAMPLES = [duskUrl, seaUrl, dunesUrl, lakeUrl];

/**
 * How far a made-up generation is at step t of `steps`: quick at first,
 * slower towards the end, in uneven strides, never going back.
 */
function climb(t: number, steps: number) {
  const u = Math.min(1, Math.max(0, t / steps));
  const strides = Math.min(1, u + 0.03 * Math.sin(u * 25));
  return Math.min(0.99, 1 - Math.pow(1 - strides, 1.7));
}

/** A generation on a loop, in steps of 100 ms: it climbs, the image opens and rests, and the next one starts. */
function useGeneration(hold: boolean, steps: number, rest: number) {
  const tick = useTick(100, true, null, hold);
  const loop = steps + rest;
  const t = tick % loop;
  return { progress: climb(t, steps), done: t >= steps };
}

function ImagineDemo(p: Props) {
  const { progress, done } = useGeneration(Boolean(p.paused), 70, 50);
  return (
    <ImageGenerator
      width={353}
      progress={progress}
      image={done ? creamUrl : null}
      colors={glyph(p)}
      aspectRatio={Number(p.aspectRatio)}
      dotSpacing={Number(p.dotSpacing)}
      radius={Number(p.radius)}
      paused={Boolean(p.paused)}
      colorScheme={scheme(p)}
    />
  );
}

/** The showcase's chat: the reply is the picture asked for, made again and again. */
function ImagineScene(p: Props) {
  const { progress, done } = useGeneration(Boolean(p.hold), 60, 55);
  return (
    <ImageGenerator progress={progress} image={done ? creamUrl : null} radius={20} paused={Boolean(p.hold)} colorScheme={scheme(p)} />
  );
}

/** Four takes at once, each at its own pace, then all four start again. */
function ImagineGrid(p: Props) {
  const hold = Boolean(p.hold);
  const tick = useTick(100, true, null, hold);
  const [w, setW] = useState(0);
  const t = tick % 140;
  const cell = Math.floor((w - 8) / 2);
  return (
    <View style={{ flex: 1 }} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      {w > 0 ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {SAMPLES.map((src, i) => {
            const steps = 52 + ((i * 7) % 4) * 6;
            const local = t - i * 4;
            return (
              <ImageGenerator
                key={i}
                width={cell}
                progress={Math.max(0, climb(local, steps))}
                image={local >= steps ? src : null}
                dotSpacing={8}
                radius={16}
                paused={hold}
                colorScheme={scheme(p)}
              />
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

function Preview({ slug, props, typeface }: { slug: string; props: Props; typeface: SkTypeface }) {
  const Demo = DEMOS[slug];
  // A showcase scene fills its slot from the top left, as text in a card does.
  const place = slug.startsWith('show/') ? { flex: 1 } : { flex: 1, alignItems: 'center', justifyContent: 'center' };
  return <View style={place as object}>{Demo ? Demo(props, typeface) : null}</View>;
}

let typefacePromise: Promise<SkTypeface> | null = null;
function loadTypeface() {
  typefacePromise ??= fetch(interUrl)
    .then((r) => r.arrayBuffer())
    .then((buf) => {
      const tf = Skia.Typeface.MakeFreeTypeFaceFromData(Skia.Data.fromBytes(new Uint8Array(buf)));
      if (!tf) throw new Error('Could not read the font');
      return tf;
    });
  return typefacePromise;
}

// The canvases Skia has drawn into: the first draw call on a canvas's
// WebGL context. A shader is compiled on a canvas's first frame, so that
// frame can come a good while after the component is mounted.
const drawn = new WeakSet<HTMLCanvasElement | OffscreenCanvas>();
for (const gl of [WebGLRenderingContext, WebGL2RenderingContext]) {
  for (const name of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements']) {
    const proto = gl.prototype as unknown as Record<string, (...a: unknown[]) => unknown>;
    const call = proto[name];
    if (!call) continue;
    proto[name] = function (this: WebGLRenderingContext, ...a: unknown[]) {
      drawn.add(this.canvas);
      return call.apply(this, a);
    };
  }
}
const frame = () => new Promise((done) => requestAnimationFrame(done));

/**
 * Mounts a live component into `el`; `update` swaps its props. It answers
 * once the component is on screen: every canvas in it drawn (or three
 * seconds gone, whatever happened). A page shows it only then, so its
 * place never stands empty, or half drawn, in between.
 */
export async function mount(el: HTMLElement, slug: string, props: Props) {
  const typeface = await loadTypeface();
  const root = createRoot(el);
  let current = props;
  const render = () => root.render(<Preview slug={slug} props={current} typeface={typeface} />);
  flushSync(render);
  const until = performance.now() + 3000;
  do await frame();
  while (performance.now() < until && [...el.querySelectorAll('canvas')].some((c) => c.width > 0 && !drawn.has(c)));
  return {
    update(next: Props) {
      current = next;
      render();
    },
    unmount: () => root.unmount(),
  };
}
