# Luce

Animated components for AI apps and agents, in React Native and Expo:
the thinking, streaming, listening and working states every AI product needs.
Drawn with Skia, run on the UI thread, each one checked in a release build
on an iPhone before it ships. Every
component ships as an npm package and as a prompt for coding agents.

## Layout

| Path | What |
|---|---|
| `packages/core` | `@luce-ui/core`: the components, MIT |
| `apps/example` | Expo playground with every component: test here, in a Release build, on a phone |
| `apps/preview` | The real components built for the browser (react-native-web + Skia on CanvasKit) |
| `apps/docs` | Astro docs site: a live playground per component, "Copy prompt", `/llms.txt`, `/motion.md`, `/skill.md` |
| `MOTION.md` | Timing, haptics, crash-prevention rules, which component for what. Read by agents |
| `skills/luce/SKILL.md` | Claude Code skill for users of the library |

## Commands

```bash
pnpm install
pnpm build          # every package
pnpm typecheck
pnpm docs:dev       # builds the live preview, then the site at localhost:4321
pnpm docs:build     # the same, for production
pnpm --filter docs relative   # a copy with relative links, publishable from any path
pnpm example        # Expo playground
```

## A new component

The full checklist, with the reasons, is in `CLAUDE.md`. In short:

1. The component in `packages/core/src`, exported from its `index.ts`, with `prompts/<slug>.md` (install, props, rules: what
   "Copy prompt" copies).
2. Add it to the playground in `apps/example/App.tsx`.
3. Add it to `apps/docs/src/site.ts` and its CSS preview to
   `apps/docs/src/components/Preview.astro`; the page is generated.
4. Add a row to the table at the end of `MOTION.md` and a line in
   `apps/docs/public/llms.txt` and the skill.
5. Run it in a Release build on an iPhone before publishing.
