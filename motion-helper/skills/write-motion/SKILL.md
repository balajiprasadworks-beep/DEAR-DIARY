---
name: write-motion
description: This skill should be used when the user asks to "animate this", "add a transition", "add a Motion animation", "use Framer Motion", or to build gestures, springs, enter/exit, layout or scroll-linked effects in React, Vue or plain JavaScript with the Motion library.
---

# Write Motion animations

1. Read `package.json`. Identify the framework and the installed package and version
   (`motion`, `framer-motion` or `motion-v`). The references were checked against
   motion 15.1.0 and motion-v 2.15.0. If the installed major version differs, confirm
   APIs in `node_modules` before using them.
2. Read the one reference that matches: `references/react.md`, `references/javascript.md`
   or `references/vue.md`.
3. Follow the project's existing Motion conventions. Do not migrate imports or add
   dependencies unasked.
4. Prefer the smallest tool: a CSS transition for a simple hover or colour change;
   Motion for springs, exit, layout, gestures or scroll linking.
5. Animate `transform` and `opacity` where possible. Use `layout` for size and position
   changes instead of animating `width`, `height`, `top` or `left`.
6. Handle reduced motion. Motion does not respect the OS setting unless told to.
7. Run the project's type check or build, then say what was not checked visually.
