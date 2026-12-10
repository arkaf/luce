import { useEffect, useMemo, useState } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { Skia, type SkTypeface } from '@shopify/react-native-skia';
import { Text, TextInput, View } from 'react-native';
import { useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import { BotAvatar, type BotEyes, type BotMaterial, type BotMotion, type BotShape, type BotState } from '@luce-ui/bot-avatar';
import { InputBar } from '@luce-ui/input-bar';
import { ListeningWave } from '@luce-ui/listening-wave';
import { LiveCaret } from '@luce-ui/live-caret';
import { ShimmerText } from '@luce-ui/shimmer-text';
import { StreamText } from '@luce-ui/stream-text';
import { WorkingGlow } from '@luce-ui/working-glow';
import ArrowUp from 'lucide-react-native/icons/arrow-up';
import Square from 'lucide-react-native/icons/square';
import interUrl from '@expo-google-fonts/inter/600SemiBold/Inter_600SemiBold.ttf?url';

type Props = Record<string, string | number | boolean>;
type Scheme = 'light' | 'dark';

// A colour left on 'auto' is not passed: the component picks it for the scheme.
const col = (v: unknown) => (!v || v === 'auto' ? undefined : String(v));
// The phone's appearance, light or dark, as the page sets it.
const scheme = (p: Props): Scheme => (p.scheme === 'light' ? 'light' : 'dark');
// Text colour inside a textStyle, only when one is picked.
const ink = (p: Props) => (col(p.color) ? { color: col(p.color) } : {});

// Each demo gets the playground's props and plays its own story around them.
// Skia cannot match system fonts on web, so text drawn with Skia gets Inter.
const DEMOS: Record<string, (p: Props, typeface: SkTypeface) => React.JSX.Element> = {
  'shimmer-text': (p, typeface) => (
    <ShimmerText
      typeface={typeface}
      text={String(p.text) || ' '}
      fontSize={Number(p.fontSize)}
      duration={Number(p.duration)}
      bandWidth={Number(p.bandWidth)}
      baseColor={col(p.baseColor)}
      highlightColor={col(p.highlightColor)}
      paused={Boolean(p.paused)}
      colorScheme={scheme(p)}
    />
  ),
  'stream-text': (p) => <StreamDemo {...p} />,
  'live-caret': (p) => <CaretDemo {...p} />,
  'listening-wave': (p) => <WaveDemo {...p} />,
  'bot-avatar': (p) => <BotDemo {...p} />,
  'input-bar': (p) => <InputDemo {...p} />,
  // The showcases above the playgrounds: each component where it would
  // live in an app, on a loop. The page draws the card around it.
  'show/shimmer-chat': (p, typeface) => <ShimmerChat p={p} typeface={typeface} />,
  'show/shimmer-line': (p, typeface) => (
    <ShimmerText typeface={typeface} text={String(p.text)} fontSize={Number(p.fontSize ?? 15)} paused={Boolean(p.hold)} colorScheme={scheme(p)} />
  ),
  'show/stream': (p) => <StreamScene {...p} />,
  'show/caret': (p) => <CaretScene {...p} />,
  'show/wave': (p) => <WaveScene {...p} />,
  'show/input': (p) => <InputDemo {...p} bare />,
  'show/glow-field': (p) => <GlowField {...p} />,
  'show/glow-card': (p) => <GlowCard {...p} />,
  'working-glow': (p) => (
    <WorkingGlow
      active={Boolean(p.active)}
      radius={Number(p.radius)}
      color={col(p.color)}
      strokeWidth={Number(p.strokeWidth)}
      spread={Number(p.spread)}
      duration={Number(p.duration)}
      colorScheme={scheme(p)}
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

function CaretDemo(p: Props) {
  const full = String(p.answer);
  const tick = useTick(55, Boolean(p.typing), full, Boolean(p.hold));
  const cycle = full.length + 40;
  const text = p.typing ? full.slice(0, Math.min(full.length, tick % cycle)) : full;
  return (
    <View style={COLUMN}>
      <LiveCaret
        text={text}
        active={Boolean(p.active)}
        blink={Number(p.blink)}
        caretColor={col(p.caretColor)}
        textStyle={{ fontSize: Number(p.fontSize), lineHeight: Number(p.fontSize) * 1.4, ...ink(p) }}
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
      bars={Number(p.bars)}
      height={Number(p.height)}
      barWidth={Number(p.barWidth)}
      gap={Number(p.gap)}
      duration={Number(p.duration)}
      color={col(p.color)}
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
  return (
    <View style={{ flex: 1 }}>
      {t < thinking ? (
        <ShimmerText typeface={typeface} text={steps[Math.floor(t / stepTicks)]} fontSize={size} paused={Boolean(p.hold)} colorScheme={scheme(p)} />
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

/**
 * A reply being written with the caret at its end. With `bursts`, the text
 * comes a few words at a time with pauses between, as tokens do, and the
 * caret blinks in each pause; first it waits alone, before anything comes.
 * Done, the caret stays a moment, goes, and the reply rests.
 */
function CaretScene(p: Props) {
  const full = String(p.answer);
  const tick = useLoop(p, 45);
  const size = Number(p.fontSize ?? 15);
  // When each character arrives, in ticks.
  const times = useMemo(() => {
    const out: number[] = [];
    let at = p.bursts ? 28 : 6;
    let inBurst = 0;
    for (let i = 0; i < full.length; i++) {
      at += p.bursts ? 0.6 : 1;
      if (p.bursts && full[i] === ' ' && ++inBurst % 4 === 0) at += 14;
      out.push(Math.round(at));
    }
    return out;
  }, [full, p.bursts]);
  const end = (times[times.length - 1] ?? 0) + 1;
  const loop = end + 90;
  const t = tick % loop;
  const shown = full.slice(0, times.filter((x) => x <= t).length);
  return (
    <LiveCaret
      text={shown}
      active={t < end + 40}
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
        bars={Number(p.bars)}
        height={Number(p.height)}
        barWidth={Number(p.barWidth)}
        gap={Number(p.gap)}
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
