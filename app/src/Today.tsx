import { AnimatePresence, animate, motion, useMotionValue, useTransform } from "motion/react"
import { useRef, useState } from "react"
import { Floating } from "./Floating"
import { addChip, addFeeling, allFeelings, arrange, choices, dayKey, fromKey, hide, isHard, orderedChips, prompt, removeEntry, saveEntry, type Entry, type Journal, type Mood } from "./journal"
import type { Note } from "./link"
import { Night } from "./Night"
import { readPref } from "./prefs"
import { reply } from "./replies"
import { SupportPopup } from "./SupportPopup"
import { Weather } from "./Weather"

const ICON: Record<string, string> = {
    Amma: "🌸", Achan: "🌳", Brother: "🤝", Balaji: "💌", Friends: "🎈", Classmates: "📚", Teacher: "✏️", Myself: "🪞", God: "🪔",
    Food: "🍛", "Call home": "📞", College: "🎓", Learning: "💡", "Small win": "🏆", Travel: "🚌", Rain: "🌧️", Rest: "😴", Laugh: "😄", Surprise: "🎁", Health: "🌿", Music: "🎵",
}
const CARDS = 5

const greeting = () => {
    const h = new Date().getHours()
    return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening"
}
const usedIds = (): string[] => { try { return JSON.parse(localStorage.getItem("replies") ?? "[]") } catch { return [] } }

type Props = { journal: Journal; save: (j: Journal) => boolean; date: string; setDate: (d: string) => void; notes: Note[]; onKept: (line: string) => void }

export function Today({ journal, save, date, setDate, notes, onKept }: Props) {
    const saved = journal.entries[date]
    const [mood, setMood] = useState<Mood | undefined>(saved?.mood)
    const [feeling, setFeeling] = useState(saved?.feeling)
    const [who, setWho] = useState(saved?.who ?? [])
    const [what, setWhat] = useState(saved?.what ?? [])
    const [text, setText] = useState(saved?.text ?? "")
    const [why, setWhy] = useState(saved?.why ?? "")
    const [status, setStatus] = useState("")
    const [[step, dir], setStep] = useState([0, 1])
    const [arranging, setArranging] = useState(false)
    const [adding, setAdding] = useState(false)
    const [word, setWord] = useState("")
    const [night, setNight] = useState(false)
    const [support, setSupport] = useState(false)
    const today = dayKey(new Date())
    const name = readPref("name")

    const x = useMotionValue(0)
    const tilt = useTransform(x, [-200, 200], [-9, 9])
    const swipe = useRef<{ x: number; y: number; on: boolean }>(undefined)
    const swiped = useRef(false)

    const go = (by: number) => {
        const next = step + by
        if (next < 0 || next >= CARDS) return
        if (by > 0 && !mood) return setStatus("Pick how your day felt first.")
        setStatus(""); setArranging(false); setAdding(false); setWord("")
        setStep([next, by])
    }
    const release = () => {
        const dx = x.get()
        if (swipe.current?.on && Math.abs(dx) > 70) go(dx < 0 ? 1 : -1)
        swipe.current = undefined
        void animate(x, 0, { type: "spring", stiffness: 400, damping: 30 })
    }

    /** Saves the day and returns the reply for it. */
    const store = (entry: Entry, tired: boolean) => {
        if (!save(saveEntry(journal, entry))) return setStatus("Your phone could not save this. Free some space, then try again.")
        const r = reply({ mood: entry.mood, who: entry.who, what: entry.what, text: `${entry.text} ${entry.why ?? ""}`, tired }, usedIds())
        if (r.support) setSupport(true)
        else try { localStorage.setItem("replies", JSON.stringify([r.id, ...usedIds()].slice(0, 60))) } catch { /* may repeat */ }
        return r
    }
    const entry = (m: Mood, more: Partial<Entry> = {}): Entry =>
        ({ date, mood: m, feeling, who, what, text: text.trim(), why: why.trim() || undefined, updatedAt: Date.now(), ...more })

    const keep = () => {
        if (!mood) return
        const r = store(entry(mood), false)
        if (r && !r.support) onKept(r.text)
    }
    const light = (helped?: string) => {
        const m = mood && isHard(mood) ? mood : "rainy"
        const more = helped ? { tired: true, text: text.trim() || helped } : { tired: true }
        setMood(m)
        const r = store(entry(m, more), !text.trim())
        return r ? (r.support ? "" : r.text) : undefined
    }

    const pickFeeling = (n: string) => {
        const found = allFeelings(journal).find((f) => f.name === n)!
        setFeeling(n); setMood(found.mood); setStatus("")
        if (isHard(found.mood)) setNight(true)
    }
    const saveFeeling = (m: Mood) => {
        const n = word.trim()
        if (!n) return setStatus("Type the feeling first.")
        const known = allFeelings(journal).find((f) => f.name.toLowerCase() === n.toLowerCase())
        save(addFeeling(journal, n, m, today))
        setFeeling(known?.name ?? n); setMood(known?.mood ?? m); setAdding(false); setWord("")
        setStatus(known ? "" : `“${n}” is set for today. It gets its own button tomorrow.`)
    }
    const addWho = () => {
        const n = word.trim()
        if (!n) return
        const next = addChip(journal, "who", n)
        save(next)
        const real = next.chips.who.find((c) => c.toLowerCase() === n.toLowerCase())!
        if (!who.includes(real)) setWho([...who, real])
        setAdding(false); setWord("")
    }

    const happy = Object.values(journal.entries).filter((e) => e.date !== date && e.text && !e.tired && !isHard(e.mood))
    const [memory] = useState(() => Math.random())

    const cards = [
        <>
            <p className="hello">{greeting()}{name && `, ${name}`}</p>
            <h1>{date === today ? "How was today?" : "How was that day?"}</h1>
            <input type="date" aria-label="Day" value={date} max={today} onChange={(e) => e.target.value && setDate(e.target.value)} />
            <Floating
                items={choices(journal, "feeling", today, feeling ? [feeling] : [])} picked={feeling ? [feeling] : []}
                icon={(n) => allFeelings(journal).find((f) => f.name === n)?.icon ?? "✨"} pick={pickFeeling}
                addLabel="add new feeling" add={() => setAdding(true)}
                arrange={(names) => save(arrange(journal, "feeling", names))} remove={(n) => save(hide(journal, "feeling", n, today))}
                arranging={arranging} setArranging={setArranging}
            />
            {adding && (
                <div className="adder">
                    <input aria-label="How do you feel?" placeholder="How do you feel?" maxLength={24} value={word} autoFocus onChange={(e) => setWord(e.target.value)} />
                    <span>It feels…</span>
                    <div className="chips">
                        <button type="button" className="chip" onClick={() => saveFeeling("sunny")}>Good</button>
                        <button type="button" className="chip" onClick={() => saveFeeling("cloudy")}>Okay</button>
                        <button type="button" className="chip" onClick={() => saveFeeling("rainy")}>Hard</button>
                    </div>
                </div>
            )}
            <button type="button" className="chip tired" onClick={() => setNight(true)}>🌙 I'm tired today</button>
        </>,
        <>
            <h1>Who was in it?</h1>
            <Floating
                items={choices(journal, "who", today, who)} picked={who} icon={(n) => ICON[n] ?? "✨"}
                pick={(n) => setWho(who.includes(n) ? who.filter((w) => w !== n) : [...who, n])}
                addLabel="add new person" add={() => setAdding(true)}
                arrange={(names) => save(arrange(journal, "who", names))} remove={(n) => save(hide(journal, "who", n, today))}
                arranging={arranging} setArranging={setArranging}
            />
            {adding && (
                <div className="adder">
                    <input aria-label="Name" placeholder="Their name" maxLength={24} value={word} autoFocus onChange={(e) => setWord(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") addWho() }} />
                    <button type="button" className="chip" onClick={addWho}>Add</button>
                </div>
            )}
        </>,
        <>
            <h1>What was it about?</h1>
            <div className="float">
                {orderedChips(journal, "what").map((c, i) => (
                    <span key={c} className="bob" style={{ animationDelay: `${-(i % 7) * 0.8}s` }}>
                        <button type="button" className="chip" aria-pressed={what.includes(c)} onClick={() => setWhat(what.includes(c) ? what.filter((w) => w !== c) : [...what, c])}>
                            <span aria-hidden="true">{ICON[c] ?? "✨"}</span> {c}
                        </button>
                    </span>
                ))}
            </div>
        </>,
        <>
            <label className="line">
                <span>{prompt(who, what)}</span>
                <textarea rows={6} value={text} onChange={(e) => setText(e.target.value)} />
            </label>
            <label className="line">
                <span>Why was it good?</span>
                <textarea rows={2} placeholder="Only if you feel like it" value={why} onChange={(e) => setWhy(e.target.value)} />
            </label>
        </>,
        <>
            <div className="postcard" data-mood={mood}>
                <div className="art">{mood && <Weather mood={mood} size={84} />}</div>
                <h2>{fromKey(date).toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" })}</h2>
                <p>{[feeling, ...who, ...what].filter(Boolean).join(" · ")}</p>
                {text && <p className="words"><em>{text}</em></p>}
            </div>
            <button type="button" className="keep" onClick={keep}>Keep it 🎉</button>
            {saved && (
                <button type="button" className="quiet" onClick={() => {
                    if (!window.confirm("Delete this day's entry?")) return
                    save(removeEntry(journal, date))
                    setMood(undefined); setFeeling(undefined); setWho([]); setWhat([]); setText(""); setWhy(""); setStep([0, -1]); setStatus("Deleted.")
                }}>Delete this entry</button>
            )}
        </>,
    ]

    return (
        <div className="deck-screen">
            <div className="petals" role="img" aria-label={`Card ${step + 1} of ${CARDS}`}>
                {cards.map((_, i) => <motion.i key={i} animate={{ scale: i <= step ? 1.25 : 0.8, opacity: i <= step ? 1 : 0.3 }} />)}
            </div>
            <div className="stack">
                <AnimatePresence mode="popLayout" initial={false} custom={dir}>
                    <motion.div
                        key={step} custom={dir} className="deal"
                        variants={{ in: (d: number) => ({ x: d * 340, opacity: 0, rotate: d * 8 }), at: { x: 0, opacity: 1, rotate: 0 }, out: (d: number) => ({ x: d * -340, opacity: 0, rotate: d * -8 }) }}
                        initial="in" animate="at" exit="out" transition={{ type: "spring", stiffness: 260, damping: 28 }}
                    >
                        <motion.div
                            className="qcard" data-card={step} data-mood={mood} style={{ x, rotate: tilt }}
                            onPointerDown={(e) => {
                                swiped.current = false
                                if (arranging || (e.target as Element).closest("input, textarea")) return
                                swipe.current = { x: e.clientX, y: e.clientY, on: false }
                            }}
                            onPointerMove={(e) => {
                                const s = swipe.current
                                if (!s || arranging) return
                                const dx = e.clientX - s.x
                                if (!s.on && Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(e.clientY - s.y)) { s.on = swiped.current = true }
                                if (s.on) x.set(dx)
                            }}
                            onPointerUp={release} onPointerLeave={release} onPointerCancel={release}
                            onClickCapture={(e) => { if (swiped.current) { e.stopPropagation(); e.preventDefault(); swiped.current = false } }}
                        >
                            {cards[step]}
                            <div className="hills" aria-hidden="true" />
                        </motion.div>
                    </motion.div>
                </AnimatePresence>
            </div>
            <p className="status" role="status">{status}</p>
            <div className="deck-nav">
                <button type="button" className="chip" disabled={step === 0} onClick={() => go(-1)}>Back</button>
                {step < CARDS - 1 && <button type="button" className="keep" onClick={() => go(1)}>Next</button>}
            </div>
            {night && (
                <Night
                    notes={notes} happy={happy[Math.floor(memory * happy.length)]} light={light}
                    back={() => setNight(false)}
                    done={() => { setNight(false); setStep([CARDS - 1, 1]) }}
                />
            )}
            {support && <SupportPopup close={() => setSupport(false)} />}
        </div>
    )
}
