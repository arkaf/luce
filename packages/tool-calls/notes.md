## Accessibility

- Each row is read as its label, its state and its detail: "Searching the web, running", then "Read 14 sources, done".
- A failure is a small cross and the word "failed" for screen readers, never colour alone.
- The folded line is a button that says whether the rows under it are open.

## Motion

- While a call runs a ring turns round its mark and the label breathes; when it is done a tick springs in.
- A new call slides up into place and the box grows to it.
- When nothing runs the rows fold into one line, "Used 3 tools". After a failure they stay open under it.
- With Reduce Motion the ring and the breathing hold still and nothing slides.

## Layout and appearance

- It takes its parent's width and grows with its rows; the labels follow `textStyle`'s font.
- Light and dark mode follow the system, or `colorScheme`; colours you pass win in both.
