## Accessibility

- The light is drawn on a canvas of its own that screen readers skip and touches pass through: the child keeps its own label and role.

## Motion

- A light runs round the child's edge, a lap every 3.6 s, with a soft glow under it and a wash of its colour inside the edge.
- It fades in over 260 ms when `active` turns on, and out over 200 ms.
- It fades on its own canvas, never through a view's opacity, so it is safe round Liquid Glass.
- With Reduce Motion the light stops running and stays where it is.

## Layout and appearance

- As big as its child; the glow spreads 10 points outside it by default, so leave room.
- Match `radius` to the child's corners (999, a pill, by default).
- The default sky, violet and pink read on light and dark alike.
