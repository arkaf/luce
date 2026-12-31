## Accessibility

- One image for screen readers, read as "Listening".

## Motion

- Five effects: drum (the default) shakes in lobes like a drumhead, ripple sends a ring out with every word, dome swells, funnel sinks, ribbon twists across a bar.
- It follows the level you feed it as a shared value, eased over about 200 ms: the swell of the voice, not every flicker.
- Without a level it breathes on its own.
- With Reduce Motion the field holds still, as it does when `paused`.

## Layout and appearance

- It takes its parent's width, or `width`, and is 120 points high by default, the field fitting inside.
- In a horizontal bar 32 to 44 points high, use ribbon: the other effects need a taller box.
- Light and dark mode follow the system, or `colorScheme`. On light, pick colours that read on white.
