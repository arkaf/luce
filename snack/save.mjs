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

// In the site's order. input-bar's icons are lucide's, drawn with
// react-native-svg, and Snack's build of svg stops on SDK 58 for every Snack
// ("'PlatformConstants' could not be found": Snackager inlines React Native's
// processColor into it, whose copy finds no native module; every svg version
// alike, 17 Dec 2026). So in the Snack its six icons are drawn with Skia
// (ICONS below, lucide's shapes and props) and the logo too.
const LUCE = [
  'bot-avatar',
  'listening-wave',
  'image-generator',
  'magic-lasso',
  'input-bar',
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

// Lucide's icons that input-bar imports, as lucide draws them: a 24 grid,
// round caps and joins, the stroke scaled with the size, fill only if asked.
const ICONS = {
  'arrow-up': [{ d: 'm5 12 7-7 7 7' }, { d: 'M12 19V5' }],
  'audio-lines': ['M2 10v3', 'M6 6v11', 'M10 3v18', 'M14 8v7', 'M18 5v13', 'M22 10v3'].map((d) => ({ d })),
  'chevron-down': [{ d: 'm6 9 6 6 6-6' }],
  mic: [{ d: 'M12 19v3' }, { d: 'M19 10v2a7 7 0 0 1-14 0v-2' }, { rect: [9, 2, 6, 13, 3] }],
  plus: [{ d: 'M5 12h14' }, { d: 'M12 5v14' }],
  square: [{ rect: [3, 3, 18, 18, 2] }],
};

const ICON = `import { Canvas, Group, Path, RoundedRect } from '@shopify/react-native-skia';

function Shape({ shape, ...paint }) {
  if (shape.rect) {
    const [x, y, width, height, r] = shape.rect;
    return <RoundedRect x={x} y={y} width={width} height={height} r={r} {...paint} />;
  }
  return <Path path={shape.d} {...paint} />;
}

// One of lucide's icons drawn with Skia, for the Snack only (see save.mjs).
export function icon(shapes) {
  return function Icon({ size = 24, color = '#000', strokeWidth = 2, fill }) {
    const filled = fill !== undefined && fill !== 'none' && fill !== 'transparent';
    return (
      <Canvas style={{ width: size, height: size }} pointerEvents="none">
        <Group transform={[{ scale: size / 24 }]}>
          {shapes.map((shape, i) => (
            <Group key={i}>
              {filled ? <Shape shape={shape} color={fill} /> : null}
              {strokeWidth > 0 ? (
                <Shape shape={shape} color={color} style="stroke" strokeWidth={strokeWidth} strokeCap="round" strokeJoin="round" />
              ) : null}
            </Group>
          ))}
        </Group>
      </Canvas>
    );
  };
}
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
        .replace(/(from\s+)(['"])@shopify\/react-native-skia\2/g, "$1'../skia'")
        .replace(/(from\s+)(['"])lucide-react-native\/icons\/([a-z-]+)\2/g, "$1'../icons/$3'");
      code[`luce/${slug}/${file.replace(/\.tsx?$/, '.js')}`] = { type: 'CODE', contents: js };
    }
  }
} finally {
  await rm(work, { recursive: true, force: true });
}
code['luce/skia.js'] = { type: 'CODE', contents: compile(SKIA, 'luce/skia.js') };
code['luce/icons/icon.js'] = { type: 'CODE', contents: ICON };
for (const [name, shapes] of Object.entries(ICONS)) {
  code[`luce/icons/${name}.js`] = {
    type: 'CODE',
    contents: `import { icon } from './icon';\n\nexport default icon(${JSON.stringify(shapes)});\n`,
  };
}
for (const [path, file] of Object.entries(code)) {
  const missing = [...file.contents.matchAll(/from\s+['"]lucide-react-native[^'"]*['"]/g)];
  if (missing.length) throw new Error(`${path} still imports ${missing[0][0]}: add the icon to ICONS`);
}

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

// Snack's editor lists a dependency's peers it cannot see as missing, under
// a red bar with "Add dependency", from the peers saved with the dependency.
// Skia names react-native-worklets, optional in its package.json and here in
// Expo Go with Reanimated; pressing "Add dependency" would load a second,
// different copy and stop the app. So it is not saved as a peer.
const dependencies = {};
for (const [name, version] of Object.entries(NATIVE)) {
  dependencies[name] = name === 'react-native-reanimated' ? { version } : await bundled(name, version);
  delete dependencies[name].peerDependencies?.['react-native-worklets'];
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
