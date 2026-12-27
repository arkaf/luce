import { Skia, type SkRuntimeEffect } from '@shopify/react-native-skia';

export type BotMaterial = 'matte' | 'satin' | 'glossy' | 'carbon' | 'metal' | 'chrome' | 'pearl' | 'glass' | 'fur';

/**
 * How a material takes the light. The body is lit per pixel from its normal,
 * which reaches the shader as the texture coordinate of each vertex.
 *
 * ambient, diffuse, wrap: the body's own colour, lit from one side; wrap lets
 *   the light reach further round.
 * spec, shine: the highlight's strength and sharpness.
 * reflection: how much of the studio round it the body mirrors.
 * tint: 0 mirrors it white, like plastic; 1 in the body's colour, like metal.
 * fresnel: the reflection it gains towards its edges.
 * pearl: colours that shift with the angle.
 * rough: how blurred what it mirrors is, 0 sharp to 1 a soft glow.
 * brush: 1 is brushed: fine streaks run round it, and its highlight and
 *   reflections are drawn out across them.
 * weave: 2 is a carbon twill: flat tows over two and under two, stepping
 *   diagonally.
 * glint: the highlight in the eyes, 0–1.
 * hair: 1 grows short fur over the body, which is then only the undercoat
 *   seen between the tufts.
 * glass: 1 is clear glass in the body's colour, see-through: the page shows
 *   through it barely tinted, its rim bends the room round it into view
 *   upside down, what it mirrors grows to all of it at the edges, and on a
 *   solid the far side shows through the near one, its edges lit.
 */
export type MaterialSpec = {
  ambient: number;
  diffuse: number;
  wrap: number;
  spec: number;
  shine: number;
  reflection: number;
  tint: number;
  fresnel: number;
  pearl: number;
  rough: number;
  brush: number;
  weave: number;
  glint: number;
  hair: number;
  glass: number;
};

const PLAIN = { reflection: 0, tint: 0, fresnel: 0, pearl: 0, rough: 0, brush: 0, weave: 0, glint: 0, hair: 0, glass: 0 };

export const MATERIALS: Record<BotMaterial, MaterialSpec> = {
  matte: { ...PLAIN, ambient: 0.5, diffuse: 0.56, wrap: 0.4, spec: 0, shine: 1 },
  satin: { ...PLAIN, ambient: 0.42, diffuse: 0.54, wrap: 0.3, spec: 0.25, shine: 10, reflection: 0.03, fresnel: 0.12, glint: 0.35 },
  glossy: { ...PLAIN, ambient: 0.36, diffuse: 0.52, wrap: 0.3, spec: 1, shine: 170, reflection: 0.1, fresnel: 0.32, glint: 0.95 },
  // Brushed and matte: the room only as a soft glow in its own colour, the
  // highlight a long streak across the grain.
  // Carbon fibre: a 2x2 twill of flat tows under a glossy clear coat. The
  // tows lying one way catch the light and the others go dark, which is
  // what makes the diagonal pattern; the coat gives the sharp highlight.
  carbon: { ...PLAIN, ambient: 0.3, diffuse: 0.46, wrap: 0.25, spec: 1, shine: 150, reflection: 0.14, fresnel: 0.3, weave: 2, glint: 0.9 },
  metal: { ...PLAIN, ambient: 0.3, diffuse: 0.42, wrap: 0.2, spec: 0.4, shine: 60, reflection: 0.7, tint: 1, fresnel: 0.05, rough: 0.8, brush: 1, glint: 0.5 },
  chrome: { ...PLAIN, ambient: 0.02, diffuse: 0.06, wrap: 0, spec: 1, shine: 220, reflection: 1, tint: 0.8, glint: 0.95 },
  pearl: { ...PLAIN, ambient: 0.42, diffuse: 0.5, wrap: 0.3, spec: 0.8, shine: 90, reflection: 0.08, fresnel: 0.42, pearl: 1, glint: 0.9 },
  // Glass: none of the body's own light; everything it shows comes through
  // it or off it (see the shader).
  glass: { ...PLAIN, ambient: 0, diffuse: 0, wrap: 0, spec: 1, shine: 280, glint: 0.95, glass: 1 },
  fur: { ...PLAIN, ambient: 0.46, diffuse: 0.46, wrap: 0.6, spec: 0, shine: 1, hair: 1 },
};

export const MATERIAL_NAMES = Object.keys(MATERIALS) as BotMaterial[];

/** How light the page is taken to be, in each appearance. */
export const PAGE = { dark: 0.05, light: 0.96 };

/** Where the light comes from: in front, above, a little left (x right, y down, z to the viewer). */
export const LIGHT: [number, number, number] = (() => {
  const l: [number, number, number] = [-0.35, -0.6, 0.72];
  const k = Math.hypot(l[0], l[1], l[2]);
  return [l[0] / k, l[1] / k, l[2] / k];
})();

/**
 * How close the eye is, for the shading only: nearer than the drawing's, so
 * that a flat face catches a gradient. Skia's runtime shaders cannot read
 * where a pixel is, so each vertex's normal is turned by how far off centre
 * it sits, the way the view would turn round it (see BotAvatar's frame).
 */
export const SHADE_CAMERA = 1.6;

// The studio the body sits in, as seen in its reflections: a bright backdrop
// curving up into the ceiling, a dark floor that only begins well below eye
// level (so a face turned to you, even seen from above, mirrors the backdrop
// and not the floor), darker
// walls either side, a soft box where the light is and a strip on the right.
// materialColor() below does the same sums on the JS thread: change both.
const SKSL = `
uniform float3 base;
uniform float3 light;
uniform float ambient;
uniform float diffuse;
uniform float wrap;
uniform float spec;
uniform float shine;
uniform float reflection;
uniform float tint;
uniform float fresnel;
uniform float pearl;
uniform float rough;
uniform float brush;
uniform float glass;
uniform float page;
uniform float inside;
// A gradient, top to bottom. On the ball the shader finds the colour down
// its height itself (ramp). On a mesh each vertex brings its own as its
// vertex colour, which Skia lays under what the shader returns (src-over):
// so the shader returns what the light adds (Y) and lets through as much
// of the colour as the light multiplies it by (X), as 1 - alpha (split).
// Skia does that sum unclamped, an alpha below 0 included.
uniform float ramp;
uniform float split;
uniform float3 top;
uniform float3 mid;
uniform float3 bottom;

// b blurs it: the edges of the lights spread and dim, and the floor's edge
// fades downwards, so a blurred face turned to you still mirrors the backdrop.
float backdrop(float3 r, float b) {
  float up = -r.y;
  float sky = mix(0.7, 1.0, smoothstep(0.0, 0.9, up));
  float ground = mix(0.22, 0.05, smoothstep(0.65, 1.0, -up));
  float c = mix(ground, sky, smoothstep(-0.74 - 0.5 * b, -0.62 + 0.08 * b, up));
  return c * (1.0 - 0.3 * smoothstep(0.5, 0.95, abs(r.x)));
}

// The soft box and the strip alone.
float lamps(float3 r, float b) {
  return (1.1 - 0.6 * b) * smoothstep(0.9 - 0.45 * b, 0.975, dot(r, light))
    + (0.6 - 0.35 * b) * smoothstep(0.93 - 0.4 * b, 0.985, dot(r, normalize(float3(0.85, -0.3, 0.45))));
}

float3 studio(float3 r, float b) {
  return float3(backdrop(r, b) + lamps(r, b));
}

// One premultiplied layer over another.
float4 over(float4 top, float4 under) {
  return top + under * (1.0 - top.a);
}

// Clear glass, built up from the page as layers, premultiplied, so that
// what is behind the canvas shows through. Through the middle, the page
// itself, a little tinted: glass takes away the light it does not let
// through, so the tint only darkens, by as much as its colour absorbs
// (clear glass hardly at all), and only on a light page, where it shows. Near
// the rim the glass bends the view so far that it no longer reaches the
// page but the room round it, upside down as through a lens: the floor at
// the top, the light at the bottom. On the side away from the lamp, the
// light that came through, gathered. Over all that, what it mirrors, from
// 4% head on to all of it at the edges (Schlick), replacing what comes
// through; then the lamps and the highlight, added.
half4 glassFront(float3 n, float3 v) {
  float ndv = clamp(dot(n, v), 0.0, 1.0);
  float rim = 1.0 - ndv;
  float F = 0.04 + 0.96 * pow(rim, 5.0);
  float3 r = reflect(-v, n);
  float absorb = 1.0 - min(base.r, min(base.g, base.b));
  float ta = (0.03 + 0.22 * page) * (0.12 + 0.88 * absorb);
  float4 col = float4(base * page * 0.9 * ta, ta);
  float ring = smoothstep(0.32, 0.9, rim);
  float ra = 0.8 * ring;
  float3 bent = normalize(float3(-n.x * 1.7, -n.y * 1.7, 1.0));
  float3 seen = pow(max(base, float3(0.001)), float3(0.6)) * backdrop(bent, 0.35);
  col = over(float4(seen * ra, ra), col);
  float2 away = -normalize(light.xy);
  float2 nd = n.xy / max(length(n.xy), 0.0001);
  float gather = pow(max(dot(nd, away), 0.0), 3.0) * smoothstep(0.15, 0.6, rim) * (1.0 - smoothstep(0.75, 0.97, rim));
  float3 g = (0.25 + 0.75 * base) * gather * 0.75;
  col = over(float4(g, clamp(max(g.r, max(g.g, g.b)), 0.0, 1.0)), col);
  col = over(float4(float3(backdrop(r, 0.0) * F), F), col);
  float nh = max(dot(n, normalize(light + v)), 0.0);
  float hi = clamp(spec * pow(nh, shine) * 1.6 + lamps(r, 0.0) * (0.3 + 0.7 * F), 0.0, 1.0);
  col = over(float4(float3(hi), hi), col);
  return half4(clamp(col, 0.0, 1.0));
}

// The far side of a solid, seen from inside through the near side. m is its
// normal turned to face the eye. Head on it lets the light through and
// shows nothing; turned away past about 42 degrees, glass mirrors all there
// is inside, so its edges and the faces seen side on light up, in its colour.
half4 glassInner(float3 m, float3 v) {
  float c = clamp(dot(m, v), 0.0, 1.0);
  float tir = smoothstep(0.75, 0.35, c);
  float3 r = reflect(-v, m);
  float a = 0.32 * tir;
  float3 tone = mix(float3(1.0), base, 0.75) * backdrop(r, 0.4);
  float hi = clamp(0.5 * tir * lamps(r, 0.2), 0.0, 1.0);
  return half4(over(float4(float3(hi), hi), float4(tone * a, a)));
}

half4 main(float2 p) {
  float2 q = p / 100.0;
  float l = dot(q, q);
  float3 n = l < 1.0 ? float3(q, sqrt(1.0 - l)) : float3(q * inversesqrt(l), 0.0);
  float3 v = float3(0.0, 0.0, 1.0);
  if (glass > 0.5) {
    if (inside > 0.5) return glassInner(float3(-n.x, -n.y, n.z), v);
    return glassFront(n, v);
  }
  float3 colour = base;
  if (ramp > 0.5) {
    float down = clamp(0.5 + 0.5 * n.y, 0.0, 1.0);
    colour = down < 0.5 ? mix(top, mid, down * 2.0) : mix(mid, bottom, down * 2.0 - 1.0);
  }
  float lit = clamp((dot(n, light) + wrap) / (1.0 + wrap), 0.0, 1.0);
  float ndv = clamp(dot(n, v), 0.0, 1.0);
  float edge = pow(1.0 - ndv, 4.0);
  float3 r = reflect(-v, n);
  float3 h = normalize(light + v);
  float nh = max(dot(n, h), 0.0);
  float3 env;
  float s;
  if (brush > 0.0) {
    // The grain runs round the body; what it mirrors is smeared across it,
    // and the highlight is drawn out across it into a streak.
    float3 t = cross(float3(0.0, 1.0, 0.0), n);
    float tl = length(t);
    t = tl > 0.001 ? t / tl : float3(1.0, 0.0, 0.0);
    float3 b = cross(n, t);
    env = float3(0.0);
    for (int i = -3; i <= 3; i++) {
      env += studio(normalize(r + b * (float(i) * 0.13 * brush)), rough);
    }
    env /= 7.0;
    float ht = dot(h, t);
    float hb = dot(h, b);
    s = spec * exp(-0.5 * (shine * ht * ht + shine / (1.0 + 14.0 * brush) * hb * hb) / max(nh * nh, 0.0001));
  } else {
    env = studio(r, rough);
    s = spec * pow(nh, shine);
  }
  // The colour comes in twice: multiplied by what lights it (x), and, as
  // much as the material is tinted, into what it mirrors (k). So the light
  // makes colour * x + y.
  float3 k = env * (reflection + fresnel * edge) + s;
  float3 x = float3((ambient + diffuse * lit) * (1.0 - tint * reflection)) + tint * k;
  float3 y = (1.0 - tint) * k;
  if (pearl > 0.0) {
    float3 shift = 0.5 + 0.5 * cos(6.2832 * (float3(0.0, 0.33, 0.67) + 1.4 * (1.0 - ndv) + 0.3 * n.y));
    float3 m = 1.0 + pearl * (0.35 + 0.65 * (1.0 - ndv)) * (0.5 * shift - 0.25);
    x *= m;
    y *= m;
  }
  if (split > 0.5) {
    // One number can multiply the vertex colour: x's mean. What pearl's
    // tints add beyond it goes in with what is added, on the average colour.
    float xm = (x.r + x.g + x.b) / 3.0;
    return half4(half3(y + base * (x - xm)), half(1.0 - xm));
  }
  return half4(half3(clamp(colour * x + y, 0.0, 1.0)), 1.0);
}
`;

// The streaks of a brushed body, drawn over it: white or black, a little
// see-through, running round it. On a solid each vertex brings where it is
// on the surface (along the grain, across it), in sizes; on the ball the
// coordinate is its normal, as for the material, and the place is worked
// out from that.
const GRAIN = `
uniform float scale;
uniform float ball;
uniform float radius;
uniform float amount;
uniform float weave;

float hash(float2 p) {
  return fract(sin(dot(p, float2(127.1, 311.7))) * 43758.5453);
}

float noise(float2 p) {
  float2 i = floor(p);
  float2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + float2(1.0, 0.0)), f.x), mix(hash(i + float2(0.0, 1.0)), hash(i + float2(1.0, 1.0)), f.x), f.y);
}

half4 main(float2 p) {
  float2 uv = p;
  if (ball > 0.5) {
    float2 q = p / 100.0;
    float l = dot(q, q);
    if (l >= 1.0) return half4(0.0);
    uv = float2(atan(q.x, sqrt(1.0 - l)), asin(clamp(q.y, -1.0, 1.0))) * radius;
  }
  if (weave > 1.5) {
    // A 2x2 twill: each tow passes over two and under two, and each row
    // starts one along, so the tows on top line up in diagonals. A tow is
    // flat with soft edges; the ones lying along are lit, the ones across
    // are dark, and fine fibres run down each.
    float2 w = uv / 0.017;
    float2 c = floor(w);
    float2 f = fract(w);
    float along = mod(c.x + c.y, 4.0) < 2.0 ? 1.0 : 0.0;
    float across = mix(f.x, f.y, along);
    float run = mix(f.y, f.x, along);
    // Where along its two-cell float the tow is: it rises out of the weave
    // and dips back in, brightest in the middle.
    float step2 = fract((mix(c.y, c.x, along) + run) * 0.5);
    float rise = 0.7 + 0.3 * sin(step2 * 3.14159);
    float edge = smoothstep(0.0, 0.22, across) * smoothstep(1.0, 0.78, across);
    float2 fp = mix(float2(w.x * 2.0, w.y * 40.0), float2(w.x * 40.0, w.y * 2.0), along);
    float fibre = noise(fp) - 0.5;
    float lit = mix(-0.3, 0.6, along) * edge * rise - (1.0 - edge) * 0.22 + fibre * 0.14;
    float d = clamp(lit, -1.0, 1.0) * amount;
    return d > 0.0 ? half4(half3(d), d) : half4(0.0, 0.0, 0.0, -d);
  }
  // In points: streaks a fraction of a point to a few points apart, long.
  uv *= scale;
  float g = 0.5 * noise(float2(uv.x * 0.025, uv.y * 1.1)) + 0.3 * noise(float2(uv.x * 0.06, uv.y * 2.6) + 7.0) + 0.2 * noise(float2(uv.x * 0.012, uv.y * 0.4) + 13.0);
  float d = clamp((g - 0.5) * 2.4, -1.0, 1.0) * amount;
  return d > 0.0 ? half4(half3(d), d) : half4(0.0, 0.0, 0.0, -d);
}
`;

let effect: SkRuntimeEffect | null | undefined;
let grain: SkRuntimeEffect | null | undefined;

/** The shader, compiled once and on first use: on the web Skia loads after the module. */
export function materialEffect(): SkRuntimeEffect | null {
  if (effect === undefined) effect = Skia.RuntimeEffect.Make(SKSL);
  return effect;
}

/** The brushed streaks' shader, the same way. */
export function grainEffect(): SkRuntimeEffect | null {
  if (grain === undefined) grain = Skia.RuntimeEffect.Make(GRAIN);
  return grain;
}

/** A gradient's colour at t, 0 at the top to 1 at the bottom: its colours evenly spaced, blended in between. */
export function gradientAt(stops: number[][], t: number): [number, number, number] {
  'worklet';
  if (stops.length === 1) return [stops[0][0], stops[0][1], stops[0][2]];
  const f = Math.min(1, Math.max(0, t)) * (stops.length - 1);
  const i = Math.min(stops.length - 2, Math.floor(f));
  const u = f - i;
  const a = stops[i];
  const b = stops[i + 1];
  return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
}

/**
 * How the shader takes a gradient: on the ball, down its height (ramp); on
 * a mesh, from the vertex colours (split). Neither for one colour, or glass.
 */
export type GradientUse = { stops: number[][]; ramp: boolean; split: boolean };

/**
 * The shader's uniforms for one material and colour. page: how light the
 * page under it is, 0–1, which only glass shows. inside: the far side of a
 * glass solid, its faces turned away, drawn under the near side. rgb is
 * the body's colour, a gradient's average.
 */
export function materialUniforms(m: MaterialSpec, rgb: number[], page = PAGE.dark, inside = false, gradient: GradientUse | null = null) {
  const g = gradient && !inside && m.glass === 0 ? gradient : null;
  const stop = (t: number) => (g ? gradientAt(g.stops, t) : [rgb[0], rgb[1], rgb[2]]);
  return {
    base: [rgb[0], rgb[1], rgb[2]],
    light: LIGHT,
    ambient: m.ambient,
    diffuse: m.diffuse,
    wrap: m.wrap,
    spec: m.spec,
    shine: m.shine,
    reflection: m.reflection,
    tint: m.tint,
    fresnel: m.fresnel,
    pearl: m.pearl,
    rough: m.rough,
    brush: m.brush,
    glass: m.glass,
    page,
    inside: inside ? 1 : 0,
    ramp: g && g.ramp ? 1 : 0,
    split: g && g.split ? 1 : 0,
    top: stop(0),
    mid: stop(0.5),
    bottom: stop(1),
  };
}

/**
 * The shader's sum for one normal seen head on, on either thread: how light
 * the face under the eyes is, frame by frame, so they can stand out from it.
 * page: as for materialUniforms; glass is judged as it lies over it.
 */
export function materialColor(m: MaterialSpec, rgb: number[], n: number[], page: number = 0.05): [number, number, number] {
  'worklet';
  const len = Math.hypot(n[0], n[1], n[2]) || 1;
  const N = [n[0] / len, n[1] / len, n[2] / len];
  const dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const smooth = (a: number, b: number, x: number) => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  const mixN = (a: number, b: number, k: number) => a + (b - a) * k;
  const backdrop = (r: number[], b: number) => {
    const up = -r[1];
    const sky = mixN(0.7, 1, smooth(0, 0.9, up));
    const ground = mixN(0.22, 0.05, smooth(0.65, 1, -up));
    return mixN(ground, sky, smooth(-0.74 - 0.5 * b, -0.62 + 0.08 * b, up)) * (1 - 0.3 * smooth(0.5, 0.95, Math.abs(r[0])));
  };
  // reflect((0,0,-1), N)
  const r = [2 * N[2] * N[0], 2 * N[2] * N[1], -1 + 2 * N[2] * N[2]];
  if (m.glass > 0) {
    // The page, then the tint, the bent rim and what it mirrors laid over
    // it, as in the shader; the lamps and the gathered light are left out,
    // near enough for judging the eyes.
    const rim = 1 - Math.max(0, N[2]);
    const F = 0.04 + 0.96 * Math.pow(rim, 5);
    const absorb = 1 - Math.min(rgb[0], rgb[1], rgb[2]);
    const ta = (0.03 + 0.22 * page) * (0.12 + 0.88 * absorb);
    const ra = 0.8 * smooth(0.32, 0.9, rim);
    const dl = Math.hypot(1.7 * N[0], 1.7 * N[1], 1);
    const seen = backdrop([(-1.7 * N[0]) / dl, (-1.7 * N[1]) / dl, 1 / dl], 0.35);
    const mirrored = backdrop(r, 0);
    return [0, 1, 2].map((i) => {
      let c = page;
      c = rgb[i] * page * 0.9 * ta + c * (1 - ta);
      c = Math.pow(Math.max(rgb[i], 0.001), 0.6) * seen * ra + c * (1 - ra);
      c = mirrored * F + c * (1 - F);
      return Math.min(1, Math.max(0, c));
    }) as [number, number, number];
  }
  const lit = Math.min(1, Math.max(0, (dot(N, LIGHT) + m.wrap) / (1 + m.wrap)));
  const ndv = Math.max(0, N[2]);
  const edge = Math.pow(1 - ndv, 4);
  const up = -r[1];
  const sky = mixN(0.7, 1, smooth(0, 0.9, up));
  const ground = mixN(0.22, 0.05, smooth(0.65, 1, -up));
  const strip = [0.85, -0.3, 0.45];
  const sl = Math.hypot(strip[0], strip[1], strip[2]);
  // The brushed smear is left out: near enough for judging the eyes.
  const b = m.rough;
  const env =
    mixN(ground, sky, smooth(-0.74 - 0.5 * b, -0.62 + 0.08 * b, up)) * (1 - 0.3 * smooth(0.5, 0.95, Math.abs(r[0]))) +
    (1.1 - 0.6 * b) * smooth(0.9 - 0.45 * b, 0.975, dot(r, LIGHT)) +
    (0.6 - 0.35 * b) * smooth(0.93 - 0.4 * b, 0.985, dot(r, [strip[0] / sl, strip[1] / sl, strip[2] / sl]));
  const h = [LIGHT[0], LIGHT[1], LIGHT[2] + 1];
  const hl = Math.hypot(h[0], h[1], h[2]);
  const s = m.spec * Math.pow(Math.max(0, dot(N, [h[0] / hl, h[1] / hl, h[2] / hl])), m.shine);
  return [0, 1, 2].map((i) => {
    const paint = mixN(1, rgb[i], m.tint);
    const c = rgb[i] * (m.ambient + m.diffuse * lit) * (1 - m.tint * m.reflection) + paint * env * (m.reflection + m.fresnel * edge) + paint * s;
    return Math.min(1, Math.max(0, c));
  }) as [number, number, number];
}
