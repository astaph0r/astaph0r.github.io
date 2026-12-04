/**
 * Shared motion language. Every timeline should pull from here so the site
 * reads as one system. Mirrors --ease-* in src/styles/global.css.
 */
export const ease = {
  out: 'expo.out', // reveals, entrances
  inOut: 'power3.inOut', // wipes, page-level transitions
  soft: 'power2.out', // hovers, small UI
} as const;

export const duration = {
  fast: 0.35,
  base: 0.9,
  slow: 1.3,
} as const;

export const stagger = {
  chars: 0.025,
  lines: 0.09,
  items: 0.08,
} as const;

/** ScrollTrigger start for one-shot reveals */
export const revealStart = 'top 85%';

/** Lenis smoothing; lower = floatier */
export const scrollLerp = 0.1;
