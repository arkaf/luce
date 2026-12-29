# @luce-ui/tool-calls

The tools an AI agent calls, one by one: running, done or failed, folding into one line when it is over. For React Native and Expo.

![An agent booking dinner: searching the web, reading reviews, a failed check and a retry, then one line and the answer](https://raw.githubusercontent.com/arkaf/luce/main/media/tool-calls.gif)

Try it live and tune it: https://luceui.dev/components/tool-calls

Needs Expo SDK 54 or later (Reanimated 4, the New Architecture). Bare React Native: 0.79 or later with the same.

```bash
npx expo install react-native-reanimated react-native-worklets
npm install @luce-ui/tool-calls
```

```tsx
import { ToolCalls } from '@luce-ui/tool-calls';
<ToolCalls
  calls={[
    { id: 'search', label: 'Searching the web', doneLabel: 'Read 14 sources', status: 'done' },
    { id: 'code', label: 'Running the numbers', detail: 'prices.py', status: 'running' },
  ]}
/>
```

Props and usage rules: [prompt.md](./prompt.md), the same text the docs
site's "Copy prompt" copies; paste it to a coding agent as it is.

Part of [Luce](https://github.com/arkaf/luce), animated components for AI apps. MIT © Arcangelo Fiore.
