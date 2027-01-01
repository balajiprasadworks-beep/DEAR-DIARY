import { TellHim } from "./TellHim"
import { motion } from "motion/react"
import { useEffect, useRef, useState } from "react"
import { Bubble } from "./Bubble"
import type { Entry } from "./journal"
import type { Note } from "./link"
import { chooseLetter, markOpened } from "./letters"
import { VoiceNote } from "./VoiceNote"

const HELPED = ["Chai ☕", "A bath 🛁", "Sleep 😴", "A song 🎵", "Nothing today"]

type Props = { date: string; onVoice: (has: boolean) => void; notes: Note[]; happy?: Entry; light: (helped?: string) => string | undefined; back: () => void; done: () => void }

/** For tired and hard days: one thing to hold, then the app looks after her. */
export function Night({ date, onVoice, notes, happy, light, back, done }: Props) {
    const [helped, setHelped] = useState<string>()
    const [holding, setHolding] = useState(false)
    const [line, setLine] = useState<string>()
    const [failed, setFailed] = useState(false)
    const [showMemory, setShowMemory] = useState(false)
    const [letter] = useState(() => chooseLetter(notes))
    const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
    const lit = line !== undefined

    const stop = () => { clearTimeout(timer.current); setHolding(false) }
    const finish = () => {
        stop()
        const r = light(helped)
        if (r === undefined) setFailed(true)
        else { setLine(r); if (letter) markOpened(letter.id) }
    }
    const start = () => {
        if (lit) return
        setHolding(true)
        timer.current = setTimeout(finish, 3000)
    }
    useEffect(() => stop, [])

    return (
        <motion.div className="night" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1.2 }}>
            <div className="stars" aria-hidden="true">{Array.from({ length: 40 }, (_, i) => <i key={i} style={{ left: `${(i * 37) % 100}%`, top: `${(i * 53) % 100}%`, animationDelay: `${-(i % 9)}s` }} />)}</div>
            <h1>{lit ? "Sleep well, love." : "Come, rest."}</h1>
            {!lit && <p role="status">{failed ? "Your phone couldn't save this, love. Free some space and try again." : "Hold the lamp for three seconds, slowly."}</p>}
            {line && <Bubble text={line} />}
            <button
                type="button" className={`lamp${holding ? " holding" : ""}${lit ? " lit" : ""}`} aria-label="Light the lamp and save today"
                onPointerDown={start} onPointerUp={stop} onPointerLeave={stop} onPointerCancel={stop}
                onContextMenu={(e) => e.preventDefault()}
                onKeyDown={(e) => { if (e.key === "Enter" && !lit) finish() }}
            >🪔</button>
            {!lit && (
                <>
                    <p className="small">Did one small thing help? Only if you like.</p>
                    <div className="chips">
                        {HELPED.map((h) => <button type="button" key={h} className="chip" aria-pressed={helped === h} onClick={() => setHelped(helped === h ? undefined : h)}>{h}</button>)}
                    </div>
                    <VoiceNote date={date} onChange={onVoice} />
                    <button type="button" className="quiet" onClick={back}>Not yet, go back</button>
                </>
            )}
            {lit && (
                <>
                    {letter && (
                        <motion.div className="letter" initial={{ y: -60, opacity: 0, rotate: -6 }} animate={{ y: 0, opacity: 1, rotate: 0 }} transition={{ delay: 0.8, duration: 1.2 }}>
                            <span aria-hidden="true">✉️</span>
                            <p>{letter.body}</p>
                        </motion.div>
                    )}
                    {happy && !showMemory && <button type="button" className="quiet" onClick={() => setShowMemory(true)}>Remind me of a happy day</button>}
                    {happy && showMemory && <div className="letter"><p>{happy.text}</p></div>}
                    <TellHim kind="hug" label="🤗 I want a hug" text="I could use a hug." />
                    <button type="button" className="keep" onClick={done}>Goodnight, love you</button>
                </>
            )}
        </motion.div>
    )
}
