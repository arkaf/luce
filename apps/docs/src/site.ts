// One place for the name and the catalogue: rename here.
export const SITE = {
  name: 'Luce',
  // Where the site lives: link previews and canonical links are built on
  // it. luceui.dev since 13 Dec 2026; luce-90o.pages.dev serves the same.
  url: 'https://luceui.dev',
  scope: '@luce-ui',
  tagline: 'Components for AI apps',
  // npm: "luce" alone is taken; the @luce-ui scope was free on 4 Dec 2026.
  github: 'https://github.com/arkaf/luce',
  // Questions, ideas and what people make with it: the sidebar's and the
  // footer's Feedback link. Discussions are on since 18 Dec 2026.
  feedback: 'https://github.com/arkaf/luce/discussions',
  // Every component in Expo Go, from snack/ (node snack/save.mjs). A saved
  // Snack never changes: after a release, save again and put the new link
  // here and in the README.
  snack: 'https://snack.expo.dev/iQQ_RVUIeTxv2I4U3Idld',
  // The X link, and where the author's name links in the footer.
  x: 'https://x.com/fiorearcadesign',
  author: 'Arcangelo Fiore',
  authorUrl: 'https://arcangelofiore.com',
  // The footer's Contact link, and where custom work is asked for.
  contact: 'info@arcangelofiore.com',
  // GitHub Sponsors: empty until the profile is approved, so no link leads
  // to an empty page. Then 'https://github.com/sponsors/arkaf', and the
  // footer, the FAQ and /custom show it.
  sponsor: '',
};

export type Status = 'ready' | 'soon';
export type Tier = 'free' | 'pro';

export type Entry = {
  slug: string;
  name: string;
  caption: string;
  tier: Tier;
  status: Status;
};

// The AI states every agent app needs. Each slug is also its npm package
// (@luce-ui/<slug>), its folder in packages/ and its prompt's name.
export const COMPONENTS: Entry[] = [
  { slug: 'bot-avatar', name: 'Bot avatar', caption: 'A little 3D assistant with eyes, in your shape and colour', tier: 'free', status: 'ready' },
  { slug: 'listening-wave', name: 'Listening wave', caption: 'A field of dots rippling with the voice, in your gradient', tier: 'free', status: 'ready' },
  { slug: 'image-generator', name: 'Image generator', caption: 'Dots under drifting lights while an image is made, then it opens out of them', tier: 'free', status: 'ready' },
  { slug: 'magic-lasso', name: 'Magic lasso', caption: 'Circle part of an image: a shiny trail, then a glowing frame', tier: 'free', status: 'ready' },
  { slug: 'input-bar', name: 'Input bar', caption: 'The composer of an AI chat: add, model, effort, voice and send', tier: 'free', status: 'ready' },
  { slug: 'shimmer-text', name: 'Thinking text', caption: 'Thinking: a moving glyph, its light, the time', tier: 'free', status: 'ready' },
  { slug: 'tool-calls', name: 'Tool calls', caption: 'Each tool an agent calls: running, done or failed, then one line', tier: 'free', status: 'ready' },
  { slug: 'working-glow', name: 'Working glow', caption: 'A glow round the input while the agent works', tier: 'free', status: 'ready' },
  { slug: 'stream-text', name: 'Stream text', caption: 'Tokens that land softly, word by word', tier: 'free', status: 'ready' },
];
