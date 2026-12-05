import { useEffect, useRef } from 'react';
import { StyleSheet, Text, View, type StyleProp, type TextStyle } from 'react-native';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

export type LiveCaretProps = {
  /** The answer so far. */
  text: string;
  /** Show the caret: true while the answer is being written. Default true. */
  active?: boolean;
  /** Caret colour. Defaults to the text's colour, else white. */
  caretColor?: string;
  /** Caret width. Default 0.5 of the font size. */
  caretWidth?: number;
  /** Milliseconds for one blink. Default 1000. */
  blink?: number;
  textStyle?: StyleProp<TextStyle>;
};

/**
 * Text followed by a rounded caret, inline at the end of the last line.
 * The caret holds steady while text is arriving and blinks once it pauses,
 * as a real cursor does.
 */
export function LiveCaret({
  text,
  active = true,
  caretColor,
  caretWidth,
  blink = 1000,
  textStyle,
}: LiveCaretProps) {
  const flat: TextStyle = StyleSheet.flatten(textStyle) ?? {};
  const fontSize = flat.fontSize ?? 17;
  const colour = caretColor ?? (typeof flat.color === 'string' ? flat.color : '#FFFFFF');
  const reduceMotion = useReducedMotion();
  const opacity = useSharedValue(1);
  const last = useRef(text);

  useEffect(() => {
    const typing = last.current !== text;
    last.current = text;
    cancelAnimation(opacity);
    opacity.value = 1;
    if (!active || reduceMotion) return;
    // Hold while typing, then blink.
    opacity.value = withDelay(
      typing ? 500 : 0,
      withRepeat(
        withSequence(withTiming(0, { duration: blink / 2 }), withTiming(1, { duration: blink / 2 })),
        -1,
        false,
      ),
    );
    return () => cancelAnimation(opacity);
  }, [text, active, reduceMotion, blink, opacity]);

  const caretStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));

  return (
    <Text style={textStyle} accessibilityLabel={text}>
      {text}
      {active ? (
        // An inline view inside Text: React Native lays it out on the last line.
        <View style={{ width: (caretWidth ?? fontSize * 0.5) + 3, height: fontSize * 1.1, justifyContent: 'center', alignItems: 'flex-end' }}>
          <Animated.View
            style={[
              { width: caretWidth ?? fontSize * 0.5, height: fontSize * 1.05, borderRadius: 999, backgroundColor: colour },
              caretStyle,
            ]}
          />
        </View>
      ) : null}
    </Text>
  );
}
