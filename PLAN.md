# Portfolio rebuild plan

Goal: a light, editorial, scroll-driven portfolio on Astro + GSAP.

## Direction update (2026-12-04): paper, with a photographer's eye

The projected-film look read as over-built. The site is now a normal, minimal website with photography flair: **light paper is the default**, like a print coming up under the enlarger. Work on branch `redesign/paper` (new work branches off `development`).

- **Look:** warm paper, ink, one accent; fine static grain. Photos are the only loud "film" element, each printed on its caption's stock (the chemistry lives in the photos, not the page).
- **Type (gallery/archive):** Inter Tight for headings and body, Instrument Serif italic only for `<em>` emphasis, Geist Mono for labels and captions, Caveat for margin notes.
- **Cut:** the dark light-leak backdrop (`FilmBackdrop`), the film rail (`FilmRail`), the "projector" mode, and the Super 8 strip.
- **Kept:** edge-print section labels, red-pen margin notes, sleeve captions, stock-printed photos (styles may change later).
- **Demoted** (still there, behind a key or the terminal): Enlarger (E), Darkroom (D), Negative (N), Blueprint (G), Terminal (`). Terminal rework comes later.
- **New photo strip ("film advance"):** horizontal strip, pinned; the centre frame is flat and sharp, frames leaving the gate curl slightly with halation and a light-leak fringe only at the curl. It rests, then ratchets one frame with a fast attack (scroll, ←/→, drag). Taken from the idea behind horizonx's glass-exit carousel, rebuilt in a film idiom.
- **Development transition ("bring a memory back to life"):** one continuous strip. Stages 01-04 play once, scrubbed by scroll over the first ~1.6 viewports of the pin (blank film with a sliding sheen, a developer drop whose ripple reveals faint latent shapes, colour negatives emerging, the light table switching on); mobile plays them as a ~3.5s sequence. Stage 05 plays per focused frame: a ~2.8s linear, soft-edged left-to-right sweep from the negative to the print (the noise dissolve read as blotchy), ~0.8s fade back on leaving. Nothing heavy runs during motion: `src/scripts/film/develop.ts` is an offline renderer (one hidden WebGL context) that bakes each frame's stills (latent, negative, light-table negative, positive with the stock look baked in) in idle time for the focused frame +-1 (+-2 when idle); transitions only blend them (opacity, CSS masks, one 2D canvas). The CSS stock filter is only the fallback (no WebGL, reduced motion). Clicking the focused frame (or Enter/Space) fires `photos:open` for the full-screen view. Debug: `?develop=<0..1>` freezes the intro, `?reveal=<0..1>` freezes the focused frame's dissolve.
- **Photo section is now a Kodak Disc (2026-12-04, `PhotosDisc.astro`):** a big disc negative hangs ~60% off the right edge; the pinned section turns it one notch per frame (scroll, arrows, drag, click). The frame at the gate (9 o'clock) develops on the disc (blank emulsion, developer ripple, latent, negative; ~1.3s, same offline renderer) and a print of it appears beside the disc as a negative that a linear, soft-edged left-to-right sweep (~2.6s) turns into the positive; click the print or gate frame for the full-screen view (portraits fit the screen height). Portrait shots sit sideways on the disc. **The 35mm strip above is saved**: `Photos.astro`, git tag `photos-strip`, viewable at `/lab/strip`; switch back with `PHOTOS` in `src/pages/index.astro`.
- **Keyboard layer:** `?` lists all shortcuts; pressing one flashes a small keycap toast; a keycap legend sits in the footer. S cycles the film stock.

The sections below record the earlier directions; where they conflict with this one, this one wins.

## Direction update (2026-11-13): projected film (superseded)

The default look is now **projected film**, after the spektrafilm banner: a near-black gate with blurred spectral light leaks (blue, red, pink, teal) behind everything, fine static grain, a vignette, and a faint warm halation on display type. Light gathers at the edges so the reading area stays dark, and nothing flickers (no dust, weave or re-rolled grain: they hurt readability). The leaks glide and change colour with scroll (`FilmBackdrop.astro`, one WebGL shader at half resolution). Their palette follows the stock picked in the enlarger. The light editorial look below survives as **Paper** mode (enlarger or `paper` in the terminal).

## Direction (decided 2026-11-12, now Paper mode)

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

## Tinkerer layer (added 2026-11-13, after spektrafilm)

- **Film pipeline in SVG filters** (`src/scripts/film/model.ts`, `FilmFilters.astro`): print curve (exposure + Y/M enlarger filters) → stock colour → halation. Each photo prints on the stock in its caption.
- **Enlarger** (E, or "Print" in the nav): pick a stock (Portra 400, Gold 200, Ektar 100, CineStill 800T, Tri-X 400) to re-print every frame and tint the page; exposure, Y/M filters, halation and grain sliders; live spectral-sensitivity and print-curve charts; test strip; room modes (Paper, Safelight, Negative).
- **Negative mode:** the page as a C-41 negative with an orange mask (enlarger or `negative` in the terminal).
- **Loupe:** removed in the paper redesign (it fought dragging the photo strip).
- **Blueprint** (G): 12-column grid, section outlines with sizes, live HUD (scroll, fps, viewport, trigger count).
- **Keys:** `S` stock (Shift+S back), `D` darkroom, `N` negative, `E` enlarger, `G` grid, `` ` `` terminal, `←/→` photos, `?` shortcut overlay; each shows a keycap toast. Footer legend on hover devices.
- **Terminal:** `stock`, `expose`, `enlarger`, `negative`, `grid`, `reset`.
- **Super 8 / film rail:** replaced in the paper redesign by the film-advance strip (see top).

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
- Photos: drop 16-bit TIFF masters in `scans/` (git-ignored), run `pnpm photos` to export full-resolution sRGB JPEGs (q92, 4:4:4, metadata stripped) to `src/assets/photos/`, then list them in `src/data/photos.ts`. Astro builds the AVIF/WebP sizes; sideways scans get a turn in `ROTATE` in `scripts/export-photos.mjs`
- `src/content/projects/*.md`: one file per project; put a `cover` image next to it when ready
- `src/scripts/motion/`: `core.ts` (GSAP + Lenis + per-page setup via `onPage`), `reveal.ts` (`data-reveal` attributes), `tokens.ts` (shared easing and timing)
- `src/components/`: one component per section, each with its own scroll script. `FilmBackdrop` and `FilmRail` were removed in the paper redesign

## Build order

1. ✅ Foundation: tokens, fonts, layout, motion core, data files
2. ✅ First pass of every home section, responsive (desktop + 375px checked)
3. ✅ Personality pass: film language, margin notes, photos, Now, terminal, darkroom
4. ◐ **Real content**: written from the resume + new AI role (2026-11-13). Still needed: Now details (book, album, camera, film), real film scans, production URL; optionally the startup's name
5. Case-study pages at `/work/[slug]` with View Transitions from the work list, plus a full `/photos` page
6. Polish: custom cursor on project images, short intro on first visit, hover states
7. QA: Lighthouse ≥ 90 on mobile, keyboard navigation, reduced motion, Safari and Firefox; deploy

## Needed from you

- Display name, role, a headline in your own words, and a short about statement
- 3–5 real projects: what it is, why it matters, stack, links, one good screenshot each
- Work history, socials, contact email, city and time zone
- ✅ 7 film scans added (2026-12-04); still need their film stock, place and year (`Film TBC` / `Place TBC` in `src/data/photos.ts`), and your Now details: book, album, camera and stock
