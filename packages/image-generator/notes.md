## Accessibility

- While it works it is a progress bar for screen readers, "Generating image", with the percentage when you pass `progress`.
- Once shown it is an image, read as `accessibilityLabel` ("Generated image" by default): pass the prompt or a description.

## Motion

- Soft lights drift over a card of dots; the dots under a light swell, take its colour and twinkle.
- A pill counts the percentage when `progress` is given. Without it there is no pill, and no invented number.
- The image opens out of the dots in circles from the middle, then `onRevealed`.
- With Reduce Motion the lights hold still and the image fades in, in 400 ms, instead of opening.

## Layout and appearance

- It takes its parent's width, or `width`; the height follows `aspectRatio`, 1 (square) by default, with corners of 24.
- Give it the aspect ratio you ask the model for, so nothing jumps when the image arrives: the image is cropped to fill the card.
- Light and dark mode follow the system, or `colorScheme`.
