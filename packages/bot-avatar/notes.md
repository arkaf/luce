## Accessibility

- One image for screen readers, read as its name and state: "Assistant, thinking", or "Cloud, thinking" with a name. `accessibilityLabel` replaces it.
- The name pill belongs to that image: it is not read a second time.
- The eyes pick their own contrast against the face, and their catch of light turns dark on light eyes.

## Motion

- Four states, idle, thinking, listening and speaking, blend into one another instead of cutting.
- Listening and speaking follow the voice level when you pass one, a made-up rhythm when you do not.
- `motion` adds a loop on top: float, hop, approach, wobble or look, with a blink on its beats.
- Drawn with Skia on the UI thread: nothing re-renders React frame by frame.
- With Reduce Motion it holds still in its idle pose, as it does when `paused`.

## Layout and appearance

- A square of `size` points, 96 by default. With a name it grows by the pill underneath, and wider if the name is.
- Its shadow, hops and approach stay inside its square: leave a little room round it.
- With no colour it follows light and dark mode, white on dark and graphite on light. `colorScheme` sets it from your app's own theme.
