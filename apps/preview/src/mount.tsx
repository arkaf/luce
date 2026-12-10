import { useEffect, useState } from 'react';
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
 * plays a turn on a loop: the + opens and closes, the prompt is typed, sent
 * and answered (the stop button), then the model changes. Otherwise it is
 * yours to type in: send, and it answers for a moment.
 */
function InputDemo(p: Props) {
  const prompt = String(p.prompt);
  const auto = Boolean(p.typing);
  const tick = useTick(45, auto, prompt, Boolean(p.hold));
  const model = String(p.model);
  const models = model ? [model, model === 'Thinking' ? 'Fast' : 'Thinking'] : [];

  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [plusOpen, setPlusOpen] = useState(false);
  const [modelAt, setModelAt] = useState(0);
  useEffect(() => {
    if (!busy) return;
    const id = setTimeout(() => setBusy(false), 2600);
    return () => clearTimeout(id);
  }, [busy]);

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
        plusOpen: t >= 6 && t < 18,
        model: models.length ? models[(turn + (t >= answeredAt + 10 ? 1 : 0)) % models.length] : undefined,
      }
    : { text, busy, plusOpen, model: models.length ? models[modelAt % models.length] : undefined };

  return (
    <View style={{ flex: 1, width: '100%', justifyContent: 'flex-end', paddingHorizontal: 10, paddingBottom: 26 }}>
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
        onPlusPress={() => setPlusOpen((o) => !o)}
        plusOpen={shown.plusOpen}
        onMicPress={() => {}}
        onVoicePress={() => {}}
        radius={Number(p.radius)}
        maxLines={Number(p.maxLines)}
        backgroundColor={col(p.backgroundColor)}
        accentColor={col(p.accentColor)}
        colorScheme={scheme(p)}
      />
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
  return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>{Demo ? Demo(props, typeface) : null}</View>;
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

/** Mounts a live component into `el`; `update` swaps its props. */
export async function mount(el: HTMLElement, slug: string, props: Props) {
  const typeface = await loadTypeface();
  const root = createRoot(el);
  let current = props;
  const render = () => root.render(<Preview slug={slug} props={current} typeface={typeface} />);
  render();
  return {
    update(next: Props) {
      current = next;
      render();
    },
    unmount: () => root.unmount(),
  };
}
