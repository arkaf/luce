// The playground's controls, one list per component. Read by the docs page
// (to draw the controls and write the JSX) and by the live preview (for the
// starting props). `demo` controls drive the preview only and never reach
// the JSX; `group: 'textStyle'` ones are gathered into a textStyle object,
// `group: 'colors'` ones into a colors array; `always` ones are written even
// at their default.

export type Control =
  | { prop: string; label: string; type: 'text'; default: string; demo?: boolean; always?: boolean; group?: 'textStyle' }
  | { prop: string; label: string; type: 'range'; default: number; min: number; max: number; step?: number; unit?: string; demo?: boolean; always?: boolean; group?: 'textStyle' }
  | { prop: string; label: string; type: 'color'; default: string; demo?: boolean; always?: boolean; group?: 'textStyle' | 'colors' }
  | { prop: string; label: string; type: 'select'; default: string; options: string[]; demo?: boolean; always?: boolean; numeric?: boolean }
  | { prop: string; label: string; type: 'toggle'; default: boolean; demo?: boolean; always?: boolean };

export type Playground = {
  component: string;
  pkg: 'core';
  controls: Control[];
  /** Props the JSX always shows, written as code (e.g. a state variable). */
  fixed?: string[];
  /** For components that wrap something. */
  children?: string;
  /** Presets: values for some controls. */
  presets?: { name: string; values: Record<string, string | number | boolean> }[];
};

const LIGHT_TEXT = { color: '#1C1C1E', baseColor: '#C7C7CC', highlightColor: '#1C1C1E', mutedColor: '#8E8E93' };

export const PLAYGROUNDS: Record<string, Playground> = {
  'shimmer-text': {
    component: 'ShimmerText',
    pkg: 'core',
    controls: [
      { prop: 'text', label: 'Text', type: 'text', default: 'Thinking…', always: true },
      { prop: 'fontSize', label: 'Size', type: 'range', default: 24, min: 12, max: 48, always: true },
      { prop: 'duration', label: 'Duration', type: 'range', default: 1600, min: 600, max: 4000, step: 100, unit: 'ms' },
      { prop: 'bandWidth', label: 'Band width', type: 'range', default: 0.35, min: 0.05, max: 1, step: 0.05 },
      { prop: 'baseColor', label: 'Base', type: 'color', default: '#8E8E93' },
      { prop: 'highlightColor', label: 'Highlight', type: 'color', default: '#FFFFFF' },
      { prop: 'paused', label: 'Paused', type: 'toggle', default: false },
    ],
    presets: [
      { name: 'Default', values: { baseColor: '#8E8E93', highlightColor: '#FFFFFF', duration: 1600, bandWidth: 0.35, light: false } },
      { name: 'Subtle', values: { baseColor: '#5A5A5F', highlightColor: '#B8B8BD', duration: 2200, bandWidth: 0.5, light: false } },
      { name: 'On light', values: { baseColor: LIGHT_TEXT.baseColor, highlightColor: LIGHT_TEXT.highlightColor, light: true } },
    ],
  },
  'stream-text': {
    component: 'StreamText',
    pkg: 'core',
    fixed: ['text={answerSoFar}'],
    controls: [
      { prop: 'answer', label: 'Answer', type: 'text', default: 'Based on twelve similar pairs sold this month, list it at £85. The original box pushes it above the median.', demo: true },
      { prop: 'speed', label: 'Words a second', type: 'range', default: 8, min: 2, max: 30, demo: true },
      { prop: 'duration', label: 'Landing', type: 'range', default: 260, min: 80, max: 800, step: 20, unit: 'ms' },
      { prop: 'rise', label: 'Rise', type: 'range', default: 6, min: 0, max: 20 },
      { prop: 'fontSize', label: 'Size', type: 'range', default: 17, min: 12, max: 28, group: 'textStyle', always: true },
      { prop: 'color', label: 'Colour', type: 'color', default: '#F5F5F5', group: 'textStyle', always: true },
    ],
  },
  'live-caret': {
    component: 'LiveCaret',
    pkg: 'core',
    fixed: ['text={answerSoFar}'],
    controls: [
      { prop: 'answer', label: 'Answer', type: 'text', default: 'The price looks right for its condition', demo: true },
      { prop: 'typing', label: 'Typing', type: 'toggle', default: true, demo: true },
      { prop: 'active', label: 'Caret on', type: 'toggle', default: true },
      { prop: 'blink', label: 'Blink', type: 'range', default: 1000, min: 400, max: 2000, step: 100, unit: 'ms' },
      { prop: 'caretColor', label: 'Caret', type: 'color', default: '#FFFFFF' },
      { prop: 'fontSize', label: 'Size', type: 'range', default: 20, min: 12, max: 36, group: 'textStyle', always: true },
      { prop: 'color', label: 'Text', type: 'color', default: '#F5F5F5', group: 'textStyle', always: true },
    ],
  },
  'listening-wave': {
    component: 'ListeningWave',
    pkg: 'core',
    fixed: ['level={micLevel}'],
    controls: [
      { prop: 'voice', label: 'Someone speaking', type: 'toggle', default: true, demo: true },
      { prop: 'bars', label: 'Bars', type: 'range', default: 9, min: 3, max: 25 },
      { prop: 'height', label: 'Height', type: 'range', default: 48, min: 16, max: 96 },
      { prop: 'barWidth', label: 'Bar width', type: 'range', default: 5, min: 2, max: 12 },
      { prop: 'gap', label: 'Gap', type: 'range', default: 5, min: 2, max: 12 },
      { prop: 'duration', label: 'Ripple', type: 'range', default: 1100, min: 400, max: 3000, step: 100, unit: 'ms' },
      { prop: 'color', label: 'Colour', type: 'color', default: '#FFFFFF' },
    ],
  },
  'working-glow': {
    component: 'WorkingGlow',
    pkg: 'core',
    children: '<TextInput placeholder="Ask anything" style={{ height: 52, borderRadius: 999 }} />',
    controls: [
      { prop: 'active', label: 'Working', type: 'toggle', default: true, always: true },
      { prop: 'radius', label: 'Shape', type: 'select', default: '999', options: ['999', '20'], numeric: true },
      { prop: 'color', label: 'Colour', type: 'color', default: '#FFFFFF' },
      { prop: 'strokeWidth', label: 'Line', type: 'range', default: 1.5, min: 0.5, max: 4, step: 0.5 },
      { prop: 'spread', label: 'Glow', type: 'range', default: 10, min: 0, max: 28 },
      { prop: 'duration', label: 'Lap', type: 'range', default: 2400, min: 800, max: 6000, step: 100, unit: 'ms' },
    ],
  },
};

export function defaults(slug: string): Record<string, string | number | boolean> {
  const out: Record<string, string | number | boolean> = { light: false };
  for (const c of PLAYGROUNDS[slug]?.controls ?? []) out[c.prop] = c.default;
  return out;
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
    if (typeof v === 'boolean') props.push(v ? c.prop : `${c.prop}={false}`);
    else if (typeof v === 'number' || (c.type === 'select' && c.numeric)) props.push(`${c.prop}={${v}}`);
    else props.push(v.includes('"') ? `${c.prop}={${JSON.stringify(v)}}` : `${c.prop}="${v}"`);
  }
  if (textStyle.length) props.push(`textStyle={{ ${textStyle.join(', ')} }}`);
  if (colorsChanged) props.push(`colors={[${colors.join(', ')}]}`);
  const head = `import { ${pg.component} } from '@luce-ui/${pg.pkg}';\n\n`;
  const open = props.length > 1 || pg.children ? `<${pg.component}\n  ${props.join('\n  ')}\n` : `<${pg.component} ${props.join(' ')} `;
  if (pg.children) return `${head}${open}>\n  ${pg.children}\n</${pg.component}>`;
  return `${head}${props.length > 1 ? open + '/>' : open + '/>'}`;
}
