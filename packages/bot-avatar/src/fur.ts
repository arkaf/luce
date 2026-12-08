import { Skia, TileMode, type SkImage, type SkRect } from '@shopify/react-native-skia';
import { random } from './geometry';

/** Kinds of tuft drawn: leaning left or right, denser or wispier. */
export const LOCK_KINDS = 4;
/** A tuft's width for its length: wider than long, a patch of fur. */
const LOCK_WIDTH = 1.6;

export type LockSheet = {
  /** Every kind of lock side by side, root at the bottom, tip at the top. */
  image: SkImage;
  /** One lock's width and length on the sheet, in pixels. */
  w: number;
  h: number;
  /** Where each kind sits on the sheet. */
  cells: SkRect[];
};

/**
 * The short tufts the fur is made of, drawn once in the body's colour: a
 * dozen or more fine hairs each, splaying a little from the root, tapering
 * to nothing, darker at the root and lighter at the tip, a few longer
 * ones straying out. The frame then only places, turns, sizes and shades
 * each tuft, which costs far less than drawing every hair. `length` is the
 * longest a tuft is drawn, in pixels: the sheet is drawn somewhat larger,
 * so the tufts are only ever scaled down.
 */
export function lockSheet(rgb: number[], length: number): LockSheet | null {
  const h = Math.max(24, Math.min(220, Math.round(length * 1.25)));
  const w = Math.round(h * LOCK_WIDTH);
  const surface = Skia.Surface.Make(w * LOCK_KINDS, h);
  if (!surface) return null;
  const canvas = surface.getCanvas();
  const rand = random(0xf0f0);
  const tone = (k: number, lift: number, a: number) =>
    Skia.Color(`rgba(${rgb.map((c) => Math.round(Math.min(1, c * k + lift) * 255)).join(', ')}, ${a})`);
  // Each hair fades in from its root, so the tufts melt into the
  // undercoat instead of standing on it like stamps.
  const stops = [tone(0.62, 0, 0), tone(0.7, 0, 1), tone(1, 0.02, 1), tone(1.12, 0.07, 0.95), tone(1.15, 0.1, 0)];
  const at = [0, 0.15, 0.5, 0.85, 1];
  const paint = Skia.Paint();
  paint.setAntiAlias(true);
  const cells: SkRect[] = [];
  for (let c = 0; c < LOCK_KINDS; c++) {
    const x0 = c * w;
    cells.push(Skia.XYWHRect(x0, 0, w, h));
    const lean = (c % 2 === 0 ? -1 : 1) * (0.05 + 0.06 * (c >> 1));
    const hairs = c < 2 ? 44 : 32;
    const thick = Math.max(1.1, h * 0.045);
    for (let i = 0; i < hairs; i++) {
      // Roots scattered over the lower half, hairs fanning out a little at
      // lengths of their own, fainter towards the sides so patches overlap
      // without a seam; one in five strays further.
      const stray = rand() < 0.2;
      const across = (rand() - 0.5) * 0.84;
      const rx = x0 + w / 2 + across * w;
      const ry = h * (0.5 + 0.5 * rand());
      const len = Math.min(ry - 1, h * (stray ? 0.65 + 0.2 * rand() : 0.28 + 0.24 * rand()));
      const tx = Math.max(x0 + 1, Math.min(x0 + w - 1, rx + across * w * 0.1 + (rand() - 0.5) * w * 0.14 + lean * w * (0.3 + 0.4 * rand())));
      const cx = (rx + tx) / 2 + lean * w * 0.15 + (rand() - 0.5) * w * 0.08;
      const ty = ry - len;
      const cy = ry - len * 0.5;
      const width = thick * (stray ? 0.6 : 0.75 + 0.5 * rand());
      // Both edges of the hair along the curve, its width going to nothing.
      const left: number[] = [];
      const right: number[] = [];
      const steps = 8;
      for (let s = 0; s <= steps; s++) {
        const t = s / steps;
        const a = (1 - t) * (1 - t);
        const b = 2 * (1 - t) * t;
        const d = t * t;
        const px = a * rx + b * cx + d * tx;
        const py = a * ry + b * cy + d * ty;
        // The tangent, for the edges' offset.
        const gx = 2 * (1 - t) * (cx - rx) + 2 * t * (tx - cx);
        const gy = 2 * (1 - t) * (cy - ry) + 2 * t * (ty - cy);
        const gl = Math.hypot(gx, gy) || 1;
        const half = (width / 2) * Math.pow(1 - t, 0.7) + 0.15;
        left.push(px - (gy / gl) * half, py + (gx / gl) * half);
        right.push(px + (gy / gl) * half, py - (gx / gl) * half);
      }
      const path = Skia.PathBuilder.Make();
      path.moveTo(left[0], left[1]);
      for (let s = 1; s <= steps; s++) path.lineTo(left[s * 2], left[s * 2 + 1]);
      for (let s = steps; s >= 0; s--) path.lineTo(right[s * 2], right[s * 2 + 1]);
      path.close();
      paint.setShader(Skia.Shader.MakeLinearGradient({ x: 0, y: ry }, { x: 0, y: ty }, stops, at, TileMode.Clamp));
      paint.setAlphaf(Math.min(1, (1 - Math.abs(across) / 0.42) * 2.4));
      canvas.drawPath(path.detach(), paint);
    }
  }
  surface.flush();
  const image = surface.makeImageSnapshot();
  return { image, w, h, cells };
}
