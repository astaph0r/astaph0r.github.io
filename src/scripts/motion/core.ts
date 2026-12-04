/**
 * Motion core: GSAP plugins, Lenis smooth scroll, and per-page setup/teardown.
 *
 * Components register a setup function with `onPage()`. Every setup runs on
 * each page load (including Astro View Transition navigations) inside a
 * gsap.matchMedia() context, so all tweens and ScrollTriggers it creates are
 * reverted automatically on navigation, on breakpoint change, and when the
 * visitor toggles reduced motion.
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import Lenis from 'lenis';
import { scrollLerp } from './tokens';

gsap.registerPlugin(ScrollTrigger, SplitText);

export interface MotionContext {
  /** false when the visitor prefers reduced motion: no pinning, no smooth scroll, fades only */
  motion: boolean;
  /** >= 1024px wide */
  desktop: boolean;
  lenis: Lenis | null;
}

type Cleanup = () => void;
type Setup = (ctx: MotionContext) => void | Cleanup;

const setups: Setup[] = [];
let mm: gsap.MatchMedia | null = null;
let lenis: Lenis | null = null;

/** Register a setup that runs on every page load. Query the DOM inside it and return early if your elements are absent. */
export function onPage(setup: Setup) {
  setups.push(setup);
  // Late registration (module loaded after the first page-load): run now.
  if (mm) {
    mm.revert();
    start();
  }
}

export function getLenis() {
  return lenis;
}

/** Smooth-scroll to an element or offset; falls back to native when Lenis is off. */
export function scrollTo(target: string | HTMLElement | number) {
  if (lenis) {
    lenis.scrollTo(target, { offset: 0 });
    return;
  }
  if (typeof target === 'number') window.scrollTo({ top: target });
  else (typeof target === 'string' ? document.querySelector(target) : target)?.scrollIntoView();
}

function startLenis(): Cleanup {
  lenis = new Lenis({ lerp: scrollLerp, anchors: true, autoRaf: false });
  lenis.on('scroll', ScrollTrigger.update);
  const raf = (time: number) => lenis?.raf(time * 1000);
  gsap.ticker.add(raf);
  gsap.ticker.lagSmoothing(0);
  return () => {
    gsap.ticker.remove(raf);
    lenis?.destroy();
    lenis = null;
  };
}

function start() {
  mm = gsap.matchMedia();
  mm.add(
    {
      motion: '(prefers-reduced-motion: no-preference)',
      reduce: '(prefers-reduced-motion: reduce)',
      desktop: '(min-width: 1024px)',
    },
    (context) => {
      const { motion, desktop } = context.conditions as { motion: boolean; desktop: boolean };
      document.documentElement.classList.toggle('motion', motion);

      // Build every trigger at the top of the page, then jump back. If the page
      // loads mid-scroll (reload, deep link), `once` triggers that are already
      // passed would otherwise complete and kill themselves while later triggers
      // are still being created, which corrupts ScrollTrigger's internal list.
      const restoreY = window.scrollY;
      if (restoreY) window.scrollTo(0, 0);

      const cleanups: Cleanup[] = [];
      if (motion) cleanups.push(startLenis());

      const ctx: MotionContext = { motion, desktop, lenis };
      for (const setup of setups) {
        try {
          const cleanup = setup(ctx);
          if (cleanup) cleanups.push(cleanup);
        } catch (err) {
          console.error('[motion] setup failed', err);
        }
      }

      // One measurement pass after every section has registered its triggers,
      // in page order so pinned sections push later triggers correctly.
      // Never call ScrollTrigger.refresh() from inside a setup.
      ScrollTrigger.sort();
      ScrollTrigger.refresh();

      if (restoreY) {
        if (lenis) lenis.scrollTo(restoreY, { immediate: true, force: true });
        else window.scrollTo(0, restoreY);
        ScrollTrigger.update();
      }
      return () => cleanups.reverse().forEach((fn) => fn());
    },
  );
  (window as unknown as { __motionReady: boolean }).__motionReady = true;
}

function stop() {
  mm?.revert();
  mm = null;
}

// Astro fires astro:page-load on first load and after every View Transition swap.
document.addEventListener('astro:page-load', start);
document.addEventListener('astro:before-swap', stop);

export { gsap, ScrollTrigger, SplitText };
