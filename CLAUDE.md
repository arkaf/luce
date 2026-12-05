# Working on Luce

Animated components for AI apps in React Native and Expo, free and open
source (`@luce-ui/core`, MIT), in a public repository. A Pro tier comes
later, the way libraries.dev did it: its code in a separate private
repository, never in this one. Rules that exist because breaking them has
already cost time. Apply them without being asked.

**Answer the owner in Italian, always.** Every reply and summary, however
short or technical. Code, commits, prompts, docs and the site stay in English.

## The shape of the repo

| Path | What |
|---|---|
| `packages/core` | The components, MIT, one `src/<Name>.tsx` each, exported from `src/index.ts` |
| `packages/core/prompts/<slug>.md` | One prompt per component: install, props, rules. The site's "Copy prompt" copies it. The source of truth for a component's docs |
| `apps/example` | Expo playground, every component in one fake agent run |
| `apps/preview` | The real components built for the browser (react-native-web + Skia on CanvasKit), served by the docs from `/preview/` |
| `apps/docs` | Astro site. `src/site.ts`: name, catalogue. `src/controls.ts`: each playground's controls, presets and the JSX they write |
| `MOTION.md`, `skills/luce/SKILL.md`, `apps/docs/public/llms.txt` | What coding agents read |

**No Pro code ever lands in this repository: it is public.** Five Pro
components were written on 4 Dec 2026 (VoiceOrb, ToolCall, AgentSteps,
ImageReveal, ReasoningFold) and taken out on 5 Dec, when the owner chose to
launch free first; they belong in the private `luce-pro` repository, from
which buyers will be granted access (Polar.sh's GitHub benefit, or the
like). A git history that once held Pro code is not made public: it is
rewritten first.

**npm: `luce` alone is taken** (an abandoned package, 2022). The scope is
`@luce-ui`, free on 4 Dec 2026; claim the npm org before the first publish.

## Adding a component

All of these in one change, or the site, the agents and the package disagree:

1. `packages/core/src/<Name>.tsx`, exported (component and props type)
   from `src/index.ts`.
2. `packages/core/prompts/<slug>.md`, in the shape of the others.
3. `apps/docs/src/site.ts` (catalogue entry; the slug must equal the prompt's
   file name, or the page has no prompt), a CSS poster in
   `apps/docs/src/components/Preview.astro`, controls in
   `apps/docs/src/controls.ts`, a demo in `apps/preview/src/mount.tsx`.
4. A row in `MOTION.md`'s table, a line in `llms.txt`, a row in the skill.
5. A section in `apps/example/App.tsx`.

## Rules that keep the components alive

**A worklet calls only worklets.** Inside `useAnimatedStyle`,
`useDerivedValue`, gesture callbacks: inline maths on shared values, or
helpers marked `'worklet'`. A plain function called there throws on the UI
thread and aborts a release build. Skia's own `vec()` included: write
`{ x, y }`.

**Reduce Motion is handled inside each component** (`useReducedMotion`), and
the prompts tell agents not to add their own check. A new component does it
too.

**Liquid Glass never goes through a view's opacity.** A component that fades
something a caller might pass in (WorkingGlow's child) fades on its own Skia
canvas, never through an ancestor's `opacity`.

**Skia 2.x paths are immutable.** Build them with
`Skia.PathBuilder.Make()…build()`; `Skia.Path.Make()` then `moveTo` no longer
type-checks.

**Never remount a Skia canvas to change what it shows.** A new canvas draws a
frame late: ReasoningFold keyed one ShimmerText per thought and blanked the
line at every change. Keep one mounted, change its props, animate the
container.

**Measure Skia text by its advance, not `measureText().width`.** That width
is the ink's from its own left edge, and clipped ShimmerText's last
character ("item…" lost its dots). ShimmerText takes the wider of the glyph
advances and `bounds.x + bounds.width`.

## The web preview (`apps/preview`)

The site runs the real components, so these hold for every component:

- **Skia's web Canvas takes one flat style object, never an array**
  ("Failed to set an indexed property on CSSStyleDeclaration": WorkingGlow
  drew nothing on web until its style was flattened).
- **Skia cannot match system fonts on web** (`matchFont` throws "Not
  implemented on React Native Web"). Text drawn with Skia gets its typeface
  from `LuceProvider`; the preview loads Inter for it. A new component that
  draws text with Skia reads `useLuce().typeface` the way ShimmerText does.
- **Reanimated on web runs only its predefined layout animations** (FadeIn,
  FadeInDown… with modifiers). A custom entering worklet is ignored there
  with a warning: give it a predefined fallback under `Platform.OS === 'web'`
  (StreamText does).
- **Vite 8 has no Babel step**, and the worklets plugin is Babel: the
  `luce-worklets` plugin in `apps/preview/vite.config.ts` runs it on Luce's
  sources, which the preview imports directly (aliases), not from `dist`.
- **The preview build empties `apps/docs/public/preview/`.** Nothing
  hand-written goes in there.
- Each page falls back to its CSS poster if the live component cannot start
  (no WebAssembly or WebGL). Keep the posters.

## Building and checking

```bash
pnpm install
pnpm build                          # the package
pnpm --filter example typecheck
pnpm docs:build                     # builds the preview, then the site
pnpm --filter docs relative         # dist-relative/: links that work from any path
```

**Publish `dist-relative`, not `dist`.** It has relative links and no file
names starting with `_`: the Claude artifact host refuses those ("the _
prefix is reserved"), and Astro names its page scripts `_slug_…` whatever
its config says. The preview of the site is the artifact
https://claude.ai/artifact/WS9wt8x5HNpJU2q4WovGCX (private to the owner).

Before saying the site works, open every component page in a browser
(Playwright is fine), wait for the stage to go live (`#stage.is-live`), move
the controls and read the console. A green build has shipped a blank
component.

**Nothing has run on a phone yet.** Every component was written and checked
on the web preview and by `tsc`; the site's FAQ promises a release build on
a real iPhone before a component ships. Make that true (the example app,
`npx expo run:ios --configuration Release`) before any public launch, and
say plainly what has and has not been phone-tested.

## Product and money

- Free first (the owner, 5 Dec 2026): no prices, no pricing page, no
  "Get Pro" anywhere until Pro exists. When it comes, what the site promises
  is what Pro delivers: change the page and the product together.
- The copyright holder is JAG Studio Ltd unless the owner says otherwise.
- Take the structure from libraries.dev (public repo, a package per
  library, the site deployed from it, npm releases from tags), never its
  look, copy or assets: Luce's site has its own design and words.
- Colours are neutral black and white until the owner gives Luce a palette;
  never borrow one from a reference site. Every button is fully rounded
  (`border-radius: 999px`).
- Never invent testimonials, install counts or customer logos for the site.

## Git

Work on a branch and say what is on it; `main` gets what the owner has seen
and agreed to.
