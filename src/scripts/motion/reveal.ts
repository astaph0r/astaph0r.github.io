/**
 * Declarative reveals. Add to any element:
 *
 *   data-reveal="lines"   text rises line by line from a mask (headings, paragraphs)
 *   data-reveal="chars"   text rises char by char from a mask (display type)
 *   data-reveal="fade"    fades and lifts (cards, small UI)
 *   data-reveal="clip"    wipes in from the bottom with clip-path (images, panels)
 *   data-reveal="stagger" fades and lifts each direct child in turn (lists, grids)
 *
 * Options:
 *   data-reveal-delay="0.2"  seconds
 *   data-reveal-now          play on load instead of on scroll (above-the-fold content)
 *
 * With reduced motion, everything is simply shown.
 */
import { gsap, onPage, SplitText } from './core';
import { duration, ease, revealStart, stagger } from './tokens';

type Kind = 'lines' | 'chars' | 'fade' | 'clip' | 'stagger';

function trigger(el: HTMLElement) {
  return el.hasAttribute('data-reveal-now') ? undefined : { trigger: el, start: revealStart, once: true };
}

function reveal(el: HTMLElement, kind: Kind): (() => void) | void {
  const delay = Number(el.dataset.revealDelay ?? 0);
  const scrollTrigger = trigger(el);
  gsap.set(el, { visibility: 'visible' });

  switch (kind) {
    case 'lines':
    case 'chars': {
      const split = SplitText.create(el, {
        type: kind === 'chars' ? 'lines,chars' : 'lines',
        mask: kind,
        linesClass: 'split-line',
        charsClass: 'split-char',
        autoSplit: true, // re-split after font load / resize, keeping the tween in sync
        aria: 'auto',
        onSplit(self) {
          return gsap.from(kind === 'chars' ? self.chars : self.lines, {
            yPercent: 110,
            duration: kind === 'chars' ? duration.base : duration.slow,
            ease: ease.out,
            stagger: kind === 'chars' ? stagger.chars : stagger.lines,
            delay,
            scrollTrigger,
          });
        },
      });
      return () => split.revert();
    }
    case 'clip':
      gsap.fromTo(
        el,
        { clipPath: 'inset(100% 0% 0% 0%)' },
        { clipPath: 'inset(0% 0% 0% 0%)', duration: duration.slow, ease: ease.inOut, delay, scrollTrigger },
      );
      return;
    case 'stagger':
      gsap.from(el.children, {
        y: 32,
        autoAlpha: 0,
        duration: duration.base,
        ease: ease.out,
        stagger: stagger.items,
        delay,
        scrollTrigger,
      });
      return;
    case 'fade':
    default:
      gsap.from(el, { y: 32, autoAlpha: 0, duration: duration.base, ease: ease.out, delay, scrollTrigger });
  }
}

onPage(({ motion }) => {
  const els = gsap.utils.toArray<HTMLElement>('[data-reveal]');
  if (!motion) {
    gsap.set(els, { visibility: 'visible' });
    return;
  }
  const cleanups = els.map((el) => reveal(el, (el.dataset.reveal as Kind) || 'fade'));
  return () => cleanups.forEach((fn) => fn?.());
});
