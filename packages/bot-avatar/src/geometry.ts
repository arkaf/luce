// The four bodies, in units of the avatar's size (1 = the whole canvas),
// centred on the origin: x right, y down, z towards the viewer. Each face is
// a polygon of vertex indices with its outward normal worked out once here;
// the eyes sit on one face, described by its centre and its own right and up.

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
};

export type Solid = { kind: 'solid'; verts: Vec3[]; faces: Face[]; eye: EyePlacement };

export type Coil = {
  kind: 'coil';
  turns: number;
  radius: number;
  height: number;
  tube: number;
  core: number;
  samples: number;
  eye: EyePlacement;
};

export type Body = Solid | Coil;

const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a: Vec3): Vec3 => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
const mean = (ps: Vec3[]): Vec3 => {
  const s = ps.reduce<Vec3>((acc, p) => [acc[0] + p[0], acc[1] + p[1], acc[2] + p[2]], [0, 0, 0]);
  return [s[0] / ps.length, s[1] / ps.length, s[2] / ps.length];
};

/** Faces with outward normals, whatever order their vertices were listed in. */
function solid(verts: Vec3[], faces: number[][], eye: Omit<EyePlacement, 'normal' | 'up'> & { up?: Vec3 }, eyeFace: number): Solid {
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
  return { kind: 'solid', verts, faces: built, eye: { ...eye, up, normal } };
}

function cube(): Solid {
  const a = 0.23;
  const v: Vec3[] = [
    [-a, -a, a], [a, -a, a], [a, a, a], [-a, a, a],
    [-a, -a, -a], [a, -a, -a], [a, a, -a], [-a, a, -a],
  ];
  const faces = [[0, 1, 2, 3], [5, 4, 7, 6], [4, 0, 3, 7], [1, 5, 6, 2], [4, 5, 1, 0], [3, 2, 6, 7]];
  return solid(v, faces, { centre: [0, 0.015, a], right: [1, 0, 0], spacing: 0.19, width: 0.072, height: 0.13 }, 0);
}

/** A wide triangle with some depth: a prism standing on its long side. */
function triangle(): Solid {
  const d = 0.1;
  const top = -0.27;
  const base = 0.2;
  const half = 0.31;
  const v: Vec3[] = [
    [0, top, d], [-half, base, d], [half, base, d],
    [0, top, -d], [-half, base, -d], [half, base, -d],
  ];
  const faces = [[0, 2, 1], [3, 4, 5], [0, 1, 4, 3], [1, 2, 5, 4], [2, 0, 3, 5]];
  return solid(v, faces, { centre: [0, 0.055, d], right: [1, 0, 0], spacing: 0.15, width: 0.058, height: 0.105 }, 0);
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
  return solid(v, faces, { centre, right: [1, 0, 0], up, spacing: 0.16, width: 0.06, height: 0.11 }, 0);
}

/** A coil turning round a small core; the eyes are on the core. */
function helix(): Coil {
  const core = 0.19;
  return {
    kind: 'coil',
    turns: 2.4,
    radius: 0.275,
    height: 0.56,
    tube: 0.075,
    core,
    samples: 84,
    eye: { centre: [0, 0, core], right: [1, 0, 0], up: [0, -1, 0], normal: [0, 0, 1], spacing: 0.145, width: 0.056, height: 0.1 },
  };
}

export const BODIES = { cube: cube(), triangle: triangle(), pyramid: pyramid(), helix: helix() };

/** The most faces any solid has: the canvas keeps this many face slots. */
export const MAX_FACES = 6;
