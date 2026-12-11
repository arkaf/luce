# Luce

Animated components for AI apps and agents, in React Native and Expo:
the thinking, streaming, listening and working states every AI product
needs. Drawn with Skia, driven by Reanimated on the UI thread, safe in
release builds. Every component is its own npm package and comes with a
prompt for coding agents. Free and open source, MIT.

Try every component live, and tune it, at https://luce-90o.pages.dev.

## Components

| Component | Package | For |
|---|---|---|
| ShimmerText | [`@luce-ui/shimmer-text`](packages/shimmer-text) | "Thinking" while the model works: a moving glyph, its light, the time |
| StreamText | [`@luce-ui/stream-text`](packages/stream-text) | An answer landing word by word |
| ListeningWave | [`@luce-ui/listening-wave`](packages/listening-wave) | A field of dots rippling with the microphone, in your gradient |
| InputBar | [`@luce-ui/input-bar`](packages/input-bar) | The input bar of a chat: +, model, effort, voice and send |
| WorkingGlow | [`@luce-ui/working-glow`](packages/working-glow) | A light running round the input while the agent works, in your gradient |
| MagicLasso | [`@luce-ui/magic-lasso`](packages/magic-lasso) | Circle part of an image: a shiny trail while you draw, then a glowing frame round it |
| ImageGenerator | [`@luce-ui/image-generator`](packages/image-generator) | An image being made: dots under drifting lights and a percentage, then the image opening out of them |
| BotAvatar | [`@luce-ui/bot-avatar`](packages/bot-avatar) | A little 3D assistant with eyes, in your shape and colour |

Install the ones you use, with their peers matched to your Expo SDK:

```bash
npx expo install @shopify/react-native-skia react-native-reanimated react-native-worklets
npm install @luce-ui/shimmer-text
```

StreamText and InputBar need no Skia: Reanimated and
worklets are enough, and react-native-svg for InputBar's icons, which are
[Lucide](https://lucide.dev)'s. Each package's `prompt.md` has its props and rules,
the same text the docs site's "Copy prompt" copies.

Every component works in light and dark mode. Without colours of yours it
follows the system's appearance; if your app has its own theme setting,
pass `colorScheme="light"` or `"dark"` from it. Colours you pass win in
both.

## For coding agents

- [`MOTION.md`](MOTION.md): timing, haptics, the rules that prevent
  release-build crashes, and which component fits which moment.
- [`skills/luce/SKILL.md`](skills/luce/SKILL.md): a Claude Code skill.
- The docs site serves `/llms.txt`, `/motion.md`, `/skill.md` and
  `/prompts/<slug>.md`.

## Support

The components are free and stay free. If Luce is useful to you:

- [Join the Pro waitlist](https://luce-90o.pages.dev/pro) for what comes
  on top of them.
- Ask [JAG Studio](https://luce-90o.pages.dev/custom), the studio behind
  Luce, for custom work: an assistant or a screen made for your app.

## The repository

| Path | What |
|---|---|
| `packages/<slug>` | One component, published as `@luce-ui/<slug>` |
| `apps/docs` | The docs site: a live playground per component |
| `apps/preview` | The real components built for the browser (react-native-web + Skia on CanvasKit), for the site |
| `apps/example` | Expo app with every component in one fake agent run |

```bash
pnpm install
pnpm build          # every package
pnpm typecheck
pnpm docs:dev       # the live preview, then the site at localhost:4321
pnpm docs:build     # the same, for production (apps/docs/dist)
pnpm example        # the Expo app
```

## Releasing

A release is a version bump: change `version` in
`packages/<slug>/package.json` and merge it to `main`. The `Publish to npm`
workflow publishes every package whose version is not on npm yet, with
provenance and no token (npm trusted publishing), and tags the commit
`<slug>@<version>`. A version already on npm is skipped. A package's very
first version goes out with the `NPM_TOKEN` secret, since npm wants a
package to exist before it trusts a workflow with it; the workflow then
makes itself the package's trusted publisher.

## License

MIT © JAG Studio Ltd
