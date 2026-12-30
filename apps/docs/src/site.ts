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
  // What search engines and link previews show: the words people search
  // for (React Native, Expo, AI chat…), which the caption on the page leaves out.
  title: string;
  description: string;
  tier: Tier;
  status: Status;
};

// The AI states every agent app needs. Each slug is also its npm package
// (@luce-ui/<slug>), its folder in packages/ and its prompt's name.
export const COMPONENTS: Entry[] = [
  { slug: 'bot-avatar', name: 'Bot avatar', caption: 'A little 3D assistant with eyes, in your shape and colour', title: '3D AI bot avatar for React Native and Expo', description: 'A free, animated 3D bot avatar for your AI assistant in React Native and Expo: 13 shapes, gradients, eyes that blink, and states to think, listen and speak.', tier: 'free', status: 'ready' },
  { slug: 'listening-wave', name: 'Listening wave', caption: 'A field of dots rippling with the voice, in your gradient', title: 'Voice listening animation for React Native and Expo', description: 'A free voice animation for React Native and Expo: a field of dots that ripples with the microphone while your AI app listens, in your gradient.', tier: 'free', status: 'ready' },
  { slug: 'image-generator', name: 'Image generator', caption: 'Dots under drifting lights while an image is made, then it opens out of them', title: 'AI image generation loader for React Native and Expo', description: 'A free loading animation for AI image generation in React Native and Expo: dots under drifting lights and a percentage, then the image opens out.', tier: 'free', status: 'ready' },
  { slug: 'magic-lasso', name: 'Magic lasso', caption: 'Circle part of an image: a shiny trail, then a glowing frame', title: 'Image lasso selection for React Native and Expo', description: 'Let people circle part of an image in React Native and Expo: a shiny lasso trail, then a glowing frame round what they picked. Free and open source.', tier: 'free', status: 'ready' },
  { slug: 'input-bar', name: 'Input bar', caption: 'The composer of an AI chat: add, model, effort, voice and send', title: 'AI chat input bar for React Native and Expo', description: 'A free AI chat input bar for React Native and Expo: an add button, model and effort menus, voice and send, growing line by line as you type.', tier: 'free', status: 'ready' },
  { slug: 'shimmer-text', name: 'Thinking text', caption: 'Thinking: a moving glyph, its light, the time', title: 'AI thinking indicator for React Native and Expo', description: 'A free "Thinking" indicator for AI apps in React Native and Expo: shimmering text, a moving glyph and a timer while the model works.', tier: 'free', status: 'ready' },
  { slug: 'tool-calls', name: 'Tool calls', caption: 'Each tool an agent calls: running, done or failed, then one line', title: 'AI agent tool calls UI for React Native and Expo', description: 'Show the tools your AI agent calls in React Native and Expo: each step running, done or failed, then folded into one line. Free and open source.', tier: 'free', status: 'ready' },
  { slug: 'working-glow', name: 'Working glow', caption: 'A glow round the input while the agent works', title: 'Animated AI working glow for React Native and Expo', description: 'A free animated glow for React Native and Expo: a gradient light runs round your chat input or a card while the AI agent works.', tier: 'free', status: 'ready' },
  { slug: 'stream-text', name: 'Stream text', caption: 'Tokens that land softly, word by word', title: 'Streaming text for React Native and Expo AI chats', description: 'Show AI answers as they stream in, word by word, in React Native and Expo chats. A free, open-source streaming text component on Reanimated alone.', tier: 'free', status: 'ready' },
];
