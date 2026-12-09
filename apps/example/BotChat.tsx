import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  FadeIn,
  FadeInDown,
  FadeOut,
  LinearTransition,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import { BotAvatar, type BotState } from '@luce-ui/bot-avatar';
import { useTheme } from './theme';

// Liquid Glass where iOS has it (26 and later); a frost in the theme elsewhere.
const GLASS = isLiquidGlassAvailable();

// BotAvatar in a chat: its portrait with its name under it, the name
// growing into what it is doing while it works, and the conversation below.
// A made-up assistant and request, on a loop.

const NAME = 'Nova';
const ASK = 'Can you move my 3pm to Friday?';
const STEPS = ['Checking your calendar', 'Finding a free slot'];
const REPLY = 'Done: Friday at 3pm is free for everyone, and the new invite is out.';

const WORDS = REPLY.split(' ');
const ASKED = 1400;
const WORKING = 2200;
const STEP = 1500;
const REPLYING = WORKING + STEPS.length * STEP;
const WORD = 110;
const DONE = REPLYING + WORDS.length * WORD;
const LOOP = DONE + 3800;

export function BotChat() {
  const c = useTheme().chat;
  const [ms, setMs] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setMs((m) => (m + 100) % LOOP), 100);
    return () => clearInterval(id);
  }, []);

  const asked = ms >= ASKED;
  const working = ms >= WORKING && ms < REPLYING;
  const replying = ms >= REPLYING && ms < DONE;
  const state: BotState = working ? 'thinking' : replying ? 'speaking' : 'idle';
  const status = working ? STEPS[Math.min(STEPS.length - 1, Math.floor((ms - WORKING) / STEP))] : replying ? 'Replying' : '';
  const reply = ms >= REPLYING ? WORDS.slice(0, Math.floor((ms - REPLYING) / WORD) + 1).join(' ') : '';

  // The portrait steps back a little to make room for the status.
  const busy = useSharedValue(0);
  useEffect(() => {
    busy.value = withSpring(status ? 1 : 0, { damping: 14, stiffness: 160 });
  }, [status, busy]);
  const portrait = useAnimatedStyle(() => ({ transform: [{ scale: 1 - 0.14 * busy.value }] }));

  return (
    <View style={[styles.screen, { backgroundColor: c.screen }]}>
      <View style={styles.who}>
        <Animated.View style={[styles.frame, { backgroundColor: c.frame }, portrait]}>
          <View style={[styles.crop, { backgroundColor: c.crop }]}>
            <View style={styles.bot}>
              <BotAvatar shape="sphere" material="fur" color="#F1E4D1" size={200} state={state} accessibilityLabel={`${NAME}, ${state}`} />
            </View>
          </View>
        </Animated.View>
        {/* The pill springs to the size of what it holds; the status fades over the change. */}
        <Animated.View layout={LinearTransition.springify().damping(15).stiffness(170)} style={styles.pill}>
          {GLASS ? <GlassView glassEffectStyle="regular" style={styles.glass} /> : <View style={[styles.glass, styles.frost, { backgroundColor: c.frost, borderColor: c.frostLine }]} />}
          <Text style={[styles.name, { color: c.name }]}>{NAME}</Text>
          {status ? (
            <Animated.View key={status} entering={FadeIn.delay(140).duration(220)} exiting={FadeOut.duration(120)} style={styles.statusRow}>
              <Pulse color={c.pulse} />
              <Text style={[styles.status, { color: c.status }]}>{status}</Text>
            </Animated.View>
          ) : null}
        </Animated.View>
      </View>
      <View style={styles.thread}>
        {asked ? (
          <Animated.Text entering={FadeInDown.springify().damping(15)} style={[styles.msg, styles.me, { color: c.text, backgroundColor: c.me }]}>
            {ASK}
          </Animated.Text>
        ) : null}
        {working ? (
          <Animated.View entering={FadeIn} exiting={FadeOut.duration(120)} style={[styles.msg, styles.them, styles.typing, { backgroundColor: c.them }]}>
            {[0, 1, 2].map((i) => (
              <Dot key={i} index={i} color={c.dot} />
            ))}
          </Animated.View>
        ) : null}
        {reply ? (
          <Animated.Text entering={FadeInDown.springify().damping(15)} style={[styles.msg, styles.them, { color: c.text, backgroundColor: c.them }]}>
            {reply}
          </Animated.Text>
        ) : null}
      </View>
    </View>
  );
}

function Pulse({ color }: { color: string }) {
  const k = useSharedValue(1);
  useEffect(() => {
    k.value = withRepeat(withSequence(withTiming(0.55, { duration: 550 }), withTiming(1, { duration: 550 })), -1);
  }, [k]);
  const style = useAnimatedStyle(() => ({ opacity: k.value, transform: [{ scale: k.value }] }));
  return <Animated.View style={[styles.pulse, { backgroundColor: color }, style]} />;
}

function Dot({ index, color }: { index: number; color: string }) {
  const y = useSharedValue(0);
  useEffect(() => {
    y.value = withDelay(index * 150, withRepeat(withSequence(withTiming(-3, { duration: 300 }), withTiming(0, { duration: 300 }), withTiming(0, { duration: 600 })), -1));
  }, [y, index]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }], opacity: 0.55 - y.value * 0.15 }));
  return <Animated.View style={[styles.dot, { backgroundColor: color }, style]} />;
}

const styles = StyleSheet.create({
  screen: { width: '100%', maxWidth: 380, borderRadius: 32, backgroundColor: '#FAFAFA', paddingTop: 28, paddingHorizontal: 18, paddingBottom: 22, gap: 22 },
  // Room for the pill at its tallest, so the screen never jumps.
  who: { alignItems: 'center', minHeight: 196 },
  frame: {
    width: 120,
    height: 120,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    transformOrigin: 'bottom',
    // In front of the pill, which tucks under it.
    zIndex: 2,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 10 },
  },
  crop: { flex: 1, borderRadius: 999, overflow: 'hidden', backgroundColor: '#F4F4F5' },
  // Larger than its frame, as in a portrait: the frame crops it below.
  bot: { position: 'absolute', left: -40, top: -26 },
  pill: {
    // As wide as the portrait and about half as tall, tucked 10 under it.
    marginTop: -10,
    minWidth: 120,
    zIndex: 1,
    alignItems: 'center',
    gap: 2,
    // No clipping: on iOS it would take the shadow away.
    borderRadius: 999,
    paddingHorizontal: 24,
    // As much room under the text as between it and the portrait's edge.
    paddingTop: 21,
    paddingBottom: 11,
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
  },
  glass: { ...StyleSheet.absoluteFill, borderRadius: 999 },
  frost: { backgroundColor: '#FFFFFFD9', borderWidth: StyleSheet.hairlineWidth, borderColor: '#FFFFFF' },
  name: { color: '#141416', fontSize: 22, lineHeight: 26, fontWeight: '600', letterSpacing: -0.3 },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  pulse: { width: 7, height: 7, borderRadius: 999, backgroundColor: '#A5A5AA' },
  status: { color: '#8A8A8F', fontSize: 14 },
  thread: { gap: 10, minHeight: 172 },
  msg: { maxWidth: '84%', paddingHorizontal: 17, paddingVertical: 11, borderRadius: 22, fontSize: 15, lineHeight: 21, color: '#141416', overflow: 'hidden' },
  me: { alignSelf: 'flex-end', backgroundColor: '#E9EAEE' },
  them: { alignSelf: 'flex-start', backgroundColor: '#F0F0F2' },
  typing: { flexDirection: 'row', gap: 5, paddingVertical: 15, paddingHorizontal: 18 },
  dot: { width: 7, height: 7, borderRadius: 999, backgroundColor: '#7C7C82' },
});
