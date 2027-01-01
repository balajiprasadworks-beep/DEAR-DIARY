---
name: review-motion
description: This skill should be used when the user asks to "review my animations", "audit Motion usage", "why is my exit animation not working", "why is this animation janky", or to check Framer Motion or motion-v code for mistakes.
---

# Review Motion animations

Read-only unless the user asks for fixes. Search for imports of `motion`, `motion/*`,
`framer-motion` and `motion-v`, then read each file that uses them. Check:

| Check | Problem | Fix |
|---|---|---|
| Exit never runs | `AnimatePresence` unmounts with the child, or the direct child has no stable `key` | Keep the wrapper mounted; key by id |
| Reduced motion | No `MotionConfig reducedMotion="user"`, `useReducedMotion` or media query (the default is `"never"`) | Add one; also guard `style`-driven motion values |
| Jank | Animating `width`, `height`, `top`, `left`, `margin` | Use `transform` or `layout` |
| Re-renders | Motion value copied to React state, or created during render without a hook | Use `useMotionValue`, `useTransform` |
| `LazyMotion strict` | `motion.*` used inside it | Use `m.*` from `motion/react-m` |
| Missing features | Drag or `layout` with `domAnimation` | Use `domMax` |
| Server rendering | Hooks in a Server Component | `"use client"`, or `motion/react-client` for elements only |
| Leaks | `scroll`, `inView` or `animate` in an effect with no cleanup | Return the stop function |
| Old package | `framer-motion` imports | Note `motion/react` as optional; do not call it a bug |

Confirm behaviour in the installed version under `node_modules` before reporting a
version-dependent finding.

Report a table ordered by user impact: file and line, problem, fix. Separate what was
confirmed by reading code from what needs checking in a browser. If nothing is wrong, say so.
