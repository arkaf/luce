## Accessibility

- Screen readers hear "Circle part of the image to select it" and get an action, "Select the whole image", which selects all of it and calls `onSelect`.

## Motion

- While the finger draws, a bright point leads a soft trail in your colours, a glint running along it.
- On release the rest dims and the shape becomes a rounded frame with white corners, which settles with a spring; a light runs round it and a sheen crosses it once.
- A tap, or a scribble too small to frame, puts the frame away.
- With Reduce Motion there is no glint, running light, sheen or spring: the frame fades in.

## Layout and appearance

- As big as its child: it lies over it and takes every touch on it, so keep it out of a ScrollView that has to scroll from the image.
- On the web a drag draws instead of scrolling the page.
- Drawn over your image, it looks the same in light and dark mode.
