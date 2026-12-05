---
name: luce
description: Add animated components for AI apps from Luce to a React Native / Expo app: thinking text, streaming answers, live caret, listening wave, working glow. Use when the user builds a chat, agent or voice UI, wants a loading or "thinking" animation, or mentions Luce.
---

# Luce

Animated components for AI apps in React Native and Expo, drawn with Skia
and driven by Reanimated on the UI thread. One package, `@luce-ui/core`,
free and MIT.

## Before writing code

1. Read `MOTION.md` (repo root, or `/motion.md` on the docs site): timing,
   haptics, the rules that prevent release-build crashes, and which
   component fits which moment.
2. Open that component's prompt (`/prompts/<slug>.md` on the docs site):
   install line, props, usage rules.

## Components

| Component | Package | Prompt |
|---|---|---|
| ShimmerText | core | shimmer-text.md |
| StreamText | core | stream-text.md |
| LiveCaret | core | live-caret.md |
| ListeningWave | core | listening-wave.md |
| WorkingGlow | core | working-glow.md |

## Always

- Install peers with `npx expo install` so versions match the Expo SDK.
- Feed audio levels as shared values, never React state per frame.
- Never call a plain function from inside a worklet.
- Do not add a Reduce Motion check: the components handle it.
