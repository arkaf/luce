## Accessibility

- Read as one piece of text, the answer so far, not word by word.

## Motion

- Each new word fades up 6 points into place over 260 ms; words already shown never move again.
- On the web the words fade in without rising.
- Reduce Motion is Reanimated's own: with it on, the words appear at once.

## Layout and appearance

- It wraps like text: the words break into lines where text would. Style them with `textStyle`.
- For answers thousands of words long, switch to plain Text once the answer ends.
- Light and dark mode follow the system, or `colorScheme`.
