Show the tools my AI agent calls, step by step, in my React Native / Expo app with ToolCalls from @luce-ui/tool-calls.

Install:
  npx expo install react-native-reanimated react-native-worklets
  npm install @luce-ui/tool-calls

Requires: Expo SDK 54 or later (Reanimated 4, the New Architecture); on an older SDK, upgrade it first rather than pinning older peers.

Use:
  import { ToolCalls, type ToolCall } from '@luce-ui/tool-calls';
  const [calls, setCalls] = useState<ToolCall[]>([]);
  // A tool starts: add it as running. It ends: change its status, keep its id.
  setCalls((c) => [...c, { id: call.id, label: 'Searching the web', status: 'running' }]);
  setCalls((c) => c.map((x) => (x.id === call.id ? { ...x, status: 'done', doneLabel: 'Read 14 sources' } : x)));
  <ToolCalls calls={calls} />

Props:
  calls: ToolCall[]           the calls so far, oldest first
    id: string                the same for the whole call; it keys the row
    label: string             what it is doing while it runs: 'Searching the web'
    doneLabel?: string        what it did, once done: 'Read 14 sources'; default: the label
    detail?: string           a quieter second line: the query, the file, why it failed
    status: 'running' | 'done' | 'error'
    icon?: ReactNode          your icon for the tool, about 15 points, before the label
  foldWhenDone?: boolean      fold into one line ('Used 3 tools') once nothing runs, tap to open; default true.
                              After a failure the line waits 2.5 s (the agent may retry) and the rows stay open under it
  summary?: string            the folded line; default 'Used N tools' and how many failed
  folded?: boolean            hold the folded state yourself; leave it out and it folds on its own
  onFoldedChange?: (folded: boolean) => void   called when the folded line is tapped
  color?: string              labels and marks; default '#1C1C1E' in light, '#F5F5F5' in dark
  mutedColor?: string         details, the line between steps, the ring; default '#8E8E93'
  errorColor?: string         the mark of a failed call only; default '#FF3B30' in light, '#FF453A' in dark
  textStyle?: TextStyle       style for the labels; details and the folded line follow its font
  colorScheme?: 'light' | 'dark'   which default colours; default: the system's appearance (useColorScheme)
  style?: ViewStyle           style for the box; it takes its parent's width and grows with its rows

What it does:
  Running: a ring turns round the mark and the label breathes. Done: a tick springs in and the label becomes doneLabel.
  Error: a small cross in errorColor, the label stays in its colour, the detail says why. No red text, no shake.
  A new call slides up into place and the box grows to it. A moment after the last call settles, the rows fold into the summary line;
  if one failed and nothing runs for 2.5 s, the summary line comes but the rows stay open, its reason in view.

Rules:
  - Keep each call's id for its whole life and change its status in place; a new id is a new row.
  - Append calls; do not reorder them.
  - For a retry, set the failed call back to 'running' with a detail like 'Trying again', rather than adding a row.
  - Keep the same component mounted for the whole turn; put it above the answer, under ShimmerText if you use it.
  - Reduce Motion is handled inside: the ring and the breathing hold still and nothing slides. Do not add your own check.
  - Light and dark mode: with no colour props it follows the system's appearance. If the app has its own theme setting, pass colorScheme from it. Colours you pass win in both modes.
