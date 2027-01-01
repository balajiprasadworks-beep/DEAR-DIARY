import { motion } from "motion/react"
import { useEffect, useRef, useState } from "react"

type Props = {
    items: string[]
    picked: string[]
    icon: (name: string) => string
    pick: (name: string) => void
    addLabel: string
    add: () => void
    arrange: (names: string[]) => void
    remove: (name: string) => void
    arranging: boolean
    setArranging: (on: boolean) => void
}

/** Drifting buttons. Hold one to drag them into a new order or remove them. */
export function Floating({ items, picked, icon, pick, addLabel, add, arrange, remove, arranging, setArranging }: Props) {
    const [drag, setDrag] = useState<string>()
    const [gone, setGone] = useState<string[]>([])
    const press = useRef<{ timer: ReturnType<typeof setTimeout>; x: number; y: number }>(undefined)
    const held = useRef(false)
    const latest = useRef(items)
    latest.current = items

    const cancel = () => { if (press.current) clearTimeout(press.current.timer) }
    useEffect(() => cancel, [])

    useEffect(() => {
        if (!drag) return
        const move = (e: PointerEvent) => {
            const over = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>("[data-name]")?.dataset.name
            const list = latest.current
            if (!over || over === drag || !list.includes(over)) return
            const next = list.filter((n) => n !== drag)
            next.splice(list.indexOf(over), 0, drag)
            latest.current = next
            arrange(next)
        }
        const up = () => setDrag(undefined)
        window.addEventListener("pointermove", move)
        window.addEventListener("pointerup", up)
        window.addEventListener("pointercancel", up)
        return () => {
            window.removeEventListener("pointermove", move)
            window.removeEventListener("pointerup", up)
            window.removeEventListener("pointercancel", up)
        }
    }, [drag, arrange])

    return (
        <>
            <div className={arranging ? "float arranging" : "float"}>
                {items.map((name, i) => (
                    <motion.span layout key={name} data-name={name} className="bob" style={{ animationDelay: `${-(i % 7) * 0.8}s` }}>
                        <button
                            type="button" className="chip" aria-pressed={picked.includes(name)}
                            style={{ opacity: gone.includes(name) ? 0.35 : 1 }}
                            onPointerDown={(e) => {
                                held.current = false
                                if (arranging) return setDrag(name)
                                cancel()
                                press.current = { x: e.clientX, y: e.clientY, timer: setTimeout(() => { held.current = true; setArranging(true) }, 500) }
                            }}
                            onPointerMove={(e) => { const p = press.current; if (p && Math.hypot(e.clientX - p.x, e.clientY - p.y) > 10) cancel() }}
                            onPointerUp={cancel} onPointerLeave={cancel} onPointerCancel={cancel}
                            onContextMenu={(e) => e.preventDefault()}
                            onClick={() => { if (!arranging && !held.current) pick(name) }}
                        >
                            <span aria-hidden="true">{icon(name)}</span> {name}
                        </button>
                        {arranging && !gone.includes(name) && (
                            <button type="button" className="cross" aria-label={`Remove ${name}`} onClick={() => { remove(name); setGone([...gone, name]) }}>✕</button>
                        )}
                    </motion.span>
                ))}
                {!arranging && <span className="bob"><button type="button" className="chip add" onClick={add}>+ {addLabel}</button></span>}
            </div>
            {arranging && (
                <div className="arrange-bar">
                    <p>Drag to reorder. Removed ones leave from tomorrow.</p>
                    <button type="button" className="keep" onClick={() => setArranging(false)}>Done</button>
                </div>
            )}
        </>
    )
}
