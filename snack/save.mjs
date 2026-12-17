// Saves the Snack in this folder to snack.expo.dev and prints its link.
//
//   node snack/save.mjs
//
// The @luce-ui packages are pinned to what npm serves at the moment of saving,
// never to the versions in the repo, which can be ahead of npm. A saved Snack
// does not change: after a release, save again and update the links.

import { readFile } from 'node:fs/promises';

const here = new URL('./', import.meta.url);
const SDK = '58.0.0';

// input-bar is left out: it draws its icons with react-native-svg, and
// Snack's build of svg stops on SDK 58 for every Snack ("'PlatformConstants'
// could not be found": Snackager inlines React Native's processColor into
// it, whose copy finds no native module; every svg version alike, 17 Dec
// 2026). The Snack shows a note in its place and the logo is drawn in Skia.
const LUCE = [
  'bot-avatar',
  'listening-wave',
  'image-generator',
  'magic-lasso',
  'shimmer-text',
  'working-glow',
  'stream-text',
];

// Native modules Expo Go carries for SDK 58, at the versions it ships
// (expo's bundledNativeModules.json). Reanimated comes with Snack's runtime,
// worklets with it: nothing here imports react-native-worklets, and a JS copy
// that differs from the native one stops the app.
const NATIVE = {
  '@shopify/react-native-skia': '2.14.0',
  'react-native-reanimated': '*',
};

async function published(name) {
  const res = await fetch(`https://registry.npmjs.org/${name.replace('/', '%2f')}/latest`);
  if (!res.ok) throw new Error(`${name}: npm answered ${res.status}`);
  return (await res.json()).version;
}

const dependencies = { ...NATIVE };
for (const slug of LUCE) {
  const name = `@luce-ui/${slug}`;
  dependencies[name] = await published(name);
}

// Snack's runtime loads each package from the bundle Snackager built for it,
// found by its handle, which the save carries as Snack's own SDK does.
// Reanimated is preloaded in the runtime and has none.
async function bundled(name, version) {
  const url = `https://snackager.eascdn.net/bundle/${name}@${version}?version_snackager=true&sdkVersion=${SDK}&platforms=ios,android,web`;
  for (let tries = 0; tries < 40; tries++) {
    const res = await fetch(url);
    const data = res.ok ? await res.json() : {};
    if (data.handle) return { version, handle: data.handle, peerDependencies: data.dependencies };
    if (!data.pending) throw new Error(`${name}@${version}: Snackager answered ${res.status} ${JSON.stringify(data)}`);
    await new Promise((done) => setTimeout(done, 5000));
  }
  throw new Error(`${name}@${version}: Snackager still building after three minutes, run again`);
}

const resolved = {};
for (const [name, version] of Object.entries(dependencies)) {
  resolved[name] = name === 'react-native-reanimated' ? { version } : await bundled(name, version);
}

const code = {};
for (const file of ['App.js', 'LuceLogo.js']) {
  code[file] = { type: 'CODE', contents: await readFile(new URL(file, here), 'utf8') };
}

const payload = {
  manifest: {
    sdkVersion: SDK,
    name: 'Luce',
    description: 'Components for AI apps: animated, for React Native and Expo. luceui.dev',
    dependencies,
  },
  code,
  dependencies: resolved,
  isDraft: false,
};

const res = await fetch('https://api.expo.dev/v2/snack/save', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(payload),
});
const data = await res.json().catch(() => ({}));
if (!data.id) {
  console.error(res.status, JSON.stringify(data));
  process.exit(1);
}

console.log(Object.entries(dependencies).map(([k, v]) => `  ${k} ${v}`).join('\n'));
console.log(`\nhttps://snack.expo.dev/${data.id}`);
