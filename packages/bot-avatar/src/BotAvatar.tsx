import { memo, useEffect, useMemo, useState } from 'react';
import { PixelRatio, Platform, StyleSheet, View, useColorScheme, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import {
  Atlas,
  BlurMask,
  Canvas,
  FilterMode,
  Group,
  MipmapMode,
  Oval,
  Path,
  Shader,
  Skia,
  Vertices,
  useColorBuffer,
  useRSXformBuffer,
  type SkPath,
  type SkPoint,
} from '@shopify/react-native-skia';
import {
  isSharedValue,
  makeMutable,
  useDerivedValue,
  useFrameCallback,
  useReducedMotion,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { LOCK_KINDS, lockSheet } from './fur';
import { BODIES, furRoots, radialMesh, roundedMesh, starMesh, type Body, type Fur, type Mesh } from './geometry';
import { NamePill, nameFont, pillMetrics } from './NamePill';
import {
  LIGHT,
  MATERIALS,
  PAGE,
  SHADE_CAMERA,
  gradientAt,
  grainEffect,
  materialColor,
  materialEffect,
  materialUniforms,
  type BotMaterial,
  type GradientUse,
  type MaterialSpec,
} from './material';

export type BotShape =
  | 'star'
  | 'cube'
  | 'pyramid'
  | 'hexagon'
  | 'sphere'
  | 'drop'
  | 'cloud'
  | 'heart'
  | 'ghost'
  | 'flame'
  | 'flower'
  | 'bear'
  | 'bunny'
  | 'monster';
export type { BotMaterial };
export type BotState = 'idle' | 'thinking' | 'listening' | 'speaking';
export type BotMotion = 'none' | 'float' | 'hop' | 'approach' | 'wobble' | 'look';
export type BotEyes = 'pill' | 'round' | 'dots' | 'sleepy' | 'happy';

const EYE_STYLES: BotEyes[] = ['pill', 'round', 'dots', 'sleepy', 'happy'];

export type BotAvatarProps = {
  /**
   * The body: a star, a cube, a pyramid, a hexagon, a sphere, a drop, a
   * cloud, a heart, a ghost, a flame, a flower, a bear, a bunny or a
   * monster (a soft lump with two little horns, and a mouth). Default
   * 'cube'.
   */
  shape?: BotShape;
  /**
   * Colour of the body; the faces are shaded from it. Or two or three
   * colours, a gradient from the top of the body to the bottom:
   * ['#1638D8', '#3E8FE8', '#86E3DA']. It is painted on, so it turns with
   * the body, and every material takes it; glass is tinted with their
   * average. 'rainbow' gives each of the flower's petals a colour of the
   * rainbow round it, its middle yellow, and is a rainbow from top to
   * bottom on the other shapes. Default '#F5F5F5' in dark, '#2C2C2E' in
   * light: it stands out from the screen either way. The flower is
   * 'rainbow' and the monster blue to violet, unless you choose. Glass is
   * clear, '#FFFFFF', in both.
   */
  color?: string | string[];
  /**
   * Colour of the eyes. Default: dark on a light body, white on a dark one;
   * on the heart, and on the monster in its own colours, always dark.
   */
  eyeColor?: string;
  /**
   * An open mouth under the eyes, a tongue in it and one tooth: half open
   * at rest, nearly shut while thinking, opening and closing with the voice
   * while speaking. Default true on the monster, false on the rest.
   */
  mouth?: boolean;
  /**
   * The eyes. pill: tall rounded ovals. round: big round eyes with a catch
   * of light. dots: small round dots. sleepy: heavy lids, a pupil showing
   * under each, unimpressed. happy: shut in a smile, two round domes,
   * each on two feet with a narrow slit between them. Default 'pill';
   * 'round' on the monster.
   */
  eyes?: BotEyes;
  /**
   * What it is made of. matte: soft, no shine. satin: a gentle sheen.
   * glossy: plastic with sharp highlights. carbon: carbon fibre, a
   * diagonal twill under a glossy clear coat. metal: brushed and matte, in its own colour, with
   * fine streaks. chrome: a mirror. pearl: glossy, with colours that shift
   * at the edges. glass: see-through glass in its colour: what is behind it
   * shows through, its rim bends the room into view, its edges mirror, and
   * a solid shows its far side through the near one. fur:
   * covered in short, soft fur. Default 'glossy'; 'fur' on the monster.
   */
  material?: BotMaterial;
  /**
   * How round the edges and corners are, 0–1: 0 is sharp, 1 as soft as the
   * shape goes. On the drop, how blunt its tip is; on the cloud, how soft
   * the folds between its puffs; on the heart, how soft the notch between
   * its lobes. The sphere is round already. Default 0.6.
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
  /**
   * A movement on top of the state, on a loop. float: drifts slowly up and
   * down. hop: crouches, jumps and spins round once, fast, and lands with a
   * squash. approach: comes up close to the screen, growing, and goes back.
   * wobble: rocks from side to side on its base. look: turns to look up
   * to the right, then up to the left, and back to you. Default 'none'.
   */
  motion?: BotMotion;
  /**
   * The assistant's name, on a pill of clear glass under the avatar, which
   * stands on it: the pill as wide as the body, or the name, its rim
   * catching the light, a soft glow in the avatar's colour behind it. The
   * avatar is then taller, its size plus the pill. Leave out for none.
   */
  name?: string;
  /** The name's text: a font, a size or a colour of your app's. Its size sets the pill's. */
  nameStyle?: StyleProp<TextStyle>;
  /**
   * Its soft shadow on the ground. Turn it off when the avatar stands on
   * something of yours, a card, that would show it as a smudge. Default
   * true, false with a name: it stands on its pill.
   */
  shadow?: boolean;
  /** Animation speed, 1 = normal. */
  speed?: number;
  /** Hold still. Reduced Motion holds it still too. */
  paused?: boolean;
  /**
   * Light or dark: which default body colour to use, and how light the page
   * seen through glass is. Default: the system's appearance, from
   * useColorScheme. A colour you pass wins in both.
   */
  colorScheme?: 'light' | 'dark';
  /** Read by screen readers. Default "Assistant" and the state. */
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
};

const BODY = { dark: '#F5F5F5', light: '#2C2C2E' };
/** The dark the eyes go on a light face, and the heart's eyes always. */
const HEART_EYES: RGB = [0.08, 0.08, 0.09];
/** The monster's own colours: fur from blue to violet, horns of ivory, darker at the tip. */
const MONSTER_COLORS = ['#3F7CF4', '#8B55EA'];
// Its eyes, in its own colours: dark. Judged from the fur, its blue is so
// near the middle that they would turn light and dark with the state.
const MONSTER_EYES: RGB = [0.08, 0.08, 0.09];
const HORN = { root: '#EFE6D5', tip: '#C4AE8D' };
/** 'rainbow': the flower's petals round it from the top, and its middle. */
const RAINBOW = ['#EC5C9C', '#F2803A', '#F4B528', '#5DBB63', '#3D8FE0', '#8C5BD6'];
const RAINBOW_MIDDLE = '#FFE96E';
// The ball's shader takes three colours down it, and the rainbow's middle
// two mix to olive: there, pink, gold and blue.
const RAINBOW_BALL = ['#EC5C9C', '#F4B528', '#3D8FE0'];

type RGB = [number, number, number];

/** Distance of the eye from the centre, in sizes: a mild perspective. */
const CAMERA = 4.2;
const CENTRE_Y = 0.44;
const GROUND_Y = 0.39;
const STATES: BotState[] = ['idle', 'thinking', 'listening', 'speaking'];
/** How far below the centre the base is, in sizes: what it rocks and squashes on. */
const BASE_Y = 0.26;
/** The look motion: how far it turns to each side, and tips its face up, in radians. */
const LOOK_TURN = 0.36;
const LOOK_UP = 0.44;

/** Tufts of hair on a furry body, on a small one, and on one the size of a list row's. */
const LOCKS = 3400;
const LOCKS_SMALL = 1300;
const LOCKS_TINY = 600;
/**
 * Every avatar works out its frames on the UI thread, which on iOS is the
 * main thread, the one that also scrolls the page. So the avatars on screen
 * share it: in each vsync they take turns until their frames have cost this
 * much of it, and the rest wait for the next. They keep one pace, slower
 * while some had to wait and faster again once there is room. One avatar
 * still gets 60 frames a second; fifteen at once slow themselves down
 * together, not the scroll.
 */
const SHARE = 0.25;
/** The pace's bounds, in seconds between frames: 60 a second on a 120 Hz screen, and 20. */
const SHORTEST_WAIT = 0.01;
const LONGEST_WAIT = 0.05;
type Turns = { at: SharedValue<number>; spent: SharedValue<number>; waiting: SharedValue<number>; pace: SharedValue<number> };
let turns: Turns | null = null;
function sharedTurns(): Turns {
  if (!turns) turns = { at: makeMutable(0), spent: makeMutable(0), waiting: makeMutable(0), pace: makeMutable(SHORTEST_WAIT) };
  return turns;
}

/** How long the fur is, in sizes: short and dense, like a plush toy. */
const FUR_LENGTH = 0.032;
/** The longest a tuft gets: long ones, on the rim. */
const FUR_LONGEST = FUR_LENGTH * 1.3 * 1.3;

type Frame = {
  /**
   * The triangles of the body that face the camera, and its outline. Each
   * vertex's normal, as seen, rides along as its texture coordinate (x and
   * y, times 100), for the material's shader to light every pixel from.
   */
  mesh: { points: SkPoint[]; normals: SkPoint[]; indices: number[]; outline: SkPath; grain: SkPoint[]; colors: Float32Array[] };
  /**
   * The triangles that face away, the same way, back to front: a glass
   * body shows them through its near side. Empty for the other materials.
   */
  back: { points: SkPoint[]; normals: SkPoint[]; indices: number[] };
  eyes: SkPath;
  /** A highlight in each eye, for the shiny materials. */
  glints: SkPath;
  /** The open mouth, and the tongue and the tooth drawn inside it. Empty without one. */
  mouth: SkPath;
  tongue: SkPath;
  tooth: SkPath;
  glintColor: Float32Array;
  eyeColor: Float32Array;
  /**
   * The locks of hair, back to front, each as the four numbers that put a
   * lock of the sheet in place (a turn and size, then where); then each
   * one's shade and opacity. Empty without fur.
   */
  fur: Float32Array;
  furTone: Float32Array;
  /** The sphere: its centre and radii, squashed with the motion. */
  ball: { x: number; y: number; rx: number; ry: number };
  shadow: { x: number; y: number; w: number; h: number; alpha: number };
};

/**
 * Skia on the web joins the vertex colours one array at a time, which
 * grows with the square of their number: there they go as one array
 * already joined. On a phone, one per vertex, as Skia reads them.
 */
const WEB = Platform.OS === 'web';

function rgbOf(color: string): RGB {
  const c = Skia.Color(color);
  return [c[0], c[1], c[2]];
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
  faceSpec: MaterialSpec,
  fur: Fur | null,
  lock: { w: number; h: number } | null,
  t: number,
  w: number[],
  m: number[],
  levelIn: number,
  glint: number,
  brushed: boolean,
  eyeStyle: number,
  page: number,
  seeThrough: boolean,
  vcol: Float32Array[] | null,
  mouthOn: boolean,
): Frame {
  'worklet';
  const [wIdle, wThink, wListen, wSpeak] = w;
  const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

  const listenLevel = levelIn >= 0 ? levelIn : clamp(0.4 + 0.35 * Math.sin(t * 3.1) * Math.sin(t * 1.3), 0, 1);
  const speakLevel = levelIn >= 0 ? levelIn : clamp(0.55 + 0.45 * Math.sin(t * 5.3) * Math.sin(t * 2.2), 0, 1);

  // Thinking: a pause facing you, then a full turn.
  const u = (t % 2.6) / 2.6;
  const k = clamp((u - 0.35) / 0.65, 0, 1);
  const turn = Math.PI * 2 * k * k * (3 - 2 * k) + 0.08 * Math.sin(t * 2);
  const bounce = Math.abs(Math.sin(t * 7.5)) * (0.3 + 0.7 * speakLevel);

  // The motion, on top of the state.
  const [mFloat, mHop, mNear, mWobble, mLook] = m;
  const ease = (x: number) => x * x * (3 - 2 * x);
  // hop: a crouch, a jump with one fast turn, a landing with a squash, a rest.
  const hp = (t % 2.4) / 2.4;
  let hopUp = 0;
  let hopTurn = 0;
  let hopSquash = 0;
  if (hp < 0.14) hopSquash = Math.sin((Math.PI * hp) / 0.14) * 0.9;
  else if (hp < 0.6) {
    const a = (hp - 0.14) / 0.46;
    hopUp = 4 * a * (1 - a);
    hopTurn = ease(a);
    hopSquash = -0.7 * Math.max(0, 1 - a * 3);
  } else if (hp < 0.74) hopSquash = Math.sin((Math.PI * (hp - 0.6)) / 0.14);
  // approach: up to the glass, a pause, back, a pause.
  const ap = (t % 4.6) / 4.6;
  const nearK = ap < 0.3 ? ease(ap / 0.3) : ap < 0.55 ? 1 : ap < 0.85 ? 1 - ease((ap - 0.55) / 0.3) : 0;
  const near = mNear * 0.85 * nearK;
  // wobble: rocking on its base, squashing a little at each end.
  const roll = mWobble * 0.17 * Math.sin(t * 4.4);
  const squash = mHop * 0.13 * hopSquash + mWobble * 0.035 * Math.abs(Math.sin(t * 4.4));
  // look: facing you, a turn up to the right, a hold, across up to the
  // left, a hold, back to you. side runs 0, 1, -1, 0; up is how far up.
  const lp = (t % 6.4) / 6.4;
  const side =
    lp < 0.1 ? 0 : lp < 0.22 ? ease((lp - 0.1) / 0.12) : lp < 0.42 ? 1 : lp < 0.58 ? 1 - 2 * ease((lp - 0.42) / 0.16) : lp < 0.78 ? -1 : lp < 0.9 ? -1 + ease((lp - 0.78) / 0.12) : 0;
  const up = Math.abs(side);
  // Alive in the holds: a little drift, never quite still.
  const drift = up * 0.04 * Math.sin(t * 2.1);
  // The idle's own sway and glances make way for it.
  const idleSway = 1 - mLook * 0.85;

  const yaw =
    wIdle * idleSway * 0.38 * Math.sin(t * 0.7) +
    wThink * turn +
    wListen * 0.1 * Math.sin(t * 0.9) +
    wSpeak * 0.15 * Math.sin(t * 1.3) +
    mHop * Math.PI * 2 * hopTurn +
    mLook * (LOOK_TURN * side + drift);
  const pitch = wIdle * (-0.36 + 0.07 * Math.sin(t * 0.53)) - wThink * 0.42 - wListen * 0.2 - wSpeak * 0.32 + mFloat * 0.05 * Math.sin(t * 1.5 + 1) + mLook * LOOK_UP * up;
  const pulse = 1 + wListen * 0.07 * listenLevel;
  const sx = pulse * (1 - wSpeak * 0.03 * bounce) * (1 + squash * 0.75);
  const sy = pulse * (1 + wSpeak * 0.05 * bounce) * (1 - squash);
  const lift =
    wIdle * 0.022 * Math.sin(t * 1.6) +
    wThink * (-0.02 + 0.025 * Math.sin(t * 2.4)) -
    wSpeak * 0.035 * bounce -
    mFloat * 0.045 * Math.sin(t * 1.5) -
    mHop * 0.13 * hopUp +
    // A squash keeps the base on the ground.
    squash * BASE_Y;

  // The eyes lead the turn: they go up and to the side as well.
  const glanceX = wIdle * idleSway * 0.022 * clamp(3 * Math.sin(t * 0.41 + 1), -1, 1) + wThink * 0.018 + mLook * 0.012 * side;
  const glanceUp = wIdle * 0.006 * Math.sin(t * 0.9) + wThink * 0.026 + mLook * 0.018 * up;
  // Blinks: every few seconds, twice in a row now and then, and on the
  // beats of the motion: squeezed shut on the crouch and the landing of a
  // hop, as it arrives at the glass, at the top of a float, every other
  // rock of a wobble. Wide eyes while listening hold off the clock's blinks.
  const blinkShape = (x: number, from: number, length: number) =>
    x > from && x < from + length ? Math.sin((Math.PI * (x - from)) / length) : 0;
  const cycle = (t + 0.7) % 7.6;
  const clockShut = Math.max(blinkShape(cycle, 0, 0.18), blinkShape(cycle, 3.4, 0.16), blinkShape(cycle, 3.62, 0.16)) * (1 - wListen);
  const floatPhase = ((t * 1.5) / (Math.PI * 2)) % 1;
  const wobblePhase = ((t * 4.4) / (Math.PI * 2)) % 2;
  const shut = Math.max(
    clockShut,
    mHop * (hp < 0.14 ? hopSquash / 0.9 : hp > 0.6 && hp < 0.74 ? hopSquash : 0),
    mNear * blinkShape(ap, 0.29, 0.06),
    mFloat * blinkShape(floatPhase, 0.22, 0.05),
    mWobble * blinkShape(wobblePhase, 0.92, 0.12),
    // A blink as the look crosses from one side to the other.
    mLook * blinkShape(lp, 0.47, 0.03),
  );
  const open = (wIdle + wThink * 0.85 + wListen * 1.15 + wSpeak * (0.55 + 0.15 * bounce)) * (1 - 0.9 * shut);

  const cy = Math.cos(yaw);
  const syw = Math.sin(yaw);
  const cp = Math.cos(pitch);
  const sp = Math.sin(pitch);
  const cr = Math.cos(roll);
  const sr = Math.sin(roll);
  const cxPx = size / 2;
  const cyPx = size * CENTRE_Y;

  // Model space (sizes) to camera space: squash, turn, tilt, rock on the
  // base, lift, bring nearer.
  const place = (p: number[]) => {
    const x0 = p[0] * sx;
    const y0 = p[1] * sy;
    const z0 = p[2] * sx;
    const x1 = x0 * cy + z0 * syw;
    const z1 = -x0 * syw + z0 * cy;
    const y2 = y0 * cp - z1 * sp - BASE_Y;
    return [x1 * cr - y2 * sr, x1 * sr + y2 * cr + BASE_Y + lift, y0 * sp + z1 * cp + near];
  };
  const turnOnly = (n: number[]) => {
    const x1 = n[0] * cy + n[2] * syw;
    const z1 = -n[0] * syw + n[2] * cy;
    const y2 = n[1] * cp - z1 * sp;
    return [x1 * cr - y2 * sr, x1 * sr + y2 * cr, n[1] * sp + z1 * cp];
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
  // Where each point is on the surface, for brushed streaks: along the
  // grain, which runs round the body (x and z together go round a box), and
  // across it, up and down.
  const grain: SkPoint[] = [];
  // A gradient's colour at each sent point, painted on: see vcol.
  const colors: Float32Array[] = [];
  const backPoints: SkPoint[] = [];
  const backNormals: SkPoint[] = [];
  const backIndices: number[] = [];
  const outline = Skia.PathBuilder.Make();
  let ball = { x: cxPx, y: cyPx, rx: 0, ry: 0 };

  if (body.kind !== 'ball' && mesh) {
    // Every vertex placed and projected; then the triangles that turn their
    // outside to the camera. On a convex body those never overlap, so they
    // need no sorting; the star's points, the cloud's puffs and the
    // heart's lobes can cover each other, so theirs are drawn from the back to the front. Only the
    // vertices those use are sent.
    const concave = body.kind === 'star' || (body.kind === 'radial' && body.concave);
    const count = mesh.pos.length / 3;
    const X: number[] = new Array(count);
    const Y: number[] = new Array(count);
    const Z: number[] = new Array(count);
    const slot: number[] = new Array(count);
    for (let i = 0; i < count; i++) {
      const c = place([mesh.pos[i * 3], mesh.pos[i * 3 + 1], mesh.pos[i * 3 + 2]]);
      const q = project(c);
      X[i] = q[0];
      Y[i] = q[1];
      Z[i] = c[2];
      slot[i] = -1;
    }
    const tris = mesh.tris;
    let kept: number[] = [];
    let away: number[] = [];
    for (let t = 0; t < tris.length; t += 3) {
      const a = tris[t];
      const b = tris[t + 1];
      const c = tris[t + 2];
      if ((X[b] - X[a]) * (Y[c] - Y[a]) - (Y[b] - Y[a]) * (X[c] - X[a]) <= 0) {
        if (seeThrough) away.push(t);
        continue;
      }
      kept.push(t);
    }
    const backToFront = (list: number[]) => {
      const depth = list.map((t) => Z[tris[t]] + Z[tris[t + 1]] + Z[tris[t + 2]]);
      return list
        .map((_, i) => i)
        .sort((i, j) => depth[i] - depth[j])
        .map((i) => list[i]);
    };
    if (concave) kept = backToFront(kept);
    // Through glass, the far side's faces can cover each other on any body.
    if (away.length > 0) away = backToFront(away);
    // The normal as seen, turned by the view's own turn towards this
    // vertex, so the shader can take the eye as straight ahead; x and y,
    // times 100. On a face turned away the shader is told z is negative.
    const shadeNormal = (v: number, n: number[]) => {
      const vx = (cxPx - X[v]) / size;
      const vy = (cyPx - Y[v]) / size;
      const vl = Math.sqrt(vx * vx + vy * vy + SHADE_CAMERA * SHADE_CAMERA);
      const bx = n[0] - vx / vl;
      const by = n[1] - vy / vl;
      const bz = n[2] + 1 - SHADE_CAMERA / vl;
      const bl = Math.sqrt(bx * bx + by * by + bz * bz) || 1;
      return { x: (bx / bl) * 100, y: (by / bl) * 100 };
    };
    if (away.length > 0) {
      const backSlot: number[] = new Array(count).fill(-1);
      for (const t of away) {
        for (let j = 0; j < 3; j++) {
          const v = tris[t + j];
          if (backSlot[v] < 0) {
            backSlot[v] = backPoints.length;
            backPoints.push({ x: X[v], y: Y[v] });
            backNormals.push(shadeNormal(v, turnOnly([mesh.nrm[v * 3], mesh.nrm[v * 3 + 1], mesh.nrm[v * 3 + 2]])));
          }
          backIndices.push(backSlot[v]);
        }
      }
    }
    // How far each sent point moves out past the outline (see below).
    const pushX: number[] = [];
    const pushY: number[] = [];
    for (const t of kept) {
      if (concave) {
        // The outline of a body that is not convex: every triangle drawn,
        // all wound the same way on screen, so together they fill its shape.
        outline.moveTo(X[tris[t]], Y[tris[t]]);
        outline.lineTo(X[tris[t + 1]], Y[tris[t + 1]]);
        outline.lineTo(X[tris[t + 2]], Y[tris[t + 2]]);
        outline.close();
      }
      for (let j = 0; j < 3; j++) {
        const v = tris[t + j];
        if (slot[v] < 0) {
          slot[v] = points.length;
          points.push({ x: X[v], y: Y[v] });
          const n = turnOnly([mesh.nrm[v * 3], mesh.nrm[v * 3 + 1], mesh.nrm[v * 3 + 2]]);
          pushX.push(n[0]);
          pushY.push(n[1]);
          normals.push(shadeNormal(v, n));
          if (vcol) colors.push(vcol[v]);
          if (brushed) {
            // Round the sides, and across the top and bottom too: tipped by
            // how far the normal faces up, so the threads and streaks lie
            // flat over a lid instead of stretching, with no seam on the way.
            const px = mesh.pos[v * 3];
            const py = mesh.pos[v * 3 + 1];
            const pz = mesh.pos[v * 3 + 2];
            if (body.kind === 'radial') {
              // A round body has no faces to go round: its threads follow
              // a globe's lines, by the way out from the middle, which is
              // smooth over its folds too. The globe's poles are at the
              // left and right, and its one seam runs along the bottom,
              // the side never seen.
              const dx = px - body.centre[0];
              const dy = py - body.centre[1];
              const dz = pz - body.centre[2];
              const l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
              grain.push({ x: 0.24 * Math.asin(clamp(dx / l, -1, 1)), y: 0.24 * Math.atan2(dz, -dy) });
            } else {
              grain.push({ x: px + pz, y: py - mesh.nrm[v * 3 + 1] * (px - pz) });
            }
          }
        }
        indices.push(slot[v]);
      }
    }
    // The outline clips the triangles, which Skia does not smooth at their
    // edges, so the body keeps a soft edge; the triangles reach a little
    // past it. A convex body's is the hull of what is drawn (monotone chain).
    if (concave) {
      // Each point pushed out the way its surface faces on screen: those on
      // the rim, side on, by most of a point; those facing you hardly at all.
      for (let i = 0; i < points.length; i++) {
        points[i] = { x: points[i].x + pushX[i] * 0.7, y: points[i].y + pushY[i] * 0.7 };
      }
    } else {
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
      const o = project(place([0, 0, 0]));
      const grow = 1 + 0.6 / Math.max(8, size * 0.2);
      for (let i = 0; i < points.length; i++) {
        points[i] = { x: o[0] + (points[i].x - o[0]) * grow, y: o[1] + (points[i].y - o[1]) * grow };
      }
    }
  } else if (body.kind === 'ball') {
    // The ball: an oval, squashed and stretched with the rest; the shader
    // lights it as the sphere it is.
    const c = project(place([0, 0, 0]));
    const k = CAMERA / (CAMERA - near);
    ball = { x: c[0], y: c[1], rx: body.radius * size * sx * k, ry: body.radius * size * sy * k };
  }

  // The fur: each lock of the sheet set on its root, pointing the way it
  // grows as seen, as long as it looks from here, shaded by the light and
  // swaying on its own beat. Locks on the far side are folded away; those
  // round the rim are longer and lit from behind, and make the outline
  // soft. Worked out with plain numbers, no arrays, since there are many.
  let furXf = new Float32Array(0);
  let furTone = new Float32Array(0);
  if (fur && lock) {
    const count = fur.count;
    furXf = new Float32Array(count * 4);
    furTone = new Float32Array(count * 2);
    let outX = 0;
    let outY = 0;
    let camX = 0;
    let camY = 0;
    let camZ = 0;
    // place() and project(), one point at a time.
    const toScreen = (x: number, y: number, z: number) => {
      const x0 = x * sx;
      const y0 = y * sy;
      const z0 = z * sx;
      const x1 = x0 * cy + z0 * syw;
      const z1 = -x0 * syw + z0 * cy;
      const y2 = y0 * cp - z1 * sp - BASE_Y;
      camX = x1 * cr - y2 * sr;
      camY = x1 * sr + y2 * cr + BASE_Y + lift;
      camZ = y0 * sp + z1 * cp + near;
      const k = (CAMERA / (CAMERA - camZ)) * size;
      outX = cxPx + camX * k;
      outY = cyPx + camY * k;
    };
    const weight = 0.25 * wSpeak * bounce;
    const lw = lock.w;
    const lh = lock.h;
    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      const px = fur.pos[i3];
      const py = fur.pos[i3 + 1];
      const pz = fur.pos[i3 + 2];
      // The normal, turned with the body (turnOnly()).
      const nx = fur.nrm[i3];
      const ny = fur.nrm[i3 + 1];
      const nz = fur.nrm[i3 + 2];
      const tx1 = nx * cy + nz * syw;
      const tz1 = -nx * syw + nz * cy;
      const ty2 = ny * cp - tz1 * sp;
      const tnx = tx1 * cr - ty2 * sr;
      const tny = tx1 * sr + ty2 * cr;
      const tnz = ny * sp + tz1 * cp;
      toScreen(px, py, pz);
      const vx = -camX;
      const vy = -camY;
      const vz = CAMERA - camZ;
      const f = (tnx * vx + tny * vy + tnz * vz) / Math.sqrt(vx * vx + vy * vy + vz * vz);
      if (f < -0.3) continue;
      const ax = outX;
      const ay = outY;
      const scale = (CAMERA / (CAMERA - camZ)) * size;
      const rim = f < 0.22;
      const len = FUR_LENGTH * (0.7 + 0.6 * fur.rnd[i3]) * (rim ? 1.3 : 1);
      const sway = 0.16 * Math.sin(t * 1.9 + fur.rnd[i3 + 1] * 6.283);
      let dx = fur.dir[i3] + sway;
      let dy = fur.dir[i3 + 1] + weight;
      let dz = fur.dir[i3 + 2] + 0.5 * sway;
      const dl = Math.sqrt(dx * dx + dy * dy + dz * dz);
      dx /= dl;
      dy /= dl;
      dz /= dl;
      toScreen(px + dx * len, py + dy * len + len * 0.12, pz + dz * len);
      let ux = outX - ax;
      let uy = outY - ay;
      // Foreshortened, but never to a dot: a lock pointing at you still
      // shows as a short tuft, which way the surface leans.
      const shown = Math.sqrt(ux * ux + uy * uy);
      const least = len * scale * 0.6;
      if (shown < least) {
        let gx = ux;
        let gy = uy;
        let gl = shown;
        if (gl < 1e-3) {
          gx = tnx;
          gy = tny;
          gl = Math.sqrt(gx * gx + gy * gy) || 1;
        }
        ux = (gx / gl) * least;
        uy = (gy / gl) * least;
      }
      // The sheet's lock is upright, root at the bottom middle: turned and
      // sized so its tip lands on the lock's tip.
      const ssin = ux / lh;
      const scos = -uy / lh;
      const j = i * 4;
      furXf[j] = scos;
      furXf[j + 1] = ssin;
      furXf[j + 2] = ax - (scos * lw) / 2 + ssin * lh;
      furXf[j + 3] = ay - (ssin * lw) / 2 - scos * lh;
      const lit = clamp(0.5 + 0.5 * (tnx * LIGHT[0] + tny * LIGHT[1] + tnz * LIGHT[2]) + (fur.rnd[i3 + 2] - 0.5) * 0.22, 0, 1);
      const shade = Math.min(1, 0.7 + 0.36 * lit);
      furTone[i * 2] = rim ? Math.max(shade, 0.85 + 0.15 * lit) : shade;
      furTone[i * 2 + 1] = clamp((f + 0.3) / 0.2, 0, 1);
    }
  }

  // The eyes, on the front face, foreshortened with it. On the ball, the
  // drop, the cloud and the heart each eye's points are moved onto the surface, so
  // they turn round with it and go out of sight one by one behind it.
  const eye = body.eye;
  const radius = body.kind === 'ball' ? body.radius : 0;
  // The drop, the cloud and the heart: a point's direction from the middle, found in
  // the mesh's grid of rows and columns, gives the surface that way and its
  // normal (x, y, z, then the normal's), between the four nearest points.
  const rb = body.kind === 'radial' && mesh ? body : null;
  const onSurface = (p: number[]) => {
    if (!rb || !mesh) return [p[0], p[1], p[2], 0, 0, 1];
    const c = rb.centre;
    let dx = p[0] - c[0];
    let dy = p[1] - c[1];
    let dz = p[2] - c[2];
    const dl = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
    dx /= dl;
    dy /= dl;
    dz /= dl;
    const zAxis = rb.axis === 'z';
    const theta = Math.acos(clamp(zAxis ? dz : -dy, -1, 1));
    let phi = zAxis ? Math.atan2(dy, dx) : Math.atan2(dz, dx);
    if (phi < 0) phi += Math.PI * 2;
    // The grid as it was made, which is coarser on a small avatar.
    const lat = mesh.grid ? mesh.grid.lat : rb.lat;
    const lon = mesh.grid ? mesh.grid.lon : rb.lon;
    const fi = (theta / Math.PI) * lat;
    const i0 = Math.min(lat - 1, Math.floor(fi));
    const ti = fi - i0;
    const fj = (phi / (Math.PI * 2)) * lon;
    const j0 = Math.floor(fj) % lon;
    const j1 = (j0 + 1) % lon;
    const tj = fj - Math.floor(fj);
    let r = 0;
    let nx = 0;
    let ny = 0;
    let nz = 0;
    for (let q = 0; q < 4; q++) {
      const v = (i0 + (q >> 1)) * lon + (q & 1 ? j1 : j0);
      const wq = (q >> 1 ? ti : 1 - ti) * (q & 1 ? tj : 1 - tj);
      const px = mesh.pos[v * 3] - c[0];
      const py = mesh.pos[v * 3 + 1] - c[1];
      const pz = mesh.pos[v * 3 + 2] - c[2];
      r += wq * Math.sqrt(px * px + py * py + pz * pz);
      nx += wq * mesh.nrm[v * 3];
      ny += wq * mesh.nrm[v * 3 + 1];
      nz += wq * mesh.nrm[v * 3 + 2];
    }
    const nl = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
    return [c[0] + dx * r, c[1] + dy * r, c[2] + dz * r, nx / nl, ny / nl, nz / nl];
  };
  const fit = (p: number[]) => {
    if (rb) {
      const q = onSurface(p);
      return [q[0], q[1], q[2]];
    }
    if (radius === 0) return p;
    const l = Math.sqrt(p[0] * p[0] + p[1] * p[1] + p[2] * p[2]) || 1;
    return [(p[0] / l) * radius, (p[1] / l) * radius, (p[2] / l) * radius];
  };
  const eyes = Skia.PathBuilder.Make();
  const glints = Skia.PathBuilder.Make();
  const along = (base: number[], dir: number[], d: number) => [base[0] + dir[0] * d, base[1] + dir[1] * d, base[2] + dir[2] * d];
  const n = turnOnly(eye.normal);
  const centre = place(eye.centre);
  const seen = clamp((facing(n, centre) - 0.15) / 0.25, 0, 1);
  // Big eyes, wide lids and arches sit further apart.
  const gap = eyeStyle === 1 ? 1.2 : eyeStyle === 3 ? 1.3 : 1;
  if (seen > 0) {
    for (const side of [-1, 1]) {
      const at = fit(along(along(eye.centre, eye.right, (side * eye.spacing * gap) / 2 + glanceX), eye.up, glanceUp));
      if (radius > 0 && facing(turnOnly([at[0] / radius, at[1] / radius, at[2] / radius]), place(at)) < 0.12) continue;
      if (rb) {
        const q = onSurface(at);
        if (facing(turnOnly([q[3], q[4], q[5]]), place(at)) < 0.12) continue;
      }
      const p = project(place(at));
      const l = project(place(fit(along(at, eye.right, -eye.width / 2))));
      const r = project(place(fit(along(at, eye.right, eye.width / 2))));
      const top = project(place(fit(along(at, eye.up, eye.height / 2))));
      const bottom = project(place(fit(along(at, eye.up, -eye.height / 2))));
      const wPx = Math.max(1, Math.hypot(r[0] - l[0], r[1] - l[1]));
      const hFull = Math.max(1, Math.hypot(top[0] - bottom[0], top[1] - bottom[1]));
      const hPx = Math.max(1, hFull * open);
      // Points per unit of eye height, across and down: the foreshortening.
      const sx = wPx / eye.width;
      const sy = hFull / eye.height;
      const u = eye.height;
      if (eyeStyle === 1 || eyeStyle === 2) {
        // Round eyes, big or small, closing to a line.
        const d = (eyeStyle === 1 ? 1.15 : 0.6) * u;
        const ew = d * sx;
        const eh = Math.max(1, d * sy * Math.min(open, 1.08));
        const er = Math.min(ew, eh) / 2;
        eyes.addRRect(Skia.RRectXY(Skia.XYWHRect(p[0] - ew / 2, p[1] - eh / 2, ew, eh), er, er));
        // Big eyes always catch the light, up and to the left.
        if (eyeStyle === 1 && eh > ew * 0.6) glints.addCircle(p[0] - ew * 0.2, p[1] - eh * 0.2, Math.min(ew, eh) * 0.19);
      } else if (eyeStyle === 3) {
        // A heavy lid with the pupil hanging under it; a blink lifts the
        // pupil up into the lid.
        const barW = 1.4 * u * sx;
        const barH = 0.36 * u * sy;
        const barY = p[1] - 0.2 * u * sy;
        eyes.addRRect(Skia.RRectXY(Skia.XYWHRect(p[0] - barW / 2, barY - barH / 2, barW, barH), barH / 2, barH / 2));
        const pw = 0.6 * u * sx;
        const ph = 0.62 * u * sy * Math.min(1, open);
        if (ph > 1) {
          const py = barY + barH * 0.6;
          eyes.addOval(Skia.XYWHRect(p[0] - pw / 2, py - ph / 2, pw, ph));
        }
      } else if (eyeStyle === 4) {
        // Shut in a smile: a round dome on two oval feet, a narrow slit
        // between them rising to the dome's middle. A blink squeezes it
        // down onto its feet.
        const ky = Math.min(1.08, 0.45 + 0.55 * open);
        const a = 0.465 * u;
        const slit = 0.12 * a;
        const fr = (a - slit) / 2;
        const fy = 0.36 * a;
        const hh = (a + 0.3 * a + fy) / 2;
        const domeY = a - hh;
        const footY = domeY + 0.3 * a;
        const slitY = domeY + slit;
        // Eye units to points, the feet staying where they stand.
        const X = (x: number) => p[0] + x * sx;
        const Y = (y: number) => p[1] + (hh - (hh - y) * ky) * sy;
        const oval = (x: number, y: number, rx: number, ryy: number) =>
          Skia.XYWHRect(X(x - rx), Y(y - ryy), 2 * rx * sx, 2 * ryy * ky * sy);
        eyes.moveTo(X(-a), Y(footY));
        eyes.lineTo(X(-a), Y(domeY));
        eyes.arcToOval(oval(0, domeY, a, a), 180, 180, false);
        eyes.lineTo(X(a), Y(footY));
        eyes.arcToOval(oval(slit + fr, footY, fr, fy), 0, 180, false);
        eyes.lineTo(X(slit), Y(slitY));
        eyes.arcToOval(oval(0, slitY, slit, slit), 0, -180, false);
        eyes.lineTo(X(-slit), Y(footY));
        eyes.arcToOval(oval(-slit - fr, footY, fr, fy), 0, 180, false);
        eyes.close();
      } else {
        const rr = Math.min(wPx, hPx) / 2;
        eyes.addRRect(Skia.RRectXY(Skia.XYWHRect(p[0] - wPx / 2, p[1] - hPx / 2, wPx, hPx), rr, rr));
        // Towards the light, shrinking away as the eye closes.
        const g = Math.min(wPx, hPx) * 0.2;
        if (glint > 0 && hPx > wPx * 0.7) glints.addCircle(p[0] - wPx * 0.17, p[1] - hPx * 0.24, g);
      }
    }
  }

  // The mouth: under the eyes, a grin open from a near-straight top edge to
  // a round bottom, a tongue lying in it and one tooth hanging off the top
  // to one side. Half open at rest, nearly shut while it thinks, and while
  // it speaks opening and closing with each word, as wide as the voice.
  const mouth = Skia.PathBuilder.Make();
  const tongue = Skia.PathBuilder.Make();
  const tooth = Skia.PathBuilder.Make();
  if (mouthOn && seen > 0) {
    const ms = eye.mouth ?? { drop: eye.height * 0.8, width: eye.spacing * 0.95, height: eye.spacing * 0.5 };
    const at = fit(along(eye.centre, eye.up, -ms.drop));
    let shown = true;
    if (radius > 0 && facing(turnOnly([at[0] / radius, at[1] / radius, at[2] / radius]), place(at)) < 0.12) shown = false;
    if (rb) {
      const q = onSurface(at);
      if (facing(turnOnly([q[3], q[4], q[5]]), place(at)) < 0.12) shown = false;
    }
    if (shown) {
      const p = project(place(at));
      const l = project(place(fit(along(at, eye.right, -ms.width / 2))));
      const r = project(place(fit(along(at, eye.right, ms.width / 2))));
      const down = project(place(fit(along(at, eye.up, -ms.height))));
      const hw = Math.max(1, Math.hypot(r[0] - l[0], r[1] - l[1]) / 2);
      const full = Math.max(1, Math.hypot(down[0] - p[0], down[1] - p[1]));
      const opening = clamp(wIdle * 0.55 + wThink * 0.16 + wListen * 0.38 + wSpeak * (0.18 + 0.82 * bounce), 0, 1);
      const h = full * (0.14 + 0.86 * opening);
      // Across and down the face as it turns and tilts.
      const ax = (r[0] - l[0]) / (2 * hw);
      const ay = (r[1] - l[1]) / (2 * hw);
      const P = (x: number, y: number) => [p[0] + ax * x - ay * y, p[1] + ay * x + ax * y];
      const go = (b: ReturnType<typeof Skia.PathBuilder.Make>, pts: number[][]) => {
        b.moveTo(pts[0][0], pts[0][1]);
        for (let i = 1; i + 2 < pts.length; i += 3) b.cubicTo(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], pts[i + 2][0], pts[i + 2][1]);
        b.close();
      };
      // The top edge dips a little in the middle; the corners are round.
      const c = Math.min(hw * 0.16, h * 0.5);
      go(mouth, [
        P(-hw + c, -c * 0.2),
        P(-hw * 0.35, h * 0.1), P(hw * 0.35, h * 0.1), P(hw - c, -c * 0.2),
        P(hw - c * 0.2, -c * 0.1), P(hw, c * 0.4), P(hw * 0.97, c),
        P(hw * 0.9, h * 0.62), P(hw * 0.5, h), P(0, h),
        P(-hw * 0.5, h), P(-hw * 0.9, h * 0.62), P(-hw * 0.97, c),
        P(-hw, c * 0.4), P(-hw + c * 0.2, -c * 0.1), P(-hw + c, -c * 0.2),
      ]);
      // The tongue: a round hump from the bottom, a little to one side.
      const tw = hw * 0.62;
      const tt = h * 0.48;
      go(tongue, [
        P(-tw + hw * 0.1, h * 1.2),
        P(-tw + hw * 0.1, h - tt * 1.25), P(tw + hw * 0.1, h - tt * 1.25), P(tw + hw * 0.1, h * 1.2),
        P(tw * 0.4, h * 1.3), P(-tw * 0.4, h * 1.3), P(-tw + hw * 0.1, h * 1.2),
      ]);
      // One tooth, its length the mouth's when wide open, so it hides as it shuts.
      const tx = -hw * 0.42;
      const toothW = hw * 0.24;
      const toothH = full * 0.3;
      const tr = toothW * 0.42;
      go(tooth, [
        P(tx - toothW / 2, -full * 0.1),
        P(tx - toothW / 2, toothH * 0.4), P(tx - toothW / 2, toothH - tr * 0.2), P(tx - toothW / 2 + tr, toothH),
        P(tx, toothH + tr * 0.15), P(tx, toothH + tr * 0.15), P(tx + toothW / 2 - tr, toothH),
        P(tx + toothW / 2, toothH - tr * 0.2), P(tx + toothW / 2, toothH * 0.4), P(tx + toothW / 2, -full * 0.1),
      ]);
    }
  }

  // Skia will not make vertices out of nothing, and on a change of shape a
  // frame can be worked out before the mesh leaves the canvas.
  if (points.length === 0) {
    for (let j = 0; j < 3; j++) {
      points.push({ x: 0, y: 0 });
      normals.push({ x: 0, y: 0 });
      if (vcol) colors.push(new Float32Array([0, 0, 0, 0]));
      indices.push(j);
    }
  }
  if (backPoints.length === 0) {
    for (let j = 0; j < 3; j++) {
      backPoints.push({ x: 0, y: 0 });
      backNormals.push({ x: 0, y: 0 });
      backIndices.push(j);
    }
  }
  // A body that is not brushed sends no streaks, but the vertices need them.
  if (grain.length !== points.length) {
    grain.length = 0;
    for (let j = 0; j < points.length; j++) grain.push({ x: 0, y: 0 });
  }

  // Eyes of their own colour, or dark on a light face and light on a dark
  // one, judged from the face as the material paints it right now: a mirror
  // tipped towards the floor goes dark, and the eyes go light with it.
  let eyeNow = eyeRgb ?? [0.08, 0.08, 0.09];
  if (!eyeRgb) {
    // Judged as if it faced you: a look up into the light is no reason
    // for the eyes to change colour.
    const ly = yaw - mLook * (LOOK_TURN * side + drift);
    const lpch = pitch - mLook * LOOK_UP * up;
    const [ex, ey, ez] = eye.normal;
    const x1 = ex * Math.cos(ly) + ez * Math.sin(ly);
    const z1 = -ex * Math.sin(ly) + ez * Math.cos(ly);
    const y2 = ey * Math.cos(lpch) - z1 * Math.sin(lpch);
    const steady = mLook > 0 ? [x1 * cr - y2 * sr, x1 * sr + y2 * cr, ey * Math.sin(lpch) + z1 * Math.cos(lpch)] : n;
    const face = materialColor(faceSpec, rgb, steady, page);
    const lum = 0.2126 * face[0] + 0.7152 * face[1] + 0.0722 * face[2];
    // Dark eyes down to a mid-tone face. The band is narrow, so a face
    // that holds still is almost never in it: the eyes only pass through
    // grey for a moment, when a face tips from one side to the other.
    const k = clamp((lum - 0.395) / 0.012, 0, 1);
    const dark = k * k * (3 - 2 * k);
    eyeNow = [1 - 0.92 * dark, 1 - 0.92 * dark, 1 - 0.91 * dark];
  }

  // On the ground under it: smaller and fainter as it rises, larger as it
  // comes nearer.
  const nearScale = CAMERA / (CAMERA - near);
  const shadowW = size * 0.5 * nearScale * (1 + 1.8 * lift);
  let vertexColors = colors;
  if (WEB && colors.length > 0) {
    const joined = new Float32Array(colors.length * 4);
    for (let i = 0; i < colors.length; i++) joined.set(colors[i], i * 4);
    vertexColors = [joined];
  }
  return {
    mesh: { points, normals, indices, outline: outline.detach(), grain, colors: vertexColors },
    back: { points: backPoints, normals: backNormals, indices: backIndices },
    eyes: eyes.detach(),
    glints: glints.detach(),
    mouth: mouth.detach(),
    tongue: tongue.detach(),
    tooth: tooth.detach(),
    glintColor: new Float32Array([1, 1, 1, seen * (eyeStyle === 1 ? 1 : glint)]),
    eyeColor: new Float32Array([eyeNow[0], eyeNow[1], eyeNow[2], seen]),
    fur: furXf,
    furTone,
    ball,
    shadow: {
      x: cxPx - shadowW / 2,
      y: cyPx + size * GROUND_Y * nearScale - shadowW * 0.1,
      w: shadowW,
      h: shadowW * 0.2,
      alpha: clamp(0.24 * (1 + 2 * lift), 0.08, 0.3),
    },
  };
}

/**
 * A small 3D assistant with eyes: a star, cube, pyramid, hexagon, sphere, drop, cloud or heart in your
 * colour, drawn with Skia and moved on the UI thread. It sways and blinks
 * when idle, turns round while thinking, leans in to listen and bounces
 * when it speaks. Without a colour of yours, the body follows light and
 * dark mode.
 */
export const BotAvatar = memo(function BotAvatar({
  shape = 'cube',
  color: colorProp,
  eyeColor,
  eyes: eyesProp,
  material: materialProp,
  roundness = 0.6,
  size = 96,
  state = 'idle',
  level,
  motion = 'none',
  name,
  nameStyle,
  mouth: mouthProp,
  shadow: shadowProp,
  speed = 1,
  paused = false,
  colorScheme,
  accessibilityLabel,
  style,
}: BotAvatarProps) {
  const system = useColorScheme();
  const scheme = colorScheme ?? (system === 'light' ? 'light' : 'dark');
  const shadow = shadowProp ?? !name;
  const mouthOn = mouthProp ?? shape === 'monster';
  const material = materialProp ?? (shape === 'monster' ? 'fur' : 'glossy');
  const eyeShape = eyesProp ?? (shape === 'monster' ? 'round' : 'pill');
  // Glass needs no colour to stand out: by default it is clear.
  const color =
    colorProp ??
    ((MATERIALS[material] ?? MATERIALS.glossy).glass > 0
      ? '#FFFFFF'
      : shape === 'monster'
        ? MONSTER_COLORS
        : shape === 'flower'
          ? 'rainbow'
          : BODY[scheme]);
  const page = PAGE[scheme];
  const body = BODIES[shape] ?? BODIES.cube;
  const round = Math.min(1, Math.max(0, roundness));
  // Half the mesh below 100 points: as fine on screen, a quarter of the work.
  const detail = size < 100 ? 0.5 : 1;
  const mesh = useMemo(
    () =>
      body.kind === 'solid'
        ? roundedMesh(body, body.maxRound * round)
        : body.kind === 'star'
          ? starMesh(body, body.maxRound * round)
          : body.kind === 'radial'
            ? radialMesh(body, round, detail)
            : null,
    [body, round, detail],
  );
  const reduceMotion = useReducedMotion();
  const still = paused || reduceMotion;

  const spec = MATERIALS[material] ?? MATERIALS.glossy;
  const effect = materialEffect();
  // Brushed streaks and carbon's twill are drawn the same way, over the body.
  const brushed = spec.brush > 0 || spec.weave > 0;
  const glassy = spec.glass > 0;
  const grainFx = brushed ? grainEffect() : null;

  // The heart's eyes are dark whatever its colour, unless you choose theirs;
  // through glass the page decides, as for the other shapes.
  // One colour, or a gradient's, top to bottom. Its average stands for it
  // where one colour must: glass, the fur's sheet, the shadow.
  const colorKey = Array.isArray(color) ? color.join('|') : color;
  const rainbow = colorKey === 'rainbow';
  const stops = useMemo(() => {
    const list = rainbow ? (body.kind === 'ball' ? RAINBOW_BALL : RAINBOW) : colorKey.split('|').filter(Boolean);
    return (list.length > 0 ? list : [BODY.dark]).map(rgbOf);
  }, [colorKey, rainbow, body]);
  const gradient = stops.length > 1;
  // On the flower the rainbow goes round, a petal to each colour.
  const petalled = rainbow && body.kind === 'radial' && body.shape === 'flower';
  const parts = mesh?.parts ?? null;
  // How high on the body each point is, 0 at its top to 1 at its foot,
  // for the gradient: from the body as made, so it turns with it.
  const span = useMemo(() => {
    if (body.kind === 'ball') return { top: -body.radius, bottom: body.radius };
    let top = Infinity;
    let bottom = -Infinity;
    if (mesh) {
      for (let i = 1; i < mesh.pos.length; i += 3) {
        // The horns are not the body's colour: the gradient spans the rest.
        if (mesh.parts && mesh.parts[(i - 1) / 3] >= 0) continue;
        top = Math.min(top, mesh.pos[i]);
        bottom = Math.max(bottom, mesh.pos[i]);
      }
    }
    return top < bottom ? { top, bottom } : { top: -0.3, bottom: 0.3 };
  }, [body, mesh]);
  // The colour painted at a point of the body as made: down a gradient, or
  // round the flower's petals and its middle; a horn's own, root to tip.
  const paint = useMemo(() => {
    const petals = RAINBOW.map(rgbOf);
    const middle = rgbOf(RAINBOW_MIDDLE);
    const horn = [rgbOf(HORN.root), rgbOf(HORN.tip)];
    const mix = (a: number[], b: number[], k: number): RGB => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
    const smooth = (from: number, to: number, x: number) => {
      const k = Math.min(1, Math.max(0, (x - from) / (to - from)));
      return k * k * (3 - 2 * k);
    };
    return (x: number, y: number, part: number): RGB => {
      if (part >= 0) return mix(horn[0], horn[1], part);
      if (petalled) {
        // Petal i is at the top turned i sixths of the way round, clockwise.
        const f = ((Math.atan2(y, x) + Math.PI / 2) / (Math.PI / 3) + 6) % 6;
        const i = Math.floor(f);
        const c = mix(petals[i % 6], petals[(i + 1) % 6], smooth(0.4, 0.6, f - i));
        return mix(middle, c, smooth(0.11, 0.135, Math.hypot(x, y)));
      }
      if (gradient) return gradientAt(stops, (y - span.top) / (span.bottom - span.top));
      return stops[0];
    };
  }, [petalled, gradient, stops, span]);
  const painted = gradient || petalled || parts !== null;
  const colors = useMemo(() => {
    const rgb: RGB = gradient
      ? [0, 1, 2].map((i) => stops.reduce((sum, c) => sum + c[i], 0) / stops.length) as RGB
      : stops[0];
    return {
      rgb,
      // The colour under the eyes, which they stand out from.
      face: gradient ? paint(body.eye.centre[0], body.eye.centre[1], -1) : rgb,
      eye: eyeColor
        ? rgbOf(eyeColor)
        : shape === 'heart' && !glassy
          ? HEART_EYES
          : shape === 'monster' && colorProp === undefined && !glassy
            ? MONSTER_EYES
            : null,
    };
  }, [stops, gradient, paint, body, eyeColor, shape, glassy, colorProp]);
  // Colours painted on a mesh: each vertex's.
  const vcol = useMemo(() => {
    if (!painted || !mesh || glassy) return null;
    const out: Float32Array[] = [];
    for (let i = 0; i < mesh.pos.length; i += 3) {
      const c = paint(mesh.pos[i], mesh.pos[i + 1], parts ? parts[i / 3] : -1);
      out.push(new Float32Array([c[0], c[1], c[2], 1]));
    }
    return out;
  }, [painted, mesh, glassy, paint, parts]);
  const gradientUse = useMemo<GradientUse | null>(
    () => (body.kind === 'ball' ? (gradient ? { stops, ramp: true, split: false } : null) : vcol ? { stops, ramp: false, split: true } : null),
    [gradient, stops, body, vcol],
  );
  const uniforms = useMemo(() => materialUniforms(spec, colors.rgb, page, false, gradientUse), [spec, colors.rgb, page, gradientUse]);
  const farUniforms = useMemo(() => materialUniforms(spec, colors.rgb, page, true), [spec, colors.rgb, page]);

  // Fur: locks of hair grown once per body, and the sheet of locks drawn
  // once in its colour, a little larger than they are ever shown on this
  // screen. Under fur the eyes are judged against the hair, not the
  // undercoat.
  const hairy = spec.hair > 0;
  const lockCount = size < 40 ? LOCKS_TINY : size < 90 ? LOCKS_SMALL : LOCKS;
  const fur = useMemo(() => (hairy ? furRoots(body, mesh, lockCount) : null), [hairy, body, mesh, lockCount]);
  const longest = Math.round(FUR_LONGEST * size * PixelRatio.get());
  // With a gradient the sheet is drawn white, and each lock takes the
  // colour at its root.
  const tinted = gradient || petalled;
  const sheet = useMemo(() => (hairy ? lockSheet(tinted ? [1, 1, 1] : colors.rgb, longest) : null), [hairy, tinted, colors.rgb, longest]);
  const lockRgb = useMemo(() => {
    if (!fur || !tinted) return null;
    const out = new Float32Array(fur.count * 3);
    for (let i = 0; i < fur.count; i++) out.set(paint(fur.pos[i * 3], fur.pos[i * 3 + 1], -1), i * 3);
    return out;
  }, [fur, tinted, paint]);
  const lock = useMemo(() => (sheet ? { w: sheet.w, h: sheet.h } : null), [sheet]);
  const sprites = useMemo(
    () => (fur && sheet ? Array.from({ length: fur.count }, (_, i) => sheet.cells[Math.floor(fur.rnd[i * 3 + 1] * LOCK_KINDS) % LOCK_KINDS]) : []),
    [fur, sheet],
  );
  const faceSpec = hairy ? MATERIALS.matte : spec;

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

  // And each motion's, the same way.
  const mFloat = useSharedValue(motion === 'float' ? 1 : 0);
  const mHop = useSharedValue(motion === 'hop' ? 1 : 0);
  const mNear = useSharedValue(motion === 'approach' ? 1 : 0);
  const mWobble = useSharedValue(motion === 'wobble' ? 1 : 0);
  const mLook = useSharedValue(motion === 'look' ? 1 : 0);
  useEffect(() => {
    const ease = { duration: 420 };
    mFloat.value = withTiming(motion === 'float' ? 1 : 0, ease);
    mHop.value = withTiming(motion === 'hop' ? 1 : 0, ease);
    mNear.value = withTiming(motion === 'approach' ? 1 : 0, ease);
    mWobble.value = withTiming(motion === 'wobble' ? 1 : 0, ease);
    mLook.value = withTiming(motion === 'look' ? 1 : 0, ease);
  }, [motion, mFloat, mHop, mNear, mWobble, mLook]);

  // -1 means "no level given": the frame makes up a rhythm.
  const ownLevel = useSharedValue(typeof level === 'number' ? level : -1);
  useEffect(() => {
    if (typeof level === 'number') ownLevel.value = withTiming(Math.min(1, Math.max(0, level)), { duration: 120 });
    else if (level === undefined) ownLevel.value = -1;
  }, [level, ownLevel]);
  const levelValue = isSharedValue<number>(level) ? level : ownLevel;

  const eyeStyleIndex = Math.max(0, EYE_STYLES.indexOf(eyeShape));

  // What a frame of this avatar costs on this phone, in ms: timed once on
  // the JS thread, which runs the same engine as the UI thread, so that the
  // avatars on screen can share the vsync (SHARE).
  const cost = useMemo(() => {
    const frameAt = (t: number) =>
      drawFrame(body, mesh, size, colors.eye, colors.face, faceSpec, fur, lock, t, [1, 0, 0, 0], [0, 0, 0, 0, 0], -1, spec.glint, brushed, eyeStyleIndex, page, glassy, vcol, mouthOn);
    frameAt(0.5);
    let best = Infinity;
    for (let i = 1; i <= 2; i++) {
      const t0 = performance.now();
      frameAt(0.5 + i / 60);
      best = Math.min(best, performance.now() - t0);
    }
    return best;
  }, [body, mesh, size, colors, faceSpec, fur, lock, spec.glint, brushed, eyeStyleIndex, page, glassy, vcol, mouthOn]);

  const time = useSharedValue(0);
  // A frame is worked out on the UI thread, which on iOS is the main thread:
  // at most one every 10 ms, so 60 a second on a 120 Hz screen, where the
  // other half would cost as much and show nothing more. And only in this
  // avatar's turn: see SHARE.
  const waited = useSharedValue(0);
  const shared = sharedTurns();
  const clock = useFrameCallback((info) => {
    const vsync = info.timeSincePreviousFrame ?? 16;
    waited.value += Math.min(0.05, vsync / 1000);
    if (waited.value < SHORTEST_WAIT) return;
    const budget = SHARE * Math.min(16.7, Math.max(8.3, vsync));
    // The first avatar due in a vsync opens its count, and how the last one
    // went sets everyone's pace.
    if (shared.at.value !== info.timestamp) {
      if (shared.waiting.value) shared.pace.value = Math.min(LONGEST_WAIT, shared.pace.value * 1.08);
      else if (shared.spent.value < budget * 0.6) shared.pace.value = Math.max(SHORTEST_WAIT, shared.pace.value * 0.97);
      shared.at.value = info.timestamp;
      shared.spent.value = 0;
      shared.waiting.value = 0;
    }
    if (waited.value < shared.pace.value) return;
    if (shared.spent.value > 0 && shared.spent.value + cost > budget && waited.value < LONGEST_WAIT) {
      shared.waiting.value = 1;
      return;
    }
    shared.spent.value += cost;
    time.value += waited.value * speed;
    waited.value = 0;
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
      colors.face,
      faceSpec,
      fur,
      lock,
      time.value,
      [wIdle.value, wThink.value, wListen.value, wSpeak.value],
      [mFloat.value, mHop.value, mNear.value, mWobble.value, mLook.value],
      levelValue.value,
      spec.glint,
      brushed,
      eyeStyleIndex,
      page,
      glassy,
      vcol,
      mouthOn,
    ),
  );

  const meshPoints = useDerivedValue(() => frame.value.mesh.points);
  const meshNormals = useDerivedValue(() => frame.value.mesh.normals);
  const meshIndices = useDerivedValue(() => frame.value.mesh.indices);
  const meshGrain = useDerivedValue(() => frame.value.mesh.grain);
  // None at all rather than too few, if a frame from before a gradient is
  // drawn: Skia reads one colour per vertex.
  const meshColors = useDerivedValue(() => (frame.value.mesh.colors.length > 0 ? frame.value.mesh.colors : undefined));
  const backPoints = useDerivedValue(() => frame.value.back.points);
  const backNormals = useDerivedValue(() => frame.value.back.normals);
  const backIndices = useDerivedValue(() => frame.value.back.indices);
  const outline = useDerivedValue(() => frame.value.mesh.outline);
  const eyes = useDerivedValue(() => frame.value.eyes);
  const eyeFill = useDerivedValue(() => frame.value.eyeColor);
  const glints = useDerivedValue(() => frame.value.glints);
  const mouthPath = useDerivedValue(() => frame.value.mouth);
  const tonguePath = useDerivedValue(() => frame.value.tongue);
  const toothPath = useDerivedValue(() => frame.value.tooth);
  // Inside the mouth: a deep red-brown with a little of the body in it, a
  // pink tongue, a white tooth.
  const mouthColors = useMemo(() => {
    const f = colors.face;
    const mix = (a: number[], b: number[], k: number) => a.map((v, i) => v * (1 - k) + b[i] * k);
    return {
      inside: css(mix([0.2, 0.04, 0.09], [f[0] * 0.35, f[1] * 0.35, f[2] * 0.35], 0.35) as RGB),
      tongue: css(mix([0.95, 0.47, 0.6], [f[0], f[1], f[2]], 0.12) as RGB),
      tooth: '#FFFDF8',
    };
  }, [colors.face]);
  const glintFill = useDerivedValue(() => frame.value.glintColor);
  // The shader's coordinates, -100 to 100, laid over the ball.
  const ballTransform = useDerivedValue(() => [
    { translateX: frame.value.ball.x },
    { translateY: frame.value.ball.y },
    { scaleX: Math.max(0.0001, frame.value.ball.rx) / 100 },
    { scaleY: Math.max(0.0001, frame.value.ball.ry) / 100 },
  ]);
  const ballX = useDerivedValue(() => frame.value.ball.x - frame.value.ball.rx);
  const ballY = useDerivedValue(() => frame.value.ball.y - frame.value.ball.ry);
  const ballW = useDerivedValue(() => frame.value.ball.rx * 2);
  const ballH = useDerivedValue(() => frame.value.ball.ry * 2);
  const shadowX = useDerivedValue(() => frame.value.shadow.x);
  const shadowY = useDerivedValue(() => frame.value.shadow.y);
  const shadowW = useDerivedValue(() => frame.value.shadow.w);
  const shadowH = useDerivedValue(() => frame.value.shadow.h);
  // Glass lets most of the light through: its shadow is fainter and takes
  // its colour, with the light it gathered falling bright in the middle.
  const rgb = colors.rgb;
  const shadowFill = useDerivedValue(() =>
    glassy
      ? new Float32Array([rgb[0] * 0.3, rgb[1] * 0.3, rgb[2] * 0.3, frame.value.shadow.alpha * 0.55])
      : new Float32Array([0, 0, 0, frame.value.shadow.alpha]),
  );
  const causticX = useDerivedValue(() => frame.value.shadow.x + frame.value.shadow.w * 0.32);
  const causticY = useDerivedValue(() => frame.value.shadow.y + frame.value.shadow.h * 0.2);
  const causticW = useDerivedValue(() => frame.value.shadow.w * 0.36);
  const causticH = useDerivedValue(() => frame.value.shadow.h * 0.6);
  const causticFill = useDerivedValue(
    () => new Float32Array([0.35 + 0.65 * rgb[0], 0.35 + 0.65 * rgb[1], 0.35 + 0.65 * rgb[2], frame.value.shadow.alpha * 1.8]),
  );
  // The locks, refilled in place every frame. A change of material can
  // reach a frame before the buffers change size: what is missing folds away.
  const furCount = fur && sheet ? fur.count : 0;
  const lockXf = useRSXformBuffer(furCount, (val, i) => {
    'worklet';
    const f = frame.value.fur;
    const j = i * 4;
    if (j + 3 < f.length) val.set(f[j], f[j + 1], f[j + 2], f[j + 3]);
    else val.set(0, 0, 0, 0);
  });
  const lockTone = useColorBuffer(furCount, (val, i) => {
    'worklet';
    const f = frame.value.furTone;
    const j = i * 2;
    const k = j + 1 < f.length ? f[j] : 0;
    const c = lockRgb && i * 3 + 2 < lockRgb.length ? i * 3 : -1;
    val[0] = c >= 0 && lockRgb ? k * lockRgb[c] : k;
    val[1] = c >= 0 && lockRgb ? k * lockRgb[c + 1] : k;
    val[2] = c >= 0 && lockRgb ? k * lockRgb[c + 2] : k;
    val[3] = j + 1 < f.length ? f[j + 1] : 0;
  });

  const isBall = body.kind === 'ball';
  const grainUniforms = useMemo(
    () => ({
      scale: size,
      ball: isBall ? 1 : 0,
      radius: body.kind === 'ball' ? body.radius : 0,
      amount: spec.weave > 0 ? 0.3 : 0.075 * spec.brush,
      weave: spec.weave,
    }),
    [size, isBall, body, spec.brush, spec.weave],
  );
  const label = accessibilityLabel ?? `${name || 'Assistant'}, ${STATES.includes(state) ? state : 'idle'}`;

  // The name pill: as wide as the body, or the name and its margins.
  const [nameWidth, setNameWidth] = useState(0);
  const font = name ? (StyleSheet.flatten(nameStyle)?.fontSize ?? nameFont(size)) : 0;
  const pill = name ? pillMetrics(size, font) : null;
  const pillWidth = pill ? Math.max(pill.min, (nameWidth || name!.length * font * 0.6) + pill.pad * 2) : 0;
  const boxWidth = Math.max(size, pillWidth);

  return (
    <View
      style={pill ? [{ width: boxWidth, height: pill.top + pill.height, alignItems: 'center' }, style] : style}
      accessible
      accessibilityRole="image"
      accessibilityLabel={label}
    >
      {pill ? (
        <NamePill
          name={name!}
          size={size}
          width={boxWidth}
          scheme={scheme}
          glow={colors.rgb}
          nameStyle={nameStyle}
          onMeasure={setNameWidth}
          pillWidth={pillWidth}
        />
      ) : null}
      {/* One flat object: Skia's web Canvas cannot take a style array. */}
      <Canvas style={{ width: size, height: size }} pointerEvents="none">
        {shadow ? (
          <Oval x={shadowX} y={shadowY} width={shadowW} height={shadowH} color={shadowFill}>
            <BlurMask blur={size * 0.03} style="normal" />
          </Oval>
        ) : null}
        {shadow && glassy ? (
          <Oval x={causticX} y={causticY} width={causticW} height={causticH} color={causticFill}>
            <BlurMask blur={size * 0.025} style="normal" />
          </Oval>
        ) : null}
        {isBall ? (
          <>
            <Oval x={ballX} y={ballY} width={ballW} height={ballH} color={css(colors.rgb)}>
              {effect ? <Shader source={effect} uniforms={uniforms} transform={ballTransform} /> : null}
            </Oval>
            {grainFx ? (
              <Oval x={ballX} y={ballY} width={ballW} height={ballH}>
                <Shader source={grainFx} uniforms={grainUniforms} transform={ballTransform} />
              </Oval>
            ) : null}
          </>
        ) : (
          <Group clip={outline}>
            {glassy ? (
              // See-through: the far side first, its faces lit where they
              // turn away, then the near side over it, mostly clear. Where
              // the star's points or the cloud's puffs cover each other,
              // the one behind shows through the one in front, as it would.
              <>
                <Vertices vertices={backPoints} textures={backNormals} indices={backIndices}>
                  {effect ? <Shader source={effect} uniforms={farUniforms} /> : null}
                </Vertices>
                <Vertices vertices={meshPoints} textures={meshNormals} indices={meshIndices}>
                  {effect ? <Shader source={effect} uniforms={uniforms} /> : null}
                </Vertices>
              </>
            ) : vcol ? (
              // A gradient: the vertex colours under what the light does,
              // the sum done by Skia (see the shader's split).
              <Vertices
                vertices={meshPoints}
                textures={meshNormals}
                colors={meshColors as unknown as SharedValue<string[]>}
                blendMode="srcOver"
                indices={meshIndices}
                color={css(colors.rgb)}
              >
                {effect ? <Shader source={effect} uniforms={uniforms} /> : null}
              </Vertices>
            ) : (
              <Vertices vertices={meshPoints} textures={meshNormals} indices={meshIndices} color={css(colors.rgb)}>
                {effect ? <Shader source={effect} uniforms={uniforms} /> : null}
              </Vertices>
            )}
            {grainFx ? (
              <Vertices vertices={meshPoints} textures={meshGrain} indices={meshIndices}>
                <Shader source={grainFx} uniforms={grainUniforms} />
              </Vertices>
            ) : null}
          </Group>
        )}
        {sheet && furCount > 0 ? (
          <Atlas
            image={sheet.image}
            sprites={sprites}
            transforms={lockXf}
            colors={lockTone}
            colorBlendMode="modulate"
            sampling={{ filter: FilterMode.Linear, mipmap: MipmapMode.Linear }}
          />
        ) : null}
        {/* On a flat face the eyes end where the body does, as it turns. */}
        <Group clip={body.kind === 'ball' ? undefined : outline}>
          {mouthOn ? (
            <>
              <Path path={mouthPath} color={mouthColors.inside} />
              <Group clip={mouthPath}>
                <Path path={tonguePath} color={mouthColors.tongue} />
                <Path path={toothPath} color={mouthColors.tooth} />
              </Group>
            </>
          ) : null}
          <Path path={eyes} color={eyeFill} />
          <Path path={glints} color={glintFill} />
        </Group>
      </Canvas>
    </View>
  );
});
