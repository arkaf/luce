import { useEffect, useRef, useState, type ComponentRef, type ReactNode, type Ref } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useColorScheme,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type StyleProp,
  type TextInputContentSizeChangeEvent,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  interpolateColor,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
// Lucide's icons, one module each, so only these six are bundled.
import ArrowUp from 'lucide-react-native/icons/arrow-up';
import AudioLines from 'lucide-react-native/icons/audio-lines';
import ChevronDown from 'lucide-react-native/icons/chevron-down';
import Mic from 'lucide-react-native/icons/mic';
import Plus from 'lucide-react-native/icons/plus';
import Square from 'lucide-react-native/icons/square';

export type InputBarLabels = {
  plus: string;
  model: string;
  effort: string;
  mic: string;
  send: string;
  stop: string;
  voice: string;
};

export type InputBarProps = {
  /** What is typed. */
  value: string;
  onChangeText: (text: string) => void;
  /** The send button, with the text trimmed. Clear `value` yourself. */
  onSend?: (text: string) => void;
  /** The agent is answering: the round button turns into stop. */
  busy?: boolean;
  /** The stop button, while `busy`. */
  onStop?: () => void;
  /** Default 'Ask anything'. */
  placeholder?: string;
  /** The model's name, in a pill after the +. Leave it out for no pill. */
  model?: string;
  /** The pill: open your model picker. */
  onModelPress?: () => void;
  /**
   * How hard the model thinks, in a second pill after the model's: the
   * level, e.g. 'Medium', after the word Effort (labels.effort). Leave it
   * out for no pill. Where the bar is too narrow for both pills the word
   * goes and the level stays; narrower still, the pills scroll sideways.
   */
  effort?: string;
  /** The effort pill: open your picker (Low, Medium, High). */
  onEffortPress?: () => void;
  /** The + on the left: open your attachments menu. Leave it out for no +. */
  onPlusPress?: () => void;
  /** The + turns into × while your menu is open. */
  plusOpen?: boolean;
  /** Dictation, a microphone on the right. Leave it out for no microphone. */
  onMicPress?: () => void;
  /**
   * Voice mode: while the field is empty the round button shows a
   * waveform and calls this. Leave it out and the round button is send,
   * dimmed until there is text.
   */
  onVoicePress?: () => void;
  /** Voice mode is on: the waveform on the round button moves. */
  listening?: boolean;
  /** Buttons of yours, on the right before the microphone. */
  actions?: ReactNode;
  /** Lines the field grows to before it scrolls. Default 6. */
  maxLines?: number;
  /** Corner radius of the bar. Default 28. The buttons are always round. */
  radius?: number;
  /** The bar. Default '#1C1C1E' in dark, '#FFFFFF' in light. */
  backgroundColor?: string;
  /** The text and the icons. Default '#FFFFFF' in dark, '#1C1C1E' in light. */
  textColor?: string;
  /** The round button. Default the text colour; its icon is black or white, whichever shows. */
  accentColor?: string;
  /**
   * Read by screen readers, in English by default: pass yours to translate
   * them. `effort` is also the word shown before the effort's level.
   */
  labels?: Partial<InputBarLabels>;
  editable?: boolean;
  autoFocus?: boolean;
  /** The TextInput, to focus it or blur it. */
  inputRef?: Ref<ComponentRef<typeof TextInput>>;
  /** Anything else for the TextInput. */
  inputProps?: Omit<TextInputProps, 'value' | 'onChangeText' | 'placeholder' | 'multiline' | 'editable' | 'autoFocus'>;
  /**
   * Light or dark: which default colours to use. Default: the system's
   * appearance, from useColorScheme. Colours you pass win in both.
   */
  colorScheme?: 'light' | 'dark';
  style?: StyleProp<ViewStyle>;
};

const PALETTE = {
  dark: {
    background: '#1C1C1E',
    text: '#FFFFFF',
    placeholder: '#8E8E93',
    border: 'rgba(255, 255, 255, 0.1)',
    focus: 'rgba(255, 255, 255, 0.24)',
    soft: 'rgba(255, 255, 255, 0.08)',
  },
  light: {
    background: '#FFFFFF',
    text: '#1C1C1E',
    placeholder: '#8E8E93',
    border: 'rgba(0, 0, 0, 0.1)',
    focus: 'rgba(0, 0, 0, 0.24)',
    soft: 'rgba(0, 0, 0, 0.05)',
  },
};

const LABELS: InputBarLabels = {
  plus: 'Add',
  model: 'Model',
  effort: 'Effort',
  mic: 'Dictate',
  send: 'Send',
  stop: 'Stop',
  voice: 'Voice mode',
};

const FONT = 16;
const LINE = 22;
const BUTTON = 36;
const PILL = 32;
const PILL_PAD = 12;
// Lucide's chevron-down at 16: its stroke spans x 4 to 12 of the box, so
// the box sits 4 in from where the stroke should end.
const CHEVRON = { size: 16, inset: 4, gap: 2 };
const ICON = 20;
const GAP = 6;
// Between the effort pill's word and its level.
const WORD_GAP = 5;

/** A pill's width for a name `text` wide: its padding and its chevron. */
const pillWidth = (text: number) => text + PILL_PAD * 2 + CHEVRON.gap + CHEVRON.size - CHEVRON.inset;
const EASE = Easing.out(Easing.cubic);
const WEB = Platform.OS === 'web';

/** Black or white, whichever shows on `color`: a hex colour, else white. */
function inkOn(color: string) {
  const hex = color.trim().replace('#', '');
  const full = hex.length === 3 ? hex.replace(/./g, (c) => c + c) : hex.slice(0, 6);
  if (!/^[0-9a-f]{6}$/i.test(full)) return '#FFFFFF';
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16) / 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.6 ? '#000000' : '#FFFFFF';
}

/**
 * The composer of an AI chat: the field on top, growing line by line; under
 * it a + and the model's pill on the left, your buttons, a microphone and
 * one round button on the right that turns between voice, send and stop.
 * Every change moves: the + turns into ×, the pill's name rolls over to the
 * next and its width follows, the round button's icon morphs. The default
 * colours follow light and dark mode.
 */
export function InputBar({
  value,
  onChangeText,
  onSend,
  busy = false,
  onStop,
  placeholder = 'Ask anything',
  model,
  onModelPress,
  effort,
  onEffortPress,
  onPlusPress,
  plusOpen = false,
  onMicPress,
  onVoicePress,
  listening = false,
  actions,
  maxLines = 6,
  radius = 28,
  backgroundColor,
  textColor,
  accentColor,
  labels: labelsProp,
  editable = true,
  autoFocus,
  inputRef,
  inputProps,
  colorScheme,
  style,
}: InputBarProps) {
  const system = useColorScheme();
  const palette = PALETTE[colorScheme ?? (system === 'light' ? 'light' : 'dark')];
  const text = textColor ?? palette.text;
  const accent = accentColor ?? text;
  const labels = { ...LABELS, ...labelsProp };
  const reduce = useReducedMotion();

  const hasText = value.trim().length > 0;
  const mode: Mode = busy ? 'stop' : hasText || !onVoicePress ? 'send' : 'voice';
  const disabled = mode === 'send' && !hasText;
  const press = () => {
    if (mode === 'stop') onStop?.();
    else if (mode === 'voice') onVoicePress?.();
    else if (hasText) onSend?.(value.trim());
  };

  // The field grows a line at a time up to maxLines, then scrolls. Its
  // height eases; the text inside is laid out at the new height at once.
  // On a phone the TextInput says how tall its text is. On the web a
  // textarea never reports less than its own height, so it would not
  // shrink back: there the same text, unseen, is measured instead.
  const lines = Math.max(1, Math.round(maxLines));
  const [inputHeight, setInputHeight] = useState(LINE);
  const fieldHeight = useSharedValue(LINE);
  const grow = (contentHeight: number) => {
    const h = Math.min(LINE * lines, Math.max(LINE, Math.ceil(contentHeight)));
    if (h === inputHeight) return;
    setInputHeight(h);
    fieldHeight.value = reduce ? h : withTiming(h, { duration: 170, easing: EASE });
  };
  const onContentSizeChange = (e: TextInputContentSizeChangeEvent) => {
    if (!WEB) grow(e.nativeEvent.contentSize.height);
  };
  const fieldStyle = useAnimatedStyle(() => ({ height: fieldHeight.value }));

  // The pills' names, measured unseen, and the room the pills have between
  // the + and the buttons on the right. The effort pill drops its word
  // where both pills would not fit with it, and the pills scroll sideways
  // where even that is too wide.
  const [sizes, setSizes] = useState({ model: 0, effort: 0, word: 0 });
  const [room, setRoom] = useState(0);
  const measured = (key: keyof typeof sizes) => (e: LayoutChangeEvent) => {
    const w = Math.ceil(e.nativeEvent.layout.width);
    setSizes((now) => (now[key] === w ? now : { ...now, [key]: w }));
  };
  const parts = [model ? pillWidth(sizes.model) : 0, effort ? pillWidth(sizes.effort) : 0].filter(Boolean);
  const lean = parts.reduce((a, b) => a + b, 0) + GAP * Math.max(0, parts.length - 1);
  const word = sizes.word + WORD_GAP;
  const showWord = room > 0 && lean + word <= room;
  const crowded = room > 0 && lean + (showWord ? word : 0) > room;
  // Where they scroll, the side with more of them fades into the bar.
  const [edges, setEdges] = useState({ start: false, end: true });
  const scrolledX = useRef(0);
  const fadeEdges = (x: number, content: number, view: number) => {
    scrolledX.current = x;
    const start = x > 1;
    const end = x + view < content - 1;
    setEdges((now) => (now.start === start && now.end === end ? now : { start, end }));
  };
  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { contentOffset, contentSize, layoutMeasurement } = e.nativeEvent;
    fadeEdges(contentOffset.x, contentSize.width, layoutMeasurement.width);
  };
  const surface = backgroundColor ?? palette.background;

  // The edge lights up a little while the field has focus.
  const focus = useSharedValue(0);
  const { border, focus: focusBorder } = palette;
  const barStyle = useAnimatedStyle(() => ({
    borderColor: interpolateColor(focus.value, [0, 1], [border, focusBorder]),
  }));

  return (
    <Animated.View
      style={[
        styles.bar,
        { borderRadius: radius, backgroundColor: surface },
        barStyle,
        style,
      ]}
    >
      <Animated.View style={[styles.field, fieldStyle]}>
        {WEB ? (
          <Text
            style={[styles.input, styles.mirror]}
            onLayout={(e) => grow(e.nativeEvent.layout.height)}
            accessible={false}
            importantForAccessibility="no"
            accessibilityElementsHidden
          >
            {/* A last character, so a final new line counts. */}
            {(value || placeholder || ' ') + '\u200b'}
          </Text>
        ) : null}
        <TextInput
          ref={inputRef}
          {...inputProps}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={palette.placeholder}
          multiline
          // A textarea starts two rows tall on the web: one, and it grows.
          {...(WEB ? { numberOfLines: 1 } : null)}
          editable={editable}
          autoFocus={autoFocus}
          scrollEnabled={inputHeight >= LINE * lines}
          onContentSizeChange={(e) => {
            onContentSizeChange(e);
            inputProps?.onContentSizeChange?.(e);
          }}
          onFocus={(e) => {
            focus.value = withTiming(1, { duration: 180 });
            inputProps?.onFocus?.(e);
          }}
          onBlur={(e) => {
            focus.value = withTiming(0, { duration: 220 });
            inputProps?.onBlur?.(e);
          }}
          style={[styles.input, { height: inputHeight, color: text }, inputProps?.style]}
        />
      </Animated.View>
      {/* The pills' names, where nothing narrows them, never seen. */}
      <View style={styles.measureBox} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        {model ? (
          <Text style={styles.pillText} numberOfLines={1} onLayout={measured('model')}>
            {model}
          </Text>
        ) : null}
        {effort ? (
          <>
            <Text style={styles.pillText} numberOfLines={1} onLayout={measured('effort')}>
              {effort}
            </Text>
            <Text style={[styles.pillText, styles.pillWord]} numberOfLines={1} onLayout={measured('word')}>
              {labels.effort}
            </Text>
          </>
        ) : null}
      </View>
      <View style={styles.row}>
        {onPlusPress ? (
          <Tap onPress={onPlusPress} label={labels.plus} soft={palette.soft} round>
            <PlusIcon open={plusOpen} color={text} reduce={reduce} />
          </Tap>
        ) : null}
        <View style={styles.left}>
          <ScrollView
            horizontal
            contentContainerStyle={styles.leftContent}
            scrollEnabled={crowded}
            showsHorizontalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            onScroll={onScroll}
            onContentSizeChange={(w) => fadeEdges(scrolledX.current, w, room)}
            scrollEventThrottle={32}
            onLayout={(e) => setRoom(Math.floor(e.nativeEvent.layout.width))}
          >
            {model ? (
              <Pill
                value={model}
                valueWidth={sizes.model}
                ready={room > 0}
                onPress={onModelPress}
                a11y={`${labels.model}: ${model}`}
                color={text}
                soft={palette.soft}
                reduce={reduce}
              />
            ) : null}
            {effort ? (
              <Pill
                value={effort}
                valueWidth={sizes.effort}
                word={labels.effort}
                wordWidth={sizes.word}
                showWord={showWord}
                ready={room > 0}
                onPress={onEffortPress}
                a11y={`${labels.effort}: ${effort}`}
                color={text}
                muted={palette.placeholder}
                soft={palette.soft}
                reduce={reduce}
              />
            ) : null}
          </ScrollView>
          {crowded && edges.start ? <Fade color={surface} side="start" /> : null}
          {crowded && edges.end ? <Fade color={surface} side="end" /> : null}
        </View>
        {actions}
        {onMicPress ? (
          <Tap onPress={onMicPress} label={labels.mic} soft={palette.soft} round>
            <Mic size={ICON} color={text} strokeWidth={2} />
          </Tap>
        ) : null}
        <RoundButton
          mode={mode}
          disabled={disabled}
          listening={listening}
          accent={accent}
          ink={inkOn(accent)}
          onPress={press}
          label={mode === 'stop' ? labels.stop : mode === 'voice' ? labels.voice : labels.send}
          reduce={reduce}
        />
      </View>
    </Animated.View>
  );
}

type Mode = 'voice' | 'send' | 'stop';

/** A button that sinks a little under the finger and springs back. */
function Tap({
  onPress,
  label,
  disabled,
  soft,
  round,
  children,
}: {
  onPress?: () => void;
  label: string;
  disabled?: boolean;
  soft?: string;
  round?: boolean;
  children: ReactNode;
}) {
  const scale = useSharedValue(1);
  const pressed = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || !onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: disabled || !onPress }}
      hitSlop={4}
      onPressIn={() => {
        scale.value = withTiming(0.88, { duration: 90 });
      }}
      onPressOut={() => {
        scale.value = withSpring(1, { damping: 14, stiffness: 320 });
      }}
    >
      {({ pressed: down }) => (
        <Animated.View style={[round ? styles.round : null, down && soft ? { backgroundColor: soft } : null, pressed]}>
          {children}
        </Animated.View>
      )}
    </Pressable>
  );
}

/** A rounded bar centred at (x, y) of its icon's box. */
function bar(w: number, h: number, x: number, y: number, color: string): ViewStyle {
  return {
    position: 'absolute',
    left: x - w / 2,
    top: y - h / 2,
    width: w,
    height: h,
    borderRadius: 999,
    backgroundColor: color,
  };
}

function PlusIcon({ open, color, reduce }: { open: boolean; color: string; reduce: boolean }) {
  const turn = useSharedValue(open ? 1 : 0);
  useEffect(() => {
    turn.value = reduce ? (open ? 1 : 0) : withSpring(open ? 1 : 0, { damping: 13, stiffness: 220 });
  }, [open, reduce, turn]);
  const turned = useAnimatedStyle(() => ({ transform: [{ rotate: `${turn.value * 45}deg` }] }));
  // Lucide's plus, turned an eighth: a ×.
  return (
    <Animated.View style={[styles.icon, turned]}>
      <Plus size={ICON} color={color} strokeWidth={2} />
    </Animated.View>
  );
}

/** The edge of the pills where they scroll: strips that thicken into the bar. */
const FADE = [0.04, 0.1, 0.18, 0.28, 0.4, 0.52, 0.64, 0.76, 0.87, 0.95, 1, 1];
function Fade({ color, side }: { color: string; side: 'start' | 'end' }) {
  const strips = side === 'end' ? FADE : [...FADE].reverse();
  return (
    <View style={[styles.fade, side === 'end' ? styles.fadeEnd : styles.fadeStart]} pointerEvents="none">
      {strips.map((opacity, i) => (
        <View key={i} style={[styles.fadeStrip, { backgroundColor: color, opacity }]} />
      ))}
    </View>
  );
}

/**
 * A name in a pill, the model's or the effort's. A new name rolls up into
 * place as the old one leaves, and the pill's width eases to fit it. The
 * effort's pill says its word (Effort) before the level while there is
 * room, and lets it go, the level sliding over, when there is not.
 */
function Pill({
  value,
  valueWidth,
  word,
  wordWidth = 0,
  showWord = false,
  ready,
  onPress,
  a11y,
  color,
  muted,
  soft,
  reduce,
}: {
  value: string;
  valueWidth: number;
  word?: string;
  wordWidth?: number;
  showWord?: boolean;
  ready: boolean;
  onPress?: () => void;
  a11y: string;
  color: string;
  muted?: string;
  soft: string;
  reduce: boolean;
}) {
  const [names, setNames] = useState({ now: value, before: '' });
  const roll = useSharedValue(1);
  useEffect(() => {
    if (value === names.now) return;
    setNames({ now: value, before: names.now });
    roll.value = 0;
    roll.value = reduce ? 1 : withTiming(1, { duration: 280, easing: EASE });
  }, [value, names.now, reduce, roll]);

  // Its width, and how far in the name sits: the word's room, or none.
  const leadTo = word && showWord && wordWidth ? wordWidth + WORD_GAP : 0;
  const target = ready && valueWidth ? pillWidth(valueWidth) + leadTo : 0;
  const width = useSharedValue(0);
  const lead = useSharedValue(leadTo);
  useEffect(() => {
    if (!target) return;
    const first = width.value === 0;
    width.value = first || reduce ? target : withTiming(target, { duration: 220, easing: EASE });
    lead.value = first || reduce ? leadTo : withTiming(leadTo, { duration: 220, easing: EASE });
  }, [target, leadTo, reduce, width, lead]);

  const full = wordWidth + WORD_GAP;
  const sized = useAnimatedStyle(() => (width.value > 0 ? { width: width.value, opacity: 1 } : { opacity: 0 }));
  const wordStyle = useAnimatedStyle(() => ({ opacity: full > WORD_GAP ? Math.min(1, lead.value / full) : 0 }));
  const leaving = useAnimatedStyle(() => ({
    opacity: 1 - roll.value,
    transform: [{ translateX: lead.value }, { translateY: -9 * roll.value }],
  }));
  const arriving = useAnimatedStyle(() => ({
    opacity: roll.value * roll.value,
    transform: [{ translateX: lead.value }, { translateY: 9 * (1 - roll.value) }],
  }));
  return (
    <Tap onPress={onPress} label={a11y}>
      <Animated.View style={[styles.pill, { backgroundColor: soft }, sized]}>
        {word ? (
          <Animated.Text style={[styles.pillText, styles.pillWord, styles.pillLabel, { color: muted ?? color }, wordStyle]} numberOfLines={1}>
            {word}
          </Animated.Text>
        ) : null}
        {names.before ? (
          <Animated.Text style={[styles.pillText, styles.pillLabel, { color }, leaving]} numberOfLines={1}>
            {names.before}
          </Animated.Text>
        ) : null}
        <Animated.Text style={[styles.pillText, styles.pillLabel, { color }, arriving]} numberOfLines={1}>
          {names.now}
        </Animated.Text>
        <View style={styles.chevron}>
          <ChevronDown size={CHEVRON.size} color={color} strokeWidth={2.5} />
        </View>
      </Animated.View>
    </Tap>
  );
}

/**
 * The round button on the right: a waveform for voice mode, an arrow to
 * send, a square to stop. The icons cross over as it changes, and it gives
 * a small pop.
 */
function RoundButton({
  mode,
  disabled,
  listening,
  accent,
  ink,
  onPress,
  label,
  reduce,
}: {
  mode: Mode;
  disabled: boolean;
  listening: boolean;
  accent: string;
  ink: string;
  onPress: () => void;
  label: string;
  reduce: boolean;
}) {
  const voice = useSharedValue(mode === 'voice' ? 1 : 0);
  const send = useSharedValue(mode === 'send' ? 1 : 0);
  const stop = useSharedValue(mode === 'stop' ? 1 : 0);
  const pop = useSharedValue(1);
  const dim = useSharedValue(disabled ? 0.35 : 1);
  const first = useRef(true);
  useEffect(() => {
    const to = (on: boolean) => (reduce ? (on ? 1 : 0) : withTiming(on ? 1 : 0, { duration: 230, easing: EASE }));
    voice.value = to(mode === 'voice');
    send.value = to(mode === 'send');
    stop.value = to(mode === 'stop');
    if (first.current) {
      first.current = false;
      return;
    }
    if (!reduce) pop.value = withSequence(withTiming(0.86, { duration: 90 }), withSpring(1, { damping: 11, stiffness: 300 }));
  }, [mode, reduce, voice, send, stop, pop]);
  useEffect(() => {
    dim.value = reduce ? (disabled ? 0.35 : 1) : withTiming(disabled ? 0.35 : 1, { duration: 180 });
  }, [disabled, reduce, dim]);

  const body = useAnimatedStyle(() => ({ opacity: dim.value, transform: [{ scale: pop.value }] }));
  const voiceStyle = useAnimatedStyle(() => ({ opacity: voice.value, transform: [{ scale: 0.6 + 0.4 * voice.value }] }));
  const sendStyle = useAnimatedStyle(() => ({
    opacity: send.value,
    transform: [{ translateY: 6 * (1 - send.value) }, { scale: 0.7 + 0.3 * send.value }],
  }));
  const stopStyle = useAnimatedStyle(() => ({
    opacity: stop.value,
    transform: [{ scale: 0.4 + 0.6 * stop.value }, { rotate: `${-90 * (1 - stop.value)}deg` }],
  }));

  return (
    <Tap onPress={onPress} label={label} disabled={disabled}>
      <Animated.View style={[styles.round, { backgroundColor: accent }, body]}>
        <Animated.View style={[styles.icon, styles.stack, voiceStyle]}>
          <Waveform color={ink} moving={listening && mode === 'voice'} reduce={reduce} />
        </Animated.View>
        <Animated.View style={[styles.icon, styles.stack, sendStyle]}>
          <ArrowUp size={ICON} color={ink} strokeWidth={2.5} />
        </Animated.View>
        <Animated.View style={[styles.icon, styles.stack, stopStyle]}>
          {/* Lucide's square, filled: at 15 its 18 units are 11 points. */}
          <View style={styles.stopIcon}>
            <Square size={15} color={ink} fill={ink} strokeWidth={0} />
          </View>
        </Animated.View>
      </Animated.View>
    </Tap>
  );
}

// Lucide's audio-lines, line by line, in its 24 units: x, and where each
// line starts and ends.
const AUDIO_LINES = [
  [2, 10, 13],
  [6, 6, 17],
  [10, 3, 21],
  [14, 8, 15],
  [18, 5, 18],
  [22, 10, 13],
];

/**
 * Lucide's audio-lines. While voice mode listens its lines ripple, one after
 * the other: drawn then as views, at the icon's own sizes and places, since
 * an icon's paths cannot be moved one by one.
 */
function Waveform({ color, moving, reduce }: { color: string; moving: boolean; reduce: boolean }) {
  if (!moving || reduce) return <AudioLines size={ICON} color={color} strokeWidth={2.5} />;
  const k = ICON / 24;
  const stroke = 2.5 * k;
  return (
    <View style={styles.icon}>
      {AUDIO_LINES.map(([x, y1, y2], i) => (
        <WaveBar key={i} index={i} width={stroke} height={(y2 - y1) * k + stroke} x={x * k} y={((y1 + y2) / 2) * k} color={color} />
      ))}
    </View>
  );
}

function WaveBar({ index, width, height, x, y, color }: { index: number; width: number; height: number; x: number; y: number; color: string }) {
  const k: SharedValue<number> = useSharedValue(1);
  useEffect(() => {
    k.value = withDelay(
      index * 90,
      withRepeat(withSequence(withTiming(0.45, { duration: 260 }), withTiming(1.1, { duration: 260 })), -1, true),
    );
    return () => cancelAnimation(k);
  }, [index, k]);
  const s = useAnimatedStyle(() => ({ transform: [{ scaleY: k.value }] }));
  return <Animated.View style={[bar(width, height, x, y, color), s]} />;
}

const styles = StyleSheet.create({
  bar: {
    borderWidth: StyleSheet.hairlineWidth,
    borderCurve: 'continuous',
    overflow: 'hidden',
  },
  field: {
    marginTop: 14,
    marginHorizontal: 18,
    overflow: 'hidden',
  },
  input: {
    fontSize: FONT,
    lineHeight: LINE,
    padding: 0,
    paddingTop: 0,
    paddingBottom: 0,
    margin: 0,
    textAlignVertical: 'top',
    // The web's focus ring: the bar's own edge shows focus instead.
    outlineStyle: 'none',
  } as object,
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: GAP,
    paddingHorizontal: 8,
    paddingTop: 10,
    paddingBottom: 8,
  },
  // The pills: all the room the buttons either side leave. Of no width of
  // its own, so the pills never make the bar wider than its place.
  left: { flex: 1, width: 0, height: BUTTON },
  leftContent: { height: BUTTON, alignItems: 'center', gap: GAP },
  fade: { position: 'absolute', top: 0, bottom: 0, width: 36, flexDirection: 'row' },
  fadeEnd: { right: 0 },
  fadeStart: { left: 0 },
  fadeStrip: { flex: 1 },
  round: {
    width: BUTTON,
    height: BUTTON,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: { width: ICON, height: ICON },
  stack: { position: 'absolute', left: (BUTTON - ICON) / 2, top: (BUTTON - ICON) / 2 },
  stopIcon: { width: ICON, height: ICON, alignItems: 'center', justifyContent: 'center' },
  pill: {
    height: PILL,
    borderRadius: 999,
    overflow: 'hidden',
  },
  pillText: { fontSize: 14, fontWeight: '600', lineHeight: PILL },
  pillWord: { fontWeight: '500' },
  // Wide enough never to cut a name short while the pill's width eases;
  // the pill clips what is beyond it.
  pillLabel: { position: 'absolute', left: PILL_PAD, top: 0, width: 400 },
  // Wide, so no name wraps; unseen and never touched.
  measureBox: { position: 'absolute', left: 0, top: 0, width: 2000, alignItems: 'flex-start', opacity: 0, pointerEvents: 'none' },
  mirror: { position: 'absolute', left: 0, right: 0, top: 0, opacity: 0, pointerEvents: 'none' },
  chevron: { position: 'absolute', right: PILL_PAD - CHEVRON.inset, top: (PILL - CHEVRON.size) / 2 + 1 },
});
