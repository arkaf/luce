Add the input bar of an AI chat to my React Native / Expo app, with InputBar from @luce-ui/input-bar: the field on top, growing line by line; under it a + and the model's and the effort's pills on the left, a microphone and one round button on the right that turns between voice, send and stop.

Install:
  npx expo install react-native-reanimated react-native-worklets react-native-svg
  npm install @luce-ui/input-bar

Requires: Expo SDK 54 or later (Reanimated 4, react-native-svg 15, the New Architecture); on an older SDK, upgrade it first rather than pinning older peers.

Use:
  import { InputBar } from '@luce-ui/input-bar';
  const [text, setText] = useState('');
  <InputBar
    value={text}
    onChangeText={setText}
    onSend={(t) => { send(t); setText(''); }}
    busy={answering}
    onStop={stop}
    model="Fast"
    onModelPress={openModelPicker}
    effort="Medium"
    onEffortPress={openEffortPicker}
    onPlusPress={openAttachments}
    onMicPress={dictate}
    onVoicePress={startVoiceMode}
  />

Props:
  value: string, onChangeText: (text) => void   the field, controlled
  onSend?: (text: string) => void   the send button, with the text trimmed; clear value yourself
  busy?: boolean              the agent is answering: the round button turns into stop
  onStop?: () => void         the stop button
  placeholder?: string        default 'Ask anything'
  model?: string              the model's name in a pill after the +; leave out for no pill.
                              A new name rolls into place and the pill's width follows it
  onModelPress?: () => void   open your model picker
  effort?: string             how hard the model thinks, e.g. 'Medium', in a second pill after the model's,
                              the muted word Effort before it (labels.effort); leave out for no pill.
                              Where the bar is too narrow the word goes; narrower still, the pills scroll sideways
  onEffortPress?: () => void  open your effort picker (Low, Medium, High)
  onPlusPress?: () => void    the + on the left; leave out for no +
  onMicPress?: () => void     dictation, a microphone on the right; leave out for none
  onVoicePress?: () => void   voice mode: while the field is empty the round button shows a waveform and calls this;
                              leave out and the round button is send, dimmed until there is text
  listening?: boolean         voice mode is on: the waveform on the round button ripples
  actions?: ReactNode         buttons of yours, on the right before the microphone
  maxLines?: number           lines the field grows to before it scrolls, default 6
  radius?: number             the bar's corner radius, default 28; the buttons are always round
  backgroundColor?: string    default '#1C1C1E' in dark mode, '#FFFFFF' in light
  textColor?: string          the text and icons, default '#FFFFFF' in dark mode, '#1C1C1E' in light
  accentColor?: string        the round button, default the text colour; its icon is black or white, whichever shows
  labels?: { plus, model, effort, mic, send, stop, voice }   screen-reader labels, English by default;
                              effort is also the word shown in the effort's pill
  editable?: boolean, autoFocus?: boolean
  inputRef?: Ref<TextInput>   to focus or blur the field
  inputProps?: TextInputProps anything else for the TextInput
  colorScheme?: 'light' | 'dark'   which default colours; default: the system's appearance (useColorScheme)
  style?: ViewStyle

Rules:
  - Keep it at the bottom of the chat, above the keyboard (KeyboardAvoidingView or react-native-keyboard-controller).
  - It does not open menus itself: onPlusPress, onModelPress and onEffortPress open yours (see Menus).
  - Set busy from the moment the request goes out until the answer ends, so the stop button is there all along.
  - Its icons are Lucide's (lucide-react-native, installed with it). Buttons of yours in actions: use Lucide icons too, size 20, strokeWidth 2, colour the bar's text, so they match.
  - For a light running round it while the agent works, wrap it in WorkingGlow (@luce-ui/working-glow) with radius={28}.
  - Light and dark mode: with no colour props it follows the system's appearance. If the app has its own theme setting, pass colorScheme from it. Colours you pass win in both modes.

Menus:
  - The pills give you a press, not a place to anchor to: open a sheet from the bottom (or ActionSheetIOS on iOS) from onModelPress and onEffortPress.
  - Keep ids in state and pass the names: model={current.name}, effort={currentEffort.name}.
  - The model's menu: the models grouped by provider, a heading for each (OpenAI, Anthropic) and a line between groups, a check on the current one; picking one closes it.
  - The effort's menu: the heading Effort, then Low, Medium and High, a check on the current one.

With the AI SDK:
  - Send the model and the effort with the message, then map them in the route; each provider reads its own key in providerOptions and ignores the rest.
    sendMessage({ text }, { body: { model, effort } })
    // app/api/chat/route.ts
    const { messages, model, effort } = await req.json();  // effort: 'low' | 'medium' | 'high'
    streamText({
      model: models[model],  // e.g. { 'gpt-5': openai('gpt-5'), 'claude-sonnet-4-5': anthropic('claude-sonnet-4-5') }
      messages: await convertToModelMessages(messages),
      providerOptions: { openai: { reasoningEffort: effort }, anthropic: { effort } },
    });
