import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Dimensions, Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type ScrollViewProps } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSharedValue, withTiming } from 'react-native-reanimated';
import { BotAvatar, type BotAvatarProps, type BotState } from '@luce-ui/bot-avatar';
import { ImageGenerator } from '@luce-ui/image-generator';
import { InputBar } from '@luce-ui/input-bar';
import { ListeningWave } from '@luce-ui/listening-wave';
import { MagicLasso, type LassoArea } from '@luce-ui/magic-lasso';
import { ShimmerText } from '@luce-ui/shimmer-text';
import { StreamText } from '@luce-ui/stream-text';
import { ToolCalls, type ToolCall } from '@luce-ui/tool-calls';
import { WorkingGlow } from '@luce-ui/working-glow';
import { BotChat } from './BotChat';
import LuceLogo from './LuceLogo';
import { LOGO, useTheme } from './theme';

// The playground: every component, driven by one fake agent run, in the
// site's order. It follows the phone's light or dark mode, and so do the
// components: none of them is given a colour for it. Only the sections on
// or near the screen are mounted: each is a live canvas, and all of them
// at once is more than a phone should draw.
// Test here in a release build before a component ships:
//   npx expo run:ios --configuration Release

// The site's eight (apps/docs/src/components/BotShowcase.astro), at a
// phone's size: keep the two in step.
const GALLERY: { name: string; bot: BotAvatarProps }[] = [
  { name: 'Satin cloud', bot: { shape: 'cloud', material: 'satin', color: '#F5F5F5', eyes: 'happy', motion: 'float' } },
  { name: 'Furry sphere', bot: { shape: 'sphere', material: 'fur', color: '#FF3EA5', motion: 'float' } },
  { name: 'Clay pyramid', bot: { shape: 'pyramid', material: 'matte', color: '#2E7EFF' } },
  { name: 'Glossy star', bot: { shape: 'star', material: 'glossy', color: '#FFCC00' } },
  { name: 'Glass drop', bot: { shape: 'drop', material: 'glass', color: '#FFFFFF' } },
  { name: 'Glossy cube', bot: { shape: 'cube', material: 'glossy', color: '#34C759', eyes: 'sleepy', eyeColor: '#141416', roundness: 0.45 } },
  { name: 'Glossy heart', bot: { shape: 'heart', material: 'glossy', color: '#FF3B30', eyes: 'round' } },
  { name: 'Carbon hexagon', bot: { shape: 'hexagon', material: 'carbon', color: '#141416', eyes: 'dots', eyeColor: '#FFFFFF', roundness: 0.35 } },
];

// Where the screen is in the page, for the sections to know if they are on it.
const Viewport = createContext({ top: 0, height: Dimensions.get('window').height });

const ANSWER =
  'Based on twelve similar pairs sold this month, list it at £85. Good condition and the original box push it above the median.';

export default function App() {
  const theme = useTheme();
  const [run, setRun] = useState(0);
  const [tick, setTick] = useState(0);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  // The page stops scrolling while a finger draws on the lasso's picture.
  const [scrolls, setScrolls] = useState(true);
  const [picked, setPicked] = useState<LassoArea | null>(null);

  // One clock drives the whole demo: a step every 350 ms.
  useEffect(() => {
    setTick(0);
    timer.current = setInterval(() => setTick((t) => t + 1), 350);
    return () => {
      if (timer.current) clearInterval(timer.current);
    };
  }, [run]);

  const words = ANSWER.split(' ');
  const streamed = words.slice(0, Math.max(0, tick - 14)).join(' ');
  const answering = tick > 14 && tick - 14 < words.length;
  const botState: BotState = tick <= 14 ? 'thinking' : answering ? 'speaking' : 'idle';

  // A fake microphone level for the wave.
  const level = useSharedValue(0);
  useEffect(() => {
    const id = setInterval(() => {
      level.value = withTiming(0.2 + Math.random() * 0.8, { duration: 120 });
    }, 140);
    return () => clearInterval(id);
  }, [level]);

  return (
    <Page scrollEnabled={scrolls} style={[styles.screen, { backgroundColor: theme.background }]} contentContainerStyle={styles.content}>
      <StatusBar style="auto" />
      <View style={styles.titleRow}>
        <LuceLogo height={LOGO.header} color={theme.logo} />
        <Pressable style={[styles.button, { backgroundColor: theme.button }]} onPress={() => setRun((r) => r + 1)}>
          <Text style={[styles.buttonText, { color: theme.buttonText }]}>Replay</Text>
        </Pressable>
      </View>

      <Section name="Bot avatar">
        <View style={styles.bots}>
          {GALLERY.map((g) => (
            <View key={g.name} style={styles.bot}>
              <BotAvatar {...g.bot} size={64} />
              <Text style={[styles.botName, { color: theme.muted }]} numberOfLines={2}>
                {g.name}
              </Text>
            </View>
          ))}
        </View>
      </Section>

      <Section name="Bot avatar in a chat">
        <BotChat />
      </Section>

      <Section name="Bot avatar sizes">
        {/* The sizes it is put at in an app, from a list row to a hero, in the default material, as on the site. */}
        <View style={styles.sizes}>
          {[24, 32, 48, 64, 96, 128].map((size) => (
            <View key={size} style={styles.size}>
              <BotAvatar shape="cube" color="#9B6FD6" state={botState} size={size} />
              <Text style={styles.sizeLabel}>{size}</Text>
            </View>
          ))}
        </View>
      </Section>

      <Section name="Listening wave">
        <ListeningWave level={level} />
      </Section>

      <Section name="Image generator">
        {/* Made with the run: it climbs to 100%, then the product shot opens out of the dots. */}
        <ImageGenerator progress={Math.min(1, tick / 40)} image={tick >= 40 ? require('./assets/peony-cream.jpg') : null} />
      </Section>

      <Section name="Magic lasso">
        <View onTouchStart={() => setScrolls(false)} onTouchEnd={() => setScrolls(true)} onTouchCancel={() => setScrolls(true)}>
          <MagicLasso onSelect={setPicked} onClear={() => setPicked(null)} style={styles.picture}>
            {/* The owner's product line, a photo three by two. */}
            <Image source={require('./assets/velnua-set.jpg')} style={styles.photo} />
          </MagicLasso>
        </View>
        <Text style={[styles.note, { color: theme.muted }]}>
          {picked ? `Picked ${Math.round(picked.width)} × ${Math.round(picked.height)} pt` : 'Circle something'}
        </Text>
      </Section>

      <Section name="Input bar">
        {/* The width of the screen, as in a chat: on its own it is only as wide as its buttons. */}
        <View style={styles.full}>
          <InputDemo />
        </View>
      </Section>

      <Section name="Thinking text">
        <ShimmerText text="Thinking…" fontSize={24} />
      </Section>

      <Section name="Tool calls">
        <ToolCalls calls={toolCallsAt(tick)} />
      </Section>

      <Section name="Working glow">
        <WorkingGlow active={tick < 30}>
          <TextInput
            placeholder="Ask anything"
            placeholderTextColor={theme.placeholder}
            style={[styles.input, { backgroundColor: theme.field, color: theme.fieldText }]}
          />
        </WorkingGlow>
      </Section>

      <Section name="Stream text">
        <StreamText text={streamed || ' '} textStyle={styles.answer} />
      </Section>
    </Page>
  );
}

// The page's scroll view. Where the screen is lives here, not in App: a
// scroll re-renders this and the Sections, never the whole page and every
// component on it.
function Page({ children, ...props }: ScrollViewProps & { children: ReactNode }) {
  const [viewport, setViewport] = useState({ top: 0, height: Dimensions.get('window').height });
  return (
    <Viewport.Provider value={viewport}>
      <ScrollView
        {...props}
        scrollEventThrottle={100}
        onScroll={(e) => {
          const top = e.nativeEvent.contentOffset.y;
          const height = e.nativeEvent.layoutMeasurement.height;
          setViewport((v) => (Math.abs(v.top - top) < 40 && v.height === height ? v : { top, height }));
        }}
      >
        {children}
      </ScrollView>
    </Viewport.Provider>
  );
}

// Type and send: it answers for a moment (the stop button), as a chat would.
// The pills go round three models and three efforts.
const MODELS = ['Fast', 'Thinking', 'Auto'];
const EFFORTS = ['Medium', 'High', 'Low'];

function InputDemo() {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [model, setModel] = useState(0);
  const [effort, setEffort] = useState(0);
  useEffect(() => {
    if (!busy) return;
    const id = setTimeout(() => setBusy(false), 2600);
    return () => clearTimeout(id);
  }, [busy]);
  return (
    <InputBar
      value={text}
      onChangeText={setText}
      onSend={() => {
        setText('');
        setBusy(true);
      }}
      busy={busy}
      onStop={() => setBusy(false)}
      model={MODELS[model % MODELS.length]}
      onModelPress={() => setModel((m) => m + 1)}
      effort={EFFORTS[effort % EFFORTS.length]}
      onEffortPress={() => setEffort((e) => e + 1)}
      onPlusPress={() => {}}
      onMicPress={() => {}}
      onVoicePress={() => {}}
    />
  );
}

// A section mounts its component once it comes near the screen and lets
// it go when it is well past, keeping its height so nothing jumps.
// The agent's tools while it thinks (ticks 1 to 14): a search, the reviews,
// then a booking check that fails once and goes through on the retry.
function toolCallsAt(tick: number): ToolCall[] {
  const calls: ToolCall[] = [];
  if (tick >= 1) calls.push({ id: 'web', label: 'Searching the web', doneLabel: 'Found 9 restaurants', status: tick >= 5 ? 'done' : 'running' });
  if (tick >= 5) calls.push({ id: 'reviews', label: 'Reading the reviews', doneLabel: 'Read 212 reviews', status: tick >= 9 ? 'done' : 'running' });
  if (tick >= 9) {
    const failed = tick >= 10 && tick < 12;
    calls.push({
      id: 'book',
      label: 'Checking Friday at 8pm',
      doneLabel: 'Two tables free at 8pm',
      status: tick >= 14 ? 'done' : failed ? 'error' : 'running',
      detail: tick >= 14 ? undefined : failed ? "The booking page timed out" : tick >= 12 ? 'Trying again' : undefined,
    });
  }
  return calls;
}

function Section({ name, children }: { name: string; children: ReactNode }) {
  const theme = useTheme();
  const { top, height } = useContext(Viewport);
  const [at, setAt] = useState<{ y: number; h: number } | null>(null);
  const [stageH, setStageH] = useState(0);
  const live = at !== null && at.y < top + height * 1.5 && at.y + at.h > top - height * 0.5;
  return (
    <View
      style={styles.section}
      onLayout={(e) => {
        const { y, height: h } = e.nativeEvent.layout;
        setAt((a) => (a && a.y === y && a.h === h ? a : { y, h }));
      }}
    >
      <Text style={styles.sectionName}>{name}</Text>
      <View
        style={[styles.stage, { backgroundColor: theme.stage }, !live && stageH ? { height: stageH } : null]}
        onLayout={(e) => {
          if (live) setStageH(e.nativeEvent.layout.height);
        }}
      >
        {live ? children : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bots: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', rowGap: 14 },
  bot: { width: 72, alignItems: 'center', gap: 4 },
  botName: { fontSize: 11, lineHeight: 13, textAlign: 'center' },
  sizes: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end', gap: 16 },
  size: { alignItems: 'center', gap: 6 },
  sizeLabel: { color: '#8E8E93', fontSize: 12, fontVariant: ['tabular-nums'] },
  screen: { flex: 1 },
  content: { padding: 20, paddingTop: 72, paddingBottom: 80, gap: 20 },
  titleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  section: { gap: 8 },
  sectionName: { color: '#8E8E93', fontSize: 13, fontWeight: '600' },
  stage: { minHeight: 120, borderRadius: 28, padding: 20, justifyContent: 'center', alignItems: 'center' },
  answer: { fontSize: 16, lineHeight: 23 },
  full: { alignSelf: 'stretch' },
  input: { width: 280, height: 48, borderRadius: 999, paddingHorizontal: 18, fontSize: 16 },
  button: { borderRadius: 999, paddingHorizontal: 18, paddingVertical: 9 },
  buttonText: { fontWeight: '600' },
  picture: { width: 300, height: 200, borderRadius: 24, overflow: 'hidden' },
  photo: { width: 300, height: 200, backgroundColor: '#FFFFFF' },
  note: { marginTop: 12, fontSize: 13 },
});
