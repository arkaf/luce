import { useEffect, useRef, useState, type ComponentRef, type ReactNode, type Ref } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  useColorScheme,
  type LayoutChangeEvent,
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

export type InputBarLabels = {
  plus: string;
  model: string;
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
  /** Read by screen readers, in English by default: pass yours to translate them. */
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
const CHEVRON = { w: 10, h: 6, gap: 6 };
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
        { borderRadius: radius, backgroundColor: backgroundColor ?? palette.background },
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
      <View style={styles.row}>
        {onPlusPress ? (
          <Tap onPress={onPlusPress} label={labels.plus} soft={palette.soft} round>
            <PlusIcon open={plusOpen} color={text} reduce={reduce} />
          </Tap>
        ) : null}
        {model ? (
          <ModelPill label={model} onPress={onModelPress} a11y={`${labels.model}: ${model}`} color={text} soft={palette.soft} reduce={reduce} />
        ) : null}
        <View style={styles.spacer} />
        {actions}
        {onMicPress ? (
          <Tap onPress={onMicPress} label={labels.mic} soft={palette.soft} round>
            <MicIcon color={text} />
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

/** A rounded bar centred at (x, y) of its icon's box, turned by `deg`. */
function bar(w: number, h: number, x: number, y: number, color: string, deg = 0): ViewStyle {
  return {
    position: 'absolute',
    left: x - w / 2,
    top: y - h / 2,
    width: w,
    height: h,
    borderRadius: 999,
    backgroundColor: color,
    transform: deg ? [{ rotate: `${deg}deg` }] : undefined,
  };
}

function PlusIcon({ open, color, reduce }: { open: boolean; color: string; reduce: boolean }) {
  const turn = useSharedValue(open ? 1 : 0);
  useEffect(() => {
    turn.value = reduce ? (open ? 1 : 0) : withSpring(open ? 1 : 0, { damping: 13, stiffness: 220 });
  }, [open, reduce, turn]);
  const turned = useAnimatedStyle(() => ({ transform: [{ rotate: `${turn.value * 45}deg` }] }));
  return (
    <Animated.View style={[styles.icon, turned]}>
      <View style={bar(2, 16, 10, 10, color)} />
      <View style={bar(16, 2, 10, 10, color)} />
    </Animated.View>
  );
}

function MicIcon({ color }: { color: string }) {
  return (
    <View style={styles.icon}>
      <View style={{ position: 'absolute', left: 6, top: 1, width: 8, height: 11.5, borderRadius: 999, borderWidth: 2, borderColor: color }} />
      <View
        style={{
          position: 'absolute',
          left: 3,
          top: 6.5,
          width: 14,
          height: 8,
          borderLeftWidth: 2,
          borderRightWidth: 2,
          borderBottomWidth: 2,
          borderColor: color,
          borderBottomLeftRadius: 7,
          borderBottomRightRadius: 7,
        }}
      />
      <View style={bar(2, 4, 10, 16.3, color)} />
      <View style={bar(8, 2, 10, 18.3, color)} />
    </View>
  );
}

/** Two arms meeting at the bottom, the way a list opens. */
function Chevron({ color }: { color: string }) {
  const arm = 6.2;
  const d = (arm / 2) * Math.SQRT1_2;
  return (
    <View style={{ width: CHEVRON.w, height: CHEVRON.h }}>
      <View style={bar(1.8, arm, 5 - d, 4.6 - d, color, -45)} />
      <View style={bar(1.8, arm, 5 + d, 4.6 - d, color, 45)} />
    </View>
  );
}

/**
 * The model's name in a pill. A new name rolls up into place as the old one
 * leaves, and the pill's width eases to fit it, measured off-screen.
 */
function ModelPill({
  label,
  onPress,
  a11y,
  color,
  soft,
  reduce,
}: {
  label: string;
  onPress?: () => void;
  a11y: string;
  color: string;
  soft: string;
  reduce: boolean;
}) {
  const [names, setNames] = useState({ now: label, before: '' });
  const roll = useSharedValue(1);
  const width = useSharedValue(0);
  useEffect(() => {
    if (label === names.now) return;
    setNames({ now: label, before: names.now });
    roll.value = 0;
    roll.value = reduce ? 1 : withTiming(1, { duration: 280, easing: EASE });
  }, [label, names.now, reduce, roll]);
  const measure = (e: LayoutChangeEvent) => {
    const target = Math.ceil(e.nativeEvent.layout.width) + PILL_PAD * 2 + CHEVRON.gap + CHEVRON.w;
    // A little ahead of the names, so a longer one has room as it arrives.
    width.value = width.value === 0 || reduce ? target : withTiming(target, { duration: 220, easing: EASE });
  };
  const sized = useAnimatedStyle(() => (width.value > 0 ? { width: width.value, opacity: 1 } : { opacity: 0 }));
  const leaving = useAnimatedStyle(() => ({ opacity: 1 - roll.value, transform: [{ translateY: -9 * roll.value }] }));
  const arriving = useAnimatedStyle(() => ({ opacity: roll.value * roll.value, transform: [{ translateY: 9 * (1 - roll.value) }] }));
  return (
    <>
      {/* Measured where nothing narrows it, and never seen. */}
      <Text
        style={[styles.pillText, styles.measure]}
        numberOfLines={1}
        onLayout={measure}
        accessible={false}
        importantForAccessibility="no"
        accessibilityElementsHidden
      >
        {names.now}
      </Text>
      <Tap onPress={onPress} label={a11y}>
        <Animated.View style={[styles.pill, { backgroundColor: soft }, sized]}>
          {names.before ? (
            <Animated.Text style={[styles.pillText, styles.pillLabel, { color }, leaving]} numberOfLines={1}>
              {names.before}
            </Animated.Text>
          ) : null}
          <Animated.Text style={[styles.pillText, styles.pillLabel, { color }, arriving]} numberOfLines={1}>
            {names.now}
          </Animated.Text>
          <View style={styles.chevron}>
            <Chevron color={color} />
          </View>
        </Animated.View>
      </Tap>
    </>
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
          {/* A stem, and two arms meeting at its top. */}
          <View style={bar(2.2, 12.5, 10, 10.6, ink)} />
          <View style={bar(2.2, 8, 10 - 4 * Math.SQRT1_2, 4.6 + 4 * Math.SQRT1_2, ink, 45)} />
          <View style={bar(2.2, 8, 10 + 4 * Math.SQRT1_2, 4.6 + 4 * Math.SQRT1_2, ink, -45)} />
        </Animated.View>
        <Animated.View style={[styles.icon, styles.stack, stopStyle]}>
          <View style={{ position: 'absolute', left: 4.5, top: 4.5, width: 11, height: 11, borderRadius: 3, backgroundColor: ink }} />
        </Animated.View>
      </Animated.View>
    </Tap>
  );
}

const WAVE = [7, 13, 16, 10, 6];

/** Five bars; while voice mode listens they ripple, one after the other. */
function Waveform({ color, moving, reduce }: { color: string; moving: boolean; reduce: boolean }) {
  return (
    <View style={styles.icon}>
      {WAVE.map((h, i) => (
        <WaveBar key={i} index={i} height={h} color={color} moving={moving && !reduce} />
      ))}
    </View>
  );
}

function WaveBar({ index, height, color, moving }: { index: number; height: number; color: string; moving: boolean }) {
  const k: SharedValue<number> = useSharedValue(1);
  useEffect(() => {
    if (!moving) {
      cancelAnimation(k);
      k.value = withTiming(1, { duration: 200 });
      return;
    }
    k.value = withDelay(
      index * 90,
      withRepeat(withSequence(withTiming(0.45, { duration: 260 }), withTiming(1.1, { duration: 260 })), -1, true),
    );
    return () => cancelAnimation(k);
  }, [moving, index, k]);
  const s = useAnimatedStyle(() => ({ transform: [{ scaleY: k.value }] }));
  return <Animated.View style={[bar(2.2, height, 2.4 + index * 3.8, 10, color), s]} />;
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
    gap: 6,
    paddingHorizontal: 8,
    paddingTop: 10,
    paddingBottom: 8,
  },
  spacer: { flex: 1 },
  round: {
    width: BUTTON,
    height: BUTTON,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: { width: 20, height: 20 },
  stack: { position: 'absolute', left: (BUTTON - 20) / 2, top: (BUTTON - 20) / 2 },
  pill: {
    height: PILL,
    borderRadius: 999,
    overflow: 'hidden',
  },
  pillText: { fontSize: 14, fontWeight: '600', lineHeight: PILL },
  pillLabel: { position: 'absolute', left: PILL_PAD, top: 0 },
  // Out of the way of the + under it: never touched.
  measure: { position: 'absolute', left: 0, top: 0, opacity: 0, pointerEvents: 'none' },
  mirror: { position: 'absolute', left: 0, right: 0, top: 0, opacity: 0, pointerEvents: 'none' },
  chevron: { position: 'absolute', right: PILL_PAD, top: (PILL - CHEVRON.h) / 2 + 1 },
});
