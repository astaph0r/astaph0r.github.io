/**
 * The "development" transition: one WebGL canvas that develops a frame on
 * screen (latent emulsion -> orange-mask negative -> print on paper -> positive).
 * The curves are our own, in the spirit of a spectral film simulator: a per-dye
 * sigmoid density curve, highlights developing first, staggered dye layers,
 * then a print whose shadows appear first. At t = 1 the output is the source
 * image exactly, so the hand-off to the CSS positive is seamless.
 *
 * One context for the whole page. The canvas is moved into the frame being
 * developed, renders only while animating, and is removed afterwards. Any
 * failure (no WebGL, tainted texture, lost context) falls back to the CSS
 * crossfade by calling `onDone` straight away.
 */

const DURATION = 1800; // ms for t 0 -> 1
const MAX_BAKE_WIDTH = 1200;

const VERT = /* glsl */ `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;

const FRAG = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform sampler2D uTex;
uniform vec4 uCover;   // uv scale (xy) and offset (zw): object-fit: cover
uniform float uT;      // development progress 0..1
uniform float uBake;   // 1: fully developed negative, no grain
uniform float uSeed;   // grain re-seed, a few times over the animation
uniform float uGrainPx; // grain cell in device pixels

const float LN10 = 2.302585093;
// Negative dye layers: R/cyan, G/magenta, B/yellow
const vec3 DMAX = vec3(2.0, 1.8, 2.1);
const vec3 BASE = vec3(0.20, 0.62, 0.78);      // orange mask density
const vec3 START = vec3(0.0, 0.06, 0.12);      // artistic stagger: cyan, magenta, yellow
const float E0 = -0.742;                        // log10(0.18 + 1e-3): mid grey sits at mid density
const float GAMMA_NEG = 0.65;                   // midtone slope of density vs log exposure
const vec3 PAPER = vec3(0.949, 0.937, 0.914);   // #f2efe9
const vec3 MILKY = vec3(178.0, 176.0, 160.0) / 255.0;
const vec3 NEG_BASE_SRGB = vec3(220.0, 140.0, 105.0) / 255.0;

vec3 s2l(vec3 c) { return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(vec3(0.04045), c)); }
vec3 l2s(vec3 l) { l = clamp(l, 0.0, 1.0); return mix(l * 12.92, 1.055 * pow(l, vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), l)); }

float hash(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

void main() {
  vec2 uv = vUv * uCover.xy + uCover.zw;
  vec3 src = texture2D(uTex, uv).rgb;
  if (uBake < 0.5 && uT >= 1.0) { gl_FragColor = vec4(src, 1.0); return; }

  vec3 lin = s2l(src);
  vec3 logE = log(lin + 1e-3) / LN10;

  // ---- Negative: Dneg = Dmax * sigmoid(k * (logE - e0)), midtone slope GAMMA_NEG
  vec3 k = 4.0 * GAMMA_NEG / DMAX;
  vec3 Dfin = DMAX / (1.0 + exp(-k * (logE - E0)));
  // highlights develop first (high exposure reduces fastest); dye layers start staggered
  vec3 hi = smoothstep(vec3(-2.4), vec3(-0.1), logE);
  vec3 p = clamp((uT - 0.12 - START - 0.12 * (1.0 - hi)) / 0.22, 0.0, 1.0);
  p = 1.0 - (1.0 - p) * (1.0 - p);
  if (uBake > 0.5) p = vec3(1.0);
  vec3 trans = pow(vec3(10.0), -(Dfin * p + BASE));
  // scanner-style exposure normalisation: the bare base reads as NEG_BASE_SRGB,
  // and the gain eases up as density builds so the negative stays readable
  vec3 g0 = s2l(NEG_BASE_SRGB) / pow(vec3(10.0), -BASE);
  vec3 g1 = g0 * 3.6; // same balance as the bare base, so the orange mask survives
  float pm = (p.r + p.g + p.b) / 3.0;
  vec3 negS = l2s(trans * mix(g0, g1, pm));

  float clear = uBake > 0.5 ? 1.0 : smoothstep(0.07, 0.15, uT);          // milky emulsion clears to the base
  vec3 col = mix(MILKY, negS, clear);

  // ---- Print on paper (t 0.55 -> 1): shadows first, high contrast relaxing to final
  float tp = clamp((uT - 0.58) / 0.42, 0.0, 1.0);
  vec3 Df = clamp(-log(max(lin, vec3(1e-4))) / LN10, 0.0, 4.0);
  float gam = 1.0 + 1.5 * (1.0 - tp) * (1.0 - tp);   // ~2.5 early, 1 at the end
  vec3 Dc = max(vec3(0.0), 0.7 + (Df - 0.7) * gam);
  vec3 Dn = clamp(Df / 2.5, 0.0, 1.0);
  vec3 r = min(vec3(1.0), tp * (1.0 + 2.0 * Dn));    // larger density reaches 1 sooner
  r = pow(r, vec3(2.0));
  vec3 paperLin = mix(s2l(PAPER), vec3(1.0), smoothstep(0.5, 1.0, tp));
  vec3 printS = l2s(paperLin * pow(vec3(10.0), -(Dc * r)));

  float toPaper = uBake > 0.5 ? 0.0 : smoothstep(0.55, 0.63, uT);
  col = mix(col, printS, toPaper);

  // ---- Grain, proportional to how fast density is changing; stable per pixel
  if (uBake < 0.5) {
    float act = max(sin(3.14159265 * clamp((uT - 0.12) / 0.48, 0.0, 1.0)),
                    sin(3.14159265 * clamp((uT - 0.6) / 0.4, 0.0, 1.0)));
    float amp = 0.085 * act + 0.03 * (1.0 - clear);
    vec2 cell = floor(gl_FragCoord.xy / uGrainPx) + uSeed * vec2(37.1, 91.7);
    float n = hash(cell) + hash(cell + 17.3) - 1.0;
    float c = hash(cell + 5.7) - 0.5;
    col += (n + vec3(c, -c, c) * 0.25) * amp * (0.5 + 0.5 * (1.0 - abs(col.g * 2.0 - 1.0)));
  }
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}`;

export interface DevelopOptions {
  /** Freeze at this progress (0..1): render once, no animation, no hand-off. Debug only. */
  t?: number;
  /** Called when development finishes, or straight away if it cannot run (fallback). Not called on cancel. */
  onDone?: () => void;
}

export interface Developer {
  readonly supported: boolean;
  /** True while an animation is running */
  readonly busy: boolean;
  develop(frameEl: HTMLElement, opts?: DevelopOptions): void;
  cancel(): void;
  /** Render the developed negative once and bake it into the frame's negative layer */
  bakeNegative(frameEl: HTMLElement): Promise<boolean>;
  destroy(): void;
}

interface Run {
  frame: HTMLElement;
  tex: WebGLTexture;
  cover: [number, number, number, number];
  onDone?: () => void;
  freeze?: number;
  filter: string;
  t0: number;
  t: number;
}

// The stock's print filter belongs to the positive: it joins once the view has gone to paper
const FILTER_FROM = 0.63;
const applyFilter = (c: HTMLCanvasElement, r: Run) => {
  c.style.filter = r.t >= FILTER_FROM ? r.filter : '';
};

const ease = (u: number) => u + 0.3 * ((1 - (1 - u) * (1 - u)) - u); // mostly linear, a little ease-out

const posImg = (frame: HTMLElement) =>
  frame.querySelector<HTMLImageElement>('.dev--pos img.dev__img');
const boxOf = (frame: HTMLElement) => frame.querySelector<HTMLElement>('[data-develop]');

function waitForImage(img: HTMLImageElement): Promise<boolean> {
  const ok = () => img.complete && img.naturalWidth > 0;
  if (ok()) return Promise.resolve(true);
  img.loading = 'eager';
  return new Promise((resolve) => {
    const done = () => resolve(ok());
    img.addEventListener('load', done, { once: true });
    img.addEventListener('error', done, { once: true });
    setTimeout(done, 4000);
  });
}

export function createDeveloper(): Developer {
  let canvas: HTMLCanvasElement | null = null;
  let gl: WebGLRenderingContext | null = null;
  let prog: WebGLProgram | null = null;
  let loc: Record<string, WebGLUniformLocation | null> = {};
  let broken = false;
  let destroyed = false;
  let raf = 0;
  let token = 0;
  let run: Run | null = null;
  let pending: (() => void) | null = null; // onDone of a develop still waiting on its image

  const init = (): boolean => {
    if (broken || destroyed) return false;
    if (gl) return true;
    try {
      canvas = document.createElement('canvas');
      Object.assign(canvas.style, {
        position: 'absolute',
        inset: '0',
        width: '100%',
        height: '100%',
        display: 'block',
        zIndex: '3',
        pointerEvents: 'none',
      });
      canvas.setAttribute('aria-hidden', 'true');
      const ctx = canvas.getContext('webgl', { alpha: false, antialias: false, preserveDrawingBuffer: false });
      if (!ctx) throw new Error('no webgl');
      gl = ctx;
      const sh = (type: number, src: string) => {
        const s = gl!.createShader(type)!;
        gl!.shaderSource(s, src);
        gl!.compileShader(s);
        if (!gl!.getShaderParameter(s, gl!.COMPILE_STATUS)) throw new Error(gl!.getShaderInfoLog(s) || 'shader');
        return s;
      };
      prog = gl.createProgram()!;
      gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
      gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) || 'link');
      gl.useProgram(prog);
      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const a = gl.getAttribLocation(prog, 'aPos');
      gl.enableVertexAttribArray(a);
      gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
      for (const n of ['uTex', 'uCover', 'uT', 'uBake', 'uSeed', 'uGrainPx']) loc[n] = gl.getUniformLocation(prog, n);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      canvas.addEventListener('webglcontextlost', (e) => {
        e.preventDefault();
        broken = true;
        stop(true);
      });
      return true;
    } catch (err) {
      console.warn('[develop] WebGL unavailable, using CSS crossfade', err);
      broken = true;
      return false;
    }
  };

  /** Upload the image already cropped (object-fit: cover) and resampled to the canvas size by the browser's own scaler, so it matches the CSS image */
  const upload = (img: HTMLImageElement, w: number, h: number): WebGLTexture | null => {
    const g = gl!;
    const tex = g.createTexture()!;
    g.activeTexture(g.TEXTURE0);
    g.bindTexture(g.TEXTURE_2D, tex);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR);
    try {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const x = c.getContext('2d')!;
      x.imageSmoothingQuality = 'high';
      const ai = img.naturalWidth / img.naturalHeight;
      // draw the whole image scaled to cover (naturalWidth is density-corrected under srcset, so avoid source rects)
      const dw = ai > w / h ? h * ai : w;
      const dh = ai > w / h ? h : w / ai;
      x.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
      g.texImage2D(g.TEXTURE_2D, 0, g.RGB, g.RGB, g.UNSIGNED_BYTE, c);
    } catch (err) {
      console.warn('[develop] texture upload failed (tainted?), using CSS crossfade', err);
      g.deleteTexture(tex);
      return null;
    }
    return tex;
  };

  const COVER: Run['cover'] = [1, 1, 0, 0];

  const draw = (tex: WebGLTexture, cover: Run['cover'], t: number, bake: boolean) => {
    const g = gl!;
    g.viewport(0, 0, canvas!.width, canvas!.height);
    g.activeTexture(g.TEXTURE0);
    g.bindTexture(g.TEXTURE_2D, tex);
    g.uniform1i(loc.uTex, 0);
    g.uniform4f(loc.uCover, cover[0], cover[1], cover[2], cover[3]);
    g.uniform1f(loc.uT, t);
    g.uniform1f(loc.uBake, bake ? 1 : 0);
    g.uniform1f(loc.uSeed, Math.min(3, Math.floor(t * 4)));
    g.uniform1f(loc.uGrainPx, Math.max(1, canvas!.width / 900));
    g.drawArrays(g.TRIANGLES, 0, 3);
  };

  const layout = (box: HTMLElement) => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas!.width = Math.max(2, Math.round(box.clientWidth * dpr));
    canvas!.height = Math.max(2, Math.round(box.clientHeight * dpr));
  };

  /** Stop the running animation. `fallback`: still report done so the CSS positive shows. */
  const stop = (fallback: boolean) => {
    cancelAnimationFrame(raf);
    raf = 0;
    token++;
    const r = run;
    const wait = pending;
    run = null;
    pending = null;
    if (r && gl) gl.deleteTexture(r.tex);
    canvas?.remove();
    if (fallback) (r?.onDone ?? wait)?.();
  };

  const tick = (now: number) => {
    const r = run;
    if (!r || !gl) return;
    const u = Math.min(1, (now - r.t0) / DURATION);
    r.t = u >= 1 ? 1 : ease(u);
    draw(r.tex, r.cover, r.t, false);
    applyFilter(canvas!, r);
    if (u < 1) {
      raf = requestAnimationFrame(tick);
      return;
    }
    // Hand-off: show the CSS positive and drop the canvas in the same frame
    const { frame, onDone } = r;
    frame.classList.add('is-handoff');
    run = null;
    raf = 0;
    gl.deleteTexture(r.tex);
    onDone?.();
    canvas?.remove();
    requestAnimationFrame(() => requestAnimationFrame(() => frame.classList.remove('is-handoff')));
  };

  const dev: Developer = {
    get supported() {
      return !broken && !destroyed;
    },
    get busy() {
      return !!run && run.freeze === undefined;
    },

    develop(frame, opts = {}) {
      stop(false);
      const done = opts.onDone;
      const img = posImg(frame);
      const box = boxOf(frame);
      if (!img || !box || !init()) {
        done?.();
        return;
      }
      const my = token;
      pending = done ?? null;
      waitForImage(img).then((ok) => {
        if (my !== token || destroyed) return;
        pending = null;
        if (ok) {
          box.appendChild(canvas!);
          layout(box);
        }
        const tex = ok ? upload(img, canvas!.width, canvas!.height) : null;
        if (!tex) {
          canvas!.remove();
          done?.();
          return;
        }
        const filter = getComputedStyle(img).filter;
        const cover = COVER;
        run = { frame, tex, cover, onDone: done, freeze: opts.t, filter: filter === 'none' ? '' : filter, t0: performance.now(), t: opts.t ?? 0 };
        applyFilter(canvas!, run);
        draw(tex, cover, run.t, false);
        if (opts.t === undefined) raf = requestAnimationFrame((n) => ((run!.t0 = n), tick(n)));
      });
    },

    cancel() {
      stop(false);
    },

    async bakeNegative(frame) {
      const img = posImg(frame);
      const box = boxOf(frame);
      const neg = frame.querySelector<HTMLElement>('.dev--neg');
      const negImg = neg?.querySelector<HTMLImageElement>('img.dev__img');
      if (!img || !box || !neg || !negImg || !init() || dev.busy) return false;
      if (!(await waitForImage(img)) || dev.busy || destroyed || !gl) return false;
      let tex: WebGLTexture | null = null;
      let url = '';
      try {
        // the display size x DPR, but the layout may still be settling: never below 640 or above the source
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const want = Math.max(640, Math.round(box.clientWidth * dpr));
        const w = Math.min(MAX_BAKE_WIDTH, want, img.naturalWidth);
        canvas!.width = w;
        canvas!.height = Math.round((w * box.clientHeight) / box.clientWidth);
        tex = upload(img, canvas!.width, canvas!.height);
        if (!tex) return false;
        draw(tex, COVER, 0.6, true);
        url = canvas!.toDataURL('image/jpeg', 0.9);
      } catch (err) {
        console.warn('[develop] bake failed, keeping CSS invert', err);
      }
      if (tex) gl.deleteTexture(tex);
      if (run) {
        // a frozen debug frame shares the canvas: put it back
        layout(run.frame.querySelector<HTMLElement>('[data-develop]')!);
        draw(run.tex, run.cover, run.t, false);
      }
      if (!url) return false;
      negImg.removeAttribute('srcset');
      negImg.removeAttribute('sizes');
      negImg.src = url;
      neg.classList.add('is-baked');
      return true;
    },

    destroy() {
      stop(false);
      destroyed = true;
      if (gl) gl.getExtension('WEBGL_lose_context')?.loseContext();
      canvas?.remove();
      gl = null;
      canvas = null;
    },
  };
  return dev;
}
