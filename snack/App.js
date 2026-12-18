// Luce on Expo Snack: the components, one at a time, to try on a phone in
// Expo Go without installing anything. In your app: npm install
// @luce-ui/<name> and import from '@luce-ui/<name>'. In the Snack the imports
// point at luce/, which holds each package's code as published on npm,
// compiled for Expo SDK 58 (Snack's own build of it cannot run there yet).
// Its source is snack/ in github.com/arkaf/luce; `node snack/save.mjs` saves it.
import { useEffect, useState } from 'react';
import { Image, Linking, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useColorScheme } from 'react-native';
import { useSharedValue, withTiming } from 'react-native-reanimated';
import { BotAvatar } from '@luce-ui/bot-avatar';
import { ImageGenerator } from '@luce-ui/image-generator';
import { InputBar } from '@luce-ui/input-bar';
import { ListeningWave } from '@luce-ui/listening-wave';
import { MagicLasso } from '@luce-ui/magic-lasso';
import { ShimmerText } from '@luce-ui/shimmer-text';
import { StreamText } from '@luce-ui/stream-text';
import { WorkingGlow } from '@luce-ui/working-glow';
import LuceLogo from './LuceLogo';

const SITE = 'https://luceui.dev';

const THEME = {
  light: { background: '#FAFAFA', text: '#141416', muted: '#8A8A8F', logo: '#191919', stage: '#EFEFF1', chip: '#E4E4E7', field: '#FFFFFF', fieldText: '#1C1C1E', placeholder: '#8E8E93' },
  dark: { background: '#0A0A0A', text: '#F5F5F5', muted: '#8E8E93', logo: '#F3F0E8', stage: '#141414', chip: '#1F1F21', field: '#1C1C1E', fieldText: '#FFFFFF', placeholder: '#636366' },
};

function useTheme() {
  return useColorScheme() === 'light' ? THEME.light : THEME.dark;
}

// A clock for the demos: a step every `ms`, round and round.
function useLoop(steps, ms) {
  const [t, setT] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setT((x) => (x + 1) % steps), ms);
    return () => clearInterval(id);
  }, [steps, ms]);
  return t;
}

// The site's eight avatars.
const BOTS = [
  { name: 'Satin cloud', bot: { shape: 'cloud', material: 'satin', color: '#F5F5F5', eyes: 'happy', motion: 'float' } },
  { name: 'Furry sphere', bot: { shape: 'sphere', material: 'fur', color: '#FF3EA5', motion: 'float' } },
  { name: 'Clay pyramid', bot: { shape: 'pyramid', material: 'matte', color: '#2E7EFF' } },
  { name: 'Glossy star', bot: { shape: 'star', material: 'glossy', color: '#FFCC00' } },
  { name: 'Glass drop', bot: { shape: 'drop', material: 'glass', color: '#FFFFFF' } },
  { name: 'Glossy cube', bot: { shape: 'cube', material: 'glossy', color: '#34C759', eyes: 'sleepy', eyeColor: '#141416', roundness: 0.45 } },
  { name: 'Glossy heart', bot: { shape: 'heart', material: 'glossy', color: '#FF3B30', eyes: 'round' } },
  { name: 'Carbon hexagon', bot: { shape: 'hexagon', material: 'carbon', color: '#141416', eyes: 'dots', eyeColor: '#FFFFFF', roundness: 0.35 } },
];
const STATES = ['idle', 'thinking', 'listening', 'speaking'];

function BotDemo() {
  const [bot, setBot] = useState(0);
  const [state, setState] = useState(0);
  return (
    <View style={styles.center}>
      <BotAvatar {...BOTS[bot].bot} state={STATES[state]} size={180} />
      <View style={styles.row}>
        <Pill label={BOTS[bot].name} onPress={() => setBot((b) => (b + 1) % BOTS.length)} />
        <Pill label={STATES[state]} onPress={() => setState((s) => (s + 1) % STATES.length)} />
      </View>
    </View>
  );
}

function WaveDemo() {
  // A made-up microphone level.
  const level = useSharedValue(0);
  useEffect(() => {
    const id = setInterval(() => {
      level.value = withTiming(0.2 + Math.random() * 0.8, { duration: 120 });
    }, 140);
    return () => clearInterval(id);
  }, [level]);
  return <ListeningWave level={level} />;
}

function ImageDemo() {
  const t = useLoop(64, 150);
  return <ImageGenerator progress={Math.min(1, t / 40)} image={t >= 40 ? `${SITE}/preview/peony-cream.jpg` : null} />;
}

function LassoDemo() {
  const theme = useTheme();
  const [picked, setPicked] = useState(null);
  return (
    <View style={styles.full}>
      <MagicLasso onSelect={setPicked} onClear={() => setPicked(null)} style={styles.picture}>
        <Image source={{ uri: `${SITE}/preview/velnua-set.jpg` }} style={styles.photo} />
      </MagicLasso>
      <Text style={[styles.note, { color: theme.muted }]}>
        {picked ? `Picked ${Math.round(picked.width)} × ${Math.round(picked.height)} pt` : 'Circle something with a finger'}
      </Text>
    </View>
  );
}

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
    <View style={styles.full}>
      <InputBar
        value={text}
        onChangeText={setText}
        onSend={() => {
          setText('');
          setBusy(true);
        }}
        busy={busy}
        onStop={() => setBusy(false)}
        model={MODELS[model]}
        onModelPress={() => setModel((m) => (m + 1) % MODELS.length)}
        effort={EFFORTS[effort]}
        onEffortPress={() => setEffort((e) => (e + 1) % EFFORTS.length)}
        onPlusPress={() => {}}
        onMicPress={() => {}}
        onVoicePress={() => {}}
      />
    </View>
  );
}

function GlowDemo() {
  const theme = useTheme();
  const t = useLoop(2, 4000);
  return (
    <View style={styles.full}>
      <WorkingGlow active={t === 0}>
        <TextInput
          placeholder="Ask anything"
          placeholderTextColor={theme.placeholder}
          style={[styles.input, { backgroundColor: theme.field, color: theme.fieldText }]}
        />
      </WorkingGlow>
    </View>
  );
}

const ANSWER = 'Based on twelve similar pairs sold this month, list it at £85. Good condition and the original box push it above the median.';
const WORDS = ANSWER.split(' ');

function StreamDemo() {
  const theme = useTheme();
  const t = useLoop(WORDS.length + 12, 160);
  return (
    <View style={styles.full}>
      <StreamText text={WORDS.slice(0, t + 1).join(' ')} textStyle={[styles.answer, { color: theme.text }]} />
    </View>
  );
}

// In the site's order.
const DEMOS = [
  { slug: 'bot-avatar', name: 'Bot avatar', Demo: BotDemo },
  { slug: 'listening-wave', name: 'Listening wave', Demo: WaveDemo },
  { slug: 'image-generator', name: 'Image generator', Demo: ImageDemo },
  { slug: 'magic-lasso', name: 'Magic lasso', Demo: LassoDemo },
  { slug: 'input-bar', name: 'Input bar', Demo: InputDemo },
  { slug: 'shimmer-text', name: 'Thinking text', Demo: () => <ShimmerText text="Thinking…" fontSize={24} /> },
  { slug: 'working-glow', name: 'Working glow', Demo: GlowDemo },
  { slug: 'stream-text', name: 'Stream text', Demo: StreamDemo },
];

function Pill({ label, on = false, onPress }) {
  const theme = useTheme();
  return (
    <Pressable onPress={onPress} style={[styles.pill, { backgroundColor: on ? theme.text : theme.chip }]}>
      <Text style={[styles.pillText, { color: on ? theme.background : theme.text }]}>{label}</Text>
    </Pressable>
  );
}

export default function App() {
  const theme = useTheme();
  const [pick, setPick] = useState(0);
  const { slug, Demo } = DEMOS[pick];
  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <View style={styles.head}>
        <LuceLogo height={26} color={theme.logo} />
        <Text style={[styles.tagline, { color: theme.muted }]}>Components for AI apps</Text>
      </View>
      <View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          {DEMOS.map((d, i) => (
            <Pill key={d.slug} label={d.name} on={i === pick} onPress={() => setPick(i)} />
          ))}
        </ScrollView>
      </View>
      {/* One component at a time: each is a live canvas. Snack's web
          preview has no system fonts for Skia's text: there, the phone. */}
      <View style={[styles.stage, { backgroundColor: theme.stage }]}>
        {Platform.OS === 'web' ? (
          <Text style={[styles.web, { color: theme.text }]}>
            Luce draws on the phone. Scan the QR code with Expo Go, or open luceui.dev to see every component in the browser.
          </Text>
        ) : (
          <Demo key={slug} />
        )}
      </View>
      <Pressable onPress={() => Linking.openURL(`${SITE}/components/${slug}`)} style={styles.foot}>
        <Text style={[styles.install, { color: theme.text }]}>npm install @luce-ui/{slug}</Text>
        <Text style={[styles.link, { color: theme.muted }]}>luceui.dev · free and MIT</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, paddingTop: 64, paddingBottom: 36 },
  head: { paddingHorizontal: 20, gap: 6 },
  tagline: { fontSize: 15 },
  chips: { paddingHorizontal: 20, paddingVertical: 18, gap: 8 },
  pill: { borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8 },
  pillText: { fontSize: 14, fontWeight: '600' },
  stage: { flex: 1, marginHorizontal: 20, borderRadius: 28, padding: 20, justifyContent: 'center', alignItems: 'center', overflow: 'hidden' },
  center: { alignItems: 'center', gap: 20 },
  row: { flexDirection: 'row', gap: 8, flexWrap: 'wrap', justifyContent: 'center' },
  full: { alignSelf: 'stretch' },
  picture: { borderRadius: 20, overflow: 'hidden' },
  photo: { width: '100%', aspectRatio: 3 / 2 },
  note: { textAlign: 'center', marginTop: 12, fontSize: 13 },
  input: { borderRadius: 999, paddingHorizontal: 18, paddingVertical: 14, fontSize: 16 },
  answer: { fontSize: 17, lineHeight: 24 },
  web: { fontSize: 16, lineHeight: 23, textAlign: 'center' },
  foot: { paddingHorizontal: 20, paddingTop: 16, gap: 4 },
  install: { fontFamily: Platform.select({ ios: 'Menlo', default: 'monospace' }), fontSize: 14 },
  link: { fontSize: 13 },
});
