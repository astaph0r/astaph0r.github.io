# Agent guide

Portfolio site: Astro (static) + GSAP + Lenis + Tailwind v4, themed as analog film. Direction, sections, code map and build order live in `PLAN.md`; read it before starting work.

## How work is split between models

**Opus thinks, Sonnet executes.**

- **Opus (main session)** plans, makes design and architecture decisions, reviews results and talks to the user. It does not do the grunt work itself when that work is large.
- **Sonnet subagents** do the execution: writing and editing code, and the searching (grepping, reading many files, finding where things live).

### When to spawn a subagent

- **Search or exploration** that is more than a quick lookup (several files, unknown location, "how does X work across the codebase"): use the `Explore` agent with `model: "sonnet"`.
- **Writing code**: once the plan is clear, hand implementation to a `general-purpose` agent with `model: "sonnet"`. Give it the concrete plan: files to change, the behaviour wanted, constraints from `PLAN.md` (reduced motion, desktop + 375px, film look vs Paper mode).
- **Independent chunks** of work (e.g. two unrelated components) can go to parallel Sonnet agents in one message.
- **Small things stay inline**: a one-line fix, reading one known file or a single grep is cheaper to do directly than to delegate.

### Opus subagents

Only for specific thinking tasks that benefit from being parallelized, e.g. weighing several design directions at once or independently reviewing a tricky piece of logic. Never for plain search or code writing.

### After a subagent returns

Opus checks the result (read the diff, run `pnpm build` or `pnpm check` when code changed) before reporting to the user.
