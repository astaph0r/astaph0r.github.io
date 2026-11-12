# Portfolio rebuild plan

Goal: a light, editorial, scroll-driven portfolio on Astro + GSAP.

## Direction (decided 2026-11-12)

- **Look:** light editorial. Warm paper `#f2efe9`, near-black ink `#141414`, one vermilion accent `#d4441c` used sparingly. Instrument Serif for headlines (italic for emphasis), Geist for body text, Geist Mono for small labels. Thin rules, lots of whitespace, no boxes.
- **Feel:** scroll-driven. Scroll position, not time, drives most motion.
- **Dropped:** the March navy/salmon/gold neo-brutalist build. It is archived in `archive/march-2026/`, never shipped.
- **Stack:** Astro (static) + GSAP (ScrollTrigger, SplitText) + Lenis + Tailwind v4. No React. Astryx was removed.

## Personality: "contact sheet" (decided 2026-11-12)

Curious tinkerer meets analog film photographer. Voice: measured in headings and project write-ups, casual in the asides.

- **Film language:** section labels read like film edge print (`05A ▸ OFF THE CLOCK`), subtle static grain over the page, sprocket-strip dividers, photo captions like a negative sleeve (frame · stock · place, year).
- **Margin notes:** handwritten asides in red pen (Caveat) with arrows that draw themselves; text in `notes` in `src/data/site.ts`.
- **Hidden terminal:** press ` (or the footer button). Commands: help, whoami, ls, cd, now, contact, socials, darkroom, develop, plus a few easter eggs.
- **Darkroom mode:** `darkroom` in the terminal turns the site safelight red; remembered per visitor.
- **Music and the Now strip:** building / reading / listening, plus the roll in the camera (frames shot out of 36).

## Sections (home page)

| # | Section | Scroll behaviour |
|---|---|---|
| — | Nav | Hides on scroll down, returns on scroll up; 2px reading-progress line; live local clock |
| 0 | Hero | Headline rises line by line on load; drifts up and fades as you scroll away |
| 1 | About | Statement lights up word by word with scroll; pinned on desktop |
| 2 | Selected work | Sticky counter + project list follow the active project; images wipe in, then drift inside their frame |
| 3 | Experience | Each row's rule draws across as it enters |
| 4 | Capabilities | Two bands of large serif words slide in opposite directions with scroll |
| 5 | Photos | Three-column contact sheet; columns travel at different speeds (staggered parallax), images drift in their frames |
| 6 | Now | Building / reading / listening; roll counter frames expose one by one |
| 7 | Contact | Dark ink footer; headline reveal; email; socials; terminal button; back to top |

Reduced motion: no smooth scroll, no pinning, no scrub; everything is simply visible.

## Code map

- `src/data/site.ts`: all text content (name, headline, about, experience, capabilities, socials)
- `src/content/projects/*.md`: one file per project; put a `cover` image next to it when ready
- `src/scripts/motion/`: `core.ts` (GSAP + Lenis + per-page setup via `onPage`), `reveal.ts` (`data-reveal` attributes), `tokens.ts` (shared easing and timing)
- `src/components/`: one component per section, each with its own scroll script

## Build order

1. ✅ Foundation: tokens, fonts, layout, motion core, data files
2. ✅ First pass of every home section, responsive (desktop + 375px checked)
3. ✅ Personality pass: film language, margin notes, photos, Now, terminal, darkroom
4. ◐ **Real content**: drafted from GitHub + resume bullets (2026-11-12). Still needed: company names and dates, public email, LinkedIn URL, Now details, and real film scans to replace the Unsplash stand-ins
5. Case-study pages at `/work/[slug]` with View Transitions from the work list, plus a full `/photos` page
6. Polish: custom cursor on project images, short intro on first visit, hover states
7. QA: Lighthouse ≥ 90 on mobile, keyboard navigation, reduced motion, Safari and Firefox; deploy

## Needed from you

- Display name, role, a headline in your own words, and a short about statement
- 3–5 real projects: what it is, why it matters, stack, links, one good screenshot each
- Work history, socials, contact email, city and time zone
- 6–12 film scans for `src/assets/photos/` (with film stock, place, year), and your Now details: book, album, camera and stock
