---
name: confetti
description: This skill should be used when the user asks to "add confetti", "celebrate on success", "add a confetti burst", "fireworks effect" or to use canvas-confetti in a web page or app.
---

# Add confetti

canvas-confetti is a separate library from Motion (checked against 1.9.4). It runs in the
browser only.

1. Check `package.json`. Ask before adding `canvas-confetti` if the user did not name it.
   TypeScript projects also need `@types/canvas-confetti`.
2. Fire it from an event (a click, a completed action), not during render or on the server.
3. Always set `disableForReducedMotion: true`. It is off by default.
4. Keep it brief: one burst per success. Do not make it the only sign that the action
   worked.
5. For one page-wide burst, call `confetti()`. To contain it, call `confetti.create` once
   per canvas and reuse the instance; call `reset()` when the canvas is removed.
6. With `useWorker: true` the library owns the canvas: do not resize or draw on it.

## Burst from a button

```ts
import confetti from "canvas-confetti"

export function celebrate(button: HTMLElement) {
    const { left, top, width, height } = button.getBoundingClientRect()
    return confetti({
        particleCount: 80,
        spread: 70,
        origin: {
            x: (left + width / 2) / window.innerWidth,
            y: (top + height / 2) / window.innerHeight,
        },
        disableForReducedMotion: true,
    })
}
```

## Contained to a canvas, in React

```tsx
"use client"
import confetti from "canvas-confetti"
import { useEffect, useRef } from "react"

export function Celebration({ fire }: { fire: boolean }) {
    const canvas = useRef<HTMLCanvasElement>(null)
    const instance = useRef<confetti.CreateTypes | null>(null)

    useEffect(() => {
        if (!canvas.current) return
        instance.current = confetti.create(canvas.current, {
            resize: true,
            disableForReducedMotion: true,
        })
        return () => instance.current?.reset()
    }, [])

    useEffect(() => {
        if (fire) instance.current?.({ particleCount: 60, spread: 90 })
    }, [fire])

    return <canvas ref={canvas} style={{ width: "100%", height: 240 }} />
}
```

## Common options

| Option | Default | Effect |
|---|---|---|
| `particleCount` | 50 | Number of pieces |
| `spread` / `angle` | 45 / 90 | Width and direction, in degrees (90 is up) |
| `origin` | `{ x: 0.5, y: 0.5 }` | Start point as a fraction of the canvas |
| `startVelocity` | 45 | Launch speed |
| `ticks` | 200 | How long pieces last |
| `zIndex` | 100 | Stacking order of the page-wide canvas |

Custom shapes: `confetti.shapeFromPath`, `confetti.shapeFromText` (emoji).
