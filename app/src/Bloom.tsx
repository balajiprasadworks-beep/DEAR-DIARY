import { motion } from "motion/react"
import { useId } from "react"

const PETAL = "M100 132C70 112 72 66 100 34C128 66 130 112 100 132Z"
const LAYERS = [
    { angles: [-96, -64, 64, 96], scale: 1, from: "#f7b7c9", to: "#b0447f", delay: 0 },
    { angles: [-44, -22, 22, 44], scale: 0.96, from: "#ffd3dc", to: "#d4608f", delay: 0.15 },
    { angles: [-12, 12, 0], scale: 0.86, from: "#fff3ee", to: "#ee8fae", delay: 0.3 },
]

/** The lotus: petals unfurl from closed to open. */
export function Bloom({ size = 200, delay = 0 }: { size?: number; delay?: number }) {
    const id = useId().replace(/:/g, "")
    return (
        <svg width={size} height={size} viewBox="0 0 200 200" aria-hidden="true" style={{ overflow: "visible" }}>
            <defs>
                {LAYERS.map((l, i) => (
                    <linearGradient key={i} id={`${id}p${i}`} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0" stopColor={l.from} />
                        <stop offset="1" stopColor={l.to} />
                    </linearGradient>
                ))}
                <radialGradient id={`${id}glow`}>
                    <stop offset="0" stopColor="#ffe6a3" stopOpacity=".95" />
                    <stop offset="1" stopColor="#ffe6a3" stopOpacity="0" />
                </radialGradient>
            </defs>
            <motion.circle cx="100" cy="95" r="95" fill={`url(#${id}glow)`} initial={{ opacity: 0 }} animate={{ opacity: 0.85 }} transition={{ delay, duration: 1.6 }} />
            <motion.ellipse cx="100" cy="146" rx="70" ry="13" fill="#5f9d86" opacity=".55" initial={{ scaleX: 0.4 }} animate={{ scaleX: 1 }} transition={{ delay, duration: 1 }} />
            {LAYERS.map((l, i) =>
                l.angles.map((angle) => (
                    <g key={`${i}:${angle}`} transform={`translate(100 132) scale(${l.scale}) translate(-100 -132)`}>
                        <motion.path
                            d={PETAL} fill={`url(#${id}p${i})`} stroke="#fff" strokeOpacity=".7" strokeWidth="1.2"
                            style={{ originX: 0.5, originY: 1 }}
                            initial={{ rotate: 0, scale: 0.3, opacity: 0 }}
                            animate={{ rotate: angle * 0.82, scale: 1, opacity: 0.95 }}
                            transition={{ delay: delay + l.delay, type: "spring", visualDuration: 1.4, bounce: 0.25 }}
                        />
                    </g>
                ))
            )}
            <motion.path
                d="M100 128c-11-8-17-13-17-21a9 9 0 0 1 17-4 9 9 0 0 1 17 4c0 8-6 13-17 21Z" fill="#f2b84b"
                style={{ originX: 0.5, originY: 0.5 }}
                initial={{ scale: 0 }} animate={{ scale: [0, 1.25, 1] }} transition={{ delay: delay + 0.8, duration: 0.7 }}
            />
        </svg>
    )
}
