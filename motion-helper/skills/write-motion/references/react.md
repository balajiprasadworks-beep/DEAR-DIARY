# Motion for React

Install `motion`. Import from `motion/react`.

| Need | Use | Import from |
|---|---|---|
| Animated elements, hooks | `motion`, `AnimatePresence` | `motion/react` |
| Animated element in a Server Component | `import * as motion` | `motion/react-client` |
| Smaller bundle | `m` with `LazyMotion` | `motion/react-m`, `motion/react` |

Files that use hooks or event handlers under a server-rendering router need `"use client"`.

## Enter, gesture, exit

Exit needs `AnimatePresence` to stay mounted while its child is removed, and each direct
child needs a stable `key` (an id, not an array index).

```tsx
import { AnimatePresence, MotionConfig, motion } from "motion/react"

export function Toasts({ items }: { items: { id: string; text: string }[] }) {
    return (
        <MotionConfig reducedMotion="user">
            <ul>
                <AnimatePresence mode="popLayout">
                    {items.map((item) => (
                        <motion.li
                            key={item.id}
                            layout
                            initial={{ opacity: 0, y: 12 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.95 }}
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                            transition={{ type: "spring", visualDuration: 0.3, bounce: 0.2 }}
                        >
                            {item.text}
                        </motion.li>
                    ))}
                </AnimatePresence>
            </ul>
        </MotionConfig>
    )
}
```

`reducedMotion="user"` turns off transform and layout animation for people who ask for
reduced motion; opacity and colour still animate. Place it once near the app root.

`mode`: `"sync"` (default), `"wait"` (one child at a time), `"popLayout"` (exiting child
leaves the layout at once; a custom child component must forward its ref).

## Variants and stagger

```tsx
import { motion, stagger, type Variants } from "motion/react"

const list: Variants = {
    hidden: {},
    show: { transition: { delayChildren: stagger(0.08) } },
}
const row: Variants = { hidden: { opacity: 0 }, show: { opacity: 1 } }

export const Menu = () => (
    <motion.ul variants={list} initial="hidden" animate="show">
        <motion.li variants={row}>One</motion.li>
        <motion.li variants={row}>Two</motion.li>
    </motion.ul>
)
```

## Scroll-linked and motion values

Motion values update without re-rendering. Do not copy them into React state.

```tsx
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from "motion/react"

export function Hero() {
    const { scrollYProgress } = useScroll()
    const scaleX = useSpring(scrollYProgress, { stiffness: 100, damping: 30 })
    const y = useTransform(scrollYProgress, [0, 1], [0, -80])
    const reduce = useReducedMotion()

    return (
        <>
            <motion.div style={{ scaleX, originX: 0, height: 4 }} />
            <motion.h1 style={{ y: reduce ? 0 : y }}>Title</motion.h1>
        </>
    )
}
```

Values passed through `style` are not covered by `MotionConfig`'s `reducedMotion`;
check `useReducedMotion` yourself.

## Imperative sequences

```tsx
import { stagger, useAnimate } from "motion/react"
import { useEffect } from "react"

export function Intro() {
    const [scope, animate] = useAnimate<HTMLDivElement>()
    useEffect(() => {
        const controls = animate("span", { opacity: [0, 1] }, { delay: stagger(0.05) })
        return () => controls.stop()
    }, [animate])
    return (
        <div ref={scope}>
            <span>a</span>
            <span>b</span>
        </div>
    )
}
```

## Smaller bundle

`m` renders without animation features until `LazyMotion` supplies them. With `strict`,
using `motion.*` inside throws in development. Use `domAnimation` for animation and gestures, `domMax`
when drag or layout animation is needed.

```tsx
import { LazyMotion, domAnimation } from "motion/react"
import * as m from "motion/react-m"

export const Fade = () => (
    <LazyMotion features={domAnimation} strict>
        <m.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} />
    </LazyMotion>
)
```
