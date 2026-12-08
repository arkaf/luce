import { Skia, type SkRuntimeEffect } from '@shopify/react-native-skia';

export type BotMaterial = 'matte' | 'satin' | 'glossy' | 'metal' | 'chrome' | 'pearl' | 'fur';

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
 * glint: the highlight in the eyes, 0–1.
 * hair: 1 grows fur over the body, which is then only the dark undercoat
 *   seen between the hairs.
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
  glint: number;
  hair: number;
};

export const MATERIALS: Record<BotMaterial, MaterialSpec> = {
  matte: { ambient: 0.5, diffuse: 0.56, wrap: 0.4, spec: 0, shine: 1, reflection: 0, tint: 0, fresnel: 0, pearl: 0, glint: 0, hair: 0 },
  satin: { ambient: 0.42, diffuse: 0.54, wrap: 0.3, spec: 0.25, shine: 10, reflection: 0.03, tint: 0, fresnel: 0.12, pearl: 0, glint: 0.35, hair: 0 },
  glossy: { ambient: 0.36, diffuse: 0.52, wrap: 0.3, spec: 1, shine: 170, reflection: 0.1, tint: 0, fresnel: 0.32, pearl: 0, glint: 0.95, hair: 0 },
  metal: { ambient: 0.06, diffuse: 0.22, wrap: 0, spec: 0.85, shine: 60, reflection: 0.92, tint: 1, fresnel: 0.08, pearl: 0, glint: 0.8, hair: 0 },
  chrome: { ambient: 0.02, diffuse: 0.06, wrap: 0, spec: 1, shine: 220, reflection: 1, tint: 0.18, fresnel: 0, pearl: 0, glint: 0.95, hair: 0 },
  pearl: { ambient: 0.42, diffuse: 0.5, wrap: 0.3, spec: 0.8, shine: 90, reflection: 0.08, tint: 0, fresnel: 0.42, pearl: 1, glint: 0.9, hair: 0 },
  fur: { ambient: 0.16, diffuse: 0.3, wrap: 0.5, spec: 0, shine: 1, reflection: 0, tint: 0, fresnel: 0, pearl: 0, glint: 0.9, hair: 1 },
};

export const MATERIAL_NAMES = Object.keys(MATERIALS) as BotMaterial[];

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

float3 studio(float3 r) {
  float up = -r.y;
  float sky = mix(0.7, 1.0, smoothstep(0.0, 0.9, up));
  float ground = mix(0.22, 0.05, smoothstep(0.65, 1.0, -up));
  float c = mix(ground, sky, smoothstep(-0.74, -0.62, up));
  c *= 1.0 - 0.3 * smoothstep(0.5, 0.95, abs(r.x));
  c += 1.1 * smoothstep(0.9, 0.975, dot(r, light));
  c += 0.6 * smoothstep(0.93, 0.985, dot(r, normalize(float3(0.85, -0.3, 0.45))));
  return float3(c);
}

half4 main(float2 p) {
  float2 q = p / 100.0;
  float l = dot(q, q);
  float3 n = l < 1.0 ? float3(q, sqrt(1.0 - l)) : float3(q * inversesqrt(l), 0.0);
  float3 v = float3(0.0, 0.0, 1.0);
  float lit = clamp((dot(n, light) + wrap) / (1.0 + wrap), 0.0, 1.0);
  float3 paint = mix(float3(1.0), base, tint);
  float3 col = base * (ambient + diffuse * lit) * (1.0 - tint * reflection);
  float ndv = clamp(dot(n, v), 0.0, 1.0);
  float edge = pow(1.0 - ndv, 4.0);
  col += paint * studio(reflect(-v, n)) * (reflection + fresnel * edge);
  col += paint * spec * pow(max(dot(n, normalize(light + v)), 0.0), shine);
  if (pearl > 0.0) {
    float3 shift = 0.5 + 0.5 * cos(6.2832 * (float3(0.0, 0.33, 0.67) + 1.4 * (1.0 - ndv) + 0.3 * n.y));
    col = mix(col, col * (0.75 + 0.5 * shift), pearl * (0.35 + 0.65 * (1.0 - ndv)));
  }
  return half4(half3(clamp(col, 0.0, 1.0)), 1.0);
}
`;

let effect: SkRuntimeEffect | null | undefined;

/** The shader, compiled once and on first use: on the web Skia loads after the module. */
export function materialEffect(): SkRuntimeEffect | null {
  if (effect === undefined) effect = Skia.RuntimeEffect.Make(SKSL);
  return effect;
}

/** The shader's uniforms for one material and colour. */
export function materialUniforms(m: MaterialSpec, rgb: number[]) {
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
  };
}

/**
 * The shader's sum for one normal seen head on, on either thread: how light
 * the face under the eyes is, frame by frame, so they can stand out from it.
 */
export function materialColor(m: MaterialSpec, rgb: number[], n: number[]): [number, number, number] {
  'worklet';
  const len = Math.hypot(n[0], n[1], n[2]) || 1;
  const N = [n[0] / len, n[1] / len, n[2] / len];
  const dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const smooth = (a: number, b: number, x: number) => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  const mixN = (a: number, b: number, k: number) => a + (b - a) * k;
  const lit = Math.min(1, Math.max(0, (dot(N, LIGHT) + m.wrap) / (1 + m.wrap)));
  const ndv = Math.max(0, N[2]);
  const edge = Math.pow(1 - ndv, 4);
  // reflect((0,0,-1), N)
  const r = [2 * N[2] * N[0], 2 * N[2] * N[1], -1 + 2 * N[2] * N[2]];
  const up = -r[1];
  const sky = mixN(0.7, 1, smooth(0, 0.9, up));
  const ground = mixN(0.22, 0.05, smooth(0.65, 1, -up));
  const strip = [0.85, -0.3, 0.45];
  const sl = Math.hypot(strip[0], strip[1], strip[2]);
  const env =
    mixN(ground, sky, smooth(-0.74, -0.62, up)) * (1 - 0.3 * smooth(0.5, 0.95, Math.abs(r[0]))) +
    1.1 * smooth(0.9, 0.975, dot(r, LIGHT)) +
    0.6 * smooth(0.93, 0.985, dot(r, [strip[0] / sl, strip[1] / sl, strip[2] / sl]));
  const h = [LIGHT[0], LIGHT[1], LIGHT[2] + 1];
  const hl = Math.hypot(h[0], h[1], h[2]);
  const s = m.spec * Math.pow(Math.max(0, dot(N, [h[0] / hl, h[1] / hl, h[2] / hl])), m.shine);
  return [0, 1, 2].map((i) => {
    const paint = mixN(1, rgb[i], m.tint);
    const c = rgb[i] * (m.ambient + m.diffuse * lit) * (1 - m.tint * m.reflection) + paint * env * (m.reflection + m.fresnel * edge) + paint * s;
    return Math.min(1, Math.max(0, c));
  }) as [number, number, number];
}
