import { motion } from "motion/react"
import { Bloom } from "./Bloom"

const FLOATERS = [
    { text: "☕ Warm chai", at: { top: "17%", left: "7%" } },
    { text: "😄 A good laugh", at: { top: "22%", right: "5%" } },
    { text: "🌧️ First rain", at: { top: "52%", left: "4%" } },
    { text: "💛 Amma's call", at: { top: "56%", right: "6%" } },
]

export function Intro({ done }: { done: () => void }) {
    const rise = (delay: number) => ({
        initial: { opacity: 0, y: 24 }, animate: { opacity: 1, y: 0 },
        transition: { delay, duration: 0.8, ease: [0.18, 0.74, 0.2, 1] as const },
    })
    return (
        <motion.div className="intro" exit={{ opacity: 0, scale: 1.08 }} transition={{ duration: 0.5 }} onClick={done}>
            <div className="ring" /><div className="ring ring-b" />
            <motion.div
                className="hero"
                initial={{ scale: 1.5, rotate: -8, y: 30 }} animate={{ scale: 1, rotate: 0, y: 0 }}
                transition={{ duration: 2.4, ease: [0.16, 0.79, 0.2, 1] }}
            >
                <div className="breathe"><Bloom size={250} delay={0.1} /></div>
            </motion.div>
            {FLOATERS.map((f, i) => (
                <motion.span key={f.text} className="floater" style={f.at} initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 1.5 + i * 0.18, type: "spring" }}>
                    <span style={{ animationDelay: `${i * 0.7}s` }}>{f.text}</span>
                </motion.span>
            ))}
            <div className="intro-words">
                <motion.h1 {...rise(1.2)}>Dear Diary</motion.h1>
                <motion.p {...rise(1.45)}>One good thing a day, my girl. Made for you.</motion.p>
                <motion.button className="keep" {...rise(1.7)} whileTap={{ scale: 0.96 }} onClick={done}>Open my diary</motion.button>
            </div>
        </motion.div>
    )
}
