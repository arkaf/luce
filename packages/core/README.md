# @luce-ui/core

Animated components for AI apps in React Native and Expo. Free, MIT.
Drawn with Skia, driven by Reanimated on the UI thread.

```bash
npx expo install @shopify/react-native-skia react-native-reanimated react-native-worklets
npm install @luce-ui/core
```

| Component | For |
|---|---|
| `ShimmerText` | "Thinking…" while the model works |
| `StreamText` | An answer landing word by word |
| `LiveCaret` | The caret at the end of an answer being written |
| `ListeningWave` | Bars rippling with the microphone |
| `WorkingGlow` | A light running round the input while the agent works |

Props and rules for each: `prompts/<slug>.md`, the same text the docs
site's "Copy prompt" copies. On web, pass ShimmerText a `font` loaded with
Skia's `useFonts`.
