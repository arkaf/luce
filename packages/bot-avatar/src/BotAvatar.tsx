import { useEffect, useMemo } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { BlurMask, Canvas, Circle, Group, Oval, Path, RadialGradient, Shader, Skia, Vertices, vec, type SkPath, type SkPoint } from '@shopify/react-native-skia';
import {
  isSharedValue,
  useDerivedValue,
  useFrameCallback,
  useReducedMotion,
  useSharedValue,
  withTiming,
  type DerivedValue,
  type SharedValue,
} from 'react-native-reanimated';
import { BODIES, roundedMesh, type Body, type Mesh } from './geometry';
import { LIGHT, MATERIALS, SHADE_CAMERA, materialColor, materialEffect, materialUniforms, type BotMaterial, type MaterialSpec } from './material';

export type BotShape = 'triangle' | 'cube' | 'pyramid' | 'helix';
export type { BotMaterial };
export type BotState = 'idle' | 'thinking' | 'listening' | 'speaking';

export type BotAvatarProps = {
  /** The body: a triangle, a cube, a pyramid or a helix. Default 'cube'. */
  shape?: BotShape;
  /** Colour of the body; the faces are shaded from it. Default '#F5F5F5'. */
  color?: string;
  /** Colour of the eyes. Default: dark on a light body, white on a dark one. */
  eyeColor?: string;
  /**
   * What it is made of. matte: soft, no shine. satin: a gentle sheen.
   * glossy: plastic with sharp highlights. metal: mirrors the room in its
   * own colour. chrome: a mirror. pearl: glossy, with colours that shift at
   * the edges. Default 'glossy'.
   */
  material?: BotMaterial;
  /**
   * How round the edges and corners are, 0–1: 0 is sharp, 1 as soft as the
   * shape goes. The helix is round already. Default 0.6.
   */
  roundness?: number;
  /** Width and height in points. Default 96. */
  size?: number;
  /**
   * What the assistant is doing. idle: sways, looks about, blinks.
   * thinking: turns round and looks up. listening: leans in, eyes wide.
   * speaking: bounces with the voice. Default 'idle'.
   */
  state?: BotState;
  /**
   * Voice level, 0–1: how much it pulses while listening and bounces while
   * speaking. A number, or a shared value fed from your audio meter. Leave
   * it out for a gentle made-up rhythm.
   */
  level?: number | SharedValue<number>;
  /** Animation speed, 1 = normal. */
  speed?: number;
  /** Hold still. Reduced Motion holds it still too. */
  paused?: boolean;
  /** Read by screen readers. Default "Assistant" and the state. */
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
};

type RGB = [number, number, number];

/** Distance of the eye from the centre, in sizes: a mild perspective. */
const CAMERA = 4.2;
const CENTRE_Y = 0.44;
const GROUND_Y = 0.39;
const STATES: BotState[] = ['idle', 'thinking', 'listening', 'speaking'];

type Frame = {
  /**
   * The triangles of the body that face the camera, and its outline. Each
   * vertex's normal, as seen, rides along as its texture coordinate (x and
   * y, times 100), for the material's shader to light every pixel from.
   */
  mesh: { points: SkPoint[]; normals: SkPoint[]; indices: number[]; outline: SkPath };
  eyes: SkPath;
  /** A highlight in each eye, for the shiny materials. */
  glints: SkPath;
  glintColor: Float32Array;
  eyeColor: Float32Array;
  back: SkPath;
  front: SkPath;
  shine: SkPath;
  core: { x: number; y: number; r: number };
  shadow: { x: number; y: number; w: number; h: number; alpha: number };
};

function rgbOf(color: string): RGB {
  const c = Skia.Color(color);
  return [c[0], c[1], c[2]];
}

function mix(a: RGB, b: RGB, k: number): RGB {
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
}

function css([r, g, b]: RGB, alpha = 1) {
  return `rgba(${Math.round(r * 255)}, ${Math.round(g * 255)}, ${Math.round(b * 255)}, ${alpha})`;
}

/**
 * Everything drawn in one frame, worked out on the UI thread: the body's
 * vertices turned, tilted, squashed and projected, the faces that look at
 * the camera with their shading, the eyes on the front face, the shadow.
 */
function drawFrame(
  body: Body,
  mesh: Mesh | null,
  size: number,
  eyeRgb: number[] | null,
  rgb: number[],
  spec: MaterialSpec,
  t: number,
  spin: number,
  w: number[],
  levelIn: number,
  glint: number,
): Frame {
  'worklet';
  const [wIdle, wThink, wListen, wSpeak] = w;
  const coil = body.kind === 'coil';
  const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

  const listenLevel = levelIn >= 0 ? levelIn : clamp(0.4 + 0.35 * Math.sin(t * 3.1) * Math.sin(t * 1.3), 0, 1);
  const speakLevel = levelIn >= 0 ? levelIn : clamp(0.55 + 0.45 * Math.sin(t * 5.3) * Math.sin(t * 2.2), 0, 1);

  // Thinking: a pause facing you, then a full turn. A coil spins on its own.
  const u = (t % 2.6) / 2.6;
  const k = clamp((u - 0.35) / 0.65, 0, 1);
  const turn = coil ? 0.25 * Math.sin(t * 1.5) : Math.PI * 2 * k * k * (3 - 2 * k) + 0.08 * Math.sin(t * 2);
  const bounce = Math.abs(Math.sin(t * 7.5)) * (0.3 + 0.7 * speakLevel);

  const yaw = wIdle * 0.38 * Math.sin(t * 0.7) + wThink * turn + wListen * 0.1 * Math.sin(t * 0.9) + wSpeak * 0.15 * Math.sin(t * 1.3);
  const pitch = wIdle * (-0.36 + 0.07 * Math.sin(t * 0.53)) - wThink * 0.42 - wListen * 0.2 - wSpeak * 0.32;
  const lift = wIdle * 0.022 * Math.sin(t * 1.6) + wThink * (-0.02 + 0.025 * Math.sin(t * 2.4)) - wSpeak * 0.035 * bounce;
  const pulse = 1 + wListen * 0.07 * listenLevel;
  const sx = pulse * (1 - wSpeak * 0.03 * bounce);
  const sy = pulse * (1 + wSpeak * 0.05 * bounce);

  const glanceX = wIdle * 0.022 * clamp(3 * Math.sin(t * 0.41 + 1), -1, 1) + wThink * 0.018;
  const glanceUp = wIdle * 0.006 * Math.sin(t * 0.9) + wThink * 0.026;
  const blinkAt = (t + 0.7) % 4.2;
  const blink = blinkAt < 0.18 ? 1 - 0.9 * Math.sin((Math.PI * blinkAt) / 0.18) : 1;
  const open = (wIdle + wThink * 0.85 + wListen * 1.15 + wSpeak * (0.55 + 0.15 * bounce)) * (1 - (1 - blink) * (1 - wListen));

  const cy = Math.cos(yaw);
  const syw = Math.sin(yaw);
  const cp = Math.cos(pitch);
  const sp = Math.sin(pitch);
  const cxPx = size / 2;
  const cyPx = size * CENTRE_Y;

  // Model space (sizes) to camera space: squash, turn, tilt, lift.
  const place = (p: number[], turnIt: boolean) => {
    const x0 = p[0] * sx;
    const y0 = p[1] * sy;
    const z0 = p[2] * sx;
    const x1 = turnIt ? x0 * cy + z0 * syw : x0;
    const z1 = turnIt ? -x0 * syw + z0 * cy : z0;
    return [x1, y0 * cp - z1 * sp + lift, y0 * sp + z1 * cp];
  };
  const turnOnly = (n: number[]) => {
    const x1 = n[0] * cy + n[2] * syw;
    const z1 = -n[0] * syw + n[2] * cy;
    return [x1, n[1] * cp - z1 * sp, n[1] * sp + z1 * cp];
  };
  const project = (p: number[]) => {
    const s = CAMERA / (CAMERA - p[2]);
    return [cxPx + p[0] * s * size, cyPx + p[1] * s * size];
  };
  const facing = (n: number[], c: number[]) => {
    const vx = -c[0];
    const vy = -c[1];
    const vz = CAMERA - c[2];
    const l = Math.sqrt(vx * vx + vy * vy + vz * vz);
    return (n[0] * vx + n[1] * vy + n[2] * vz) / l;
  };

  const points: SkPoint[] = [];
  const normals: SkPoint[] = [];
  const indices: number[] = [];
  const outline = Skia.PathBuilder.Make();
  const back = Skia.PathBuilder.Make();
  const front = Skia.PathBuilder.Make();
  const shine = Skia.PathBuilder.Make();
  let core = { x: cxPx, y: cyPx, r: 0 };

  if (body.kind === 'solid' && mesh) {
    // Every vertex placed and projected; then the triangles that turn their
    // outside to the camera, which on a convex body never overlap, so they
    // need no sorting. Only the vertices those use are sent.
    const count = mesh.pos.length / 3;
    const X: number[] = new Array(count);
    const Y: number[] = new Array(count);
    const slot: number[] = new Array(count);
    for (let i = 0; i < count; i++) {
      const q = project(place([mesh.pos[i * 3], mesh.pos[i * 3 + 1], mesh.pos[i * 3 + 2]], true));
      X[i] = q[0];
      Y[i] = q[1];
      slot[i] = -1;
    }
    const tris = mesh.tris;
    for (let t = 0; t < tris.length; t += 3) {
      const a = tris[t];
      const b = tris[t + 1];
      const c = tris[t + 2];
      if ((X[b] - X[a]) * (Y[c] - Y[a]) - (Y[b] - Y[a]) * (X[c] - X[a]) <= 0) continue;
      for (let j = 0; j < 3; j++) {
        const v = tris[t + j];
        if (slot[v] < 0) {
          slot[v] = points.length;
          points.push({ x: X[v], y: Y[v] });
          // The normal as seen, turned by the view's own turn towards this
          // vertex, so the shader can take the eye as straight ahead.
          const n = turnOnly([mesh.nrm[v * 3], mesh.nrm[v * 3 + 1], mesh.nrm[v * 3 + 2]]);
          const vx = (cxPx - X[v]) / size;
          const vy = (cyPx - Y[v]) / size;
          const vl = Math.sqrt(vx * vx + vy * vy + SHADE_CAMERA * SHADE_CAMERA);
          const bx = n[0] - vx / vl;
          const by = n[1] - vy / vl;
          const bz = n[2] + 1 - SHADE_CAMERA / vl;
          const bl = Math.sqrt(bx * bx + by * by + bz * bz) || 1;
          normals.push({ x: (bx / bl) * 100, y: (by / bl) * 100 });
        }
        indices.push(slot[v]);
      }
    }
    // The outline: the convex hull of what is drawn (monotone chain). It
    // clips the triangles, which Skia does not smooth at their edges, so the
    // body keeps a soft edge; the triangles reach half a point past it.
    const order = points.map((_, i) => i).sort((i, j) => points[i].x - points[j].x || points[i].y - points[j].y);
    const turn = (o: SkPoint, a: SkPoint, b: SkPoint) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
    const hull: SkPoint[] = [];
    for (const pass of [order, order.slice().reverse()]) {
      const start = hull.length;
      for (const i of pass) {
        const p = points[i];
        while (hull.length >= start + 2 && turn(hull[hull.length - 2], hull[hull.length - 1], p) <= 0) hull.pop();
        hull.push(p);
      }
      hull.pop();
    }
    hull.forEach((p, i) => (i === 0 ? outline.moveTo(p.x, p.y) : outline.lineTo(p.x, p.y)));
    outline.close();
    const o = project(place([0, 0, 0], true));
    const grow = 1 + 0.6 / Math.max(8, size * 0.2);
    for (let i = 0; i < points.length; i++) {
      points[i] = { x: o[0] + (points[i].x - o[0]) * grow, y: o[1] + (points[i].y - o[1]) * grow };
    }
  } else if (body.kind === 'coil') {
    // The coil: turned by its own spin, tilted like the rest, split into the
    // half behind the core and the half in front of it.
    const sCos = Math.cos(spin);
    const sSin = Math.sin(spin);
    let layer = 0;
    let prev: number[] = [];
    let prevZ = 0;
    for (let i = 0; i <= body.samples; i++) {
      const s = i / body.samples;
      const a = Math.PI * 2 * body.turns * s;
      const x = body.radius * Math.cos(a);
      const z = body.radius * Math.sin(a);
      const spun = [x * sCos + z * sSin, -body.height / 2 + body.height * s, -x * sSin + z * sCos];
      const p = place(spun, false);
      const q = project(p);
      if (i > 0) {
        const nowLayer = (prevZ + p[2]) / 2 >= 0 ? 1 : -1;
        const target = nowLayer > 0 ? front : back;
        if (nowLayer !== layer) target.moveTo(prev[0], prev[1]);
        target.lineTo(q[0], q[1]);
        if (nowLayer > 0) {
          if (nowLayer !== layer) shine.moveTo(prev[0], prev[1]);
          shine.lineTo(q[0], q[1]);
        }
        layer = nowLayer;
      }
      prev = q;
      prevZ = p[2];
    }
    const c = project(place([0, 0, 0], true));
    core = { x: c[0], y: c[1], r: body.core * size * pulse };
  }

  // The eyes, on the front face, foreshortened with it.
  const eye = body.eye;
  const eyes = Skia.PathBuilder.Make();
  const glints = Skia.PathBuilder.Make();
  const along = (base: number[], dir: number[], d: number) => [base[0] + dir[0] * d, base[1] + dir[1] * d, base[2] + dir[2] * d];
  const n = turnOnly(eye.normal);
  const centre = place(eye.centre, true);
  const seen = clamp((facing(n, centre) - 0.15) / 0.25, 0, 1);
  if (seen > 0) {
    for (const side of [-1, 1]) {
      const at = along(along(eye.centre, eye.right, (side * eye.spacing) / 2 + glanceX), eye.up, glanceUp);
      const p = project(place(at, true));
      const l = project(place(along(at, eye.right, -eye.width / 2), true));
      const r = project(place(along(at, eye.right, eye.width / 2), true));
      const top = project(place(along(at, eye.up, eye.height / 2), true));
      const bottom = project(place(along(at, eye.up, -eye.height / 2), true));
      const wPx = Math.max(1, Math.hypot(r[0] - l[0], r[1] - l[1]));
      const hPx = Math.max(1, Math.hypot(top[0] - bottom[0], top[1] - bottom[1]) * open);
      const rr = Math.min(wPx, hPx) / 2;
      eyes.addRRect(Skia.RRectXY(Skia.XYWHRect(p[0] - wPx / 2, p[1] - hPx / 2, wPx, hPx), rr, rr));
      // Towards the light, shrinking away as the eye closes.
      const g = Math.min(wPx, hPx) * 0.2;
      if (glint > 0 && hPx > wPx * 0.7) glints.addCircle(p[0] - wPx * 0.17, p[1] - hPx * 0.24, g);
    }
  }

  // Skia will not make vertices out of nothing, and on a change of shape a
  // frame can be worked out before the mesh leaves the canvas.
  if (points.length === 0) {
    for (let j = 0; j < 3; j++) {
      points.push({ x: 0, y: 0 });
      normals.push({ x: 0, y: 0 });
      indices.push(j);
    }
  }

  // Eyes of their own colour, or dark on a light face and light on a dark
  // one, judged from the face as the material paints it right now: a mirror
  // tipped towards the floor goes dark, and the eyes go light with it.
  let eyeNow = eyeRgb ?? [0.08, 0.08, 0.09];
  if (!eyeRgb) {
    const face = materialColor(spec, rgb, n);
    const lum = 0.2126 * face[0] + 0.7152 * face[1] + 0.0722 * face[2];
    const k = clamp((lum - 0.46) / 0.08, 0, 1);
    const dark = k * k * (3 - 2 * k);
    eyeNow = [1 - 0.92 * dark, 1 - 0.92 * dark, 1 - 0.91 * dark];
  }

  const shadowW = size * 0.5 * (1 + 1.8 * lift);
  return {
    mesh: { points, normals, indices, outline: outline.detach() },
    eyes: eyes.detach(),
    glints: glints.detach(),
    glintColor: new Float32Array([1, 1, 1, seen * glint]),
    eyeColor: new Float32Array([eyeNow[0], eyeNow[1], eyeNow[2], seen]),
    back: back.detach(),
    front: front.detach(),
    shine: shine.detach(),
    core,
    shadow: {
      x: cxPx - shadowW / 2,
      y: size * (CENTRE_Y + GROUND_Y) - shadowW * 0.1,
      w: shadowW,
      h: shadowW * 0.2,
      alpha: clamp(0.24 * (1 + 2 * lift), 0.08, 0.3),
    },
  };
}

/**
 * A small 3D assistant with eyes: a triangle, cube, pyramid or helix in your
 * colour, drawn with Skia and moved on the UI thread. It sways and blinks
 * when idle, turns round while thinking, leans in to listen and bounces
 * when it speaks.
 */
export function BotAvatar({
  shape = 'cube',
  color = '#F5F5F5',
  eyeColor,
  material = 'glossy',
  roundness = 0.6,
  size = 96,
  state = 'idle',
  level,
  speed = 1,
  paused = false,
  accessibilityLabel,
  style,
}: BotAvatarProps) {
  const body = BODIES[shape] ?? BODIES.cube;
  const round = Math.min(1, Math.max(0, roundness));
  const mesh = useMemo(() => (body.kind === 'solid' ? roundedMesh(body, body.maxRound * round) : null), [body, round]);
  const reduceMotion = useReducedMotion();
  const still = paused || reduceMotion;

  const spec = MATERIALS[material] ?? MATERIALS.glossy;
  const effect = materialEffect();

  const colors = useMemo(() => {
    const rgb = rgbOf(color);
    const eye = eyeColor ? rgbOf(eyeColor) : null;
    const black: RGB = [0, 0, 0];
    // The helix's tube is a stroke, with no normals to light: paint it with
    // the material's colours at a few normals round a tube seen side on.
    const front = materialColor(spec, rgb, [0, 0.15, 1]);
    const h = [LIGHT[0], LIGHT[1], LIGHT[2] + 1];
    const peak = materialColor(spec, rgb, spec.spec > 0 ? [h[0], h[1], h[2]] : LIGHT);
    return {
      rgb,
      eye,
      back: css(mix(front, black, 0.4)),
      front: css(front),
      shade: css(materialColor(spec, rgb, [0.25, 0.8, 0.55])),
      shine: css(peak, 0.92),
      core: [css(peak), css(front), css(mix(front, black, 0.5))],
    };
  }, [color, eyeColor, spec]);

  const uniforms = useMemo(() => materialUniforms(spec, colors.rgb), [spec, colors.rgb]);
  // A sharper highlight is a thinner stripe along the tube.
  const shineWidth = spec.spec > 0 ? 0.16 + 0.22 / Math.sqrt(Math.max(1, spec.shine / 10)) : 0.38;

  // Each state's weight, eased so one state melts into the next.
  const wIdle = useSharedValue(state === 'idle' ? 1 : 0);
  const wThink = useSharedValue(state === 'thinking' ? 1 : 0);
  const wListen = useSharedValue(state === 'listening' ? 1 : 0);
  const wSpeak = useSharedValue(state === 'speaking' ? 1 : 0);
  useEffect(() => {
    const ease = { duration: 360 };
    wIdle.value = withTiming(state === 'idle' ? 1 : 0, ease);
    wThink.value = withTiming(state === 'thinking' ? 1 : 0, ease);
    wListen.value = withTiming(state === 'listening' ? 1 : 0, ease);
    wSpeak.value = withTiming(state === 'speaking' ? 1 : 0, ease);
  }, [state, wIdle, wThink, wListen, wSpeak]);

  // -1 means "no level given": the frame makes up a rhythm.
  const ownLevel = useSharedValue(typeof level === 'number' ? level : -1);
  useEffect(() => {
    if (typeof level === 'number') ownLevel.value = withTiming(Math.min(1, Math.max(0, level)), { duration: 120 });
    else if (level === undefined) ownLevel.value = -1;
  }, [level, ownLevel]);
  const levelValue = isSharedValue<number>(level) ? level : ownLevel;

  const time = useSharedValue(0);
  const spin = useSharedValue(0);
  const clock = useFrameCallback((info) => {
    const dt = Math.min(0.05, (info.timeSincePreviousFrame ?? 16) / 1000) * speed;
    time.value += dt;
    spin.value += dt * (0.9 + 2.6 * wThink.value + 0.8 * wSpeak.value);
  }, false);
  useEffect(() => {
    clock.setActive(!still);
    return () => clock.setActive(false);
  }, [still, clock]);

  const frame = useDerivedValue(() =>
    drawFrame(
      body,
      mesh,
      size,
      colors.eye,
      colors.rgb,
      spec,
      time.value,
      spin.value,
      [wIdle.value, wThink.value, wListen.value, wSpeak.value],
      levelValue.value,
      spec.glint,
    ),
  );

  const back = useDerivedValue(() => frame.value.back);
  const front = useDerivedValue(() => frame.value.front);
  const shine = useDerivedValue(() => frame.value.shine);
  const meshPoints = useDerivedValue(() => frame.value.mesh.points);
  const meshNormals = useDerivedValue(() => frame.value.mesh.normals);
  const meshIndices = useDerivedValue(() => frame.value.mesh.indices);
  const outline = useDerivedValue(() => frame.value.mesh.outline);
  const eyes = useDerivedValue(() => frame.value.eyes);
  const eyeFill = useDerivedValue(() => frame.value.eyeColor);
  const glints = useDerivedValue(() => frame.value.glints);
  const glintFill = useDerivedValue(() => frame.value.glintColor);
  // The core is a ball: the shader's coordinates, -100 to 100, laid over it.
  const coreTransform = useDerivedValue(() => [
    { translateX: frame.value.core.x },
    { translateY: frame.value.core.y },
    { scale: Math.max(0.0001, frame.value.core.r) / 100 },
  ]);
  const coreX = useDerivedValue(() => frame.value.core.x);
  const coreY = useDerivedValue(() => frame.value.core.y);
  const coreR = useDerivedValue(() => frame.value.core.r);
  const coreLight = useDerivedValue(() => vec(frame.value.core.x - frame.value.core.r * 0.35, frame.value.core.y - frame.value.core.r * 0.45));
  const shadowX = useDerivedValue(() => frame.value.shadow.x);
  const shadowY = useDerivedValue(() => frame.value.shadow.y);
  const shadowW = useDerivedValue(() => frame.value.shadow.w);
  const shadowH = useDerivedValue(() => frame.value.shadow.h);
  const shadowFill = useDerivedValue(() => new Float32Array([0, 0, 0, frame.value.shadow.alpha]));

  const coil = body.kind === 'coil';
  const label = accessibilityLabel ?? `Assistant, ${STATES.includes(state) ? state : 'idle'}`;

  return (
    <View style={style} accessible accessibilityRole="image" accessibilityLabel={label}>
      {/* One flat object: Skia's web Canvas cannot take a style array. */}
      <Canvas style={{ width: size, height: size }} pointerEvents="none">
        <Oval x={shadowX} y={shadowY} width={shadowW} height={shadowH} color={shadowFill}>
          <BlurMask blur={size * 0.03} style="normal" />
        </Oval>
        {coil ? (
          <>
            <Path path={back} color={colors.back} style="stroke" strokeWidth={size * BODIES.helix.tube} strokeCap="round" strokeJoin="round" />
            <Circle cx={coreX} cy={coreY} r={coreR}>
              {effect ? (
                <Shader source={effect} uniforms={uniforms} transform={coreTransform} />
              ) : (
                <RadialGradient c={coreLight} r={size * BODIES.helix.core * 1.6} colors={colors.core} />
              )}
            </Circle>
            <Path path={front} color={colors.front} style="stroke" strokeWidth={size * BODIES.helix.tube} strokeCap="round" strokeJoin="round" />
            <Path
              path={shine}
              color={colors.shade}
              style="stroke"
              strokeWidth={size * BODIES.helix.tube * 0.5}
              strokeCap="round"
              strokeJoin="round"
              transform={[{ translateX: size * BODIES.helix.tube * 0.1 }, { translateY: size * BODIES.helix.tube * 0.14 }]}
            />
            <Path
              path={shine}
              color={colors.shine}
              style="stroke"
              strokeWidth={size * BODIES.helix.tube * shineWidth}
              strokeCap="round"
              strokeJoin="round"
              transform={[{ translateX: -size * BODIES.helix.tube * 0.16 }, { translateY: -size * BODIES.helix.tube * 0.21 }]}
            />
          </>
        ) : (
          <Group clip={outline}>
            <Vertices vertices={meshPoints} textures={meshNormals} indices={meshIndices} color={css(colors.rgb)}>
              {effect ? <Shader source={effect} uniforms={uniforms} /> : null}
            </Vertices>
          </Group>
        )}
        <Path path={eyes} color={eyeFill} />
        <Path path={glints} color={glintFill} />
      </Canvas>
    </View>
  );
}
