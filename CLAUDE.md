# Working on Luce

Animated components for AI apps in React Native and Expo, free and open
source (MIT), one npm package per component (`@luce-ui/<slug>`), in a public
repository: the way libraries.dev is organised. A Pro tier comes
later, the way libraries.dev did it: its code in a separate private
repository, never in this one. Rules that exist because breaking them has
already cost time. Apply them without being asked.

**Answer the owner in Italian, always.** Every reply and summary, however
short or technical. Code, commits, prompts, docs and the site stay in English.

**Never mix Luce with the owner's other projects unless he asks, in so many
words.** No Sell database, worker, account, key, domain or repository for
Luce, and nothing of Luce's in theirs, however convenient. The Pro waitlist
first went into a table in Sell's Supabase; he had it taken out the same
hour (9 Dec 2026, "NON mischiare mai i progetti"). Luce's own services are
its Cloudflare Pages project and what is bound to it.

## The shape of the repo

| Path | What |
|---|---|
| `packages/<slug>` | One component, published as `@luce-ui/<slug>`: `src/<Name>.tsx`, `src/index.ts`, `package.json`, `README.md`, `LICENSE` |
| `packages/<slug>/prompt.md` | Its prompt: install, props, rules. The site serves it as `/prompts/<slug>.md` and "Copy prompt" copies it. The source of truth for a component's docs |
| `packages/<slug>/notes.md` | Accessibility, Motion, Layout and appearance: short lists under `##` headings, shown under the component's code on its page and added to `/llms-full.txt`. Only what the code does: read it before writing a line, and change the notes with the behaviour |
| `apps/example` | Expo playground, every component in one fake agent run |
| `apps/preview` | The real components built for the browser (react-native-web + Skia on CanvasKit), served by the docs from `/preview/` |
| `apps/docs` | Astro site. `src/site.ts`: name, catalogue. `src/controls.ts`: each playground's controls, presets and the JSX they write |
| `MOTION.md`, `skills/luce/SKILL.md`, `apps/docs/public/llms.txt` | What coding agents read |
| `.github/workflows/publish.yml` | Publishes a package to npm from a GitHub release tagged `<slug>@<version>` |

**The slug is one name in five places**: the folder in `packages/`, the npm
name after `@luce-ui/`, the site's page, the prompt's URL and the release
tag. The docs read each package's `package.json` for the install line (its
peers), so a component without Skia never tells people to install Skia.

**No Pro code ever lands in this repository: it is public.** The Pro
components live in the private `arkaf/luce-pro`, from which buyers will be
granted access when Pro exists. This repository was recreated on 5 Dec 2026
from one clean commit, because the first one's history held Pro code; that
whole history is kept in `luce-pro`. A history that ever holds Pro code is
not made public: it is rewritten first.

**npm: `luce` alone is taken** (an abandoned package, 2022). The scope is
`@luce-ui`, free on 4 Dec 2026; the owner holds the npm org under his
own npm user. The workflow publishes by trusted publishing, with no token
(Releasing, below). Never ask for a token in chat.

## Adding a component

All of these in one change, or the site, the agents and the package disagree:

1. `packages/<slug>/`, copied from a sibling: `src/<Name>.tsx`, exported
   (component and props type) from `src/index.ts`; `package.json` with the
   new name, description, keywords, version `0.1.0` (the workflow publishes
   it with the `NPM_TOKEN` secret, then trusts itself), `homepage` on its site
   page and only the peers it imports (Skia only if it draws with Skia);
   `README.md` with the "Try it live" line; `LICENSE`.
2. `packages/<slug>/prompt.md`, in the shape of the others, its install
   line naming the same peers; and `notes.md` (Accessibility, Motion,
   Layout and appearance), written from the code.
3. `apps/docs/src/site.ts` (catalogue entry; the slug must equal the prompt's
   package's folder; its `title` and `description` are what Google and link
   previews show, so they carry the words people search for: what it is, "AI",
   "React Native and Expo", title under 60 characters with " · Luce",
   description under 160; the `caption` stays the page's own line), a CSS poster in
   `apps/docs/src/components/Preview.astro`, controls in
   `apps/docs/src/controls.ts`, a demo in `apps/preview/src/mount.tsx`, and
   the package in the dependencies of `apps/preview` and `apps/example`.
4. A row in `MOTION.md`'s table, a line in `llms.txt`, a row in the skill,
   a row in the README's table.
5. A section in `apps/example/App.tsx`.

## Rules that keep the components alive

**A worklet calls only worklets.** Inside `useAnimatedStyle`,
`useDerivedValue`, gesture callbacks: inline maths on shared values, or
helpers marked `'worklet'`. A plain function called there throws on the UI
thread and aborts a release build. Skia's own `vec()` included: write
`{ x, y }`.

**A path that moves is a `useDerivedValue` returning
`Skia.PathBuilder.Make()…build()`, never Skia's `usePathValue`.** Reanimated
reruns a derived value when a shared value read in it changes, and it finds
them in that function's own closure only: the ones read inside
`usePathValue`'s callback are not seen, so the path is built once and never
moves. The Thinking hill's crest stood still for a day like this, the
columns round it moving (11 Dec 2026), and the image generator's reveal
showed nothing until its last frame.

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

**The peer minimums are the oldest versions each package compiles
against, and they are written in four places** (13 Dec 2026): the package's
`peerDependencies`, its README and `prompt.md` ("Needs/Requires Expo SDK
…"), the main README's Requirements table, and the component page, which
reads the Skia minimum from the manifest. Skia 2.6 (`Skia.PathBuilder`,
Atlas `colors`) is the line: Expo SDK 56 is the first to bundle it, so
BotAvatar, ListeningWave, ImageGenerator, MagicLasso and ShimmerText need
SDK 56; WorkingGlow (Skia 2.2.4, the first to accept Reanimated 4),
InputBar, StreamText and ToolCalls need SDK 54, the first with Reanimated 4. To check
after a change: in a scratch folder, `npm install --ignore-scripts
--legacy-peer-deps` the minimums (react-native 0.79.0, reanimated 4.0.0,
worklets 0.4.0, svg 15.0.0, the Skia minimum), copy `packages/*/src` in
and run `tsc` with the base options. An API newer than the minimum raises
the minimum in all four places, in the same commit.

## The web preview (`apps/preview`)

The site runs the real components, so these hold for every component:

- **Skia's web Canvas takes one flat style object, never an array**
  ("Failed to set an indexed property on CSSStyleDeclaration": WorkingGlow
  drew nothing on web until its style was flattened).
- **Skia cannot match system fonts on web** (`matchFont` throws "Not
  implemented on React Native Web"). A component that draws text with Skia
  takes a `typeface` prop the way ShimmerText does, and the preview passes
  it Inter. No shared provider: each package stands alone.
- **Reanimated on web runs only its predefined layout animations** (FadeIn,
  FadeInDown… with modifiers). A custom entering worklet is ignored there
  with a warning: give it a predefined fallback under `Platform.OS === 'web'`
  (StreamText does).
- **Vite 8 has no Babel step**, and the worklets plugin is Babel: the
  `luce-worklets` plugin in `apps/preview/vite.config.ts` runs it on Luce's
  sources, which the preview imports directly (`@luce-ui/<slug>` is aliased
  to `packages/<slug>/src`), not from `dist`.
- **The preview build empties `apps/docs/public/preview/`.** Nothing
  hand-written goes in there.
- **The preview's files are fetched by their hash.** Its chunks are named
  with it (`mount-<hash>.js`) and the page asks for the entry as
  `luce-preview.js?v=<hash>`. Under fixed names Safari kept an old
  `mount.js` under new pages, on the Mac and on the iPhone (28 Dec 2026):
  a typed name showed nothing, and the gallery's bunny, bear and ghost
  came out as black cubes, the old component knowing neither the shapes
  nor gradients. Never load a preview file by a fixed name.
- Each page falls back to its CSS poster if the live component cannot start
  (no WebAssembly or WebGL). Keep the posters.
- BotAvatar's poster is a picture, not CSS: `public/posters/bot-avatar-cloud-pill.webp`
  and `bot-avatar-cloud-pill-light.webp`, the playground's starting bot (glass cloud,
  Galaxy gradient, white eyes, named Cloud, the owner's pick of 31 Dec 2026)
  drawn by the component itself standing on its "Cloud" pill, with the
  pill's glow (the owner, 31 Dec 2026), once per appearance since glass
  shows what is behind it; the tile shows it slightly larger than the bare
  bot it replaced, floating gently, with no floor shadow. Change the
  playground's `start` or the cloud's look and redraw both, under new file
  names: the bunny's picture, redrawn as the cloud under its old name, kept
  showing the bunny on the live home page.
- Every live component is a WebGL context of its own, and a browser keeps
  about sixteen alive, dropping the oldest past that (a blank box with a
  frown). BotAvatar's page sits right at that limit, so its showcase draws
  an avatar once it comes near the screen and lets its context go only when
  it is far away (a screen and a half): a new context takes seconds to
  compile, so letting go on every scroll made the gallery slow (31 Dec
  2026). The first avatars are drawn still and start together, and only
  the boxes on screen move. Keep any new page full of live components under the limit
  the same way.

## Building and checking

```bash
pnpm install
pnpm build                          # the package
pnpm --filter example typecheck
pnpm docs:build                     # builds the preview, then the site
pnpm --filter docs relative         # dist-relative/: links that work from any path
```

**The site is Cloudflare Pages, project `luce`, at https://luce-90o.pages.dev**
(8 Dec 2026; `luce.pages.dev` was taken). It builds every push to `main` of
`arkaf/luce` (build `pnpm docs:build`, output `apps/docs/dist`,
`NODE_VERSION` 22, `PNPM_VERSION` 10.28.0, framework preset None), and every
other branch gets a public preview address: the repository is public, so the
previews are too. It is a Pages project on purpose, not a Worker: a Worker's
`workers.dev` address carries the owner's account name, which he does not
want online. Cloudflare's "Create application" now leads to Workers; the
Pages flow is `https://dash.cloudflare.com/?to=/:account/pages/new/provider/github`.
Claude's cloud sessions cannot reach `pages.dev` (the proxy refuses it): ask
the owner to look, or check the build locally.

**Its domain is https://luceui.dev** (13 Dec 2026): bought on Cloudflare
Registrar in the same account and added under the project's Custom
domains, a CNAME to `luce-90o.pages.dev`. Named after the npm scope
`@luce-ui`. The pages.dev address still serves the same site; `SITE.url` in
`apps/docs/src/site.ts` is what canonical links and link previews are built
from, and READMEs and each package's `homepage` point at the domain.
`/sitemap.xml` and `/robots.txt` are built from it too (`src/pages/*.xml.ts`,
`*.txt.ts`, 17 Dec 2026): the sitemap lists the top-level pages by their
files and the component pages from `COMPONENTS`, so a new page joins it by
itself. It is for Google Search Console, which the owner registers.

**The home page opens on the owner's intro** (`components/Intro.astro`,
from his LuceWeb file of 15 Dec 2026): a light that flares on black and
the logo out of it, then a fade onto the page, about 2.5 s in all. His
6 s version with its whole-screen flash and his file's large symbol went
live first and came back the same day ("troppo lenta, il logo finale non
è quello giusto … rendi il tutto più professionale"): the logo is
`LuceLogo`, the symbol as tall as the L, and the flash stays round the
symbol. His gradients are kept. Once a visit (sessionStorage
`luce-intro`), never with reduced motion, skipped by a tap, a key or a
scroll; on a screen taller than wide the stage is twice the screen's
width, so the logo is half of it. Only `index`
passes `intro` to Base; deep links into the docs open straight on the page.
The tagline is "Components for AI apps" (`SITE.tagline`, 17 Dec 2026; it
was "Motion for AI apps", and the home link preview was redrawn with it).

**For a private preview, publish `dist-relative`, not `dist`.** It has relative links and no file
names starting with `_`: the Claude artifact host refuses those ("the _
prefix is reserved"), and Astro names its page scripts `_slug_…` whatever
its config says. The preview of the site is the artifact
https://claude.ai/artifact/WS9wt8x5HNpJU2q4WovGCX (private to the owner).

Before saying the site works, open every component page in a browser
(Playwright is fine), wait for the stage to go live (`#stage.is-live`), move
the controls and read the console. A green build has shipped a blank
component.

**Only the example app in Expo Go has run on a phone, and it stuttered.**
The owner ran it on his iPhone (13 Dec 2026): everything drew, and the page
jerked as it scrolled. Each BotAvatar works out its frame in a worklet on
the UI thread, which on iOS is the main thread and runs Hermes with no JIT:
the gallery's eight came to about 22 ms a frame (Node `--jitless`, the
nearest stand-in) against 8 ms at 120 Hz. Since then BotAvatar draws at most
60 frames a second, halves a round body's mesh below 100 points (the eyes
read `mesh.grid`, not the body's rows), and is `memo`ised (Skia's buffer
hooks start a new mapper on every render); the example re-renders only its
Sections as it scrolls. The first release build (18 Dec 2026, iPhone Air)
still stuttered where the avatars are and scrolled smoothly at the foot of
the page, where they are unmounted: about fifteen live at the top came to
some 20 ms of drawFrame a frame here (Node `--jitless`). Since then the
avatars on screen share the vsync (`SHARE` in BotAvatar.tsx: a quarter of
each, one pace for all, 60 to 20 frames a second), each timing its own
frame once on the JS thread when it mounts. On the same iPhone the top of
the page then scrolled smoothly (18 Dec 2026). The site's FAQ promises
a release build on a real iPhone before a component ships: make that true
(`npx expo run:ios --configuration Release`) before any public launch, and
say plainly what has and has not been phone-tested.

**`react-native` is the version the locked `expo` names, in every
package.json at once.** The first release build on the owner's iPhone
(18 Dec 2026) built green, installed, and died in dyld before any code ran:
`Symbol not found: _OBJC_CLASS_$_RCTStatusBarAppearance`, referenced from
ExpoModulesCore, missing from React. The lock had expo 58.1.1, built for
react-native 0.88.1 (`bundledNativeModules.json` in the expo package), and
every package.json pinned 0.88.0, which lacks that class. Expo Go and the
Snack hide this: they bring their own native side. On an Expo or
react-native bump, read the expo package's `bundledNativeModules.json` and
move react-native in all nine package.json together (the linker is
hoisted: one copy for everyone). On the Mac, a `pod install` over the old
Pods kept the 0.88.0 React.framework (the same UUID in dyld's message):
what worked was `rm -rf Pods Podfile.lock build && pod install` in
`apps/example/ios`, Xcode quit, its `DerivedData/Luce-*` deleted, then ⌘R.
With 0.88.1 the release build opened on his iPhone Air (iOS 27.0.1).

**The Snack (`snack/`) is how a stranger tries Luce on a phone.** The
README and the home page's "Try it on your phone" link to it (`SITE.snack`).
`node snack/save.mjs` saves it to snack.expo.dev and prints a new link (a
saved Snack never changes: after a release, save again and replace both
links; `--dry` writes the files to `snack/.out` instead). Two things in
Expo's Snack break on SDK 58, both seen on the owner's iPhone on 17 Dec 2026:
- **Packages do not go in as npm dependencies.** Snackager builds each
  package once for every SDK, with the worklets plugin from before Worklets
  0.13, which keeps a worklet's closure as an object; Reanimated 4.7 reads
  it as a list and the first `useDerivedValue` throws "iterator method is
  not callable". So save.mjs takes each package's `src` from its npm
  tarball, compiles it with `react-native-worklets/plugin` in release mode
  (no plugin version to mismatch) and saves it in `luce/<slug>/`, App.js's
  imports pointed there. Skia itself still comes from Snackager: its own
  worklets go through `startMapper`, which takes the old closure, except
  `usePathValue`, recompiled in `luce/skia.js`.
- **No react-native-svg.** Snackager inlines React Native's processColor
  into every svg build, and on SDK 58 that copy stops the app ("'Platform
  Constants' could not be found", every svg version alike). So the logo
  and InputBar's six lucide icons are drawn with Skia in the Snack
  (`ICONS` in save.mjs, lucide's shapes and props); a new icon in InputBar
  stops the save until it is added there.
The save of 17 Dec 2026 ran on the owner's iPhone in Expo Go, all eight
components. In the cloud sandbox, Node's fetch needs `NODE_USE_ENV_PROXY=1`.

## Releasing

**A release is a version bump merged to `main`; nothing is done by hand**
(the owner, 8 Dec 2026: "basta manuale"). Bump `version` in
`packages/<slug>/package.json` on the branch; when the owner agrees to
`main`, `.github/workflows/publish.yml` runs on the push (it watches the
packages' package.json files), publishes every package whose version the
registry does not have, with provenance, and tags the commit
`<slug>@<version>` itself. Pushing to `main` is Claude's to do once the
owner says so, since it also deploys the site. "Run workflow" on the
Actions page (input: a package folder, or empty for all) repeats a run that
stopped half way; a tag `<slug>@<version>` pushed by hand still publishes
its package. Claude's cloud sessions cannot push tags, make releases or
create refs through the API (403s and a refusal, 7 Dec 2026), which is why
the workflow tags. A version on npm is never reused, even after an
unpublish: when in doubt, go up.

**A new package on npm is invisible for a minute or two** after "+
@luce-ui/<slug>@<version>" in the log: the registry answered "Not found" for
about 80 s after shimmer-text's first publish. Wait before calling it failed.

**A publish token, if one is ever needed again, needs Organizations: Read
and write on `luce-ui`**, besides read-write on the `@luce-ui` scope:
without it the first publish of a package fails with E404 on the PUT (7 Dec
2026, the `NPM_TOKEN` secret the workflow used until 8 Dec). Tokens that
publish without 2FA are revoked by npm in January 2027.

**Publishing is npm's trusted publishing (OIDC), with no token** (8 Dec
2026). Each package's Settings on npmjs.com has a Trusted Publisher:
GitHub Actions, `arkaf` / `luce` / `publish.yml`, environment empty, and
**Allow npm publish** ticked. Unticked, npm allows only `npm stage publish`,
where every version waits for the owner's approval with 2FA, and the
workflow's plain `npm publish` is refused: the owner chose direct
publishing, since he makes the tag himself. The workflow installs npm 11
(Node 22 ships npm 10; trusted publishing needs 11.5.1 or later). A new
trusted publisher reads "Pending validation" until a publish goes through
it, and lapses 48 hours after it was made: if one lapses, delete it and add
it again shortly before the next tag. 0.1.1 of the five went out to
validate them. A new package has to be on npm before it can have a trusted
publisher, so the workflow publishes a package's first version with the
`NPM_TOKEN` secret and then runs `npm trust github` to make `publish.yml`
its trusted publisher (8 Dec 2026, for bot-avatar); from its second version
it needs no token. So the secret stays, for first versions only. Without
it the workflow fails for that package alone and says how to add one; if
`npm trust` is refused (it may want 2FA), the package is out and the run
warns that the trusted publisher is to be added on npmjs.com. The token is
one that bypasses 2FA, which npm revokes in January 2027: a new kind of
token is needed for first versions after that. A package's Publishing
access set to "Require two-factor authentication and disallow bypass 2fa
tokens" still publishes by OIDC.

## Product and money

- Free first (the owner, 5 Dec 2026): no prices, no pricing page, no
  "Get Pro" anywhere until Pro exists. When it comes, what the site promises
  is what Pro delivers: change the page and the product together.
- The copyright holder is the owner in his own name, Arcangelo Fiore
  (13 Dec 2026: his company is named nowhere on the site or GitHub while
  Luce is free, "per il momento che è free va bene"). Before Pro sells, ask him who sells it: a UK
  company selling from the site must show its name, number and registered
  office there.
- Two more ways to earn, both quiet (9 Dec 2026, the owner: "aggiungi
  queste 2 idee"): GitHub Sponsors and custom work by the owner. Custom
  work is `/custom`, linked from the footer, the home FAQ and the README:
  an email (`SITE.contact`), no form, nothing stored, no prices, clients or
  numbers until there are real ones. Sponsors waits on the owner's profile
  being approved: `SITE.sponsor` stays empty until then, and every Sponsor
  link (footer, FAQ, /custom) follows it. The day it is live, set it, and
  add `.github/FUNDING.yml` (`github: arkaf`), the packages' `funding`
  field and a Sponsor line in the README's Support section in the same
  commit. Nothing in the bar, no popups, nothing inside the packages.
- Take the structure from libraries.dev (public repo, a package per
  library, the site deployed from it, npm releases from tags), never its
  look, copy or assets: Luce's site has its own design and words.
- Colours are neutral black and white until the owner gives Luce a palette;
  never borrow one from a reference site. Every button is fully rounded
  (`border-radius: 999px`).
- Never invent testimonials, install counts or customer logos for the site.
- A bot's name is short, a word: Luce, Mia, Nova (the owner, 27 Dec 2026,
  "dai ai bot sempre nomi corti", after a pill read "Research assistant").
  The same in demos, presets, screenshots, posts and the docs' examples.

## Git

Work on a branch and say what is on it; `main` gets what the owner has seen
and agreed to.

**The logo is the owner's file, not to be redrawn** (9 Dec 2026):
`apps/example/LuceLogo.tsx` for React Native and
`apps/docs/src/components/LuceLogo.astro` for the site carry the same paths
and viewBox. #191919 on light, #F3F0E8 on dark (`THEME` in
`apps/example/theme.ts`, `--logo` on the site). The whole logo at 32 in a
header, the mark alone (`symbolOnly`) at 24 where it is short of room; the
mark alone is the favicon.

**The Pro waitlist is Luce's own**: `/pro` posts to
`functions/api/waitlist.ts`, a Pages Function writing to a D1 database bound
to the Pages project as `WAITLIST` (schema in `apps/docs/waitlist.sql`).
Without the binding it answers 503 and the page says something went wrong.

**How many mean to use Luce is counted on the site, as totals only**
(29 Dec 2026, the owner: "come faccio a sapere con esattezza quanti la
provano o installano?"). npm counts every download, mirrors and scanners
included, and nothing counts installs without a ping in the packages,
which would cost the trust a free library lives on: never add one.
`functions/api/event.ts` counts five gestures instead: Copy prompt
(`prompt`), Copy code (`code`), an install command copied by hand
(`install`), the Install tab opened (`tab`), the Snack opened (`snack`),
one row per day, gesture and page in the `events` table of the same D1
database as the waitlist, through the same `WAITLIST` binding (schema in
`apps/docs/events.sql`). No address, no cookie, no visitor: a total.
Only `luceui.dev` counts, never a branch preview, and headless browsers
are ignored, so Playwright checks leave no rows. `?count=off` on any page
stops a browser counting (the owner's own, `luce-count` in localStorage),
`?count=on` starts it again. The client is `apps/docs/src/count.ts`; a new
gesture goes in `EVENTS` there and in the function, and in the line that
tells visitors what is counted on `/pro`.

**The site has a light and a dark theme, and Auto follows the sun**
(9 Dec 2026, the owner: "switcha automaticamente in base al tramonto").
Auto, the default, is light from sunrise to sunset where the visitor is and
dark after; the button left of Get Pro also offers Light and Dark, kept in
`localStorage` (`luce-theme`). The location is `/api/sun`
(`functions/api/sun.ts`): Cloudflare's own `request.cf`, rounded to about
10 km, nothing stored server-side, cached in the browser for a week
(`luce-sun`); until it arrives, or where Functions do not run (a local
`serve`, the artifact copy), the time zone stands in. The inline script in
`Base.astro`'s head sets `data-theme` before the first paint, so no flash;
the sunrise maths there was checked against London, Rome, Tokyo, New York,
Sydney and Tromsø. Colours are tokens in `:root` and `[data-theme='light']`:
a new colour goes in both, never as a hex in a page.

**Every component has a light and a dark mode, and so does everything that
shows one** (9 Dec 2026, the owner: "Anche i components devono avere un
light e dark mode, questo è il punto!"). In the packages, a colour left out
follows `useColorScheme()`, and `colorScheme="light" | "dark"` pins one for
apps with their own theme setting; a colour passed wins in both. The light
defaults: ink `#1C1C1E` for wave, glow, caret and the shimmer's light (the
shimmer's base stays `#8E8E93`), text `#1C1C1E` against `#F5F5F5` in dark,
the bot's body `#2C2C2E` against `#F5F5F5`. A new component ships with both
sets, in its props' docs, its prompt.md and the playground. On the site the
tiles, the stand-ins (`Preview.astro`), the bot boxes and the chat follow
`data-theme`; the playground's phone has an Appearance control that starts
at the site's theme and follows it, and reaches the live component as
`colorScheme` (`scheme` in the values). Colour controls start at `auto`,
which the JSX leaves out. `Base.astro` fires `luce-theme-change` on window
when the theme changes, for anything drawn live. The example app follows
the phone (`userInterfaceStyle: automatic`). There is no `stay-dark` any
more: nothing on the site is dark-only.
