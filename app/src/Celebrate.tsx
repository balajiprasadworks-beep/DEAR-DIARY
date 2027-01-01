import confetti from "canvas-confetti"
import { motion } from "motion/react"
import { useEffect, useState } from "react"
import { Bloom } from "./Bloom"
import { Bubble } from "./Bubble"
import { readPref } from "./prefs"

const heart = confetti.shapeFromPath({ path: "M12 21C5 15 2 12 2 8a5 5 0 0 1 10-1 5 5 0 0 1 10 1c0 4-3 7-10 13z" })
const petal = confetti.shapeFromPath({ path: "M8 0C14 6 14 14 8 20C2 14 2 6 8 0z" })
const colors = ["#d4608f", "#f7b7c9", "#f2b84b", "#a78bda", "#6fb598"]

export function Celebrate({ line, close, offerBackup }: { line: string; close: () => void; offerBackup?: () => Promise<boolean> }) {
    const [saved, setSaved] = useState<boolean>()
    useEffect(() => {
        const party = { petals: [petal], hearts: [heart], stars: ["star" as const], confetti: ["square" as const, "circle" as const] }[readPref("party") as "petals"] ?? [petal]
        const base = { shapes: party, colors, scalar: 1.5, zIndex: 60, disableForReducedMotion: true }
        const timers = [
            setTimeout(() => void confetti({ ...base, particleCount: 60, spread: 90, startVelocity: 38, origin: { y: 0.55 } }), 350),
            setTimeout(() => void confetti({ ...base, particleCount: 35, angle: 60, spread: 60, origin: { x: 0, y: 0.75 } }), 750),
            setTimeout(() => void confetti({ ...base, particleCount: 35, angle: 120, spread: 60, origin: { x: 1, y: 0.75 } }), 950),
            setTimeout(() => void confetti({ ...base, particleCount: 40, spread: 160, startVelocity: 12, gravity: 0.4, ticks: 320, origin: { y: -0.05 } }), 1300),
        ]
        return () => { timers.forEach(clearTimeout); confetti.reset() }
    }, [])

    return (
        <motion.div className="celebrate" role="dialog" aria-modal="true" aria-label="Entry kept" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="rays" />
            <div className="breathe"><Bloom size={230} delay={0.1} /></div>
            <motion.h2 initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.7, type: "spring", bounce: 0.5 }}>Kept, love.</motion.h2>
            <Bubble text={line} />
            <motion.button autoFocus className="keep" onClick={close} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.4 }}>Love you</motion.button>
            {offerBackup && (
                <motion.div className="backup-offer" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 2 }}>
                    {saved ? <span role="status">Backup made.</span> : (
                        <>
                            <span>{saved === false ? "Backup was not saved." : "Keep a spare copy, just in case, love?"}</span>
                            <button className="chip" onClick={async () => setSaved(await offerBackup())}>Back up now</button>
                        </>
                    )}
                </motion.div>
            )}
        </motion.div>
    )
}
