/**
 * A tiny film model for the browser, loosely after spektrafilm
 * (github.com/andreavolpato/spektrafilm), which simulates film from
 * manufacturer datasheets. This is a toy version of the same pipeline:
 *
 *   scene -> exposure (EV) -> enlarger filters (Y / M) -> print curve -> stock colour -> halation
 *
 * Every stage becomes one SVG filter primitive, so photos are re-printed live
 * in the browser. Pure functions only: used at build time (initial filters)
 * and in the browser (the enlarger panel).
 */

export type StockId = 'portra400' | 'gold200' | 'ektar100' | 'cinestill800t' | 'trix400';

export interface Stock {
  id: StockId;
  name: string;
  iso: number;
  kind: 'Colour negative' | 'Tungsten negative' | 'B&W negative';
  note: string;
  /** steepness of the print curve; higher = more contrast */
  contrast: number;
  /** curve midpoint (0..1); lower = brighter mids */
  pivot: number;
  /** black point lift: film blacks are never fully black */
  lift: number;
  saturation: number;
  /** per-channel gain and offset applied after the curve (colour of the stock) */
  gain: [number, number, number];
  offset: [number, number, number];
  /** default halation strength 0..1 (CineStill has no anti-halation layer) */
  halation: number;
  /** grain multiplier for the page overlay */
  grain: number;
  /** light-leak palette for the projected backdrop: deep base, main leak, hot leak, rare accent */
  leaks: [string, string, string, string];
  /** spectral sensitivity peaks (nm) and widths, for the datasheet plot */
  spectral: Array<{ peak: number; width: number; channel: 'r' | 'g' | 'b' | 'k' }>;
}

export const stocks: Stock[] = [
  {
    id: 'portra400',
    name: 'Portra 400',
    iso: 400,
    kind: 'Colour negative',
    note: 'Soft contrast, warm skin, forgiving highlights.',
    contrast: 3.4,
    pivot: 0.5,
    lift: 0.07,
    saturation: 0.76,
    gain: [1.03, 1.0, 0.93],
    offset: [0.015, 0.01, 0],
    halation: 0.18,
    grain: 1,
    leaks: ['#1a2f8c', '#c8361c', '#b8305e', '#3a2a7a'],
    spectral: [
      { peak: 450, width: 32, channel: 'b' },
      { peak: 545, width: 34, channel: 'g' },
      { peak: 645, width: 30, channel: 'r' },
    ],
  },
  {
    id: 'gold200',
    name: 'Gold 200',
    iso: 200,
    kind: 'Colour negative',
    note: 'Golden-hour in a box. Yellows lean in.',
    contrast: 4.0,
    pivot: 0.48,
    lift: 0.055,
    saturation: 0.9,
    gain: [1.07, 1.0, 0.86],
    offset: [0.02, 0.01, -0.01],
    halation: 0.2,
    grain: 1.15,
    leaks: ['#5a2008', '#e0601a', '#f5b040', '#9a2030'],
    spectral: [
      { peak: 455, width: 30, channel: 'b' },
      { peak: 550, width: 36, channel: 'g' },
      { peak: 640, width: 34, channel: 'r' },
    ],
  },
  {
    id: 'ektar100',
    name: 'Ektar 100',
    iso: 100,
    kind: 'Colour negative',
    note: 'Fine grain, punchy colour, deep blues.',
    contrast: 4.8,
    pivot: 0.5,
    lift: 0.03,
    saturation: 1.06,
    gain: [1.02, 1.0, 0.99],
    offset: [0, 0, 0.005],
    halation: 0.1,
    grain: 0.55,
    leaks: ['#122c9a', '#d42020', '#d83a6e', '#2a3aa0'],
    spectral: [
      { peak: 445, width: 26, channel: 'b' },
      { peak: 548, width: 28, channel: 'g' },
      { peak: 650, width: 26, channel: 'r' },
    ],
  },
  {
    id: 'cinestill800t',
    name: 'CineStill 800T',
    iso: 800,
    kind: 'Tungsten negative',
    note: 'Cinema film without the remjet: red halos round every light.',
    contrast: 4.2,
    pivot: 0.52,
    lift: 0.075,
    saturation: 0.86,
    gain: [0.93, 1.0, 1.1],
    offset: [0, 0.005, 0.03],
    halation: 0.85,
    grain: 1.5,
    leaks: ['#064a66', '#e0281a', '#ff7a3a', '#0aa0a8'],
    spectral: [
      { peak: 460, width: 34, channel: 'b' },
      { peak: 550, width: 32, channel: 'g' },
      { peak: 660, width: 28, channel: 'r' },
    ],
  },
  {
    id: 'trix400',
    name: 'Tri-X 400',
    iso: 400,
    kind: 'B&W negative',
    note: 'Gritty, contrasty, panchromatic. The classic.',
    contrast: 6.2,
    pivot: 0.5,
    lift: 0.045,
    saturation: 0,
    gain: [1.0, 0.99, 0.97],
    offset: [0.005, 0.004, 0],
    halation: 0.12,
    grain: 1.7,
    leaks: ['#2a2a2a', '#9a9a9a', '#e0e0e0', '#555555'],
    spectral: [{ peak: 540, width: 95, channel: 'k' }],
  },
];

export const stockById = Object.fromEntries(stocks.map((s) => [s.id, s])) as Record<StockId, Stock>;

/** Match a free-text film name ("HP5+", "Portra 160") to the closest simulated stock. */
export function stockFor(film: string): StockId {
  if (/tri-?x|hp5|delta|fp4|t-?max|kentmere|pan/i.test(film)) return 'trix400';
  if (/cinestill|800t|vision/i.test(film)) return 'cinestill800t';
  if (/ektar/i.test(film)) return 'ektar100';
  if (/gold|colorplus|ultramax/i.test(film)) return 'gold200';
  return 'portra400';
}

/** Print settings the visitor controls in the enlarger. */
export interface PrintSettings {
  /** 'as-shot' = every frame on its own stock; otherwise re-print everything on this one */
  print: 'as-shot' | StockId;
  /** exposure compensation in stops, -2..+2 */
  ev: number;
  /** enlarger filter shifts, -5..+5: +Y warmer, +M more magenta */
  y: number;
  m: number;
  /** halation strength 0..1; null = the stock's own */
  halation: number | null;
  /** grain multiplier 0..2 */
  grain: number;
}

export const defaultSettings: PrintSettings = { print: 'as-shot', ev: 0, y: 0, m: 0, halation: null, grain: 1 };

const sigmoid = (x: number) => 1 / (1 + Math.exp(-x));

/** Per-channel exposure gain after enlarger filters. */
export function channelGains(s: PrintSettings): [number, number, number] {
  const e = 2 ** (s.ev * 0.45); // stops in a display-referred space, gently
  return [e * (1 + 0.012 * s.y + 0.012 * s.m), e * (1 + 0.006 * s.y - 0.035 * s.m), e * (1 - 0.04 * s.y + 0.012 * s.m)];
}

/** The print response: scene value 0..1 -> print value 0..1 for one channel. */
export function response(stock: Stock, x: number, gain = 1) {
  const k = stock.contrast;
  const p = stock.pivot;
  const lo = sigmoid(-k * p);
  const hi = sigmoid(k * (1 - p));
  const s = (sigmoid(k * (x * gain - p)) - lo) / (hi - lo);
  const v = stock.lift + (1 - stock.lift - 0.035) * s; // lifted blacks, soft highlight roll-off
  return Math.min(1, Math.max(0, v));
}

/** feFuncX tableValues for one channel. */
export function curveTable(stock: Stock, gain: number, samples = 24) {
  return Array.from({ length: samples + 1 }, (_, i) => response(stock, i / samples, gain).toFixed(4)).join(' ');
}

/** feColorMatrix values: saturation around Rec.709 luma, then the stock's colour gain and offset. */
export function colourMatrix(stock: Stock) {
  const l = [0.2126, 0.7152, 0.0722];
  const sat = stock.saturation;
  const rows: number[][] = [0, 1, 2].map((i) => {
    const row = l.map((w, j) => ((1 - sat) * w + (i === j ? sat : 0)) * stock.gain[i]);
    return [...row, 0, stock.offset[i]];
  });
  rows.push([0, 0, 0, 1, 0]);
  return rows.map((r) => r.map((v) => +v.toFixed(4)).join(' ')).join('  ');
}

/** Halation: highlights -> red-orange glow mask. Alpha rises only in the brightest ~20%. */
export const halationMatrix = '0 0 0 0 1  0 0 0 0 0.22  0 0 0 0 0.06  1.4 2.8 0.4 0 -3.6';

/** Spectral sensitivity at wavelength nm for one layer (normalised Gaussian). */
export function sensitivity(peak: number, width: number, nm: number) {
  return Math.exp(-((nm - peak) ** 2) / (2 * width ** 2));
}

export function effectiveHalation(stock: Stock, s: PrintSettings) {
  return s.halation ?? stock.halation;
}
