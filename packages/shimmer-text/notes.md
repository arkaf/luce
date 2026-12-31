## Accessibility

- Read as its text and the time, "Thinking, 19s". `accessibilityLabel` replaces it.
- With `onPress` it becomes a button, with 8 points of extra room round it to touch.

## Motion

- A glyph that moves, dots, bloom or comet, stands before the text, which carries its own light. `sweep` is the text alone with a band of light across it.
- The time since `startedAt` ticks every second, its digits rolling up.
- `glow` adds a light from below: a soft hill at the foot of the screen that sways and breathes.
- With Reduce Motion everything holds at rest and the digits change without rolling; the time still counts.

## Layout and appearance

- One row as tall as its text, 17 points by default; the glyph and the gaps scale with `fontSize`.
- Its glow reaches a little outside the row: do not clip its parent.
- Light and dark mode follow the system, or `colorScheme`; colours you pass win in both.
