// The playground's controls, one list per component. Read by the docs page
// (to draw the controls and write the JSX) and by the live preview (for the
// starting props). `demo` controls drive the preview only and never reach
// the JSX; `group: 'textStyle'` ones are gathered into a textStyle object,
// `group: 'colors'` ones into a colors array; `always` ones are written even
// at their default. A select's `labels` name its options on the buttons;
// `numeric` ones are written as numbers. A colour of 'auto' is never
// written: the component picks it, following light and dark mode.

export type Control =
  | { prop: string; label: string; type: 'text'; default: string; demo?: boolean; always?: boolean; group?: 'textStyle' }
  | { prop: string; label: string; type: 'range'; default: number; min: number; max: number; step?: number; unit?: string; demo?: boolean; always?: boolean; group?: 'textStyle' }
  | { prop: string; label: string; type: 'color'; default: string; demo?: boolean; always?: boolean; group?: 'textStyle' | 'colors'; gradients?: { name: string; value: string; swatch?: string }[] }
  | { prop: string; label: string; type: 'select'; default: string; options: string[]; labels?: Record<string, string>; demo?: boolean; always?: boolean; numeric?: boolean }
  | { prop: string; label: string; type: 'toggle'; default: boolean; demo?: boolean; always?: boolean };

export type Playground = {
  component: string;
  controls: Control[];
  /**
   * Where the playground starts and Reset returns, over the controls'
   * defaults. The defaults stay the package's own, so the code still
   * writes every prop the look needs.
   */
  start?: Record<string, string | number | boolean>;
  /** Props the JSX always shows, written as code (e.g. a state variable). */
  fixed?: string[];
  /** For components that wrap something. */
  children?: string;
  /** Presets: values for some controls. */
  presets?: { name: string; values: Record<string, string | number | boolean> }[];
  /**
   * What the Pause button under the phone does: it is paused while `prop`
   * is `when`. A real prop (paused, active) shows in the code, and its
   * control is left out of the list since the button stands for it; one
   * the component lacks (hold) only stops the demo's own clock.
   */
  pause: { prop: string; when: boolean };
};

// BotAvatar's gradients, top to bottom: each a value of its colour
// control, its colours joined by commas, written as an array in the JSX.
export const BOT_GRADIENTS = [
  { name: 'Ocean', value: '#1638D8,#3E8FE8,#86E3DA' },
  { name: 'Rose', value: '#F2416E,#E040B0,#D48BEA' },
  { name: 'Lime', value: '#5FD13A,#A8E24A,#F2E85A' },
  { name: 'Galaxy', value: '#2A12C2,#7A22DC,#E07AD8' },
  { name: 'Fire', value: '#E5333B,#F06A3A,#F7C66B' },
  { name: 'Mint', value: '#5FC6B4,#9AE6D2' },
  { name: 'Peach', value: '#F05A78,#F2836A,#F6C98A' },
  { name: 'Royal', value: '#0E1C9C,#1E3BE6' },
  { name: 'Candy', value: '#E2304A,#EC4A86,#F0A6DA' },
  { name: 'Electric', value: '#1A2EE0,#7C6CF0,#9FD4F0' },
  // Round the flower, a petal to each colour; top to bottom on the rest.
  { name: 'Rainbow', value: 'rainbow', swatch: 'conic-gradient(#EC5C9C 0 60deg, #F2803A 0 120deg, #F5C33B 0 180deg, #5DBB63 0 240deg, #3D8FE0 0 300deg, #8C5BD6 0)' },
];

export const PLAYGROUNDS: Record<string, Playground> = {
  'shimmer-text': {
    component: 'ShimmerText',
    pause: { prop: 'paused', when: true },
    fixed: ['startedAt={startedAt}', 'onPress={openReasoning}'],
    controls: [
      { prop: 'variant', label: 'Animation', type: 'select', default: 'dots', options: ['dots', 'bloom', 'comet', 'sweep'], labels: { dots: 'Dots', bloom: 'Bloom', comet: 'Comet', sweep: 'Sweep' }, always: true },
      { prop: 'text', label: 'Text', type: 'text', default: 'Thinking', always: true },
      { prop: 'fontSize', label: 'Size', type: 'range', default: 20, min: 12, max: 40, always: true },
      // The component's own: sky, violet and pink, as every Luce component.
      { prop: 'from', label: 'First', type: 'color', default: '#5AC8FA', group: 'colors' },
      { prop: 'via', label: 'Second', type: 'color', default: '#AF52DE', group: 'colors' },
      { prop: 'to', label: 'Third', type: 'color', default: '#FF375F', group: 'colors' },
      { prop: 'baseColor', label: 'Text', type: 'color', default: 'auto' },
      { prop: 'highlightColor', label: 'Light on the text', type: 'color', default: 'auto' },
      { prop: 'glow', label: 'Light from below', type: 'toggle', default: true, always: true },
      { prop: 'paused', label: 'Paused', type: 'toggle', default: false },
    ],
    // The listening wave's own gradients.
    presets: [
      { name: 'Aurora', values: { from: '#5AC8FA', via: '#AF52DE', to: '#FF375F' } },
      { name: 'Ocean', values: { from: '#64D2FF', via: '#0A84FF', to: '#5E5CE6' } },
      { name: 'Sunset', values: { from: '#FFD60A', via: '#FF9F0A', to: '#FF375F' } },
      { name: 'Mint', values: { from: '#63E6BE', via: '#30D158', to: '#64D2FF' } },
      { name: 'Mono', values: { from: '#8E8E93', via: '#D1D1D6', to: '#8E8E93' } },
    ],
  },
  'stream-text': {
    component: 'StreamText',
    pause: { prop: 'hold', when: true },
    fixed: ['text={answerSoFar}'],
    controls: [
      { prop: 'answer', label: 'Answer', type: 'text', default: 'Based on twelve similar pairs sold this month, list it at £85. The original box pushes it above the median.', demo: true },
      { prop: 'speed', label: 'Words a second', type: 'range', default: 8, min: 2, max: 30, demo: true },
      { prop: 'duration', label: 'Landing', type: 'range', default: 260, min: 80, max: 800, step: 20, unit: 'ms' },
      { prop: 'rise', label: 'Rise', type: 'range', default: 6, min: 0, max: 20 },
      { prop: 'fontSize', label: 'Size', type: 'range', default: 17, min: 12, max: 28, group: 'textStyle', always: true },
      { prop: 'color', label: 'Colour', type: 'color', default: 'auto', group: 'textStyle', always: true },
    ],
  },
  'tool-calls': {
    component: 'ToolCalls',
    pause: { prop: 'hold', when: true },
    fixed: ['calls={calls}'],
    controls: [
      { prop: 'failing', label: 'A call fails, then retries', type: 'toggle', default: true, demo: true },
      { prop: 'icons', label: 'Tool icons', type: 'toggle', default: true, demo: true },
      { prop: 'foldWhenDone', label: 'Fold when done', type: 'toggle', default: true },
      { prop: 'fontSize', label: 'Size', type: 'range', default: 15, min: 12, max: 22, group: 'textStyle', always: true },
      { prop: 'color', label: 'Labels', type: 'color', default: 'auto' },
      { prop: 'mutedColor', label: 'Details', type: 'color', default: 'auto' },
      { prop: 'errorColor', label: 'Failed', type: 'color', default: 'auto' },
    ],
  },
  'listening-wave': {
    component: 'ListeningWave',
    pause: { prop: 'paused', when: true },
    fixed: ['level={micLevel}'],
    controls: [
      { prop: 'voice', label: 'Someone speaking', type: 'toggle', default: true, demo: true },
      { prop: 'effect', label: 'Effect', type: 'select', default: 'drum', options: ['ripple', 'dome', 'funnel', 'drum', 'ribbon'], labels: { ripple: 'Ripple', dome: 'Dome', funnel: 'Funnel', drum: 'Drum', ribbon: 'Ribbon' }, always: true },
      { prop: 'from', label: 'Middle', type: 'color', default: '#5AC8FA', group: 'colors' },
      { prop: 'via', label: 'Between', type: 'color', default: '#AF52DE', group: 'colors' },
      { prop: 'to', label: 'Rim', type: 'color', default: '#FF375F', group: 'colors' },
      { prop: 'rings', label: 'Rings', type: 'range', default: 24, min: 8, max: 36 },
      { prop: 'dotSize', label: 'Dot size', type: 'range', default: 2, min: 1, max: 4, step: 0.5 },
      { prop: 'width', label: 'Width', type: 'range', default: 300, min: 120, max: 360, always: true },
      { prop: 'height', label: 'Height', type: 'range', default: 120, min: 40, max: 240 },
      { prop: 'duration', label: 'Beat', type: 'range', default: 3600, min: 1500, max: 6000, step: 100, unit: 'ms' },
    ],
    presets: [
      { name: 'Aurora', values: { from: '#5AC8FA', via: '#AF52DE', to: '#FF375F' } },
      { name: 'Ocean', values: { from: '#64D2FF', via: '#0A84FF', to: '#5E5CE6' } },
      { name: 'Sunset', values: { from: '#FFD60A', via: '#FF9F0A', to: '#FF375F' } },
      { name: 'Mint', values: { from: '#63E6BE', via: '#30D158', to: '#64D2FF' } },
      { name: 'Mono', values: { from: '#8E8E93', via: '#D1D1D6', to: '#8E8E93' } },
    ],
  },
  'input-bar': {
    component: 'InputBar',
    pause: { prop: 'hold', when: true },
    fixed: [
      'value={text}',
      'onChangeText={setText}',
      'onSend={send}',
      'busy={answering}',
      'onStop={stop}',
      'onPlusPress={openAttachments}',
      'onModelPress={openModelPicker}',
      'onEffortPress={openEffortPicker}',
      'onMicPress={dictate}',
      'onVoicePress={startVoiceMode}',
    ],
    controls: [
      { prop: 'prompt', label: 'Typed', type: 'text', default: 'Plan a weekend in Lisbon with a food tour', demo: true },
      { prop: 'typing', label: 'Typing by itself', type: 'toggle', default: true, demo: true },
      { prop: 'model', label: 'Model', type: 'text', default: 'Fast', always: true },
      { prop: 'effort', label: 'Effort', type: 'text', default: 'Medium', always: true },
      { prop: 'placeholder', label: 'Placeholder', type: 'text', default: 'Ask anything' },
      { prop: 'radius', label: 'Corners', type: 'range', default: 28, min: 12, max: 32 },
      { prop: 'maxLines', label: 'Lines before it scrolls', type: 'range', default: 6, min: 1, max: 10 },
      { prop: 'backgroundColor', label: 'Bar', type: 'color', default: 'auto' },
      { prop: 'accentColor', label: 'Round button', type: 'color', default: 'auto' },
    ],
  },
  'working-glow': {
    component: 'WorkingGlow',
    pause: { prop: 'active', when: false },
    children: '<TextInput placeholder="Ask anything" style={{ height: 52, borderRadius: 999 }} />',
    controls: [
      { prop: 'active', label: 'Working', type: 'toggle', default: true, always: true },
      { prop: 'radius', label: 'Shape', type: 'select', default: '999', options: ['999', '20'], labels: { '999': 'Pill', '20': 'Rounded' }, numeric: true },
      { prop: 'from', label: 'Tail', type: 'color', default: '#5AC8FA', group: 'colors' },
      { prop: 'via', label: 'Middle', type: 'color', default: '#AF52DE', group: 'colors' },
      { prop: 'to', label: 'Head', type: 'color', default: '#FF375F', group: 'colors' },
      { prop: 'strokeWidth', label: 'Line', type: 'range', default: 1.5, min: 0.5, max: 4, step: 0.5 },
      { prop: 'spread', label: 'Glow', type: 'range', default: 10, min: 0, max: 28 },
      { prop: 'wash', label: 'Inside', type: 'range', default: 0.5, min: 0, max: 1, step: 0.05 },
      { prop: 'duration', label: 'Lap', type: 'range', default: 3600, min: 800, max: 6000, step: 100, unit: 'ms' },
    ],
    // The listening wave's own gradients.
    presets: [
      { name: 'Aurora', values: { from: '#5AC8FA', via: '#AF52DE', to: '#FF375F' } },
      { name: 'Ocean', values: { from: '#64D2FF', via: '#0A84FF', to: '#5E5CE6' } },
      { name: 'Sunset', values: { from: '#FFD60A', via: '#FF9F0A', to: '#FF375F' } },
      { name: 'Mint', values: { from: '#63E6BE', via: '#30D158', to: '#64D2FF' } },
      { name: 'Mono', values: { from: '#8E8E93', via: '#D1D1D6', to: '#8E8E93' } },
    ],
  },
  'magic-lasso': {
    component: 'MagicLasso',
    pause: { prop: 'hold', when: true },
    fixed: ['onSelect={askAbout}'],
    children: '<Image source={photo} style={{ width: 353, height: 235 }} />',
    controls: [
      { prop: 'from', label: 'First', type: 'color', default: '#5AC8FA', group: 'colors' },
      { prop: 'via', label: 'Second', type: 'color', default: '#AF52DE', group: 'colors' },
      { prop: 'to', label: 'Third', type: 'color', default: '#FF375F', group: 'colors' },
      { prop: 'dim', label: 'Dim', type: 'range', default: 0.45, min: 0, max: 0.8, step: 0.05 },
      { prop: 'radius', label: 'Corners', type: 'range', default: 18, min: 0, max: 32 },
      { prop: 'padding', label: 'Room', type: 'range', default: 10, min: 0, max: 24 },
    ],
    // The listening wave's own gradients.
    presets: [
      { name: 'Aurora', values: { from: '#5AC8FA', via: '#AF52DE', to: '#FF375F' } },
      { name: 'Ocean', values: { from: '#64D2FF', via: '#0A84FF', to: '#5E5CE6' } },
      { name: 'Sunset', values: { from: '#FFD60A', via: '#FF9F0A', to: '#FF375F' } },
      { name: 'Mint', values: { from: '#63E6BE', via: '#30D158', to: '#64D2FF' } },
      { name: 'Mono', values: { from: '#FFFFFF', via: '#D1D1D6', to: '#8E8E93' } },
    ],
  },
  'image-generator': {
    component: 'ImageGenerator',
    pause: { prop: 'paused', when: true },
    fixed: ['progress={progress}', 'image={imageUri}'],
    controls: [
      { prop: 'from', label: 'First', type: 'color', default: '#5AC8FA', group: 'colors' },
      { prop: 'via', label: 'Second', type: 'color', default: '#AF52DE', group: 'colors' },
      { prop: 'to', label: 'Third', type: 'color', default: '#FF375F', group: 'colors' },
      { prop: 'aspectRatio', label: 'Shape', type: 'select', default: '1', options: ['1', '0.8', '1.5'], labels: { '1': 'Square', '0.8': 'Portrait', '1.5': 'Landscape' }, numeric: true },
      { prop: 'dotSpacing', label: 'Dots', type: 'range', default: 10, min: 6, max: 20 },
      { prop: 'radius', label: 'Corners', type: 'range', default: 24, min: 0, max: 40 },
    ],
    // The listening wave's own gradients.
    presets: [
      { name: 'Aurora', values: { from: '#5AC8FA', via: '#AF52DE', to: '#FF375F' } },
      { name: 'Ocean', values: { from: '#64D2FF', via: '#0A84FF', to: '#5E5CE6' } },
      { name: 'Sunset', values: { from: '#FFD60A', via: '#FF9F0A', to: '#FF375F' } },
      { name: 'Mint', values: { from: '#63E6BE', via: '#30D158', to: '#64D2FF' } },
      { name: 'Mono', values: { from: '#FFFFFF', via: '#D1D1D6', to: '#8E8E93' } },
    ],
  },
  'bot-avatar': {
    component: 'BotAvatar',
    pause: { prop: 'paused', when: true },
    // The owner's pick (31 Dec 2026), the same bot as the home tile's poster.
    start: { shape: 'cloud', material: 'glass', color: '#2A12C2,#7A22DC,#E07AD8', eyeColor: '#FFFFFF', name: 'Cloud' },
    controls: [
      { prop: 'shape', label: 'Shape', type: 'select', default: 'cube', options: ['star', 'cube', 'pyramid', 'hexagon', 'sphere', 'drop', 'cloud', 'heart', 'ghost', 'flame', 'flower', 'bear', 'bunny'], always: true },
      { prop: 'state', label: 'State', type: 'select', default: 'idle', options: ['idle', 'thinking', 'listening', 'speaking'], always: true },
      { prop: 'motion', label: 'Motion', type: 'select', default: 'none', options: ['none', 'float', 'hop', 'approach', 'wobble', 'look'] },
      { prop: 'material', label: 'Material', type: 'select', default: 'glossy', options: ['matte', 'satin', 'glossy', 'carbon', 'metal', 'chrome', 'pearl', 'glass', 'fur'], always: true },
      { prop: 'color', label: 'Colour', type: 'color', default: 'auto', always: true, gradients: BOT_GRADIENTS },
      { prop: 'eyes', label: 'Eyes', type: 'select', default: 'pill', options: ['pill', 'round', 'dots', 'sleepy', 'happy'] },
      { prop: 'eyeColor', label: 'Eye colour', type: 'color', default: 'auto' },
      { prop: 'name', label: 'Name', type: 'text', default: '' },
      { prop: 'roundness', label: 'Roundness', type: 'range', default: 0.6, min: 0, max: 1, step: 0.05 },
      { prop: 'size', label: 'Size', type: 'select', default: '200', options: ['24', '32', '48', '64', '96', '128', '200', '280'], numeric: true, always: true },
      { prop: 'sizes', label: 'All sizes', type: 'toggle', default: false, demo: true },
      { prop: 'speed', label: 'Speed', type: 'range', default: 1, min: 0.25, max: 2, step: 0.25 },
      { prop: 'paused', label: 'Paused', type: 'toggle', default: false },
    ],
    presets: [
      { name: 'Glass cloud', values: { shape: 'cloud', material: 'glass', color: '#2A12C2,#7A22DC,#E07AD8', eyeColor: '#FFFFFF', name: 'Cloud' } },
      { name: 'Bunny', values: { shape: 'bunny', material: 'glossy', color: '#2A12C2,#7A22DC,#E07AD8', eyeColor: '#141416' } },
      { name: 'Cube', values: { shape: 'cube', material: 'glossy', color: 'auto', eyeColor: 'auto' } },
      { name: 'Clay', values: { shape: 'pyramid', material: 'matte', color: '#FF7A6B', eyeColor: 'auto' } },
      { name: 'Gold', values: { shape: 'star', material: 'metal', color: '#E8B65A', eyeColor: 'auto' } },
      { name: 'Chrome', values: { shape: 'sphere', material: 'chrome', color: '#D8D8DC', eyeColor: 'auto' } },
      { name: 'Pearl', values: { shape: 'cube', material: 'pearl', color: '#F4EEF2', eyeColor: 'auto' } },
      { name: 'Fluffy', values: { shape: 'sphere', material: 'fur', color: '#EDE7DF', eyeColor: 'auto' } },
      { name: 'Raindrop', values: { shape: 'drop', material: 'glossy', color: '#5AC8FA', eyeColor: 'auto' } },
      { name: 'Cloud', values: { shape: 'cloud', material: 'satin', color: '#F5F5F5', eyeColor: 'auto' } },
      { name: 'Hexagon', values: { shape: 'hexagon', material: 'matte', color: '#FF9500', eyeColor: 'auto' } },
      { name: 'Heart', values: { shape: 'heart', material: 'glossy', color: '#FF6FAE', eyeColor: 'auto' } },
      { name: 'Named', values: { shape: 'sphere', material: 'fur', color: '#F1E4D1', eyeColor: 'auto', name: 'Luce' } },
      { name: 'Ghost', values: { shape: 'ghost', material: 'satin', color: '#5FC6B4,#9AE6D2', eyeColor: 'auto' } },
      { name: 'Flame', values: { shape: 'flame', material: 'glossy', color: '#E5333B,#F06A3A,#F7C66B', eyeColor: 'auto' } },
      { name: 'Flower', values: { shape: 'flower', material: 'glossy', color: 'rainbow', eyeColor: 'auto' } },
      { name: 'Bear', values: { shape: 'bear', material: 'glossy', color: '#5FD13A,#A8E24A,#F2E85A', eyeColor: 'auto' } },
    ],
  },
};

// The eye colour's control starts at 'auto': no eyeColor in the JSX, and
// the avatar picks dark or light eyes for itself. Black is a colour like
// any other.
export const BOT_AUTO_EYES = 'auto';

// `scheme` is the phone's appearance, light or dark: the page sets it to
// the site's theme, and it reaches the component as colorScheme.
export function defaults(slug: string): Record<string, string | number | boolean> {
  const out: Record<string, string | number | boolean> = { scheme: 'dark' };
  for (const c of PLAYGROUNDS[slug]?.controls ?? []) out[c.prop] = c.default;
  return out;
}

/** Where a playground starts: the defaults, then its `start`. */
export function start(slug: string): Record<string, string | number | boolean> {
  return { ...defaults(slug), ...PLAYGROUNDS[slug]?.start };
}

type Values = Record<string, string | number | boolean>;

const literal = (v: string | number | boolean) => (typeof v === 'string' ? `'${v.replace(/'/g, "\\'")}'` : String(v));

/** The JSX for the current values: what "Copy prompt" and the code block show. */
export function jsx(slug: string, values: Values): string {
  const pg = PLAYGROUNDS[slug];
  if (!pg) return '';
  const props: string[] = [...(pg.fixed ?? [])];
  const textStyle: string[] = [];
  const colors: string[] = [];
  let colorsChanged = false;
  for (const c of pg.controls) {
    if (c.demo) continue;
    const v = values[c.prop] ?? c.default;
    if (c.type === 'color' && v === 'auto') continue;
    const changed = v !== c.default;
    if ('group' in c && c.group === 'textStyle') {
      if (changed || c.always) textStyle.push(`${c.prop}: ${literal(v)}`);
      continue;
    }
    if ('group' in c && c.group === 'colors') {
      colors.push(literal(v));
      colorsChanged ||= changed;
      continue;
    }
    if (!changed && !c.always) continue;
    if (c.type === 'color' && typeof v === 'string' && v.includes(',')) {
      props.push(`${c.prop}={[${v.split(',').map((x) => `'${x}'`).join(', ')}]}`);
      continue;
    }
    if (typeof v === 'boolean') props.push(v ? c.prop : `${c.prop}={false}`);
    else if (typeof v === 'number' || (c.type === 'select' && c.numeric)) props.push(`${c.prop}={${v}}`);
    else props.push(v.includes('"') ? `${c.prop}={${JSON.stringify(v)}}` : `${c.prop}="${v}"`);
  }
  if (textStyle.length) props.push(`textStyle={{ ${textStyle.join(', ')} }}`);
  if (colorsChanged) props.push(`colors={[${colors.join(', ')}]}`);
  const head = `import { ${pg.component} } from '@luce-ui/${slug}';\n\n`;
  const open = props.length > 1 || pg.children ? `<${pg.component}\n  ${props.join('\n  ')}\n` : `<${pg.component} ${props.join(' ')} `;
  if (pg.children) return `${head}${open}>\n  ${pg.children}\n</${pg.component}>`;
  return `${head}${props.length > 1 ? open + '/>' : open + '/>'}`;
}
