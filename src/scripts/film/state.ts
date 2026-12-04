/**
 * Print settings and page mode, shared by the enlarger panel, the terminal and
 * keyboard shortcuts. Persisted per visitor; the inline script in BaseLayout
 * applies the CSS side before first paint.
 */
import {
  channelGains,
  curveTable,
  defaultSettings,
  effectiveHalation,
  stockById,
  stocks,
  type PrintSettings,
  type StockId,
} from './model';

const KEY = 'print';
/** projector = the default dark, projected-film look; paper = a light contact print */
export type Mode = 'projector' | 'darkroom' | 'negative' | 'paper';

function load(): PrintSettings {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? { ...defaultSettings, ...JSON.parse(raw) } : { ...defaultSettings };
  } catch {
    return { ...defaultSettings };
  }
}

let settings = load();
const listeners = new Set<(s: PrintSettings) => void>();

export const getSettings = () => settings;

export function setSettings(patch: Partial<PrintSettings>) {
  settings = { ...settings, ...patch };
  // A new stock brings its own halation unless one was set in the same call
  if ('print' in patch && !('halation' in patch)) settings.halation = null;
  try {
    localStorage.setItem(KEY, JSON.stringify(settings));
  } catch {
    /* storage unavailable: settings last for this page view */
  }
  apply();
}

export const resetSettings = () => setSettings({ ...defaultSettings });

export function subscribe(fn: (s: PrintSettings) => void) {
  listeners.add(fn);
  return () => void listeners.delete(fn);
}

/** The stock that sets the page-level look (text halation, test strip). */
export function pageStock(s = settings) {
  return stockById[s.print === 'as-shot' ? 'portra400' : s.print];
}

export function isStock(id: string): id is StockId {
  return id in stockById;
}

/** Push settings into the DOM: root attributes, CSS variables and every SVG film filter. */
export function apply() {
  const root = document.documentElement;
  if (settings.print === 'as-shot') delete root.dataset.print;
  else root.dataset.print = settings.print;
  root.style.setProperty('--grain', String(settings.grain));
  root.style.setProperty('--halation', String(effectiveHalation(pageStock(), settings)));

  const gains = channelGains(settings);
  for (const stock of stocks) {
    const filter = document.getElementById(`film-${stock.id}`);
    if (!filter) continue;
    filter.querySelectorAll<SVGElement>('[data-curve] > *').forEach((fn, i) => {
      fn.setAttribute('tableValues', curveTable(stock, gains[i]));
    });
    filter.querySelector('[data-halo-strength] > feFuncA')?.setAttribute('slope', String(effectiveHalation(stock, settings) * 1.4));
  }
  listeners.forEach((fn) => fn(settings));
}

export function getMode(): Mode {
  return (document.documentElement.dataset.mode as Mode) || 'projector';
}

export function setMode(mode: Mode) {
  const root = document.documentElement;
  if (mode === 'projector') delete root.dataset.mode;
  else root.dataset.mode = mode;
  try {
    localStorage.setItem('mode', mode);
  } catch {
    /* storage unavailable */
  }
  listeners.forEach((fn) => fn(settings));
}

/** True while the visitor is typing somewhere, so single-key shortcuts stay out of the way. */
export function isTyping(e: KeyboardEvent) {
  const el = e.target instanceof Element ? e.target : document.body;
  return !!el.closest('input, textarea, select, [contenteditable="true"]') || e.metaKey || e.ctrlKey || e.altKey;
}

// Filters live in the page body, so re-apply after every View Transition swap
document.addEventListener('astro:page-load', apply);
