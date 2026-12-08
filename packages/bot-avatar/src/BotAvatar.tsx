import { useEffect, useMemo } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { BlurMask, Canvas, Circle, Oval, Path, RadialGradient, Skia, vec, type SkPath } from '@shopify/react-native-skia';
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
import { BODIES, MAX_FACES, type Body, type Vec3 } from './geometry';

export type BotShape = 'triangle' | 'cube' | 'pyramid' | 'helix';
export type BotState = 'idle' | 'thinking' | 'listening' | 'speaking';

export type BotAvatarProps = {
  /** The body: a triangle, a cube, a pyramid or a helix. Default 'cube'. */
  shape?: BotShape;
  /** Colour of the body; the faces are shaded from it. Default '#F5F5F5'. */
  color?: string;
  /** Colour of the eyes. Default: dark on a light body, white on a dark one. */
  eyeColor?: string;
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

/** Where the light comes from: in front, above, a little left. */
const LIGHT: Vec3 = [-0.35, -0.6, 0.72];
/** Distance of the eye from the centre, in sizes: a mild perspective. */
const CAMERA = 4.2;
const CENTRE_Y = 0.44;
const GROUND_Y = 0.39;
const STATES: BotState[] = ['idle', 'thinking', 'listening', 'speaking'];

type FaceDraw = { path: SkPath; color: Float32Array };
type Frame = {
  faces: FaceDraw[];
  eyes: SkPath;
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

/** A face lit from LIGHT: d is how squarely it faces the light, 0–1. */
function shade(rgb: number[], d: number, alpha: number) {
  'worklet';
  const k = 0.48 + 0.52 * d;
  const lift = 0.22 * d * d * d * d * d * d;
  return new Float32Array([
    rgb[0] * k * (1 - lift) + lift,
    rgb[1] * k * (1 - lift) + lift,
    rgb[2] * k * (1 - lift) + lift,
    alpha,
  ]);
}

/**
 * Everything drawn in one frame, worked out on the UI thread: the body's
 * vertices turned, tilted, squashed and projected, the faces that look at
 * the camera with their shading, the eyes on the front face, the shadow.
 */
function drawFrame(
  body: Body,
  size: number,
  rgb: number[],
  eyeRgb: number[],
  t: number,
  spin: number,
  w: number[],
  levelIn: number,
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
  const light = (n: number[]) => {
    const l = Math.sqrt(LIGHT[0] * LIGHT[0] + LIGHT[1] * LIGHT[1] + LIGHT[2] * LIGHT[2]);
    return clamp((n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]) / l, 0, 1);
  };

  const faces: FaceDraw[] = [];
  const back = Skia.PathBuilder.Make();
  const front = Skia.PathBuilder.Make();
  const shine = Skia.PathBuilder.Make();
  let core = { x: cxPx, y: cyPx, r: 0 };

  if (body.kind === 'solid') {
    const pts = body.verts.map((v) => project(place(v, true)));
    for (let i = 0; i < MAX_FACES; i++) {
      const path = Skia.PathBuilder.Make();
      const face = body.faces[i];
      let color = new Float32Array([0, 0, 0, 0]);
      if (face) {
        const n = turnOnly(face.normal);
        if (facing(n, place(face.centre, true)) > 0) {
          face.verts.forEach((vi, j) => (j === 0 ? path.moveTo(pts[vi][0], pts[vi][1]) : path.lineTo(pts[vi][0], pts[vi][1])));
          path.close();
          color = shade(rgb, light(n), 1);
        }
      }
      faces.push({ path: path.detach(), color });
    }
  } else {
    for (let i = 0; i < MAX_FACES; i++) faces.push({ path: Skia.Path.Make(), color: new Float32Array([0, 0, 0, 0]) });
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
    }
  }

  const shadowW = size * 0.5 * (1 + 1.8 * lift);
  return {
    faces,
    eyes: eyes.detach(),
    eyeColor: new Float32Array([eyeRgb[0], eyeRgb[1], eyeRgb[2], seen]),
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

function FaceSlot({ frame, index }: { frame: DerivedValue<Frame>; index: number }) {
  const path = useDerivedValue(() => frame.value.faces[index].path);
  const color = useDerivedValue(() => frame.value.faces[index].color);
  return (
    <>
      <Path path={path} color={color} />
      {/* The same colour round the edge hides the hairline between faces. */}
      <Path path={path} color={color} style="stroke" strokeWidth={1} strokeJoin="round" />
    </>
  );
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
  size = 96,
  state = 'idle',
  level,
  speed = 1,
  paused = false,
  accessibilityLabel,
  style,
}: BotAvatarProps) {
  const body = BODIES[shape] ?? BODIES.cube;
  const reduceMotion = useReducedMotion();
  const still = paused || reduceMotion;

  const colors = useMemo(() => {
    const rgb = rgbOf(color);
    const luminance = 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
    const eye = eyeColor ? rgbOf(eyeColor) : luminance > 0.55 ? ([0.08, 0.08, 0.09] as RGB) : ([1, 1, 1] as RGB);
    const white: RGB = [1, 1, 1];
    const black: RGB = [0, 0, 0];
    return {
      rgb,
      eye,
      back: css(mix(rgb, black, 0.45)),
      front: css(mix(rgb, black, 0.08)),
      shine: css(mix(rgb, white, 0.55), 0.9),
      core: [css(mix(rgb, white, 0.35)), css(rgb), css(mix(rgb, black, 0.5))],
    };
  }, [color, eyeColor]);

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
      size,
      colors.rgb,
      colors.eye,
      time.value,
      spin.value,
      [wIdle.value, wThink.value, wListen.value, wSpeak.value],
      levelValue.value,
    ),
  );

  const back = useDerivedValue(() => frame.value.back);
  const front = useDerivedValue(() => frame.value.front);
  const shine = useDerivedValue(() => frame.value.shine);
  const eyes = useDerivedValue(() => frame.value.eyes);
  const eyeFill = useDerivedValue(() => frame.value.eyeColor);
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
              <RadialGradient c={coreLight} r={size * BODIES.helix.core * 1.6} colors={colors.core} />
            </Circle>
            <Path path={front} color={colors.front} style="stroke" strokeWidth={size * BODIES.helix.tube} strokeCap="round" strokeJoin="round" />
            <Path
              path={shine}
              color={colors.shine}
              style="stroke"
              strokeWidth={size * BODIES.helix.tube * 0.28}
              strokeCap="round"
              strokeJoin="round"
              transform={[{ translateX: -size * 0.012 }, { translateY: -size * 0.016 }]}
            />
          </>
        ) : (
          Array.from({ length: MAX_FACES }, (_, i) => <FaceSlot key={i} frame={frame} index={i} />)
        )}
        <Path path={eyes} color={eyeFill} />
      </Canvas>
    </View>
  );
}
