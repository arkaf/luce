// Liquid Glass on the web, worked out from the lens it imitates rather than
// drawn by eye. A capsule of clear glass with a flat top and a rounded
// bezel all round it: where the bezel slopes, light from behind bends
// through it (Snell's law), so the backdrop near the rim is pulled in from
// further inside, and the slope catches the light as a highlight that runs
// round the edge.
//
// The bending is an SVG displacement map used as a backdrop filter, which
// only Chromium supports; elsewhere the backdrop goes through unbent and
// the glass keeps everything else. The highlights are a canvas laid over
// the backdrop, the same in every browser. Both are worked out per pixel
// for the element's size, and again whenever it changes.

const SVG = 'http://www.w3.org/2000/svg';
let made = 0;

type Options = {
  /** How far in from the edge the bezel reaches, as a share of the radius. */
  bezel?: number;
  /** How tall the bezel is, as a share of its width: steeper bends more. */
  thickness?: number;
  /** The glass under the bezel, as a share of its height. */
  base?: number;
  /** Refractive index: 1.5 is glass. */
  ior?: number;
};

/** Whether the browser bends the backdrop through an SVG filter. */
function canBend() {
  const ua = navigator.userAgent;
  return /Chrome\/\d/.test(ua) && !/CriOS|FxiOS|EdgiOS/.test(ua);
}

// The bezel's profile across it, s from 0 at the edge to 1 where the top is
// flat: a convex squircle, upright at the very edge and flattening fast,
// which keeps the bending in a band near the rim and the middle clear.
const rise = (s: number) => Math.pow(1 - Math.pow(1 - s, 4), 0.25);
const slope = (s: number) => {
  const a = 1 - Math.pow(1 - s, 4);
  return a <= 1e-9 ? 1e6 : Math.pow(1 - s, 3) / Math.pow(a, 0.75);
};

// Where the light comes from, across the screen: above, on the left. The
// edge facing it carries a bright line; the opposite edge a fainter one,
// the same light come back through the glass.
const LIGHT = (() => {
  const l = Math.hypot(-0.6, -0.8);
  return [-0.6 / l, -0.8 / l];
})();

export function liquidGlass(el: HTMLElement, o: Options = {}) {
  const share = o.bezel ?? 0.8;
  const tall = o.thickness ?? 0.9;
  const base = o.base ?? 0.2;
  const ior = o.ior ?? 1.5;

  const light = document.createElement('canvas');
  light.className = 'lg-light';
  light.setAttribute('aria-hidden', 'true');
  el.prepend(light);
  const pen = light.getContext('2d');

  let image: SVGFEImageElement | null = null;
  let bend: SVGFEDisplacementMapElement | null = null;
  const map = document.createElement('canvas');
  if (canBend()) {
    const id = `luce-glass-${++made}`;
    const svg = document.createElementNS(SVG, 'svg');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('width', '0');
    svg.setAttribute('height', '0');
    svg.style.position = 'absolute';
    const filter = document.createElementNS(SVG, 'filter');
    filter.id = id;
    filter.setAttribute('x', '0');
    filter.setAttribute('y', '0');
    filter.setAttribute('width', '100%');
    filter.setAttribute('height', '100%');
    filter.setAttribute('color-interpolation-filters', 'sRGB');
    image = document.createElementNS(SVG, 'feImage');
    image.setAttribute('x', '0');
    image.setAttribute('y', '0');
    image.setAttribute('preserveAspectRatio', 'none');
    image.setAttribute('result', 'map');
    bend = document.createElementNS(SVG, 'feDisplacementMap');
    bend.setAttribute('in', 'SourceGraphic');
    bend.setAttribute('in2', 'map');
    bend.setAttribute('xChannelSelector', 'R');
    bend.setAttribute('yChannelSelector', 'G');
    filter.append(image, bend);
    svg.append(filter);
    document.body.append(svg);
    el.style.setProperty('--lg-bend', `url(#${id})`);
  }

  // One pass over the pixels: for each, where it is on the bezel, which way
  // the bezel faces there, how far the light through it is bent, and how
  // much of the two lights it catches.
  const work = (w: number, h: number, k: number, withLight: boolean) => {
    const W = Math.max(1, Math.round(w * k));
    const H = Math.max(1, Math.round(h * k));
    const R = (Math.min(w, h) / 2) * k;
    const B = Math.max(1, R * share);
    const T = B * tall;
    const lit = withLight ? new Uint8ClampedArray(W * H * 4) : null;
    const shift = withLight ? null : new Float32Array(W * H * 2);
    let most = 0;
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const px = x + 0.5;
        const py = y + 0.5;
        // The nearest point on the capsule's spine, and the way out from it.
        const cx = W >= H ? Math.min(Math.max(px, R), W - R) : W / 2;
        const cy = W >= H ? H / 2 : Math.min(Math.max(py, R), H - R);
        const vx = px - cx;
        const vy = py - cy;
        const out = Math.hypot(vx, vy);
        const edge = R - out;
        if (edge <= -0.5) continue;
        const nx = out > 0 ? vx / out : 0;
        const ny = out > 0 ? vy / out : 0;
        const s = Math.min(1, Math.max(0, edge / B));
        const m = s >= 1 ? 0 : (T / B) * slope(Math.max(s, 1e-4));
        const i = y * W + x;
        if (shift) {
          // Snell: a ray straight down meets the bezel tilted by theta, goes
          // on inside at the angle the index allows, and reaches the bottom
          // of the glass this far in from where it went in.
          const theta = Math.atan(m);
          const delta = theta - Math.asin(Math.sin(theta) / ior);
          const along = T * (rise(s) + base) * Math.tan(delta);
          shift[i * 2] = -nx * along;
          shift[i * 2 + 1] = -ny * along;
          most = Math.max(most, along);
        }
        if (lit) {
          // The rim: a line a point and a half wide along the edge, brightest
          // where the edge faces the light, and a soft glow inside it, the
          // light caught in the bezel. Points here are pixels over k.
          const e = edge / k;
          const facing = nx * LIGHT[0] + ny * LIGHT[1];
          const key = Math.pow(Math.max(0, facing), 2.5);
          const back = Math.pow(Math.max(0, -facing), 2.5);
          const line = Math.exp(-((e / 1.15) ** 2)) * (0.2 + 0.75 * key + 0.42 * back);
          const glow = Math.exp(-e / Math.max(1, (B / k) * 0.25)) * (0.06 + 0.16 * key + 0.07 * back);
          const cover = Math.min(1, Math.max(0, edge + 0.5));
          const a = Math.min(1, line + glow) * cover;
          lit[i * 4] = 255;
          lit[i * 4 + 1] = 255;
          lit[i * 4 + 2] = 255;
          lit[i * 4 + 3] = a * 255;
        }
      }
    }
    return { W, H, lit, shift, most };
  };

  let size = '';
  let mapTimer = 0;
  const drawMap = (w: number, h: number) => {
    if (!image || !bend) return;
    const { W, H, shift, most } = work(w, h, 1, false);
    const ctx = map.getContext('2d');
    if (!ctx || !shift) return;
    map.width = W;
    map.height = H;
    const px = ctx.createImageData(W, H);
    const scale = Math.max(most, 0.5);
    for (let i = 0; i < W * H; i++) {
      // 128 is no shift; the filter's scale turns the channel back into points.
      px.data[i * 4] = 128 + (shift[i * 2] / scale) * 127;
      px.data[i * 4 + 1] = 128 + (shift[i * 2 + 1] / scale) * 127;
      px.data[i * 4 + 2] = 128;
      px.data[i * 4 + 3] = 255;
    }
    ctx.putImageData(px, 0, 0);
    image.setAttribute('href', map.toDataURL());
    bend.setAttribute('scale', String((scale * 2 * 255) / 254));
  };

  const draw = () => {
    const w = el.clientWidth;
    const h = el.clientHeight;
    if (!w || !h) return;
    const key = `${w}x${h}`;
    if (key === size) return;
    size = key;
    const k = Math.min(3, window.devicePixelRatio || 1);
    const { W, H, lit } = work(w, h, k, true);
    if (pen && lit) {
      light.width = W;
      light.height = H;
      pen.putImageData(new ImageData(lit, W, H), 0, 0);
    }
    // The map follows the size at once by stretching, and is worked out
    // again once the size has settled.
    if (image) {
      image.setAttribute('width', String(w));
      image.setAttribute('height', String(h));
      if (!image.getAttribute('href')) drawMap(w, h);
      clearTimeout(mapTimer);
      mapTimer = window.setTimeout(() => drawMap(el.clientWidth, el.clientHeight), 120);
    }
  };

  let queued = false;
  new ResizeObserver(() => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      draw();
    });
  }).observe(el);
  draw();
}
