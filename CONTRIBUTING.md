# Contributing to Luce

Thank you for helping. Issues and pull requests are both welcome; for
anything bigger than a fix, open an issue first so we can agree on it
before you spend the time.

## Run it

```bash
pnpm install
pnpm build          # every package
pnpm typecheck      # must stay at zero errors
pnpm docs:dev       # the site with a live playground per component
pnpm example        # the Expo app with every component
```

## The rules that matter

Read [`MOTION.md`](MOTION.md) before touching a component. The short version:

- A worklet calls only worklets. A plain function called from
  `useAnimatedStyle`, a gesture or a frame callback throws on the UI thread,
  and in a release build that is a crash, not a warning.
- Never drive animation with React state per frame: shared values only.
- Every component works in light and dark, and handles Reduce Motion
  itself: the app using it never has to.
- No new dependency without an issue first: each one lands in every app
  that installs the package.

## A pull request

- One component, one change.
- Say where you checked it: the playground, the example app, and on which
  device, in debug or release. Motion bugs often show only in a release
  build on a real phone.
- Update the component's `prompt.md` and `README.md` when its props
  change: the prompt is what coding agents read.
- Leave `version` alone: releases are made by the maintainer.

By contributing you agree that your work is released under the
[MIT License](LICENSE).
