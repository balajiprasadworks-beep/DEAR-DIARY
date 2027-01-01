import { AnimatePresence, motion } from "motion/react"
import { useEffect, useState } from "react"

/** A message that types, arrives, and leaves. Tap it to keep it. */
export function Bubble({ text }: { text: string }) {
    const [stage, setStage] = useState<"typing" | "shown" | "gone">("typing")
    const [held, setHeld] = useState(false)
    useEffect(() => {
        const t = setTimeout(() => setStage("shown"), 1200)
        return () => clearTimeout(t)
    }, [])
    useEffect(() => {
        if (stage !== "shown" || held) return
        const t = setTimeout(() => setStage("gone"), 9000)
        return () => clearTimeout(t)
    }, [stage, held])
    return (
        <div className="bubble-slot" role="status">
            <AnimatePresence mode="wait">
                {stage !== "gone" && (
                    <motion.button
                        type="button" key={stage} className="bubble" onClick={() => setHeld(true)}
                        initial={{ opacity: 0, scale: 0.6, y: 12 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.9 }}
                        style={{ originX: 0, originY: 1 }}
                    >
                        {stage === "typing" ? <span className="dots" aria-label="typing"><i /><i /><i /></span> : text}
                    </motion.button>
                )}
            </AnimatePresence>
        </div>
    )
}
