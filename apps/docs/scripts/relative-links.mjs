// Copies the built site and rewrites root-absolute links ("/pricing",
// "/assets/x.js") to relative ones ("../pricing.html"), so the site works
// from any path: a Claude artifact, a subfolder, a file share. Files whose
// names start with "_" (Astro's "_slug_…" scripts) lose the underscores,
// because some hosts reserve those names.
//   node scripts/relative-links.mjs dist out
import { cpSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, relative } from 'node:path';

const [src = 'dist', out = 'dist-relative'] = process.argv.slice(2);
rmSync(out, { recursive: true, force: true });
cpSync(src, out, { recursive: true });

const target = (path) => {
  let [base, frag] = path.split('#');
  if (base === '' || base === '/') base = 'index.html';
  else {
    base = base.replace(/^\//, '');
    if (!basename(base).includes('.')) base += '.html';
  }
  return frag ? `${base}#${frag}` : base;
};

const walk = (dir) =>
  readdirSync(dir).flatMap((f) => (statSync(join(dir, f)).isDirectory() ? walk(join(dir, f)) : [join(dir, f)]));

const renamed = new Map();
for (const file of walk(out)) {
  const name = basename(file);
  if (!name.startsWith('_')) continue;
  const next = name.replace(/^_+/, '');
  renameSync(file, join(dirname(file), next));
  renamed.set(name, next);
}
for (const file of walk(out).filter((f) => /\.(html|js|css)$/.test(f))) {
  let text = readFileSync(file, 'utf8');
  for (const [from, to] of renamed) text = text.split(from).join(to);
  writeFileSync(file, text);
}

for (const file of walk(out).filter((f) => f.endsWith('.html'))) {
  const up = relative(join(file, '..'), out);
  const prefix = up ? `${up}/` : '';
  const html = readFileSync(file, 'utf8').replace(
    /(href|src)="(\/[^"/][^"]*|\/)"/g,
    (_, attr, path) => `${attr}="${prefix}${target(path)}"`,
  );
  writeFileSync(file, html);
}
console.log(`relative copy in ${out}/`);
