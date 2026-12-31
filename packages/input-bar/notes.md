## Accessibility

- Every button has the button role and a label: Add, Model, Effort, Dictate, Send, Stop, Voice mode. `labels` replaces any of them, in your app's language.
- The pills are read with their value: "Model: GPT-5", "Effort: Medium".
- Each button is 36 points with 4 more round it to touch, 44 in all, Apple's minimum.
- A button you give no handler is read as disabled.

## Motion

- The field grows a line at a time up to `maxLines` (6 by default), then scrolls.
- A new model or effort name rolls in and the pill's width follows it.
- Buttons sink a little under the finger and spring back; the round button changes icon at once between voice, send and stop.
- While voice mode listens, its lines ripple.
- With Reduce Motion the field and the pills change size at once, the names do not roll and the voice lines hold still.

## Layout and appearance

- It takes its parent's width, with corners of 28 by default; the buttons are always round.
- It does not move with the keyboard on its own: keep it above it with KeyboardAvoidingView or react-native-keyboard-controller.
- Light and dark mode follow the system, or `colorScheme`; colours you pass win in both.
