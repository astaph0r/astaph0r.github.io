/**
 * Offline "darkroom": renders each photo's stills ahead of time so nothing
 * heavy ever runs while the strip is moving.
 *
 *   latent    barely-there shapes in the emulsion (stage 02)
 *   negative  low-contrast colour negative under the orange mask (stage 03)
 *   glow      the developed negative on the light table, richer (stage 04)
 *   positive  the print, with the stock's look baked in (stage 05)
 *
 * One hidden WebGL context renders them at the frame's display size x DPR
 * (capped), one still per idle slice, and hands back blob object URLs plus an
 * ImageBitmap of the positive and a ladder of dissolve masks. The negative
 * model is our own (a per-dye sigmoid density curve, gamma ~0.65, the orange
 * base, a scanner-style gain); the positive ports the same print curve and
 * stock colour that FilmFilters.astro feeds to the SVG filter, so the CSS
 * filter is only a fallback. Free of spektrafilm code and data.
 *
 * Any failure (no WebGL, tainted image, lost context) reports `supported =
 * false` / null and the caller falls back to the CSS positive.
 */
import { channelGains, stockById, type PrintSettings, type StockId } from './model';

export const MAX_WIDTH = 1200;
export const MASK_STEPS = 18;

const VERT = /* glsl */ `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = vec2(aPos.x * 0.5 + 0.5, 0.5 - aPos.y * 0.5); // image space: v grows downward
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;

const FRAG = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform sampler2D uTex;
uniform vec2 uTexel;       // 1 / texture size
uniform float uScale;      // output px per css px
uniform float uMode;       // 1 latent, 2 negative, 3 glow, 4 positive
uniform float uSeed;
// stock (positive)
uniform vec3 uGain;        // enlarger gains per channel
uniform vec4 uCurve;       // contrast, pivot, lift, saturation
uniform vec3 uSGain;
uniform vec3 uSOff;
uniform float uHal;        // halation slope (strength * 1.4)

const float LN10 = 2.302585093;
const vec3 DMAX = vec3(2.0, 1.8, 2.1);
const vec3 BASE = vec3(0.20, 0.62, 0.78);   // orange mask density
const float E0 = -0.742;                     // mid grey sits at mid density
const float GAMMA_NEG = 0.65;                // midtone slope of density vs log exposure
const vec3 NEG_BASE_SRGB = vec3(220.0, 140.0, 105.0) / 255.0;
const vec3 BLANK = vec3(21.0, 14.0, 11.0) / 255.0;

vec3 s2l(vec3 c) { return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(vec3(0.04045), c)); }
vec3 l2s(vec3 l) { l = clamp(l, 0.0, 1.0); return mix(l * 12.92, 1.055 * pow(l, vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), l)); }

float hash(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
float grain(float px) {
  vec2 cell = floor(gl_FragCoord.xy / px) + uSeed * 31.7;
  return hash(cell) + hash(cell + 17.3) - 1.0;
}

vec3 tex(vec2 uv) { return texture2D(uTex, uv).rgb; }

float lumaOf(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }

/** the print curve, per channel: same maths as model.ts response() */
vec3 curve(vec3 x) {
  float k = uCurve.x, p = uCurve.y, lift = uCurve.z;
  float lo = 1.0 / (1.0 + exp(k * p));
  float hi = 1.0 / (1.0 + exp(-k * (1.0 - p)));
  vec3 s = (1.0 / (1.0 + exp(-k * (x * uGain - p))) - lo) / (hi - lo);
  return clamp(lift + (1.0 - lift - 0.035) * s, 0.0, 1.0);
}
/** curve, then saturation around luma and the stock's colour gain and offset (colourMatrix) */
vec3 grade(vec3 src) {
  vec3 v = curve(src);
  float l = lumaOf(v);
  return clamp(mix(vec3(l), v, uCurve.w) * uSGain + uSOff, 0.0, 1.0);
}
float hmask(vec3 g) { return clamp(1.4 * g.r + 2.8 * g.g + 0.4 * g.b - 3.6, 0.0, 1.0); }

vec3 negative(vec3 src, float contrast, float sat, float bright) {
  vec3 lin = s2l(src);
  vec3 logE = log(lin + 1e-3) / LN10;
  vec3 k = 4.0 * GAMMA_NEG / DMAX;
  vec3 D = DMAX / (1.0 + exp(-k * (logE - E0)));
  float dm = (D.r + D.g + D.b) / 3.0;
  D = mix(vec3(dm), D, sat);                       // dye saturation
  D = vec3(1.0) + (D - vec3(1.0)) * contrast;      // tonal contrast around mid density
  vec3 trans = pow(vec3(10.0), -(max(D, 0.0) + BASE));
  vec3 g0 = s2l(NEG_BASE_SRGB) / pow(vec3(10.0), -BASE);
  vec3 g1 = g0 * 3.6;                              // same balance as the bare base
  return l2s(trans * g1 * bright);
}

void main() {
  vec2 uv = vUv;
  vec3 src = tex(uv);
  vec3 col;

  if (uMode < 1.5) {
    // latent: a whisper of the image in the unexposed base
    float sp = 5.0 * uScale;
    vec3 b = src;
    for (int i = 0; i < 8; i++) {
      float a = float(i) * 0.7853982;
      b += tex(uv + vec2(cos(a), sin(a)) * uTexel * sp);
    }
    float L = lumaOf(b / 9.0);
    col = BLANK * (1.0 + (L - 0.5) * 1.1) + vec3(0.10, 0.075, 0.05) * L * L * 0.55;
    col += grain(1.0) * 0.010;
  } else if (uMode < 2.5) {
    col = negative(src, 0.62, 0.78, 0.55);
    col += grain(1.0) * 0.016;
  } else if (uMode < 3.5) {
    col = negative(src, 0.95, 1.12, 1.0);
    col += grain(1.0) * 0.014;
  } else {
    vec3 g = grade(src);
    // halation: highlights bloom red-orange (the SVG filter's blur of std 9 css px, as rings of taps)
    float sg = 9.0 * uScale;
    float acc = hmask(g);
    float wsum = 1.0;
    for (int r = 1; r <= 4; r++) {
      float rad = (r == 1 ? 0.5 : r == 2 ? 1.0 : r == 3 ? 1.7 : 2.5) * sg;
      float w = exp(-0.5 * rad * rad / (sg * sg));
      for (int i = 0; i < 8; i++) {
        float a = float(i) * 0.7853982 + float(r) * 0.4;
        acc += w * hmask(grade(tex(uv + vec2(cos(a), sin(a)) * uTexel * rad)));
        wsum += w;
      }
    }
    float ha = clamp(acc / wsum * uHal, 0.0, 1.0);
    vec3 halo = vec3(1.0, 0.22, 0.06) * ha;
    col = g + halo - g * halo;
    col += grain(1.0) * 0.004;
  }
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}`;

export interface FrameStills {
  latent: string;
  negative: string;
  glow: string;
  positive: string;
  /** the positive, decoded, for the dissolve canvas */
  bitmap: ImageBitmap;
  /** alpha masks, thresholds low -> high, shadows converting first */
  masks: ImageBitmap[];
  w: number;
  h: number;
  /** which print settings the positive was baked with */
  key: string;
}

export interface Renderer {
  readonly supported: boolean;
  /** Create the GL context now; false if WebGL is unavailable. */
  warm(): boolean;
  /** Render and encode all stills for one frame, yielding to idle time between steps. Null on failure. */
  render(img: HTMLImageElement, film: StockId, box: { w: number; h: number }, seed: number, settings: PrintSettings): Promise<FrameStills | null>;
  /** Re-bake only the positive (the print settings changed). */
  rebakePositive(img: HTMLImageElement, film: StockId, box: { w: number; h: number }, settings: PrintSettings): Promise<{ url: string; bitmap: ImageBitmap; key: string } | null>;
  /** Bake one positive at an explicit pixel size (cssW = on-screen width, for grain/halation scale). Not capped by MAX_WIDTH. */
  renderPositive(img: HTMLImageElement, film: StockId, px: { w: number; h: number }, cssW: number, settings: PrintSettings): Promise<string | null>;
  destroy(): void;
}

export const idle = (): Promise<void> =>
  new Promise((resolve) => {
    if ('requestIdleCallback' in window) window.requestIdleCallback(() => resolve(), { timeout: 400 });
    else setTimeout(resolve, 30);
  });

export function printKey(film: StockId, s: PrintSettings) {
  return [s.print === 'as-shot' ? film : s.print, s.ev, s.y, s.m, s.halation ?? 'd'].join('|');
}

// ---- Value noise, for the dissolve masks ----
const h2 = (x: number, y: number, s: number) => {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 2147483647);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
};
const smooth = (t: number) => t * t * (3 - 2 * t);
function vnoise(x: number, y: number, s: number) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const fx = smooth(x - xi), fy = smooth(y - yi);
  const a = h2(xi, yi, s), b = h2(xi + 1, yi, s), c = h2(xi, yi + 1, s), d = h2(xi + 1, yi + 1, s);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}

/** Dissolve masks: threshold ladder over (noise + luminance), so shadows convert first. */
async function buildMasks(bitmap: ImageBitmap, seed: number): Promise<ImageBitmap[]> {
  const mw = 192;
  const mh = Math.max(8, Math.round((mw * bitmap.height) / bitmap.width));
  const c = document.createElement('canvas');
  c.width = mw;
  c.height = mh;
  const x = c.getContext('2d', { willReadFrequently: true })!;
  x.drawImage(bitmap, 0, 0, mw, mh);
  const px = x.getImageData(0, 0, mw, mh).data;
  // soften luminance so the dissolve edge follows the picture's forms, not its pixels
  const lum = new Float32Array(mw * mh);
  for (let k = 0; k < lum.length; k++) lum[k] = (0.2126 * px[k * 4] + 0.7152 * px[k * 4 + 1] + 0.0722 * px[k * 4 + 2]) / 255;
  const tmp = new Float32Array(lum.length);
  for (let pass = 0; pass < 3; pass++) {
    for (let j = 0; j < mh; j++)
      for (let i = 0; i < mw; i++) {
        let a = 0;
        for (let d = -4; d <= 4; d++) a += lum[j * mw + Math.min(mw - 1, Math.max(0, i + d))];
        tmp[j * mw + i] = a / 9;
      }
    for (let j = 0; j < mh; j++)
      for (let i = 0; i < mw; i++) {
        let a = 0;
        for (let d = -4; d <= 4; d++) a += tmp[Math.min(mh - 1, Math.max(0, j + d)) * mw + i];
        lum[j * mw + i] = a / 9;
      }
  }
  const F = new Float32Array(mw * mh);
  let lo = Infinity, hi = -Infinity;
  for (let j = 0; j < mh; j++) {
    for (let i = 0; i < mw; i++) {
      const k = j * mw + i;
      const L = lum[k];
      const u = (i / mw) * 5.5, v = (j / mh) * 5.5 * (mh / mw) * (mw / mh);
      const n = vnoise(u, v, seed) * 0.55 + vnoise(u * 2.1, v * 2.1, seed + 7) * 0.3 + vnoise(u * 4.3, v * 4.3, seed + 13) * 0.15;
      const f = n * 0.64 + L * 0.36;
      F[k] = f;
      if (f < lo) lo = f;
      if (f > hi) hi = f;
    }
  }
  const range = hi - lo || 1;
  const e = 0.14;
  const out: ImageBitmap[] = [];
  const data = new ImageData(mw, mh);
  for (let s = 0; s < MASK_STEPS; s++) {
    const tau = -e + ((1 + 2 * e) * s) / (MASK_STEPS - 1);
    for (let k = 0; k < F.length; k++) {
      const f = (F[k] - lo) / range;
      const t = Math.min(1, Math.max(0, (f - (tau - e)) / (2 * e)));
      const a = 1 - smooth(t);
      data.data[k * 4] = data.data[k * 4 + 1] = data.data[k * 4 + 2] = 255;
      data.data[k * 4 + 3] = Math.round(a * 255);
    }
    out.push(await createImageBitmap(data));
  }
  return out;
}

export function createRenderer(): Renderer {
  let canvas: HTMLCanvasElement | null = null;
  let gl: WebGLRenderingContext | null = null;
  let prog: WebGLProgram | null = null;
  const loc: Record<string, WebGLUniformLocation | null> = {};
  let broken = false;
  let destroyed = false;

  const init = (): boolean => {
    if (broken || destroyed) return false;
    if (gl) return true;
    try {
      canvas = document.createElement('canvas');
      const ctx = canvas.getContext('webgl', { alpha: false, antialias: false, preserveDrawingBuffer: false });
      if (!ctx) throw new Error('no webgl');
      gl = ctx;
      const sh = (type: number, src: string) => {
        const s = ctx.createShader(type)!;
        ctx.shaderSource(s, src);
        ctx.compileShader(s);
        if (!ctx.getShaderParameter(s, ctx.COMPILE_STATUS)) throw new Error(ctx.getShaderInfoLog(s) || 'shader');
        return s;
      };
      prog = ctx.createProgram()!;
      ctx.attachShader(prog, sh(ctx.VERTEX_SHADER, VERT));
      ctx.attachShader(prog, sh(ctx.FRAGMENT_SHADER, FRAG));
      ctx.linkProgram(prog);
      if (!ctx.getProgramParameter(prog, ctx.LINK_STATUS)) throw new Error(ctx.getProgramInfoLog(prog) || 'link');
      ctx.useProgram(prog);
      const buf = ctx.createBuffer();
      ctx.bindBuffer(ctx.ARRAY_BUFFER, buf);
      ctx.bufferData(ctx.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), ctx.STATIC_DRAW);
      const a = ctx.getAttribLocation(prog, 'aPos');
      ctx.enableVertexAttribArray(a);
      ctx.vertexAttribPointer(a, 2, ctx.FLOAT, false, 0, 0);
      for (const n of ['uTex', 'uTexel', 'uScale', 'uMode', 'uSeed', 'uGain', 'uCurve', 'uSGain', 'uSOff', 'uHal']) loc[n] = ctx.getUniformLocation(prog, n);
      canvas.addEventListener('webglcontextlost', (e) => {
        e.preventDefault();
        broken = true;
      });
      return true;
    } catch (err) {
      console.warn('[develop] WebGL unavailable, using the CSS positive', err);
      broken = true;
      return false;
    }
  };

  /** Crop to the box (object-fit: cover) and resample off the main thread */
  const prepare = async (img: HTMLImageElement, w: number, h: number) => {
    const full = await createImageBitmap(img);
    const ar = w / h;
    let sw = full.width, sh = full.height;
    if (sw / sh > ar) sw = Math.round(sh * ar);
    else sh = Math.round(sw / ar);
    const sx = Math.round((full.width - sw) / 2), sy = Math.round((full.height - sh) / 2);
    const cropped = await createImageBitmap(full, sx, sy, sw, sh, { resizeWidth: w, resizeHeight: h, resizeQuality: 'high' });
    full.close();
    return cropped;
  };

  const upload = (bm: ImageBitmap) => {
    const g = gl!;
    const tex = g.createTexture()!;
    g.activeTexture(g.TEXTURE0);
    g.bindTexture(g.TEXTURE_2D, tex);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR);
    g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, bm);
    return tex;
  };

  const setStock = (film: StockId, s: PrintSettings) => {
    const g = gl!;
    const stock = stockById[s.print === 'as-shot' ? film : s.print];
    const gains = channelGains(s);
    const hal = (s.halation ?? stock.halation) * 1.4;
    g.uniform3f(loc.uGain, gains[0], gains[1], gains[2]);
    g.uniform4f(loc.uCurve, stock.contrast, stock.pivot, stock.lift, stock.saturation);
    g.uniform3f(loc.uSGain, stock.gain[0], stock.gain[1], stock.gain[2]);
    g.uniform3f(loc.uSOff, stock.offset[0], stock.offset[1], stock.offset[2]);
    g.uniform1f(loc.uHal, hal);
  };

  /** Draw one mode and start its JPEG encode in the same task (the drawing buffer is only valid until then) */
  const still = (mode: number, scale: number, seed: number) => {
    const g = gl!;
    g.uniform1f(loc.uMode, mode);
    g.uniform1f(loc.uSeed, seed);
    g.uniform1f(loc.uScale, scale);
    g.drawArrays(g.TRIANGLES, 0, 3);
    return new Promise<Blob | null>((resolve) => canvas!.toBlob((b) => resolve(b), 'image/jpeg', 0.92));
  };

  const begin = (bm: ImageBitmap, w: number, h: number, cssW: number) => {
    const g = gl!;
    canvas!.width = w;
    canvas!.height = h;
    g.viewport(0, 0, w, h);
    const tex = upload(bm);
    g.uniform1i(loc.uTex, 0);
    g.uniform2f(loc.uTexel, 1 / w, 1 / h);
    return { tex, scale: w / cssW };
  };

  const sizeOf = (box: { w: number; h: number }) => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.min(MAX_WIDTH, Math.max(320, Math.round(box.w * dpr)));
    return { w, h: Math.max(2, Math.round((w * box.h) / box.w)) };
  };

  // One shared canvas/GL state: bakes must not interleave across their awaits.
  let chain: Promise<unknown> = Promise.resolve();
  const exclusive = <T>(fn: () => Promise<T>): Promise<T> => {
    const run = chain.then(fn, fn);
    chain = run.catch(() => undefined);
    return run;
  };

  const r: Renderer = {
    get supported() {
      return !broken && !destroyed;
    },

    warm() {
      return init();
    },

    async render(img, film, box, seed, settings) {
      if (!init()) return null;
      const urls: string[] = [];
      let tex: WebGLTexture | null = null;
      try {
        const { w, h } = sizeOf(box);
        const bm = await prepare(img, w, h);
        await idle();
        if (destroyed || !gl) return bm.close(), null;
        const b = begin(bm, w, h, box.w);
        tex = b.tex;
        setStock(film, settings);
        const blobs: Record<string, Blob | null> = {};
        for (const [name, mode] of [['latent', 1], ['negative', 2], ['glow', 3], ['positive', 4]] as const) {
          if (destroyed || !gl) throw new Error('destroyed');
          blobs[name] = await still(mode, b.scale, seed);
          if (!blobs[name]) throw new Error('encode failed');
          await idle();
        }
        if (gl.isContextLost()) throw new Error('context lost');
        gl.deleteTexture(tex);
        tex = null;
        const bitmap = await createImageBitmap(blobs.positive!);
        await idle();
        const masks = await buildMasks(bm, seed);
        bm.close();
        const u = (n: string) => {
          const url = URL.createObjectURL(blobs[n]!);
          urls.push(url);
          return url;
        };
        return { latent: u('latent'), negative: u('negative'), glow: u('glow'), positive: u('positive'), bitmap, masks, w, h, key: printKey(film, settings) };
      } catch (err) {
        console.warn('[develop] render failed, using the CSS positive', err);
        urls.forEach((x) => URL.revokeObjectURL(x));
        if (tex && gl) gl.deleteTexture(tex);
        return null;
      }
    },

    async rebakePositive(img, film, box, settings) {
      if (!init()) return null;
      let tex: WebGLTexture | null = null;
      try {
        const { w, h } = sizeOf(box);
        const bm = await prepare(img, w, h);
        await idle();
        if (destroyed || !gl) return bm.close(), null;
        const b = begin(bm, w, h, box.w);
        tex = b.tex;
        bm.close();
        setStock(film, settings);
        const blob = await still(4, b.scale, 0);
        gl.deleteTexture(tex);
        if (!blob) return null;
        return { url: URL.createObjectURL(blob), bitmap: await createImageBitmap(blob), key: printKey(film, settings) };
      } catch (err) {
        if (tex && gl) gl.deleteTexture(tex);
        return null;
      }
    },

    async renderPositive(img, film, px, cssW, settings) {
      if (!init()) return null;
      let tex: WebGLTexture | null = null;
      try {
        const bm = await prepare(img, px.w, px.h);
        await idle();
        if (destroyed || !gl) return bm.close(), null;
        const b = begin(bm, px.w, px.h, cssW);
        tex = b.tex;
        bm.close();
        setStock(film, settings);
        const blob = await still(4, b.scale, 0);
        gl.deleteTexture(tex);
        return blob ? URL.createObjectURL(blob) : null;
      } catch {
        if (tex && gl) gl.deleteTexture(tex);
        return null;
      }
    },

    destroy() {
      destroyed = true;
      if (gl) gl.getExtension('WEBGL_lose_context')?.loseContext();
      gl = null;
      canvas = null;
    },
  };
  // Serialize every bake: they share one canvas and GL state across their awaits.
  for (const k of ['render', 'rebakePositive', 'renderPositive'] as const) {
    const inner = r[k] as (...a: unknown[]) => Promise<unknown>;
    (r as unknown as Record<string, unknown>)[k] = (...a: unknown[]) => exclusive(() => inner.apply(r, a));
  }
  return r;
}

// ---- Shared assets, generated once ----

/** A fine static grain tile for the blank film base (PNG, white noise with alpha). */
export async function makeGrainTile(): Promise<string | null> {
  const c = document.createElement('canvas');
  c.width = c.height = 160;
  const x = c.getContext('2d');
  if (!x) return null;
  const d = x.createImageData(160, 160);
  for (let i = 0; i < 160 * 160; i++) {
    const v = Math.random();
    d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = v > 0.5 ? 255 : 120;
    d.data[i * 4 + 3] = Math.round(Math.abs(v - 0.5) * 2 * 120);
  }
  x.putImageData(d, 0, 0);
  const blob = await new Promise<Blob | null>((res) => c.toBlob(res, 'image/png'));
  return blob ? URL.createObjectURL(blob) : null;
}

/**
 * The developer drop: an alpha "blob" (solid centre, organic noisy edge) that CSS
 * scales as a mask, and a faint ring image for the concentric ripples.
 */
export async function makeRippleAssets(): Promise<{ blob: string; ring: string } | null> {
  const N = 384;
  const mk = async (fn: (nx: number, ny: number, d: number) => number) => {
    const c = document.createElement('canvas');
    c.width = c.height = N;
    const x = c.getContext('2d');
    if (!x) return null;
    const d = x.createImageData(N, N);
    for (let j = 0; j < N; j++) {
      for (let i = 0; i < N; i++) {
        const nx = (i / (N - 1)) * 2 - 1, ny = (j / (N - 1)) * 2 - 1;
        const a = Math.min(1, Math.max(0, fn(nx, ny, Math.hypot(nx, ny))));
        const k = (j * N + i) * 4;
        d.data[k] = d.data[k + 1] = d.data[k + 2] = 255;
        d.data[k + 3] = Math.round(a * 255);
      }
    }
    x.putImageData(d, 0, 0);
    const blob = await new Promise<Blob | null>((res) => c.toBlob(res, 'image/png'));
    return blob ? URL.createObjectURL(blob) : null;
  };
  const wob = (nx: number, ny: number) =>
    (vnoise(nx * 2.2 + 5, ny * 2.2 + 5, 3) - 0.5) * 0.34 + (vnoise(nx * 5 + 9, ny * 5 + 9, 4) - 0.5) * 0.12;
  const blob = await mk((nx, ny, d) => 1 - smooth(Math.min(1, Math.max(0, (d + wob(nx, ny) - 0.5) / 0.46))));
  const ring = await mk((nx, ny, d) => {
    const dd = d + wob(nx, ny) * 0.5;
    const t = Math.abs(dd - 0.9) / 0.035;
    return t >= 1 ? 0 : (1 - smooth(t)) * (0.75 + 0.25 * vnoise(nx * 6, ny * 6, 11));
  });
  return blob && ring ? { blob, ring } : null;
}
