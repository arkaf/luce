# Luce

Animated components for AI apps and agents, in React Native and Expo:
the thinking, streaming, listening and working states every AI product
needs. Drawn with Skia, driven by Reanimated on the UI thread, safe in
release builds. Every component is its own npm package and comes with a
prompt for coding agents. Free and open source, MIT.

Try every component live, and tune it, at https://luceui.dev.
To see them on a phone, open https://snack.expo.dev/iQQ_RVUIeTxv2I4U3Idld
and run it in Expo Go (SDK 58): all eight components, nothing to install.

<table>
<tr>
<td width="50%" valign="top"><a href="https://luceui.dev/components/bot-avatar"><img src="media/bot-avatar.gif" alt="Eight bot avatars in different shapes and materials, blinking and looking around"></a><br><b>BotAvatar</b></td>
<td width="50%" valign="top"><a href="https://luceui.dev/components/listening-wave"><img src="media/listening-wave.gif" alt="A field of dots rippling in a sky-violet-pink gradient while the app listens"></a><br><b>ListeningWave</b></td>
</tr>
<tr>
<td width="50%" valign="top"><a href="https://luceui.dev/components/image-generator"><img src="media/image-generator.gif" alt="Dots under drifting lights with a percentage, then product shots opening out of them"></a><br><b>ImageGenerator</b></td>
<td width="50%" valign="top"><a href="https://luceui.dev/components/magic-lasso"><img src="media/magic-lasso.gif" alt="Circling a jar in a product photo: a shiny trail, then a glowing frame"></a><br><b>MagicLasso</b></td>
</tr>
<tr>
<td width="50%" valign="top"><a href="https://luceui.dev/components/input-bar"><img src="media/input-bar.gif" alt="A chat input bar typing a message, with model and effort menus, voice and send"></a><br><b>InputBar</b></td>
<td width="50%" valign="top"><a href="https://luceui.dev/components/shimmer-text"><img src="media/shimmer-text.gif" alt="&quot;Thinking&quot; lines with a moving glyph and a timer, for one agent and for several"></a><br><b>ShimmerText</b></td>
</tr>
<tr>
<td width="50%" valign="top"><a href="https://luceui.dev/components/working-glow"><img src="media/working-glow.gif" alt="A gradient light running round an input bar and a card while the agent works"></a><br><b>WorkingGlow</b></td>
<td width="50%" valign="top"><a href="https://luceui.dev/components/stream-text"><img src="media/stream-text.gif" alt="An answer landing word by word in a chat bubble"></a><br><b>StreamText</b></td>
</tr>
<tr>
<td width="50%" valign="top"><a href="https://luceui.dev/components/tool-calls"><img src="media/tool-calls.gif" alt="An agent booking dinner: searching the web, reading reviews, a failed check and a retry, then one line and the answer"></a><br><b>ToolCalls</b></td>
<td width="50%"></td>
</tr>
</table>

## Components

| Component | Package | For |
|---|---|---|
| BotAvatar | [`@luce-ui/bot-avatar`](packages/bot-avatar) | A little 3D assistant with eyes, in your shape and colour |
| ListeningWave | [`@luce-ui/listening-wave`](packages/listening-wave) | A field of dots rippling with the microphone, in your gradient |
| ImageGenerator | [`@luce-ui/image-generator`](packages/image-generator) | An image being made: dots under drifting lights and a percentage, then the image opening out of them |
| MagicLasso | [`@luce-ui/magic-lasso`](packages/magic-lasso) | Circle part of an image: a shiny trail while you draw, then a glowing frame round it |
| InputBar | [`@luce-ui/input-bar`](packages/input-bar) | The input bar of a chat: +, model, effort, voice and send |
| ShimmerText | [`@luce-ui/shimmer-text`](packages/shimmer-text) | "Thinking" while the model works: a moving glyph, its light, the time |
| WorkingGlow | [`@luce-ui/working-glow`](packages/working-glow) | A light running round the input while the agent works, in your gradient |
| StreamText | [`@luce-ui/stream-text`](packages/stream-text) | An answer landing word by word |
| ToolCalls | [`@luce-ui/tool-calls`](packages/tool-calls) | The tools an agent calls: running, done or failed, folding into one line |

Install the ones you use, with their peers matched to your Expo SDK:

```bash
npx expo install @shopify/react-native-skia react-native-reanimated react-native-worklets
npm install @luce-ui/shimmer-text
```

StreamText, ToolCalls and InputBar need no Skia: Reanimated and
worklets are enough, and react-native-svg for InputBar's icons, which are
[Lucide](https://lucide.dev)'s. Each package's `prompt.md` has its props and rules,
the same text the docs site's "Copy prompt" copies.

Every component works in light and dark mode. Without colours of yours it
follows the system's appearance; if your app has its own theme setting,
pass `colorScheme="light"` or `"dark"` from it. Colours you pass win in
both.

## Requirements

| Component | Expo SDK | Needs |
|---|---|---|
| BotAvatar, ListeningWave, ImageGenerator, MagicLasso, ShimmerText | 56 or later | Skia 2.6+, Reanimated 4 |
| WorkingGlow | 54 or later | Skia 2.2.4+, Reanimated 4 |
| InputBar | 54 or later | Reanimated 4, react-native-svg 15 |
| StreamText, ToolCalls | 54 or later | Reanimated 4 |

All of them run on React Native's New Architecture only, as Reanimated 4
does; Expo has it on by default since SDK 53. Without Expo: React Native
0.79 or later with the same peers. They are developed on Expo SDK 58, and
each package is type-checked against the oldest versions above, which is
where those minimums come from.

## For coding agents

- [`MOTION.md`](MOTION.md): timing, haptics, the rules that prevent
  release-build crashes, and which component fits which moment.
- [`skills/luce/SKILL.md`](skills/luce/SKILL.md): a Claude Code skill.
- The docs site serves `/llms.txt`, `/llms-full.txt` (everything in one
  file), `/motion.md`, `/skill.md` and `/prompts/<slug>.md`.

## Support

Questions, ideas, something that broke or something you made with it:
[GitHub Discussions](https://github.com/arkaf/luce/discussions).

The components are free and stay free. If Luce is useful to you:

- [Join the Pro waitlist](https://luceui.dev/pro) for what comes
  on top of them.
- Ask [Arcangelo Fiore](https://luceui.dev/custom), who makes Luce,
  for custom work: an assistant or a screen made for your app.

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

MIT © Arcangelo Fiore

The licence covers the code. The Luce name and logo are not part of it:
if you build on Luce, please give your version a name of its own.
