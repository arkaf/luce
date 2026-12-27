import { useEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { Skia, type SkTypeface } from '@shopify/react-native-skia';
import { Image, Text, TextInput, View } from 'react-native';
import { useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import { BotAvatar, type BotEyes, type BotMaterial, type BotMotion, type BotShape, type BotState } from '@luce-ui/bot-avatar';
import { ImageGenerator } from '@luce-ui/image-generator';
import { InputBar } from '@luce-ui/input-bar';
import { ListeningWave } from '@luce-ui/listening-wave';
import { MagicLasso, type LassoArea } from '@luce-ui/magic-lasso';
import { ShimmerText } from '@luce-ui/shimmer-text';
import { StreamText } from '@luce-ui/stream-text';
import { ToolCalls, type ToolCall } from '@luce-ui/tool-calls';
import { WorkingGlow } from '@luce-ui/working-glow';
import ArrowUp from 'lucide-react-native/icons/arrow-up';
import CalendarCheck from 'lucide-react-native/icons/calendar-check';
import FileSearch from 'lucide-react-native/icons/file-search';
import FlaskConical from 'lucide-react-native/icons/flask-conical';
import Globe from 'lucide-react-native/icons/globe';
import Pencil from 'lucide-react-native/icons/pencil';
import Star from 'lucide-react-native/icons/star';
import Square from 'lucide-react-native/icons/square';
import interUrl from '@expo-google-fonts/inter/600SemiBold/Inter_600SemiBold.ttf?url';
// The owner's own product shots: the cream every generation demo makes, the
// whole line for the lasso, and each product of the line on white for the
// grid's four takes.
import creamUrl from './samples/peony-cream.jpg?url';
import setUrl from './samples/velnua-set.jpg?url';
import balmUrl from './samples/peony-balm.jpg?url';
import cleanserUrl from './samples/peony-cleanser.jpg?url';
import serumUrl from './samples/peony-serum.jpg?url';

type Props = Record<string, string | number | boolean>;
type Scheme = 'light' | 'dark';

// A colour left on 'auto' is not passed: the component picks it for the scheme.
const col = (v: unknown) => (!v || v === 'auto' ? undefined : String(v));
/** A colour, or a gradient's colours joined by commas. */
const cols = (v: unknown) => {
  const c = col(v);
  return c && c.includes(',') ? c.split(',') : c;
};
// The phone's appearance, light or dark, as the page sets it.
const scheme = (p: Props): Scheme => (p.scheme === 'light' ? 'light' : 'dark');
// The thinking glyph's colours, those picked; none left on auto.
const glyph = (p: Props) => {
  const list = [p.from, p.via, p.to].map(col).filter((c): c is string => !!c);
  return list.length ? list : undefined;
};
// The glow's three colours, tail to head.
const glowColors = (p: Props) => [String(p.from), String(p.via), String(p.to)];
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
  'tool-calls': (p) => <ToolsDemo {...p} />,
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
  'show/tools': (p) => <ToolsScene {...p} />,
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

// Tool calls: an agent's run, told in tenths of a second. Each step starts
// running at `from` and is done at `to`; one can fail for a while on the
// way (`fails`), then run again with `retry` under it.
type Step = {
  id: string;
  icon: typeof Globe;
  label: string;
  doneLabel: string;
  detail?: string;
  doneDetail?: string;
  from: number;
  to: number;
  fails?: [number, number];
  failDetail?: string;
  retry?: string;
};
const RUNS: Record<string, Step[]> = {
  dinner: [
    { id: 'web', icon: Globe, label: 'Searching the web', doneLabel: 'Found 9 restaurants', detail: 'Quiet tables for four, Friday', from: 4, to: 22 },
    { id: 'reviews', icon: Star, label: 'Reading the reviews', doneLabel: 'Read 212 reviews', from: 25, to: 41 },
    {
      id: 'book',
      icon: CalendarCheck,
      label: 'Checking Friday at 8pm',
      doneLabel: 'Two tables free at 8pm',
      from: 44,
      to: 76,
      fails: [52, 62],
      failDetail: "Hanami's booking page timed out",
      retry: 'Trying again',
    },
  ],
  code: [
    { id: 'read', icon: FileSearch, label: 'Reading the repo', doneLabel: 'Read 38 files', from: 4, to: 20 },
    { id: 'edit', icon: Pencil, label: 'Editing checkout.ts', doneLabel: 'Edited checkout.ts', doneDetail: '+12 −4', from: 23, to: 36 },
    {
      id: 'test',
      icon: FlaskConical,
      label: 'Running the tests',
      doneLabel: 'All 214 tests pass',
      from: 39,
      to: 74,
      fails: [50, 60],
      failDetail: 'checkout.test.ts: 1 failed',
      retry: 'Fixing the rounding, trying again',
    },
  ],
};
/** How long a run lasts, the fold and a rest included, in tenths. */
const runLength = (steps: Step[], rest: number) => steps[steps.length - 1].to + 10 + rest;

function callsAt(steps: Step[], t: number, failing: boolean, icon: (s: Step) => React.ReactNode): ToolCall[] {
  const calls: ToolCall[] = [];
  for (const s of steps) {
    if (t < s.from) break;
    const base = { id: s.id, label: s.label, doneLabel: s.doneLabel, icon: icon(s) };
    if (t >= s.to) calls.push({ ...base, status: 'done', detail: s.doneDetail });
    else if (failing && s.fails && t >= s.fails[0] && t < s.fails[1]) calls.push({ ...base, status: 'error', detail: s.failDetail });
    else if (failing && s.fails && t >= s.fails[1]) calls.push({ ...base, status: 'running', detail: s.retry });
    else calls.push({ ...base, status: 'running', detail: s.detail });
  }
  return calls;
}

function ToolsDemo(p: Props) {
  const steps = RUNS.dinner;
  const loop = runLength(steps, 30);
  const tick = useTick(100, true, `${p.failing}`, Boolean(p.hold));
  const t = tick % loop;
  const size = Number(p.fontSize);
  const muted = col(p.mutedColor) ?? '#8E8E93';
  const calls = callsAt(steps, t, Boolean(p.failing), (s) => (p.icons ? <s.icon size={Math.round(size)} color={muted} strokeWidth={2} /> : undefined));
  return (
    <View style={COLUMN}>
      <ToolCalls
        key={Math.floor(tick / loop)}
        calls={calls}
        foldWhenDone={Boolean(p.foldWhenDone)}
        color={col(p.color)}
        mutedColor={col(p.mutedColor)}
        errorColor={col(p.errorColor)}
        textStyle={{ fontSize: size, lineHeight: Math.round(size * 1.35) }}
        colorScheme={scheme(p)}
      />
    </View>
  );
}

/** A run in a card: the steps, then, once they fold, the answer streams in under them. */
function ToolsScene(p: Props) {
  const steps = RUNS[String(p.run ?? 'dinner')];
  const words = String(p.answer ?? '').split(/\s+/).filter(Boolean);
  const loop = runLength(steps, 10) + Math.round(words.length * 1.1) + 30;
  const tick = useLoop(p, 100);
  const t = tick % loop;
  const size = Number(p.fontSize ?? 15);
  const muted = '#8E8E93';
  const calls = callsAt(steps, t, true, (s) => <s.icon size={size} color={muted} strokeWidth={2} />);
  const answerFrom = steps[steps.length - 1].to + 10;
  const shown = t >= answerFrom ? words.slice(0, Math.floor((t - answerFrom) / 1.1) + 1).join(' ') : '';
  return (
    <View style={{ flex: 1, gap: 12 }}>
      <ToolCalls key={Math.floor(tick / loop)} calls={calls} textStyle={{ fontSize: size, lineHeight: Math.round(size * 1.35), ...PAGE_FONT }} colorScheme={scheme(p)} />
      {words.length > 0 && shown ? (
        <StreamText key={`a${Math.floor(tick / loop)}`} text={shown} textStyle={{ fontSize: size, lineHeight: size * 1.45, ...PAGE_FONT }} colorScheme={scheme(p)} />
      ) : null}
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
      color={cols(p.color)}
      colorScheme={scheme(p)}
      // 'auto': the avatar picks its own eyes.
      eyeColor={col(p.eyeColor)}
      eyes={String(p.eyes ?? 'pill') as BotEyes}
      roundness={Number(p.roundness)}
      size={size}
      speed={Number(p.speed)}
      paused={Boolean(p.paused)}
      name={p.name ? String(p.name) : undefined}
      // The monster's own mouth stays unless one is asked for elsewhere.
      mouth={p.mouth ? true : undefined}
      // Off where a page asks (the chat's bot stands on its own pill), and
      // by default under a name.
      shadow={p.shadow === false ? false : undefined}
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

// Magic lasso: the owner's own product line to circle, a photo three by
// two. Where each product sits, as fractions of the picture: a finger's
// circle picks the nearest, and the demo circles them in turn.
const THINGS = [
  { name: 'cream', x: 0.43, y: 0.685, rx: 0.19, ry: 0.25 },
  { name: 'serum', x: 0.7, y: 0.545, rx: 0.1, ry: 0.38 },
  { name: 'cleanser', x: 0.158, y: 0.468, rx: 0.11, ry: 0.43 },
  { name: 'lip balm', x: 0.879, y: 0.635, rx: 0.07, ry: 0.29 },
];
const ANSWERS: Record<string, string> = {
  cream: 'White Peony Cream: the last step, after the serum. A little, warmed between the fingers.',
  serum: 'White Peony Serum: three or four drops after cleansing, before the cream.',
  cleanser: 'White Peony Cleanser: one pump on damp skin, morning and night, then rinse.',
  'lip balm': 'White Peony Lip Balm: for dry lips, small enough for a pocket.',
};
const LASSO_LABEL = 'Circle part of the image to select it';
// The photo's own shape: the boxes keep it, so the fractions above hold.
const PHOTO_RATIO = 1.5;

function ProductShot({ width, height }: { width: number; height: number }) {
  return <Image source={{ uri: setUrl }} resizeMode="cover" style={{ width, height, backgroundColor: '#FFFFFF' }} />;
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
        // A loop a little squarer than an ellipse, as a hand draws round a
        // bottle: it keeps the corners in without reaching past the photo.
        const round = (v: number) => Math.sign(v) * Math.pow(Math.abs(v), 0.6);
        const way = Array.from({ length: steps + 1 }, (_, n) => {
          const a = begin + (n / steps) * Math.PI * 2.12;
          const wobble = 1 + 0.05 * Math.sin(n * 0.55);
          return at(t.x * width + round(Math.cos(a)) * t.rx * width * wobble, t.y * height + round(Math.sin(a)) * t.ry * height * wobble);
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
        <ProductShot width={width} height={height} />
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
      <LassoStill p={p} width={353} height={Math.round(353 / PHOTO_RATIO)} onPick={setPicked} />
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
      <LassoStill p={p} width={w} height={Math.round(w / PHOTO_RATIO)} onPick={setPicked} />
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

const TAKES = [balmUrl, cleanserUrl, serumUrl, creamUrl];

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

/** The line's four products made at once, each at its own pace, then all four start again. */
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
          {TAKES.map((src, i) => {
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
