---
name: luce
description: Add animated components for AI apps from Luce to a React Native / Expo app: thinking text, streaming answers, listening wave, an input bar, working glow, a 3D bot avatar. Use when the user builds a chat, agent or voice UI, wants a loading or "thinking" animation, or mentions Luce.
---

# Luce

Animated components for AI apps in React Native and Expo, drawn with Skia
and driven by Reanimated on the UI thread. One npm package per component
(`@luce-ui/<slug>`), free and MIT: install only the ones the app uses.

## Before writing code

1. Read `MOTION.md` (repo root, or `/motion.md` on the docs site): timing,
   haptics, the rules that prevent release-build crashes, and which
   component fits which moment.
2. Open that component's prompt (`/prompts/<slug>.md` on the docs site):
   install line, props, usage rules.

## Components

| Component | Package | Prompt |
|---|---|---|
| ShimmerText | `@luce-ui/shimmer-text` | shimmer-text.md |
| StreamText | `@luce-ui/stream-text` | stream-text.md |
| ToolCalls | `@luce-ui/tool-calls` | tool-calls.md |
| ListeningWave | `@luce-ui/listening-wave` | listening-wave.md |
| InputBar | `@luce-ui/input-bar` | input-bar.md |
| WorkingGlow | `@luce-ui/working-glow` | working-glow.md |
| MagicLasso | `@luce-ui/magic-lasso` | magic-lasso.md |
| ImageGenerator | `@luce-ui/image-generator` | image-generator.md |
| BotAvatar | `@luce-ui/bot-avatar` | bot-avatar.md |

## Always

- Install peers with `npx expo install` so versions match the Expo SDK.
- Check the Expo SDK first: BotAvatar, ListeningWave, ImageGenerator,
  MagicLasso and ShimmerText need SDK 56 or later (Skia 2.6), the rest 54 or
  later. On an older SDK, say so and upgrade it; never pin older peers.
- Feed audio levels as shared values, never React state per frame.
- Never call a plain function from inside a worklet.
- Do not add a Reduce Motion check: the components handle it.
- Leave colours out to get light and dark mode for free: the components follow
  the system's appearance. If the app has its own theme setting, pass
  `colorScheme` from it rather than swapping colours by hand.
