// Saves the Snack in this folder to snack.expo.dev and prints its link.
//
//   node snack/save.mjs           save, and print the link
//   node snack/save.mjs --dry     write what would be saved to snack/.out
//
// The components are what npm serves at the moment of saving, never the
// repo's copy, which can be ahead of npm. A saved Snack does not change:
// after a release, save again and update the links (README, SITE.snack).
//
// Why the components travel as code and not as npm dependencies: Snack
// builds every dependency once for all SDKs (Snackager), with the worklets
// plugin from before Worklets 0.13, which keeps a worklet's closure as an
// object. Reanimated 4.7 in Expo Go 58 reads it as a list, and the first
// useDerivedValue stops the app ("iterator method is not callable", the
// owner's iPhone, 17 Dec 2026). So the sources of the published packages are
// compiled here with Worklets' own plugin, in release mode (no plugin version
// to compare), and saved beside App.js in luce/.

import { execFileSync } from 'node:child_process';
import { mkdtemp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

const here = new URL('./', import.meta.url);
const require = createRequire(new URL('../package.json', import.meta.url));
const babel = require('@babel/core');
const SDK = '58.0.0';
const dry = process.argv.includes('--dry');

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

// Skia's usePathValue is a worklet in Skia's Snackager build, so it has the
// old closure too. The same hook, compiled here; the rest of Skia is Skia's.
const SKIA = `import { useMemo } from 'react';
import { useDerivedValue, useSharedValue } from 'react-native-reanimated';
import { Skia, notifyChange } from '@shopify/react-native-skia';

export * from '@shopify/react-native-skia';

export const usePathValue = (cb, init, transform) => {
  const builderInit = useMemo(() => Skia.PathBuilder.Make(), []);
  const pathInit = useMemo(() => Skia.Path.Make(), []);
  const builder = useSharedValue(builderInit);
  const path = useSharedValue(pathInit);
  useDerivedValue(() => {
    builder.value.reset();
    if (init !== undefined) builder.value.addPath(init);
    cb(builder.value);
    let result = builder.value.build();
    if (transform !== undefined) result = transform(result);
    path.value = result;
    notifyChange(path);
  });
  return path;
};
`;

function compile(source, filename) {
  return babel.transformSync(source, {
    filename,
    envName: 'production',
    babelrc: false,
    configFile: false,
    presets: [[require.resolve('@babel/preset-typescript'), { isTSX: filename.endsWith('.tsx'), allExtensions: true }]],
    plugins: [require.resolve('react-native-worklets/plugin')],
  }).code;
}

async function latest(name) {
  const res = await fetch(`https://registry.npmjs.org/${name.replace('/', '%2f')}/latest`);
  if (!res.ok) throw new Error(`${name}: npm answered ${res.status}`);
  return res.json();
}

// Snack's runtime loads a dependency from the bundle Snackager built for
// it, found by its handle, which the save carries as Snack's own SDK does.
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

const code = {};
const versions = {};
const work = await mkdtemp(join(tmpdir(), 'luce-snack-'));
try {
  for (const slug of LUCE) {
    const meta = await latest(`@luce-ui/${slug}`);
    versions[slug] = meta.version;
    const tgz = join(work, `${slug}.tgz`);
    const res = await fetch(meta.dist.tarball);
    if (!res.ok) throw new Error(`${slug}: tarball answered ${res.status}`);
    await writeFile(tgz, Buffer.from(await res.arrayBuffer()));
    const dir = join(work, slug);
    await mkdir(dir);
    execFileSync('tar', ['-xzf', tgz, '-C', dir]);
    const src = join(dir, 'package', 'src');
    for (const file of await readdir(src)) {
      if (!/\.tsx?$/.test(file)) continue;
      const js = compile(await readFile(join(src, file), 'utf8'), `${slug}/${file}`)
        .replace(/(from\s+)(['"])@shopify\/react-native-skia\2/g, "$1'../skia'");
      code[`luce/${slug}/${file.replace(/\.tsx?$/, '.js')}`] = { type: 'CODE', contents: js };
    }
  }
} finally {
  await rm(work, { recursive: true, force: true });
}
code['luce/skia.js'] = { type: 'CODE', contents: compile(SKIA, 'luce/skia.js') };

const app = (await readFile(new URL('App.js', here), 'utf8')).replace(
  /(from\s+)'@luce-ui\/([a-z-]+)'/g,
  (line, from, slug) => (versions[slug] ? `${from}'./luce/${slug}'` : line),
);
code['App.js'] = { type: 'CODE', contents: app };
code['LuceLogo.js'] = { type: 'CODE', contents: await readFile(new URL('LuceLogo.js', here), 'utf8') };

if (dry) {
  for (const [path, file] of Object.entries(code)) {
    const out = new URL(`.out/${path}`, here);
    await mkdir(dirname(out.pathname), { recursive: true });
    await writeFile(out, file.contents);
  }
  console.log(Object.entries(versions).map(([k, v]) => `  @luce-ui/${k} ${v}`).join('\n'));
  console.log(`\n${Object.keys(code).length} files in snack/.out`);
  process.exit(0);
}

const dependencies = {};
for (const [name, version] of Object.entries(NATIVE)) {
  dependencies[name] = name === 'react-native-reanimated' ? { version } : await bundled(name, version);
}

const res = await fetch('https://api.expo.dev/v2/snack/save', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    manifest: {
      sdkVersion: SDK,
      name: 'Luce',
      description: 'Components for AI apps: animated, for React Native and Expo. luceui.dev',
      dependencies: NATIVE,
    },
    code,
    dependencies,
    isDraft: false,
  }),
});
const data = await res.json().catch(() => ({}));
if (!data.id) {
  console.error(res.status, JSON.stringify(data));
  process.exit(1);
}

console.log(Object.entries(versions).map(([k, v]) => `  @luce-ui/${k} ${v}`).join('\n'));
console.log(`\nhttps://snack.expo.dev/${data.id}`);
