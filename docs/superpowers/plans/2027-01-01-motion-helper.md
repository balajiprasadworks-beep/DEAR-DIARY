# motion-helper Implementation Plan

**Goal:** a Claude Code plugin that writes and reviews Motion animations.
**Spec:** docs/superpowers/specs/2027-01-01-motion-helper-design.md
**Global constraints:** Motion 15.1.0, motion-v 2.15.0; unofficial; no MCP, hooks or agents; no Motion+ material; notes in our own words.
**Review focus:** reduced motion defaults to off; exit without a stable key; `m` inside strict LazyMotion; old `framer-motion` imports; server-rendered React files needing a client boundary.

- [ ] Task 1: `scripts/check-examples/` type-checks every `ts`, `tsx` and `vue` block under `motion-helper/`. Fails when there are none.
- [ ] Task 2: `write-motion` skill with `references/react.md`, `javascript.md`, `vue.md`. Check passes.
- [ ] Task 3: `review-motion` skill. Check passes.
- [ ] Task 4: manifest, marketplace entry, READMEs. `claude plugin validate` passes.
