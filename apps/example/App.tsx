import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSharedValue, withTiming } from 'react-native-reanimated';
import { BotAvatar, type BotState } from '@luce-ui/bot-avatar';
import { ImageGenerator } from '@luce-ui/image-generator';
import { InputBar } from '@luce-ui/input-bar';
import { ListeningWave } from '@luce-ui/listening-wave';
import { MagicLasso, type LassoArea } from '@luce-ui/magic-lasso';
import { ShimmerText } from '@luce-ui/shimmer-text';
import { StreamText } from '@luce-ui/stream-text';
import { WorkingGlow } from '@luce-ui/working-glow';
import { BotChat } from './BotChat';
import LuceLogo from './LuceLogo';
import { LOGO, useTheme } from './theme';

// The playground: every component, driven by one fake agent run. It
// follows the phone's light or dark mode, and so do the components: none
// of them is given a colour for it.
// Test here in a release build before a component ships:
//   npx expo run:ios --configuration Release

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
    <ScrollView scrollEnabled={scrolls} style={[styles.screen, { backgroundColor: theme.background }]} contentContainerStyle={styles.content}>
      <StatusBar style="auto" />
      <View style={styles.titleRow}>
        <LuceLogo height={LOGO.header} color={theme.logo} />
        <Pressable style={[styles.button, { backgroundColor: theme.button }]} onPress={() => setRun((r) => r + 1)}>
          <Text style={[styles.buttonText, { color: theme.buttonText }]}>Replay</Text>
        </Pressable>
      </View>

      <Section name="Thinking text">
        <ShimmerText text="Thinking…" fontSize={24} />
      </Section>

      <Section name="Stream text">
        <StreamText text={streamed || ' '} textStyle={styles.answer} />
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

      <Section name="Magic lasso">
        <View onTouchStart={() => setScrolls(false)} onTouchEnd={() => setScrolls(true)} onTouchCancel={() => setScrolls(true)}>
          <MagicLasso onSelect={setPicked} onClear={() => setPicked(null)} style={styles.picture}>
            {/* A made-up still life: a plant, a mug and a lemon on a table. */}
            <View style={styles.still}>
              <View style={[styles.table]} />
              <View style={[styles.thing, { left: 34, top: 70, width: 64, height: 96, borderRadius: 18, backgroundColor: '#4F9159' }]} />
              <View style={[styles.thing, { left: 134, top: 104, width: 62, height: 62, borderRadius: 12, backgroundColor: '#F6F3EE' }]} />
              <View style={[styles.thing, { left: 222, top: 136, width: 50, height: 30, borderRadius: 15, backgroundColor: '#F2C230' }]} />
            </View>
          </MagicLasso>
        </View>
        <Text style={[styles.note, { color: theme.muted }]}>
          {picked ? `Picked ${Math.round(picked.width)} × ${Math.round(picked.height)} pt` : 'Circle something'}
        </Text>
      </Section>

      <Section name="Image generator">
        {/* Made with the run: it climbs to 100%, then the product shot opens out of the dots. */}
        <ImageGenerator progress={Math.min(1, tick / 40)} image={tick >= 40 ? require('./assets/peony-cream.jpg') : null} />
      </Section>

      <Section name="Input bar">
        <InputDemo />
      </Section>

      <Section name="Listening wave">
        <ListeningWave level={level} />
      </Section>

      <Section name="Bot avatar">
        <View style={styles.bots}>
          <BotAvatar shape="cube" state={botState} size={72} />
          <BotAvatar shape="star" material="fur" state={botState} color="#6FA8FF" size={72} motion="float" />
          <BotAvatar shape="pyramid" material="metal" state={botState} color="#E8B65A" size={72} motion="wobble" />
          <BotAvatar shape="sphere" material="chrome" state={botState} color="#D8D8DC" size={72} level={level} />
          <BotAvatar shape="cube" material="carbon" state={botState} size={72} motion="hop" />
          <BotAvatar shape="drop" state={botState} color="#5AC8FA" size={72} />
          <BotAvatar shape="cloud" material="satin" state={botState} size={72} motion="float" />
          <BotAvatar shape="heart" state={botState} color="#FF6FAE" eyes="round" size={72} />
          <BotAvatar shape="hexagon" material="matte" state={botState} color="#FF9500" eyes="round" size={72} motion="hop" />
        </View>
      </Section>

      <Section name="Bot avatar in a chat">
        <BotChat />
      </Section>

      <Section name="Bot avatar sizes">
        {/* The sizes it is put at in an app, from a list row to a hero: fur is the costliest to draw. */}
        <View style={styles.sizes}>
          {[24, 32, 48, 64, 96, 128].map((size) => (
            <View key={size} style={styles.size}>
              <BotAvatar shape="cube" material="fur" color="#9B6FD6" state={botState} size={size} />
              <Text style={styles.sizeLabel}>{size}</Text>
            </View>
          ))}
        </View>
      </Section>
    </ScrollView>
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

function Section({ name, children }: { name: string; children: ReactNode }) {
  const theme = useTheme();
  return (
    <View style={styles.section}>
      <Text style={styles.sectionName}>{name}</Text>
      <View style={[styles.stage, { backgroundColor: theme.stage }]}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  bots: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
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
  input: { width: 280, height: 48, borderRadius: 999, paddingHorizontal: 18, fontSize: 16 },
  button: { borderRadius: 999, paddingHorizontal: 18, paddingVertical: 9 },
  buttonText: { fontWeight: '600' },
  picture: { width: 300, height: 220, borderRadius: 24, overflow: 'hidden' },
  still: { flex: 1, backgroundColor: '#E8D8C3' },
  table: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 54, backgroundColor: '#8A5A3C' },
  thing: { position: 'absolute' },
  note: { marginTop: 12, fontSize: 13 },
});
