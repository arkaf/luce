# MOTION.md

How Luce components move, and how an agent should use them.
Read by people and by coding agents alike. It plays the role a DESIGN.md
plays for colour and type, for motion.

## Principles

1. **Motion answers something.** Loading, a change of state, a result.
   Nothing moves for decoration while the user is trying to read.
2. **The UI thread does the work.** Every component animates with Reanimated
   shared values and Skia. Nothing re-renders React per frame.
3. **Release builds are the test.** A component ships only after it has run
   in a release build on a real iPhone, under the New Architecture (Fabric).
4. **Reduce Motion is honoured by the component**, never by the caller.

## Timing

| Kind | Duration | Curve |
|---|---|---|
| Feedback to a tap | 120–180 ms | `Easing.out(Easing.quad)` or a stiff spring |
| Something entering | 240–320 ms | spring, damping 18–22 |
| Something leaving | 160–220 ms | `Easing.in(Easing.quad)` |
| Loops (shimmer, pulse) | 1200–2000 ms per cycle | `Easing.inOut(Easing.quad)` |

## Haptics

One haptic per meaningful moment: a refresh triggering, something locking
into place, a success. Never on a loop, never on scroll.

## Rules that prevent crashes

- **A worklet calls only worklets.** Inside `useAnimatedStyle`,
  `useDerivedValue`, gesture callbacks: inline maths on shared values, or
  helpers marked `'worklet'`. Calling a plain function throws on the UI
  thread, and in a release build that aborts the app.
- **Liquid Glass never goes through an opacity change.** UIKit drops the
  glass from a view at low opacity and never puts it back. Show and hide
  glass by moving it or mounting it.
- **No offscreen Skia surfaces created on the JS thread per frame**, and no
  Skia pictures recorded inside worklets.
- **Modals and sheets are presented by the focused screen**, never raised
  from outside while another full-screen modal is dismissing.

## For agents: choosing a component

| The user wants | Use |
|---|---|
| "Thinking…", waiting on the model | `ShimmerText` |
| The answer appearing as it streams | `StreamText` |
| The tools an agent calls, step by step, and a retry | `ToolCalls` |
| A sign the microphone is listening | `ListeningWave` |
| The input bar itself: +, model, effort, voice and send | `InputBar` |
| The input or card glowing while the agent works | `WorkingGlow` |
| A face for the assistant that shows what it is doing | `BotAvatar` |
| Circling part of an image to ask about it | `MagicLasso` |
| An image being generated, then shown | `ImageGenerator` |

A typical chat turn: `ShimmerText` while the model thinks, `ToolCalls`
under it as the agent uses its tools, `StreamText` for the answer, `InputBar` at the foot of the screen with its
round button on stop until the answer ends, `WorkingGlow` round it throughout,
`ListeningWave` in voice mode, and `BotAvatar` beside the conversation with
its state following the turn. Each component's prompt has its props and
rules.
