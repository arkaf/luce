// Copies the agent-facing texts into public/, so the site serves the same
// files the repo holds: MOTION.md, the skill, and each component's prompt;
// and puts them together in llms-full.txt, for an agent to read at once.
import { cpSync, mkdirSync, readdirSync, readFileSync, writeFileSync, existsSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '../../..');
const pub = join(root, 'apps/docs/public');
// Emptied first: a prompt whose component has gone must not stay on the site.
rmSync(join(pub, 'prompts'), { recursive: true, force: true });
mkdirSync(join(pub, 'prompts'), { recursive: true });

cpSync(join(root, 'MOTION.md'), join(pub, 'motion.md'));
cpSync(join(root, 'skills/luce/SKILL.md'), join(pub, 'skill.md'));
// One package per component: packages/<slug>/prompt.md is /prompts/<slug>.md.
for (const slug of readdirSync(join(root, 'packages'))) {
  const file = join(root, 'packages', slug, 'prompt.md');
  if (existsSync(file)) cpSync(file, join(pub, 'prompts', `${slug}.md`));
}

// llms-full.txt: llms.txt's opening, MOTION.md a heading down, then every
// component's prompt in llms.txt's order (any package it misses at the end).
const llms = readFileSync(join(pub, 'llms.txt'), 'utf8');
const listed = [...llms.matchAll(/^- \[([^\]]+)\]\(\/prompts\/([a-z-]+)\.md\) \(([^)]+)\)/gm)].map((m) => ({ name: m[1], slug: m[2], pkg: m[3] }));
const prompts = readdirSync(join(pub, 'prompts')).map((f) => f.replace(/\.md$/, ''));
for (const slug of prompts) if (!listed.some((c) => c.slug === slug)) listed.push({ name: slug, slug, pkg: `@luce-ui/${slug}` });
const full = [
  llms.split('\n## ')[0].trim(),
  'Everything in one file: the motion guidelines, then every component\'s prompt (its install line, props and rules) and its notes (accessibility, motion, layout). Each also has its own address: /motion.md and /prompts/<slug>.md.',
  '---',
  readFileSync(join(root, 'MOTION.md'), 'utf8').trim().replace(/^(#+) /gm, '#$1 ').replace(/^## MOTION\.md$/m, '## Motion guidelines'),
  '---',
  '# Components',
  ...listed
    .filter((c) => prompts.includes(c.slug))
    .map((c) => {
      const prompt = readFileSync(join(pub, 'prompts', `${c.slug}.md`), 'utf8').trim();
      // Its notes (accessibility, motion, layout), one heading level down.
      const notesFile = join(root, 'packages', c.slug, 'notes.md');
      const notes = existsSync(notesFile) ? `\n\n${readFileSync(notesFile, 'utf8').trim().replace(/^## /gm, '### ')}` : '';
      return `## ${c.name} (${c.pkg})\n\nAlso at https://luceui.dev/prompts/${c.slug}.md\n\n${prompt}${notes}`;
    }),
].join('\n\n');
writeFileSync(join(pub, 'llms-full.txt'), `${full}\n`);
console.log('synced agent texts into public/');
