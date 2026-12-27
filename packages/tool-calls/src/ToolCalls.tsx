import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  useColorScheme,
  type LayoutChangeEvent,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

export type ToolCallStatus = 'running' | 'done' | 'error';

export type ToolCall = {
  /** The same for the whole call: it keys the row. */
  id: string;
  /** What it is doing while it runs: 'Searching the web'. */
  label: string;
  /** What it did, once done: 'Read 14 sources'. Default: the label. */
  doneLabel?: string;
  /** A quieter second line: the query, the file, why it failed. */
  detail?: string;
  status: ToolCallStatus;
  /** Your icon for the tool, about 15 points, shown before the label. */
  icon?: ReactNode;
};

export type ToolCallsProps = {
  /** The calls so far, oldest first. Add to it and change a call's status as the agent goes. */
  calls: ToolCall[];
  /**
   * Fold into one line once no call is running ("Used 3 tools"), which
   * opens them again on a tap. A new running call opens it by itself. If a
   * call failed, the line comes after a longer wait (the agent may retry)
   * and the rows stay open under it, the reason in view. Default true.
   */
  foldWhenDone?: boolean;
  /** The folded line. Default "Used N tools", and how many failed. */
  summary?: string;
  /** Folded or open, if you hold it yourself. Leave it out and it folds on its own. */
  folded?: boolean;
  /** Called with the new state when the folded line is tapped. */
  onFoldedChange?: (folded: boolean) => void;
  /** Labels and marks. Default '#1C1C1E' in light, '#F5F5F5' in dark. */
  color?: string;
  /** Details, the line between steps, the ring. Default '#8E8E93'. */
  mutedColor?: string;
  /** The mark of a call that failed, and only that. Default '#FF3B30' in light, '#FF453A' in dark. */
  errorColor?: string;
  /** Style for the labels; the details and the folded line follow its font. */
  textStyle?: StyleProp<TextStyle>;
  /**
   * Light or dark: which default colours to use. Default: the system's
   * appearance, from useColorScheme. Colours you pass win in both.
   */
  colorScheme?: 'light' | 'dark';
  style?: StyleProp<ViewStyle>;
};

const INK = { dark: '#F5F5F5', light: '#1C1C1E' };
const ERROR = { dark: '#FF453A', light: '#FF3B30' };
const MUTED = '#8E8E93';
/** The mark's box, and the ring in it. */
const MARK = 18;
const RING = 14;
/** How long the last tick shows before the steps fold away. */
const FOLD_AFTER = 900;
/**
 * How long a failed call waits, with nothing running, before it counts as
 * the end: long enough for the agent to try again without the folded line
 * flashing up in between.
 */
const FAILED_AFTER = 2500;

/**
 * The tools an agent calls, one row each: a turning ring and a breathing
 * label while it runs, a tick and what it found when it is done, a small
 * cross when it failed, with no red text and no shake. Once nothing is
 * running the rows fold into one line, which opens them again; after a
 * failure they stay open under it.
 * Reduce Motion stills the ring and the breathing and drops the slides.
 */
export function ToolCalls({
  calls,
  foldWhenDone = true,
  summary,
  folded,
  onFoldedChange,
  color,
  mutedColor = MUTED,
  errorColor,
  textStyle,
  colorScheme,
  style,
}: ToolCallsProps) {
  const system = useColorScheme();
  const scheme = colorScheme ?? (system === 'light' ? 'light' : 'dark');
  const ink = color ?? (StyleSheet.flatten(textStyle)?.color as string | undefined) ?? INK[scheme];
  const bad = errorColor ?? ERROR[scheme];
  const reduce = useReducedMotion();

  const running = calls.some((c) => c.status === 'running');
  const settled = calls.length > 0 && !running;
  const failed = calls.filter((c) => c.status === 'error').length;
  const line =
    summary ?? `Used ${calls.length} tool${calls.length === 1 ? '' : 's'}${failed ? `, ${failed} failed` : ''}`;

  // Over a moment after the last call settles, so its tick is seen; longer
  // after a failure, which the agent may retry. Then the summary line comes,
  // and the rows fold under it unless one failed: its reason stays in view.
  // Open again the moment something runs.
  const [over, setOver] = useState(false);
  const [ownFolded, setOwnFolded] = useState(false);
  useEffect(() => {
    if (!settled || !foldWhenDone) {
      setOver(false);
      setOwnFolded(false);
      return;
    }
    const t = setTimeout(
      () => {
        setOver(true);
        setOwnFolded(failed === 0);
      },
      reduce ? 0 : failed ? FAILED_AFTER : FOLD_AFTER,
    );
    return () => clearTimeout(t);
  }, [settled, failed, foldWhenDone, reduce]);
  const showHeader = settled && foldWhenDone && over;
  const isFolded = showHeader && (folded ?? ownFolded);

  const toggle = () => {
    const next = !isFolded;
    if (folded === undefined) setOwnFolded(next);
    onFoldedChange?.(next);
  };

  // The height follows what is shown: the folded line, the rows, or both.
  // The content lies on top, at its own height, and the box grows to it.
  const [headerH, setHeaderH] = useState(0);
  const [listH, setListH] = useState(0);
  const target = (showHeader ? headerH : 0) + (isFolded ? 0 : listH);
  const height = useSharedValue(-1);
  const open = useSharedValue(isFolded ? 0 : 1);
  useEffect(() => {
    const ease = { duration: 300, easing: Easing.out(Easing.cubic) };
    if (height.value < 0 || reduce) height.value = target;
    else height.value = withTiming(target, ease);
    open.value = reduce ? (isFolded ? 0 : 1) : withTiming(isFolded ? 0 : 1, ease);
  }, [target, isFolded, reduce, height, open]);
  const box = useAnimatedStyle(() => ({ height: Math.max(0, height.value) }));
  const listStyle = useAnimatedStyle(() => ({ opacity: open.value }));
  const chevron = useAnimatedStyle(() => ({ transform: [{ rotate: `${-45 + 90 * open.value}deg` }] }));

  const flat = StyleSheet.flatten(textStyle) ?? {};
  const fontSize = flat.fontSize ?? 15;
  const detailStyle = { fontFamily: flat.fontFamily, fontSize: Math.round(fontSize * 0.87), lineHeight: Math.round(fontSize * 1.2), color: mutedColor };

  return (
    <Animated.View style={[styles.box, box, style]}>
      <View style={styles.content}>
        {showHeader && (
          <Pressable
            onPress={toggle}
            onLayout={(e: LayoutChangeEvent) => setHeaderH(e.nativeEvent.layout.height)}
            style={styles.header}
            accessibilityRole="button"
            accessibilityState={{ expanded: !isFolded }}
            accessibilityLabel={line}
          >
            <Text style={[styles.label, textStyle, { color: mutedColor }]}>{line}</Text>
            <Animated.View style={[styles.chevron, { borderColor: mutedColor }, chevron]} />
          </Pressable>
        )}
        <Animated.View
          style={[showHeader && styles.under, listStyle]}
          onLayout={(e: LayoutChangeEvent) => setListH(e.nativeEvent.layout.height)}
          pointerEvents={isFolded ? 'none' : 'auto'}
        >
          {calls.map((call, i) => (
            <Row
              key={call.id}
              call={call}
              last={i === calls.length - 1}
              ink={ink}
              muted={mutedColor}
              bad={bad}
              reduce={reduce}
              textStyle={textStyle}
              detailStyle={detailStyle}
            />
          ))}
        </Animated.View>
      </View>
    </Animated.View>
  );
}

type RowProps = {
  call: ToolCall;
  last: boolean;
  ink: string;
  muted: string;
  bad: string;
  reduce: boolean;
  textStyle?: StyleProp<TextStyle>;
  detailStyle: TextStyle;
};

function Row({ call, last, ink, muted, bad, reduce, textStyle, detailStyle }: RowProps) {
  const { status } = call;
  const label = status === 'done' ? call.doneLabel ?? call.label : call.label;

  // In: up from a few points below, fading in.
  const enter = useSharedValue(reduce ? 1 : 0);
  useEffect(() => {
    if (!reduce) enter.value = withTiming(1, { duration: 320, easing: Easing.out(Easing.cubic) });
  }, [enter, reduce]);
  const rowIn = useAnimatedStyle(() => ({ opacity: enter.value, transform: [{ translateY: 6 * (1 - enter.value) }] }));

  // The ring turns and the label breathes while it runs.
  const spin = useSharedValue(0);
  const breath = useSharedValue(1);
  useEffect(() => {
    if (status === 'running' && !reduce) {
      spin.value = 0;
      spin.value = withRepeat(withTiming(360, { duration: 900, easing: Easing.linear }), -1, false);
      breath.value = withRepeat(withSequence(withTiming(0.5, { duration: 800 }), withTiming(1, { duration: 800 })), -1, false);
    } else {
      cancelAnimation(spin);
      cancelAnimation(breath);
      breath.value = reduce ? 1 : withTiming(1, { duration: 200 });
    }
  }, [status, reduce, spin, breath]);

  // Each mark comes in on its own: the arc while it runs, the tick or the
  // cross after, sprung from small.
  const arc = useSharedValue(status === 'running' ? 1 : 0);
  const tick = useSharedValue(status === 'done' ? 1 : 0);
  const cross = useSharedValue(status === 'error' ? 1 : 0);
  useEffect(() => {
    const to = (v: number) => (reduce ? v : withTiming(v, { duration: 180 }));
    const pop = (v: number) => (reduce ? v : v ? withSpring(1, { damping: 12, stiffness: 260, mass: 0.6 }) : withTiming(0, { duration: 120 }));
    arc.value = to(status === 'running' ? 1 : 0);
    tick.value = pop(status === 'done' ? 1 : 0);
    cross.value = pop(status === 'error' ? 1 : 0);
  }, [status, reduce, arc, tick, cross]);

  const arcStyle = useAnimatedStyle(() => ({ opacity: arc.value, transform: [{ rotate: `${spin.value}deg` }] }));
  const tickStyle = useAnimatedStyle(() => ({
    opacity: Math.min(1, tick.value),
    transform: [{ scale: 0.4 + 0.6 * tick.value }],
  }));
  const crossStyle = useAnimatedStyle(() => ({
    opacity: Math.min(1, cross.value),
    transform: [{ scale: 0.4 + 0.6 * cross.value }],
  }));
  const labelStyle = useAnimatedStyle(() => ({ opacity: breath.value }));

  const said = status === 'running' ? 'running' : status === 'done' ? 'done' : 'failed';
  return (
    <Animated.View
      style={[styles.row, rowIn]}
      accessible
      accessibilityLabel={`${label}, ${said}${call.detail ? `. ${call.detail}` : ''}`}
    >
      <View style={styles.rail}>
        <View style={styles.mark}>
          <View style={[styles.ring, { borderColor: status === 'error' ? bad : muted, opacity: 0.35 }]} />
          <Animated.View style={[styles.ring, { borderColor: 'transparent', borderTopColor: ink }, arcStyle]} />
          <Animated.View style={[styles.centre, tickStyle]}>
            <View style={[styles.tick, { borderColor: ink }]} />
          </Animated.View>
          <Animated.View style={[styles.centre, crossStyle]}>
            <View style={[styles.bar, { backgroundColor: bad, transform: [{ rotate: '45deg' }] }]} />
            <View style={[styles.bar, { backgroundColor: bad, transform: [{ rotate: '-45deg' }] }]} />
          </Animated.View>
        </View>
        {!last && <View style={[styles.thread, { backgroundColor: muted }]} />}
      </View>
      <View style={[styles.body, !last && styles.gap]}>
        <View style={styles.titleRow}>
          {call.icon ? <View style={styles.icon}>{call.icon}</View> : null}
          <Animated.Text style={[styles.label, textStyle, { color: ink, flexShrink: 1 }, labelStyle]}>{label}</Animated.Text>
        </View>
        {call.detail ? <Text style={[styles.detail, detailStyle]}>{call.detail}</Text> : null}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  box: { overflow: 'hidden', alignSelf: 'stretch' },
  content: { position: 'absolute', top: 0, left: 0, right: 0 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingBottom: 2, alignSelf: 'flex-start' },
  under: { paddingTop: 12 },
  chevron: { width: 6, height: 6, borderRightWidth: 1.6, borderBottomWidth: 1.6, marginTop: -1 },
  row: { flexDirection: 'row', gap: 10 },
  rail: { width: MARK, alignItems: 'center' },
  mark: { width: MARK, height: MARK + 2, alignItems: 'center', justifyContent: 'center' },
  ring: { position: 'absolute', width: RING, height: RING, borderRadius: RING / 2, borderWidth: 1.6 },
  centre: { position: 'absolute', width: RING, height: RING, alignItems: 'center', justifyContent: 'center' },
  tick: { width: 4.5, height: 8, borderRightWidth: 1.7, borderBottomWidth: 1.7, marginTop: -1.5, transform: [{ rotate: '45deg' }] },
  bar: { position: 'absolute', width: 8, height: 1.7, borderRadius: 1 },
  thread: { flex: 1, width: 1.5, borderRadius: 1, opacity: 0.3, marginTop: 2, marginBottom: 0 },
  body: { flex: 1, minHeight: MARK + 2, justifyContent: 'flex-start' },
  gap: { paddingBottom: 14 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 7, minHeight: MARK + 2 },
  icon: { width: 15, height: 15, alignItems: 'center', justifyContent: 'center', opacity: 0.75 },
  label: { fontSize: 15, lineHeight: 20, fontWeight: '500' },
  detail: { marginTop: 1 },
});
