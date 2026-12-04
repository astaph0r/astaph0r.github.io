# Agent guide

Portfolio site: Astro (static) + GSAP + Lenis + Tailwind v4, a light paper site with a photographer's eye. Direction, sections, code map and build order live in `PLAN.md`; read it before starting work.

## Branches

New work branches off `development`. The paper redesign lives on `redesign/paper` and is still in progress: keep committing related work (including the film strip) there until it is merged into `development`.

## How work is split between models

**Opus thinks, Sonnet builds, Haiku fetches.**

- **Opus (main session)** plans, makes design and architecture decisions, reviews results and talks to the user. It does not do large grunt work itself.
- **Sonnet subagents** write and edit code, and do exploration that needs understanding.
- **Haiku subagents** do mechanical lookups: grepping, finding files, listing where something is used, reading a page or a doc and pulling out facts.

### Which model for which job

| Job | Agent | Model |
|---|---|---|
| Find where something lives, list usages, grep across files, collect facts from files or a web page | `Explore` (or `web-fetch` for URLs) | `haiku` |
| Understand how something works across the codebase, summarise a third-party repo, trace a bug's cause | `Explore` | `sonnet` |
| Write or edit code (components, shaders, styles, scripts) | `general-purpose` | `sonnet` |
| Mechanical edits with no judgement (rename across files, update a list of strings) | `general-purpose` | `haiku` |
| Weigh several design directions at once, independently review tricky logic | `general-purpose` | `opus` (rare) |

Rules of thumb:
- If the task's answer is "where" or "what's there", use Haiku. If it's "how" or "why", or it needs taste, use Sonnet.
- Give a code-writing agent the concrete plan: files to change, the behaviour wanted, constraints from `PLAN.md` (reduced motion, desktop + 375px, paper look and the darkroom/negative modes).
- Independent chunks of work (e.g. two unrelated components) go to parallel agents in one message; never let two agents edit the same file at once.
- Small things stay inline: a one-line fix, reading one known file or a single grep is cheaper than delegating.

### After a subagent returns

Opus checks the result before reporting to the user: read the diff, run `pnpm check` and `pnpm build` when code changed, and for visual changes take Playwright screenshots (`playwright-cli`, dev server on `localhost:4321`) at desktop and 375px.
