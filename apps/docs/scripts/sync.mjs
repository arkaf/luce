// Copies the agent-facing texts into public/, so the site serves the same
// files the repo holds: MOTION.md, the skill, and each component's prompt.
import { cpSync, mkdirSync, readdirSync, existsSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '../../..');
const pub = join(root, 'apps/docs/public');
// Emptied first: a prompt whose component has gone must not stay on the site.
rmSync(join(pub, 'prompts'), { recursive: true, force: true });
mkdirSync(join(pub, 'prompts'), { recursive: true });

cpSync(join(root, 'MOTION.md'), join(pub, 'motion.md'));
cpSync(join(root, 'skills/luce/SKILL.md'), join(pub, 'skill.md'));
// Each package keeps one prompt per component in prompts/<slug>.md.
for (const pkg of readdirSync(join(root, 'packages'))) {
  const dir = join(root, 'packages', pkg, 'prompts');
  if (!existsSync(dir)) continue;
  for (const f of readdirSync(dir)) cpSync(join(dir, f), join(pub, 'prompts', f));
}
console.log('synced agent texts into public/');
