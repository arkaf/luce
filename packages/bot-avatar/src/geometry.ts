// The bodies, in units of the avatar's size (1 = the whole canvas),
// centred on the origin: x right, y down, z towards the viewer. Each face is
// a polygon of vertex indices with its outward normal worked out once here;
// the eyes sit on one face, described by its centre and its own right and up.
// The solids are drawn rounded: roundedMesh() turns one into a mesh whose
// edges are rolled and whose corners are balls of the radius asked for. The
// star is not convex, so it is built as a mesh of its own (starMesh()). The
// drop and the cloud are smooth all over: radialMesh() finds their surface
// along rays from their middle.

export type Vec3 = [number, number, number];

export type Face = { verts: number[]; normal: Vec3; centre: Vec3 };

export type EyePlacement = {
  centre: Vec3;
  right: Vec3;
  up: Vec3;
  normal: Vec3;
  /** Distance between the two eyes' centres. */
  spacing: number;
  width: number;
  height: number;
  /**
   * The mouth, when there is one: how far under the eyes' centre its top
   * edge is, how wide it is and how far it opens. Left out, it follows
   * the eyes.
   */
  mouth?: { drop: number; width: number; height: number };
};

export type Solid = {
  kind: 'solid';
  verts: Vec3[];
  faces: Face[];
  eye: EyePlacement;
  /** The radius at roundness 1: as round as the solid gets and still reads as itself. */
  maxRound: number;
};

/** A ball: drawn by the material's shader as it is, with the eyes on its surface. */
export type Ball = { kind: 'ball'; radius: number; eye: EyePlacement };

/**
 * A five-pointed star with some depth, one point up: flat front and back and
 * a rolled rim. Not convex, so its mesh is drawn back to front.
 */
export type Star = {
  kind: 'star';
  /** How far the points reach from the middle, and the valleys between them. */
  outer: number;
  inner: number;
  depth: number;
  /** The middle of the star, a little above the canvas's. */
  centreY: number;
  eye: EyePlacement;
  maxRound: number;
};

/**
 * A smooth body that every ray from its middle leaves once: the drop, the
 * cloud and the heart. Its mesh is a grid round that middle, rows from one pole to the
 * other along `axis` and columns round it (vertex i * lon + j, each pole a
 * row of one point repeated), so a point anywhere on it can be found again
 * from its direction alone: that is how the eyes are laid on it, as on the
 * ball.
 */
export type Radial = {
  kind: 'radial';
  shape: 'drop' | 'cloud' | 'heart' | 'ghost' | 'flame' | 'flower' | 'bear' | 'bunny' | 'monster';
  centre: Vec3;
  /** Where the poles are: top and bottom (y), or front and back (z). */
  axis: 'y' | 'z';
  /** Rows between the poles, and columns round. */
  lat: number;
  lon: number;
  /** Not convex: drawn back to front, like the star. */
  concave: boolean;
  eye: EyePlacement;
  /**
   * A horn on the right, and its mirror on the left: a tube along a curve
   * from its root, inside the body, past a bend to its tip, tapering from
   * rootR to a point. Its own triangles, after the grid's.
   */
  horn?: { root: Vec3; bend: Vec3; tip: Vec3; rootR: number };
};

export type Body = Solid | Ball | Star | Radial;

const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const add = (a: Vec3, b: Vec3, k = 1): Vec3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const unit = (a: Vec3): Vec3 => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
const mean = (ps: Vec3[]): Vec3 => {
  const s = ps.reduce<Vec3>((acc, p) => [acc[0] + p[0], acc[1] + p[1], acc[2] + p[2]], [0, 0, 0]);
  return [s[0] / ps.length, s[1] / ps.length, s[2] / ps.length];
};

/** Faces with outward normals, whatever order their vertices were listed in. */
function solid(
  verts: Vec3[],
  faces: number[][],
  eye: Omit<EyePlacement, 'normal' | 'up'> & { up?: Vec3 },
  eyeFace: number,
  maxRound: number,
): Solid {
  const inside = mean(verts);
  const built = faces.map((f) => {
    const centre = mean(f.map((i) => verts[i]));
    let normal = unit(cross(sub(verts[f[1]], verts[f[0]]), sub(verts[f[2]], verts[f[0]])));
    if (dot(normal, sub(centre, inside)) < 0) normal = [-normal[0], -normal[1], -normal[2]];
    return { verts: f, normal, centre };
  });
  const normal = built[eyeFace].normal;
  // Up along the face, pointing to the top of the screen.
  let up = eye.up ?? unit(cross(normal, eye.right));
  if (up[1] > 0) up = [-up[0], -up[1], -up[2]];
  return { kind: 'solid', verts, faces: built, eye: { ...eye, up, normal }, maxRound };
}

function cube(): Solid {
  const a = 0.23;
  const v: Vec3[] = [
    [-a, -a, a], [a, -a, a], [a, a, a], [-a, a, a],
    [-a, -a, -a], [a, -a, -a], [a, a, -a], [-a, a, -a],
  ];
  const faces = [[0, 1, 2, 3], [5, 4, 7, 6], [4, 0, 3, 7], [1, 5, 6, 2], [4, 5, 1, 0], [3, 2, 6, 7]];
  return solid(
    v,
    faces,
    { centre: [0, 0.015, a], right: [1, 0, 0], spacing: 0.19, width: 0.072, height: 0.13, mouth: { drop: 0.088, width: 0.15, height: 0.09 } },
    0,
    0.15,
  );
}

function star(): Star {
  const depth = 0.2;
  const centreY = 0.008;
  return {
    kind: 'star',
    outer: 0.33,
    inner: 0.183,
    depth,
    centreY,
    // Low on the body, between the two lower points, where it is widest.
    eye: { centre: [0, centreY + 0.025, depth / 2], right: [1, 0, 0], up: [0, -1, 0], normal: [0, 0, 1], spacing: 0.13, width: 0.052, height: 0.095 },
    maxRound: 0.07,
  };
}

/** A square pyramid, one face to the front. */
function pyramid(): Solid {
  const b = 0.27;
  const base = 0.2;
  const apex: Vec3 = [0, -0.33, 0];
  const v: Vec3[] = [apex, [-b, base, b], [b, base, b], [b, base, -b], [-b, base, -b]];
  const faces = [[0, 1, 2], [0, 2, 3], [0, 3, 4], [0, 4, 1], [1, 2, 3, 4]];
  // The eyes go a little below the front face's centroid, where it is wider.
  const up = unit(sub(apex, [0, base, b]));
  const centroid = mean([v[0], v[1], v[2]]);
  const centre: Vec3 = [0, centroid[1] - up[1] * 0.035, centroid[2] - up[2] * 0.035];
  return solid(v, faces, { centre, right: [1, 0, 0], up, spacing: 0.16, width: 0.06, height: 0.11 }, 0, 0.1);
}

/**
 * A hexagonal tile, a point up and a point down, as thick as a cube is
 * deep at the front: rounded, its six corners go soft like a nut's.
 */
function hexagon(): Solid {
  const radius = 0.28;
  const depth = 0.18;
  const ring = (z: number): Vec3[] =>
    Array.from({ length: 6 }, (_, k) => {
      const a = -Math.PI / 2 + (Math.PI / 3) * k;
      return [radius * Math.cos(a), radius * Math.sin(a), z];
    });
  const v = [...ring(depth), ...ring(-depth)];
  const faces = [
    [0, 1, 2, 3, 4, 5],
    [11, 10, 9, 8, 7, 6],
    ...Array.from({ length: 6 }, (_, k) => [k, (k + 1) % 6, 6 + ((k + 1) % 6), 6 + k]),
  ];
  return solid(v, faces, { centre: [0, 0.02, depth], right: [1, 0, 0], spacing: 0.19, width: 0.07, height: 0.125 }, 0, 0.14);
}

/** A ball. The eyes are laid out on the plane touching its front and moved onto it. */
function sphere(): Ball {
  const radius = 0.25;
  return {
    kind: 'ball',
    radius,
    // A little above the middle: seen from above, as at rest, that is the
    // middle of what you see, and above the floor a mirror ball shows.
    eye: { centre: [0, -0.05, radius], right: [1, 0, 0], up: [0, -1, 0], normal: [0, 0, 1], spacing: 0.15, width: 0.062, height: 0.112 },
  };
}

/** The direction of row i's angle theta and column j's phi, for a body's axis. */
function direction(axis: 'y' | 'z', theta: number, phi: number): Vec3 {
  const s = Math.sin(theta);
  return axis === 'y' ? [s * Math.cos(phi), -Math.cos(theta), s * Math.sin(phi)] : [s * Math.cos(phi), s * Math.sin(phi), Math.cos(theta)];
}

/** Inside or not, and the outward normal at a point of the surface. */
type Field = { inside: (p: Vec3) => boolean; normal: (p: Vec3) => Vec3 };

/**
 * A drop, its point up: turned round the vertical from the classic drop's
 * outline, x = sin t sin^p(t/2), its round foot at the bottom. p sets the
 * tip: a point at 1, blunter below it, as round as the rest at 0.
 */
function dropField(round: number): Field {
  const top = -0.36;
  const bottom = 0.25;
  const widest = 0.235;
  const p = 1 - 0.45 * round;
  // The outline sampled along t, then again at even steps of height, for a
  // lookup by height alone.
  const N = 1024;
  const ys: number[] = [];
  const rs: number[] = [];
  let most = 0;
  for (let k = 0; k <= N; k++) {
    const t = (Math.PI * k) / N;
    ys.push(top + ((bottom - top) * (1 - Math.cos(t))) / 2);
    const r = Math.sin(t) * Math.sin(t / 2) ** p;
    rs.push(r);
    most = Math.max(most, r);
  }
  const even: number[] = [];
  let k = 0;
  for (let i = 0; i <= N; i++) {
    const y = top + ((bottom - top) * i) / N;
    while (k < N - 1 && ys[k + 1] < y) k++;
    const f = Math.min(1, Math.max(0, (y - ys[k]) / (ys[k + 1] - ys[k] || 1)));
    even.push(((rs[k] + (rs[k + 1] - rs[k]) * f) / most) * widest);
  }
  const radiusAt = (y: number) => {
    if (y <= top || y >= bottom) return 0;
    const f = ((y - top) / (bottom - top)) * N;
    const i = Math.min(N - 1, Math.floor(f));
    return even[i] + (even[i + 1] - even[i]) * (f - i);
  };
  return {
    inside: ([x, y, z]) => Math.sqrt(x * x + z * z) < radiusAt(y),
    // The gradient of (distance from the axis) - (radius at that height).
    normal: ([x, y, z]) => {
      const rho = Math.sqrt(x * x + z * z);
      if (rho < 1e-6) return [0, y < (top + bottom) / 2 ? -1 : 1, 0];
      const e = 1e-4;
      const slope = (radiusAt(y + e) - radiusAt(y - e)) / (2 * e);
      return unit([x / rho, -slope, z / rho]);
    },
  };
}

/** A smooth minimum of two distances: blended over k, so where two parts meet the fold goes soft. */
function smoothMin(k: number) {
  return (a: number, b: number) => {
    const h = Math.max(k - Math.abs(a - b), 0) / k;
    return Math.min(a, b) - (h * h * k) / 4;
  };
}

/** Inside, and the normal from the gradient, for a body given by its distance. */
function fromDistance(f: (p: Vec3) => number): Field {
  const e = 1e-4;
  return {
    inside: (p) => f(p) < 0,
    normal: ([x, y, z]) =>
      unit([
        f([x + e, y, z]) - f([x - e, y, z]),
        f([x, y + e, z]) - f([x, y - e, z]),
        f([x, y, z + e]) - f([x, y, z - e]),
      ]),
  };
}

/**
 * A cloud: six puffs round the middle, two big ones on top, run together
 * smoothly (its blend wider as it rounds, so the folds between them go
 * soft). The puffs were fitted to a flat cloud's outline, so seen from the
 * front it is that outline, and a little thinner front to back than
 * across, like a cushion.
 */
const CLOUD_PUFFS: [number, number, number][] = [
  [-0.0659, -0.0848, 0.1608],
  [0.0891, -0.0681, 0.1572],
  [0.1614, 0.0547, 0.1402],
  [-0.1677, 0.0535, 0.1317],
  [-0.1453, 0.0808, 0.1386],
  [0.0117, 0.1006, 0.1471],
];
const CLOUD_DEPTH = 0.85;
function cloudField(round: number): Field {
  const smin = smoothMin(0.015 + 0.045 * round);
  return fromDistance(([x, y, z]) => {
    const zz = z / CLOUD_DEPTH;
    let d = Infinity;
    for (const [cx, cy, r] of CLOUD_PUFFS) {
      const px = x - cx;
      const py = y - cy;
      const di = Math.sqrt(px * px + py * py + zz * zz) - r;
      d = d === Infinity ? di : smin(d, di);
    }
    return d;
  });
}

/**
 * The distance to a cone with round ends: a ball of r1 at a, one of r2 at
 * b, and the cone that just touches both (after Inigo Quilez's).
 */
function roundCone(p: Vec3, a: Vec3, b: Vec3, r1: number, r2: number) {
  const ba = sub(b, a);
  const l2 = dot(ba, ba);
  const rr = r1 - r2;
  const a2 = l2 - rr * rr;
  const il2 = 1 / l2;
  const pa = sub(p, a);
  const y = dot(pa, ba);
  const z = y - l2;
  const q = sub([pa[0] * l2, pa[1] * l2, pa[2] * l2], [ba[0] * y, ba[1] * y, ba[2] * y]);
  const x2 = dot(q, q);
  const y2 = y * y * l2;
  const z2 = z * z * l2;
  const k = Math.sign(rr) * rr * rr * x2;
  if (Math.sign(z) * a2 * z2 > k) return Math.sqrt(x2 + z2) * il2 - r2;
  if (Math.sign(y) * a2 * y2 < k) return Math.sqrt(x2 + y2) * il2 - r1;
  return (Math.sqrt(x2 * a2 * il2) + y * rr) * il2 - r1;
}

/**
 * A plump heart: two round cones from its lobes down to one round tip,
 * the notch between the lobes shallow (fitted, like the cloud, to a flat
 * heart's outline). Thinner front to back; its blend, and so the notch,
 * softer as it rounds.
 */
const HEART = { lobeX: 0.0998, lobeY: -0.0533, lobeR: 0.1812, tipY: 0.1321, tipR: 0.1028, depth: 0.72 };
function heartField(round: number): Field {
  const smin = smoothMin(0.005 + 0.04 * round);
  const { lobeX, lobeY, lobeR, tipY, tipR, depth } = HEART;
  const tip: Vec3 = [0, tipY, 0];
  return fromDistance(([x, y, z]) => {
    const p: Vec3 = [x, y, z / depth];
    return smin(roundCone(p, [-lobeX, lobeY, 0], tip, lobeR, tipR), roundCone(p, [lobeX, lobeY, 0], tip, lobeR, tipR));
  });
}

/** The distance to a ball, its depth front to back scaled by d. */
const ballAt = (p: Vec3, c: Vec3, r: number, d = 1) => Math.hypot(p[0] - c[0], p[1] - c[1], (p[2] - c[2]) / d) - r;

/**
 * A ghost: a dome over straight sides, cut level near the foot, and a hem
 * of six round scallops in a ring under it, three of them seen from the
 * front, a little wider than the body so it flares. A cushion's depth.
 */
const GHOST = { r: 0.212, top: -0.07, cut: 0.09, ring: 0.135, hemY: 0.1, hemR: 0.09, depth: 0.86 };
function ghostField(round: number): Field {
  const k = 0.02 + 0.04 * round;
  const smin = smoothMin(k);
  const { r, top, cut, ring, hemY, hemR, depth } = GHOST;
  const scallops: Vec3[] = [0, 1, 2, 3, 4, 5].map((i) => {
    const a = Math.PI / 6 + (i * Math.PI) / 3;
    return [ring * Math.cos(a), hemY, ring * Math.sin(a) * depth];
  });
  return fromDistance((p) => {
    const q: Vec3 = [p[0], p[1], p[2] / depth];
    // A capsule from the dome's middle down past the cut, then cut there,
    // the cut's edge rolled.
    const y = Math.min(Math.max(q[1], top), cut + r);
    const side = Math.hypot(q[0], q[1] - y, q[2]) - r;
    let d = -smin(-side, -(q[1] - cut));
    for (const c of scallops) d = smin(d, ballAt(p, c, hemR, depth));
    return d;
  });
}

/**
 * A flame: a round belly, rising through a narrower middle into a tip
 * that leans to the right, and a small flick of fire off its left side.
 */
const FLAME = { depth: 0.8 };
function flameField(round: number): Field {
  const smin = smoothMin(0.025 + 0.05 * round);
  const tipR = 0.012 + 0.02 * round;
  return fromDistance(([x, y, z]) => {
    const p: Vec3 = [x, y, z / FLAME.depth];
    const belly = roundCone(p, [0, 0.055, 0], [0.03, -0.11, 0], 0.195, 0.115);
    const tip = roundCone(p, [0.03, -0.11, 0], [0.105, -0.3, 0], 0.115, tipR);
    const flick = roundCone(p, [-0.1, 0.0, 0], [-0.168, -0.112, 0], 0.085, tipR * 1.6);
    return smin(smin(belly, tip), flick);
  });
}

/**
 * A flower: six round petals round a middle, one at the top; the middle
 * domed out in front of them, so it is a cushion from the side too.
 */
const FLOWER = { ring: 0.15, petal: 0.112, middle: 0.13, depth: 0.82, middleDepth: 1.1 };
function flowerField(round: number): Field {
  const smin = smoothMin(0.012 + 0.04 * round);
  const { ring, petal, middle, depth, middleDepth } = FLOWER;
  const petals: Vec3[] = [0, 1, 2, 3, 4, 5].map((i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 3;
    return [ring * Math.cos(a), ring * Math.sin(a), 0];
  });
  return fromDistance((p) => {
    let d = ballAt(p, [0, 0, 0], middle, middleDepth);
    for (const c of petals) d = smin(d, ballAt(p, c, petal, depth));
    return d;
  });
}

/** A bear: a round head, a little wider than tall, and two round ears on top. */
const BEAR = { head: 0.212, wide: 1.08, earX: 0.142, earY: -0.168, earR: 0.072, depth: 0.88, earDepth: 0.7 };
function bearField(round: number): Field {
  const smin = smoothMin(0.015 + 0.035 * round);
  const { head, wide, earX, earY, earR, depth, earDepth } = BEAR;
  return fromDistance((p) => {
    const h = Math.hypot(p[0] / wide, p[1] - 0.02, p[2] / depth) - head;
    const ears = Math.min(ballAt(p, [-earX, earY, 0], earR, earDepth), ballAt(p, [earX, earY, 0], earR, earDepth));
    return smin(h, ears);
  });
}

/** A bunny: a round head and two long ears, upright, leaning out a little. */
const BUNNY = { head: 0.2, depth: 0.88, earDepth: 0.72 };
function bunnyField(round: number): Field {
  const smin = smoothMin(0.015 + 0.035 * round);
  const { head, depth, earDepth } = BUNNY;
  return fromDistance(([x, y, z]) => {
    const h = Math.hypot(x, y - 0.045, z / depth) - head;
    const e: Vec3 = [x, y, z / earDepth];
    const ears = Math.min(roundCone(e, [-0.068, -0.1, 0], [-0.098, -0.305, 0], 0.058, 0.054), roundCone(e, [0.068, -0.1, 0], [0.098, -0.305, 0], 0.058, 0.054));
    return smin(h, ears);
  });
}

/**
 * A monster: a tall oval head, narrower at the top than at its foot, a
 * cushion's depth. Its horns are tubes of their own (hornMesh), out of the
 * top of its sides, out and then up, in a colour of their own.
 */
const MONSTER = { depth: 0.86, top: [0, -0.07, 0] as Vec3, foot: [0, 0.07, 0] as Vec3, topR: 0.158, footR: 0.19 };
function monsterField(): Field {
  return fromDistance(([x, y, z]) => roundCone([x, y, z / MONSTER.depth], MONSTER.top, MONSTER.foot, MONSTER.topR, MONSTER.footR));
}

const FIELDS = { drop: dropField, cloud: cloudField, heart: heartField, ghost: ghostField, flame: flameField, flower: flowerField, bear: bearField, bunny: bunnyField, monster: monsterField };
const fieldOf = (body: Radial, round: number) => FIELDS[body.shape](round);

/**
 * Where a ray from the middle leaves the body for the last time: stepped in
 * from just outside the farthest any of them reaches (0.36), then halved
 * down to a fraction of a point.
 */
function surfaceAlong(field: Field, from: Vec3, d: Vec3): Vec3 {
  const step = 0.008;
  let s = 0.42;
  while (s > 0 && !field.inside(add(from, d, s))) s -= step;
  let lo = Math.max(0, s);
  let hi = s + step;
  for (let i = 0; i < 16; i++) {
    const mid = (lo + hi) / 2;
    if (field.inside(add(from, d, mid))) lo = mid;
    else hi = mid;
  }
  return add(from, d, (lo + hi) / 2);
}

/**
 * The eyes: the front's surface at a height (straight out from the middle
 * of the body at that height), up along the surface towards the top of the
 * screen.
 */
function eyeOn(field: Field, height: number, sizes: Pick<EyePlacement, 'spacing' | 'width' | 'height'>): EyePlacement {
  const centre = surfaceAlong(field, [0, height, 0], [0, 0, 1]);
  const normal = field.normal(centre);
  const up = unit(add([0, -1, 0], normal, normal[1]));
  return { centre, right: [1, 0, 0], up, normal, ...sizes };
}

/** A drop, its point up; the eyes a little above where it is widest. */
function drop(): Radial {
  const centre: Vec3 = [0, 0, 0];
  return {
    kind: 'radial',
    shape: 'drop',
    centre,
    axis: 'y',
    lat: 48,
    lon: 40,
    concave: false,
    eye: eyeOn(dropField(0.6), 0, { spacing: 0.15, width: 0.062, height: 0.112 }),
  };
}

/** A cloud; the eyes in the middle, a little below where the top puffs meet. */
function cloud(): Radial {
  const centre: Vec3 = [0, 0, 0];
  return {
    kind: 'radial',
    shape: 'cloud',
    centre,
    // Poles at the front and back, so the outline seen from the front is
    // a full row round, as smooth as the columns are many.
    axis: 'z',
    lat: 18,
    lon: 84,
    concave: true,
    eye: eyeOn(cloudField(0.6), 0.02, { spacing: 0.14, width: 0.058, height: 0.12 }),
  };
}

/** A heart; the eyes a little below the middle, where it is still wide. */
function heart(): Radial {
  const centre: Vec3 = [0, 0, 0];
  return {
    kind: 'radial',
    shape: 'heart',
    centre,
    axis: 'z',
    lat: 18,
    lon: 72,
    concave: true,
    eye: eyeOn(heartField(0.6), 0.02, { spacing: 0.15, width: 0.06, height: 0.108 }),
  };
}

/** The ghost; the eyes a little above the middle. */
function ghost(): Radial {
  return {
    kind: 'radial',
    shape: 'ghost',
    centre: [0, 0, 0],
    // Poles at the top and the bottom: the rings round its foot follow
    // the scallops.
    axis: 'y',
    lat: 40,
    lon: 44,
    concave: true,
    eye: eyeOn(ghostField(0.6), -0.03, { spacing: 0.14, width: 0.06, height: 0.11 }),
  };
}

/** The flame; the eyes low on its belly. */
function flame(): Radial {
  return {
    kind: 'radial',
    shape: 'flame',
    centre: [0, 0, 0],
    axis: 'z',
    lat: 18,
    lon: 100,
    concave: true,
    eye: eyeOn(flameField(0.6), 0.05, { spacing: 0.13, width: 0.058, height: 0.105 }),
  };
}

/** The flower; the eyes in its middle. */
function flower(): Radial {
  return {
    kind: 'radial',
    shape: 'flower',
    centre: [0, 0, 0],
    axis: 'z',
    lat: 16,
    lon: 88,
    concave: true,
    eye: eyeOn(flowerField(0.6), 0.01, { spacing: 0.13, width: 0.056, height: 0.1 }),
  };
}

/**
 * The bear and the bunny: their poles at the top and the bottom, so their
 * thin ears are crossed by many rows and columns.
 */
function bear(): Radial {
  return {
    kind: 'radial',
    shape: 'bear',
    centre: [0, 0, 0],
    axis: 'y',
    lat: 40,
    lon: 44,
    concave: true,
    eye: eyeOn(bearField(0.6), 0.03, { spacing: 0.15, width: 0.06, height: 0.108 }),
  };
}

function bunny(): Radial {
  return {
    kind: 'radial',
    shape: 'bunny',
    centre: [0, 0.02, 0],
    axis: 'y',
    lat: 44,
    lon: 44,
    concave: true,
    eye: eyeOn(bunnyField(0.6), 0.06, { spacing: 0.14, width: 0.058, height: 0.105 }),
  };
}

/** The monster: its eyes high and wide apart, a big mouth under them. */
function monster(): Radial {
  return {
    kind: 'radial',
    shape: 'monster',
    centre: [0, 0.01, 0],
    axis: 'y',
    lat: 44,
    lon: 44,
    concave: true,
    eye: {
      ...eyeOn(monsterField(), -0.075, { spacing: 0.16, width: 0.05, height: 0.09 }),
      mouth: { drop: 0.085, width: 0.25, height: 0.14 },
    },
    horn: { root: [0.1, -0.12, -0.02], bend: [0.262, -0.165, -0.02], tip: [0.232, -0.305, -0.02], rootR: 0.047 },
  };
}

export const BODIES = {
  cube: cube(),
  star: star(),
  pyramid: pyramid(),
  hexagon: hexagon(),
  sphere: sphere(),
  drop: drop(),
  cloud: cloud(),
  heart: heart(),
  ghost: ghost(),
  flame: flame(),
  flower: flower(),
  bear: bear(),
  bunny: bunny(),
  monster: monster(),
};

export type Mesh = {
  /** x, y, z of every vertex, one after another. */
  pos: number[];
  /** The unit normal at every vertex, the same way. */
  nrm: number[];
  /** Three vertex indices per triangle, wound so that its outside faces out. */
  tris: number[];
  /** A round body's rows and columns, as this mesh was made with them. */
  grid?: { lat: number; lon: number };
  /**
   * For each vertex, -1 on the body, or how far along a horn it is, 0 at
   * the root to 1 at the tip: the horns have a colour of their own and no
   * fur. Left out when there are none.
   */
  parts?: number[];
};


/** The unit vector t of the way round the arc from a to b. */
function slerp(a: Vec3, b: Vec3, t: number): Vec3 {
  const th = Math.acos(Math.min(1, Math.max(-1, dot(a, b))));
  if (th < 1e-6) return a;
  const s = Math.sin(th);
  const ka = Math.sin((1 - t) * th) / s;
  const kb = Math.sin(t * th) / s;
  return [a[0] * ka + b[0] * kb, a[1] * ka + b[1] * kb, a[2] * ka + b[2] * kb];
}

const det = (a: Vec3, b: Vec3, c: Vec3) => dot(a, cross(b, c));

/** The point on all three planes n[k]·x = d[k], by Cramer's rule. */
function solve(n: Vec3[], d: number[]): Vec3 {
  const col = (i: number): Vec3 => [n[0][i], n[1][i], n[2][i]];
  const [cx, cy, cz] = [col(0), col(1), col(2)];
  const rhs: Vec3 = [d[0], d[1], d[2]];
  const D = det(cx, cy, cz);
  return [det(rhs, cy, cz) / D, det(cx, rhs, cz) / D, det(cx, cy, rhs) / D];
}

/**
 * The solid with every edge and corner rounded to radius r, its outside
 * where the sharp solid's was: each face moves in by r, and the surface is
 * everything within r of that smaller solid. Flat faces, a rolled strip
 * along each edge and a piece of ball at each corner, sharing their vertices
 * so the shading runs on without a seam. Worked out once per shape and
 * radius, on the JS thread.
 */
export function roundedMesh(body: Solid, r: number): Mesh {
  const { verts, faces } = body;
  const planes = faces.map((f) => dot(f.normal, verts[f.verts[0]]) - r);

  const facesAt = verts.map((_, i) => faces.map((f, k) => (f.verts.includes(i) ? k : -1)).filter((k) => k >= 0));

  // Each corner of the smaller solid: where three of its faces meet. A
  // pyramid's apex has four, which meet in one point too; pick the three
  // that are furthest from parallel.
  const inner = verts.map((_, i) => {
    const fs = facesAt[i];
    let best: number[] = fs.slice(0, 3);
    let bestDet = 0;
    for (let a = 0; a < fs.length; a++)
      for (let b = a + 1; b < fs.length; b++)
        for (let c = b + 1; c < fs.length; c++) {
          const v = Math.abs(det(faces[fs[a]].normal, faces[fs[b]].normal, faces[fs[c]].normal));
          if (v > bestDet) {
            bestDet = v;
            best = [fs[a], fs[b], fs[c]];
          }
        }
    return solve(best.map((k) => faces[k].normal), best.map((k) => planes[k]));
  });

  // The edges, each with the two faces either side of it.
  const edges = new Map<string, { a: number; b: number; fs: number[] }>();
  faces.forEach((f, k) => {
    f.verts.forEach((a, j) => {
      const b = f.verts[(j + 1) % f.verts.length];
      const key = a < b ? `${a}-${b}` : `${b}-${a}`;
      const e = edges.get(key) ?? { a: Math.min(a, b), b: Math.max(a, b), fs: [] };
      e.fs.push(k);
      edges.set(key, e);
    });
  });
  // Steps round each edge: one every 18 degrees of turn, at least two.
  const steps = (fa: number, fb: number) =>
    Math.max(2, Math.ceil(Math.acos(Math.min(1, Math.max(-1, dot(faces[fa].normal, faces[fb].normal)))) / (Math.PI / 10)));

  const pos: number[] = [];
  const nrm: number[] = [];
  const tris: number[] = [];
  const index = new Map<string, number>();
  const point = (key: string, base: Vec3, n: Vec3) => {
    const found = index.get(key);
    if (found !== undefined) return found;
    const i = pos.length / 3;
    const p = add(base, n, r);
    pos.push(p[0], p[1], p[2]);
    nrm.push(n[0], n[1], n[2]);
    index.set(key, i);
    return i;
  };
  const at = (i: number): Vec3 => [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]];
  const normalOf = (i: number): Vec3 => [nrm[i * 3], nrm[i * 3 + 1], nrm[i * 3 + 2]];
  const tri = (a: number, b: number, c: number) => {
    const g = cross(sub(at(b), at(a)), sub(at(c), at(a)));
    // A sharp solid (r = 0) has strips and corners of no size: leave them out.
    if (dot(g, g) < 1e-14) return;
    const out = add(add(normalOf(a), normalOf(b)), normalOf(c));
    if (dot(g, out) >= 0) tris.push(a, b, c);
    else tris.push(a, c, b);
  };

  // The normal k steps of the way from face fa to face fb, named the same
  // whichever way round it is asked for, so neighbours share the vertex.
  const between = (fa: number, fb: number, k: number, n: number): { key: string; n: Vec3 } => {
    if (fa > fb) return between(fb, fa, n - k, n);
    if (k === 0) return { key: `f${fa}`, n: faces[fa].normal };
    if (k === n) return { key: `f${fb}`, n: faces[fb].normal };
    return { key: `e${fa}.${fb}.${k}`, n: slerp(faces[fa].normal, faces[fb].normal, k / n) };
  };
  const rim = (v: number, fa: number, fb: number, k: number, n: number) => {
    const m = between(fa, fb, k, n);
    return point(`${v}:${m.key}`, inner[v], m.n);
  };

  // The flat faces.
  faces.forEach((f, k) => {
    const ids = f.verts.map((v) => point(`${v}:f${k}`, inner[v], f.normal));
    for (let j = 1; j + 1 < ids.length; j++) tri(ids[0], ids[j], ids[j + 1]);
  });

  // The rolled strips along the edges.
  edges.forEach(({ a, b, fs: [fa, fb] }) => {
    const n = steps(fa, fb);
    for (let k = 0; k < n; k++) {
      const a0 = rim(a, fa, fb, k, n);
      const a1 = rim(a, fa, fb, k + 1, n);
      const b0 = rim(b, fa, fb, k, n);
      const b1 = rim(b, fa, fb, k + 1, n);
      tri(a0, a1, b1);
      tri(a0, b1, b0);
    }
  });

  // The ball at each corner: the arcs of its edges in order round it, a ring
  // halfway in, and a fan to the middle.
  verts.forEach((_, v) => {
    const around = facesAt[v];
    const shares = (fa: number, fb: number) => {
      for (const e of edges.values()) if ((e.a === v || e.b === v) && e.fs.includes(fa) && e.fs.includes(fb)) return true;
      return false;
    };
    const ring = [around[0]];
    while (ring.length < around.length) {
      const last = ring[ring.length - 1];
      const next = around.find((f) => !ring.includes(f) && shares(last, f));
      if (next === undefined) break;
      ring.push(next);
    }
    const arc: number[] = [];
    ring.forEach((fa, j) => {
      const fb = ring[(j + 1) % ring.length];
      const n = steps(fa, fb);
      for (let k = 0; k < n; k++) arc.push(rim(v, fa, fb, k, n));
    });
    const mid = unit(ring.reduce<Vec3>((acc, f) => add(acc, faces[f].normal), [0, 0, 0]));
    const centre = point(`${v}:c`, inner[v], mid);
    const half = arc.map((id, j) => point(`${v}:h${j}`, inner[v], unit(add(mid, normalOf(id)))));
    arc.forEach((id, j) => {
      const j2 = (j + 1) % arc.length;
      tri(centre, half[j], half[j2]);
      tri(half[j], id, arc[j2]);
      tri(half[j], arc[j2], half[j2]);
    });
  });

  return { pos, nrm, tris };
}

/**
 * The star with its rim rolled to radius r and its outside where the sharp
 * star's is, the way roundedMesh() rounds a solid: the outline, its points
 * and valleys rounded off, moved in by r and swept round by a circle of r,
 * between a flat front and back. The points stay a little round even at 0,
 * and the valleys rounder still, so that it reads as soft.
 */
export function starMesh(body: Star, r: number): Mesh {
  const { outer, inner, depth, centreY } = body;
  const points = 5;
  const corners: [number, number][] = [];
  for (let i = 0; i < points * 2; i++) {
    const a = -Math.PI / 2 + (Math.PI * i) / points;
    const k = i % 2 ? inner : outer;
    corners.push([Math.cos(a) * k, centreY + Math.sin(a) * k]);
  }
  // The outline, each corner turned on an arc: its points and outward normals.
  const line: { x: number; y: number; mx: number; my: number }[] = [];
  const n2 = corners.length;
  corners.forEach((P, i) => {
    const A = corners[(i + n2 - 1) % n2];
    const B = corners[(i + 1) % n2];
    const unit2 = (x: number, y: number): [number, number] => {
      const l = Math.hypot(x, y) || 1;
      return [x / l, y / l];
    };
    const uin = unit2(P[0] - A[0], P[1] - A[1]);
    const uout = unit2(B[0] - P[0], B[1] - P[1]);
    const turn = Math.acos(Math.min(1, Math.max(-1, uin[0] * uout[0] + uin[1] * uout[1])));
    const tip = i % 2 === 0;
    const rad = tip ? r + 0.006 : 0.008 + 0.5 * r;
    const d = rad * Math.tan(turn / 2);
    const bis = unit2(uout[0] - uin[0], uout[1] - uin[1]);
    const toC = rad / Math.cos(turn / 2);
    const C = [P[0] + bis[0] * toC, P[1] + bis[1] * toC];
    const a1 = Math.atan2(P[1] - uin[1] * d - C[1], P[0] - uin[0] * d - C[0]);
    const a2 = Math.atan2(P[1] + uout[1] * d - C[1], P[0] + uout[0] * d - C[0]);
    let da = a2 - a1;
    while (da > Math.PI) da -= Math.PI * 2;
    while (da < -Math.PI) da += Math.PI * 2;
    const steps = Math.max(2, Math.ceil(Math.abs(da) / (Math.PI / 10)));
    for (let k = 0; k <= steps; k++) {
      const a = a1 + (da * k) / steps;
      const c = Math.cos(a);
      const s = Math.sin(a);
      // A point's centre is inside the star, a valley's outside it.
      line.push({ x: C[0] + c * rad, y: C[1] + s * rad, mx: tip ? c : -c, my: tip ? s : -s });
    }
  });

  const pos: number[] = [];
  const nrm: number[] = [];
  const tris: number[] = [];
  const vertex = (p: Vec3, n: Vec3) => {
    pos.push(p[0], p[1], p[2]);
    nrm.push(n[0], n[1], n[2]);
    return pos.length / 3 - 1;
  };
  const at = (i: number): Vec3 => [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]];
  const normalOf = (i: number): Vec3 => [nrm[i * 3], nrm[i * 3 + 1], nrm[i * 3 + 2]];
  const tri = (a: number, b: number, c: number) => {
    const g = cross(sub(at(b), at(a)), sub(at(c), at(a)));
    if (dot(g, g) < 1e-14) return;
    const out = add(add(normalOf(a), normalOf(b)), normalOf(c));
    if (dot(g, out) >= 0) tris.push(a, b, c);
    else tris.push(a, c, b);
  };

  // Rings round the rim, from the front face to the back: a quarter turn
  // at the front, the straight side, a quarter turn at the back.
  const h = Math.max(0, depth / 2 - r);
  const quarter = 5;
  const rings: number[][] = [];
  for (const [side, zc] of [[1, h], [-1, -h]] as const) {
    for (let k = 0; k <= quarter; k++) {
      const phi = side > 0 ? (Math.PI / 2) * (1 - k / quarter) : (-Math.PI / 2) * (k / quarter);
      const c = Math.cos(phi);
      const s = Math.sin(phi);
      rings.push(
        line.map((q) =>
          vertex([q.x - q.mx * r + q.mx * r * c, q.y - q.my * r + q.my * r * c, zc + r * s], [q.mx * c, q.my * c, s]),
        ),
      );
    }
  }
  const m = line.length;
  for (let k = 0; k + 1 < rings.length; k++) {
    for (let j = 0; j < m; j++) {
      const j2 = (j + 1) % m;
      tri(rings[k][j], rings[k + 1][j], rings[k + 1][j2]);
      tri(rings[k][j], rings[k + 1][j2], rings[k][j2]);
    }
  }
  // The flat front and back, fanned from the middle.
  const front = vertex([0, centreY, depth / 2], [0, 0, 1]);
  const back = vertex([0, centreY, -depth / 2], [0, 0, -1]);
  const first = rings[0];
  const last = rings[rings.length - 1];
  for (let j = 0; j < m; j++) {
    tri(front, first[j], first[(j + 1) % m]);
    tri(back, last[j], last[(j + 1) % m]);
  }
  return { pos, nrm, tris };
}

/**
 * The drop, the cloud or the heart as a mesh: its grid of rows and columns round the
 * middle, each point where that direction leaves the body, with the
 * surface's own normal. Worked out once per shape and roundness, on the JS
 * thread.
 */
export function radialMesh(body: Radial, round: number, detail = 1): Mesh {
  const field = fieldOf(body, round);
  const { centre, axis } = body;
  // Fewer rows and columns for a small avatar, where they would be closer
  // than a pixel apart and every one is worked out again on every frame;
  // never under 18 rows, which the cloud and the heart need for their
  // puffs and lobes. An even number of columns keeps left and right alike.
  const lat = Math.max(Math.min(body.lat, 18), Math.round(body.lat * detail));
  const lon = Math.max(12, 2 * Math.round((body.lon * detail) / 2));
  const pos: number[] = [];
  const nrm: number[] = [];
  for (let i = 0; i <= lat; i++) {
    const theta = (Math.PI * i) / lat;
    const pole = i === 0 || i === lat;
    let first: { p: Vec3; n: Vec3 } | null = null;
    for (let j = 0; j < lon; j++) {
      // A pole is one point: found once, repeated along its row.
      if (!pole || !first) {
        const p = surfaceAlong(field, centre, direction(axis, theta, (Math.PI * 2 * j) / lon));
        first = { p, n: field.normal(p) };
      }
      pos.push(first.p[0], first.p[1], first.p[2]);
      nrm.push(first.n[0], first.n[1], first.n[2]);
    }
  }
  const at = (i: number): Vec3 => [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]];
  const normalOf = (i: number): Vec3 => [nrm[i * 3], nrm[i * 3 + 1], nrm[i * 3 + 2]];
  const tris: number[] = [];
  const tri = (a: number, b: number, c: number) => {
    const g = cross(sub(at(b), at(a)), sub(at(c), at(a)));
    if (dot(g, g) < 1e-14) return;
    const out = add(add(normalOf(a), normalOf(b)), normalOf(c));
    if (dot(g, out) >= 0) tris.push(a, b, c);
    else tris.push(a, c, b);
  };
  for (let i = 0; i < lat; i++) {
    for (let j = 0; j < lon; j++) {
      const j2 = (j + 1) % lon;
      const a = i * lon + j;
      const b = i * lon + j2;
      const c = (i + 1) * lon + j2;
      const d = (i + 1) * lon + j;
      tri(a, b, c);
      tri(a, c, d);
    }
  }
  if (!body.horn) return { pos, nrm, tris, grid: { lat, lon } };
  const parts: number[] = new Array(pos.length / 3).fill(-1);
  for (const side of [1, -1]) hornMesh(body.horn, side, round, detail, pos, nrm, tris, parts);
  return { pos, nrm, tris, grid: { lat, lon }, parts };
}

/**
 * One horn, added to a mesh: rings round a curve from its root to its tip
 * (a quadratic one, through the bend's pull), each smaller than the last,
 * closed by a point. The rounder the body, the blunter the point. side -1
 * is the mirror, on the left.
 */
function hornMesh(
  horn: NonNullable<Radial['horn']>,
  side: number,
  round: number,
  detail: number,
  pos: number[],
  nrm: number[],
  tris: number[],
  parts: number[],
) {
  const m = (p: Vec3): Vec3 => [p[0] * side, p[1], p[2]];
  const [a, b, c] = [m(horn.root), m(horn.bend), m(horn.tip)];
  const rings = Math.max(6, Math.round(14 * detail));
  const sides = Math.max(8, Math.round(14 * detail));
  const tipR = 0.004 + 0.008 * round;
  const point = (t: number): Vec3 => add(add(add([0, 0, 0], a, (1 - t) * (1 - t)), b, 2 * t * (1 - t)), c, t * t);
  const tangent = (t: number): Vec3 => unit(add(add([0, 0, 0], sub(b, a), 2 * (1 - t)), sub(c, b), 2 * t));
  const radius = (t: number) => tipR + (horn.rootR - tipR) * Math.pow(1 - t, 0.85);
  const first = pos.length / 3;
  for (let i = 0; i <= rings; i++) {
    const t = i / rings;
    const o = point(t);
    const tg = tangent(t);
    // Round the curve, which lies in a plane facing the camera: across it,
    // and towards the camera.
    const across = unit(cross(tg, [0, 0, 1]));
    const toward = cross(across, tg);
    const r = radius(t);
    // How fast it narrows along its length, which tips the normals forward.
    const t0 = Math.max(0, t - 0.01);
    const t1 = Math.min(1, t + 0.01);
    const slope = (radius(t0) - radius(t1)) / (Math.hypot(...sub(point(t1), point(t0))) || 1);
    for (let j = 0; j < sides; j++) {
      const w = (Math.PI * 2 * j) / sides;
      const out = add(add([0, 0, 0], across, Math.cos(w)), toward, Math.sin(w));
      const p = add(o, out, r);
      const n = unit(add(out, tg, slope));
      pos.push(p[0], p[1], p[2]);
      nrm.push(n[0], n[1], n[2]);
      parts.push(t);
    }
  }
  // The point.
  const end = add(point(1), tangent(1), tipR);
  const tipIndex = pos.length / 3;
  pos.push(end[0], end[1], end[2]);
  const tn = tangent(1);
  nrm.push(tn[0], tn[1], tn[2]);
  parts.push(1);
  const P = (i: number): Vec3 => [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]];
  const N = (i: number): Vec3 => [nrm[i * 3], nrm[i * 3 + 1], nrm[i * 3 + 2]];
  const tri = (u: number, v: number, w: number) => {
    const g = cross(sub(P(v), P(u)), sub(P(w), P(u)));
    if (dot(g, g) < 1e-14) return;
    if (dot(g, add(add(N(u), N(v)), N(w))) >= 0) tris.push(u, v, w);
    else tris.push(u, w, v);
  };
  for (let i = 0; i < rings; i++) {
    for (let j = 0; j < sides; j++) {
      const j2 = (j + 1) % sides;
      const q = first + i * sides;
      tri(q + j, q + j2, q + sides + j2);
      tri(q + j, q + sides + j2, q + sides + j);
    }
  }
  const last = first + rings * sides;
  for (let j = 0; j < sides; j++) tri(last + j, last + ((j + 1) % sides), tipIndex);
}

export type Fur = {
  /** How many locks of hair there are, back to front. */
  count: number;
  /** Root of each lock on the surface, x, y, z one after another. */
  pos: number[];
  /** The surface's normal at each root. */
  nrm: number[];
  /** Which way each lock grows: out and combed along the surface, every one a little its own way. */
  dir: number[];
  /** Three numbers 0–1 per lock: its length, where it is in its sway (and its shape), how light it is. */
  rnd: number[];
};

/** A small seeded generator, so a body's fur is the same on every render. */
export function random(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Where the locks of hair grow: evenly over the surface, listed from the
 * back to the front. On a solid, picked by the area of the mesh's
 * triangles; on the ball, a spiral of even spacing.
 */
export function furRoots(body: Body, mesh: Mesh | null, count: number): Fur {
  const rand = random(0x5eed);
  const pos: number[] = [];
  const nrm: number[] = [];
  if (body.kind === 'ball') {
    const golden = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < count; i++) {
      const y = 1 - (2 * (i + 0.5)) / count;
      const r = Math.sqrt(1 - y * y);
      const a = golden * i;
      // Nudged off the spiral a little, so its pattern does not show.
      const jitter = 0.9 / Math.sqrt(count);
      const n = unit([Math.cos(a) * r + (rand() - 0.5) * jitter, y + (rand() - 0.5) * jitter, Math.sin(a) * r + (rand() - 0.5) * jitter]);
      pos.push(n[0] * body.radius, n[1] * body.radius, n[2] * body.radius);
      nrm.push(n[0], n[1], n[2]);
    }
  } else if (mesh) {
    const at = (i: number): Vec3 => [mesh.pos[i * 3], mesh.pos[i * 3 + 1], mesh.pos[i * 3 + 2]];
    const normalOf = (i: number): Vec3 => [mesh.nrm[i * 3], mesh.nrm[i * 3 + 1], mesh.nrm[i * 3 + 2]];
    const areas: number[] = [];
    let total = 0;
    for (let t = 0; t < mesh.tris.length; t += 3) {
      const g = cross(sub(at(mesh.tris[t + 1]), at(mesh.tris[t])), sub(at(mesh.tris[t + 2]), at(mesh.tris[t])));
      // The horns are bare.
      if (!mesh.parts || mesh.parts[mesh.tris[t]] < 0) total += Math.hypot(g[0], g[1], g[2]) / 2;
      areas.push(total);
    }
    for (let i = 0; i < count; i++) {
      const pick = rand() * total;
      let lo = 0;
      let hi = areas.length - 1;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (areas[mid] < pick) lo = mid + 1;
        else hi = mid;
      }
      const [a, b, c] = [mesh.tris[lo * 3], mesh.tris[lo * 3 + 1], mesh.tris[lo * 3 + 2]];
      let u = rand();
      let v = rand();
      if (u + v > 1) {
        u = 1 - u;
        v = 1 - v;
      }
      const w = 1 - u - v;
      const p = add(add(add([0, 0, 0], at(a), w), at(b), u), at(c), v);
      const n = unit(add(add(add([0, 0, 0], normalOf(a), w), normalOf(b), u), normalOf(c), v));
      pos.push(p[0], p[1], p[2]);
      nrm.push(n[0], n[1], n[2]);
    }
  }
  // Drawn from the back to the front: those nearer the viewer go on top.
  const order = Array.from({ length: pos.length / 3 }, (_, i) => i).sort((i, j) => pos[i * 3 + 2] - pos[j * 3 + 2]);
  const out: Fur = { count: order.length, pos: [], nrm: [], dir: [], rnd: [] };
  for (const i of order) {
    const n: Vec3 = [nrm[i * 3], nrm[i * 3 + 1], nrm[i * 3 + 2]];
    // Combed: the locks lie down along the surface the way a smooth flow
    // over the body runs, so neighbours lean together, and hang a little
    // under their weight; then each strays a little.
    const [x, y, z] = [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]];
    const flow: Vec3 = [
      Math.sin(13.1 * x + 5.7 * y + 2.3 * z + 0.4),
      Math.sin(9.7 * y - 7.3 * z + 1.1 * x + 1.7),
      Math.sin(11.3 * z + 3.1 * x - 6.7 * y + 2.9),
    ];
    const along = (v: Vec3): Vec3 => add(v, n, -dot(v, n));
    const comb = along(flow);
    const hang = along([0, 1, 0]);
    const d = unit([
      n[0] * 0.55 + comb[0] * 0.6 + hang[0] * 0.5 + (rand() - 0.5) * 0.3,
      n[1] * 0.55 + comb[1] * 0.6 + hang[1] * 0.5 + (rand() - 0.5) * 0.3,
      n[2] * 0.55 + comb[2] * 0.6 + hang[2] * 0.5 + (rand() - 0.5) * 0.3,
    ]);
    out.pos.push(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]);
    out.nrm.push(n[0], n[1], n[2]);
    out.dir.push(d[0], d[1], d[2]);
    out.rnd.push(rand(), rand(), rand());
  }
  return out;
}
