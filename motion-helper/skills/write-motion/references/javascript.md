# Motion for JavaScript

Install `motion`. Import from `motion`. `motion/mini` has a smaller `animate` and
`animateSequence` for HTML/SVG styles.

Reduced motion is not automatic here: check `matchMedia` and skip movement.

```ts
import { animate, hover, inView, press, scroll, stagger } from "motion"

const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
const from = reduce ? 0 : 16

// Enter, staggered
animate(".card", { opacity: [0, 1], y: [from, 0] }, { delay: stagger(0.06) })

// Each gesture callback may return its own "end" handler
hover(".card", (element) => {
    if (reduce) return
    animate(element, { scale: 1.03 })
    return () => animate(element, { scale: 1 })
})
press("button", (element) => {
    animate(element, { opacity: 0.7 })
    return () => animate(element, { opacity: 1 })
})

// Play when scrolled into view
const stopInView = inView(
    "section",
    (element) => {
        animate(element, { opacity: [0, 1] })
    },
    { amount: 0.3 }
)

// Link to scroll position
const stopScroll = scroll(animate(".progress", { scaleX: [0, 1] }, { ease: "linear" }))

// Call on teardown
export function cleanup() {
    stopInView()
    stopScroll()
}
```

## Timelines

```ts
import { animate } from "motion"

const controls = animate([
    [".title", { opacity: [0, 1] }, { duration: 0.3 }],
    [".body", { opacity: [0, 1] }, { at: "-0.1" }],
])
controls.pause()
controls.play()
```
