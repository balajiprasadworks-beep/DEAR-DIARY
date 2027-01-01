import { AnimatePresence, animate, motion, useMotionValue, useTransform } from "motion/react"
import { useEffect, useRef, useState } from "react"
import { Floating } from "./Floating"
import { addChip, addFeeling, allFeelings, arrange, choices, dayKey, fromKey, hide, isHard, nextDay, prompt, removeEntry, saveEntry, type Entry, type Journal, type Mood } from "./journal"
import type { Note } from "./link"
import { Night } from "./Night"
import { readPref, writePref } from "./prefs"
import { reply } from "./replies"
import { slot } from "./profile"
import { VoiceNote } from "./VoiceNote"
import { dropVoice, getVoice } from "./voice"
import { SupportPopup } from "./SupportPopup"
import { Weather } from "./Weather"

const ICON: Record<string, string> = {
    Amma: "🌸", Achan: "🌳", Brother: "🤝", Balaji: "💌", Friends: "🎈", Classmates: "📚", Teacher: "✏️", Myself: "🪞", God: "🪔",
    Food: "🍛", "Call home": "📞", College: "🎓", Learning: "💡", "Small win": "🏆", Travel: "🚌", Rain: "🌧️", Rest: "😴", Laugh: "😄", Surprise: "🎁", Health: "🌿", Music: "🎵",
}

const greeting = () => {
    const h = new Date().getHours()
    return h < 12 ? "Good morning, love" : h < 17 ? "Hi, pretty" : "Hey, my girl"
}
const usedIds = (): string[] => { try { return JSON.parse(localStorage.getItem(slot("replies")) ?? "[]") } catch { return [] } }

type Props = { journal: Journal; save: (j: Journal) => boolean; date: string; setDate: (d: string) => void; notes: Note[]; partner?: string; onKept: (line: string) => void }

export function Today({ journal, save, date, setDate, notes, partner, onKept }: Props) {
    const saved = journal.entries[date]
    const [mood, setMood] = useState<Mood | undefined>(saved?.mood)
    const [feeling, setFeeling] = useState(saved?.feeling)
    const [who, setWho] = useState(saved?.who ?? [])
    const [what, setWhat] = useState(saved?.what ?? [])
    const [text, setText] = useState(saved?.text ?? "")
    const [why, setWhy] = useState(saved?.why ?? "")
    const [shared, setShared] = useState(!!saved?.shared)
    const [status, setStatus] = useState("")
    const [voice, setVoice] = useState(!!saved?.voice)
    // A note recorded but not yet kept is still there when she comes back.
    useEffect(() => { void getVoice(date).then((b) => setVoice(!!b)).catch(() => {}) }, [date])
    const [[step, dir], setStep] = useState([0, 1])
    const [arranging, setArranging] = useState(false)
    const [adding, setAdding] = useState(false)
    const [word, setWord] = useState("")
    const [night, setNight] = useState(false)
    const [support, setSupport] = useState(false)
    const today = dayKey(new Date())
    const name = readPref("name")
    const [emoji, setEmoji] = useState("")
    const [kinds] = useState(() => [0, 1, 2, 3, 4].filter((k) => !(k === 1 && readPref("hideWho")) && !(k === 2 && readPref("hideWhat"))))
    const CARDS = kinds.length
    const ask = (i: number, fallback: string) => readPref(`q${i}`) || fallback
    // Only after a night she lit the lamp, and only until she answers or skips.
    const before = Object.keys(journal.entries).find((d) => nextDay(d) === today && journal.entries[d].tired)
    const [skipped, setSkipped] = useState(() => readPref("skipYesterday") === today)

    const x = useMotionValue(0)
    const tilt = useTransform(x, [-200, 200], [-9, 9])
    const swipe = useRef<{ x: number; y: number; on: boolean }>(undefined)
    const swiped = useRef(false)

    const go = (by: number) => {
        const next = step + by
        if (next < 0 || next >= CARDS) return
        if (by > 0 && !mood) return setStatus("Tell me how it felt first, love.")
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
        if (!save(saveEntry(journal, entry))) return setStatus("Your phone couldn't save this, love. Free some space and try again.")
        const r = reply({ mood: entry.mood, feeling: entry.feeling, who: entry.who, what: entry.what, text: `${entry.text} ${entry.why ?? ""}`, tired }, usedIds())
        if (r.support) setSupport(true)
        else try { localStorage.setItem(slot("replies"), JSON.stringify([r.id, ...usedIds()].slice(0, 60))) } catch { /* may repeat */ }
        return r
    }
    const entry = (m: Mood, more: Partial<Entry> = {}): Entry =>
        ({ date, mood: m, feeling, who, what, text: text.trim(), why: why.trim() || undefined, voice: voice || undefined, shared: shared || undefined, updatedAt: Date.now(), ...more })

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
        if (!n) return setStatus("Type the feeling first, pretty.")
        const known = allFeelings(journal).find((f) => f.name.toLowerCase() === n.toLowerCase())
        save(addFeeling(journal, n, m, today))
        setFeeling(known?.name ?? n); setMood(known?.mood ?? m); setAdding(false); setWord("")
        setStatus(known ? "" : `“${n}” is set for today. It gets its own button tomorrow.`)
    }
    const addName = (kind: "who" | "what") => {
        const n = word.trim()
        if (!n) return
        const next = addChip(journal, kind, n)
        const real = next.chips[kind].find((c) => c.toLowerCase() === n.toLowerCase())!
        save(emoji.trim() ? { ...next, icons: { ...next.icons, [real]: emoji.trim() } } : next)
        const [list, set] = kind === "who" ? [who, setWho] : [what, setWhat]
        if (!list.includes(real)) set([...list, real])
        setAdding(false); setWord(""); setEmoji("")
    }
    const picker = (kind: "who" | "what", picked: string[], set: (v: string[]) => void, addLabel: string) => (
        <>
            <Floating
                items={choices(journal, kind, today, picked)} picked={picked} icon={(n) => journal.icons?.[n] ?? ICON[n] ?? "✨"}
                pick={(n) => set(picked.includes(n) ? picked.filter((w) => w !== n) : [...picked, n])}
                addLabel={addLabel} add={() => setAdding(true)}
                arrange={(names) => save(arrange(journal, kind, names))} remove={(n) => save(hide(journal, kind, n, today))}
                arranging={arranging} setArranging={setArranging}
            />
            {adding && (
                <div className="adder">
                    <input aria-label="Name" placeholder={kind === "who" ? "Their name" : "What was it?"} maxLength={24} value={word} autoFocus onChange={(e) => setWord(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") addName(kind) }} />
                    <input type="text" className="emoji" aria-label="Emoji, optional" placeholder="🙂" maxLength={8} value={emoji} onChange={(e) => setEmoji(e.target.value)} />
                    <button type="button" className="chip" onClick={() => addName(kind)}>Add</button>
                </div>
            )}
        </>
    )

    const happy = Object.values(journal.entries).filter((e) => e.date !== date && e.text && !e.tired && !isHard(e.mood))
    const [memory] = useState(() => Math.random())

    const cards = [
        <>
            <p className="hello">{greeting()}{name && `, ${name}`}</p>
            <h1>{date === today ? ask(0, "How was my girl today?") : "How was that day, love?"}</h1>
            {date === today && before && !skipped && (
                <p className="yesterday">
                    <span>Anything about yesterday you want to tell me?</span>
                    <button type="button" className="chip" onClick={() => { writePref("skipYesterday", today); setDate(before) }}>Yes</button>
                    <button type="button" className="quiet" onClick={() => { writePref("skipYesterday", today); setSkipped(true) }}>Skip</button>
                </p>
            )}
            <input type="date" aria-label="Day" value={date} max={today} onChange={(e) => e.target.value && setDate(e.target.value)} />
            <Floating
                items={choices(journal, "feeling", today, feeling ? [feeling] : [])} picked={feeling ? [feeling] : []}
                icon={(n) => allFeelings(journal).find((f) => f.name === n)?.icon ?? "✨"} pick={pickFeeling}
                addLabel="add your own feeling" add={() => setAdding(true)}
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
            <button type="button" className="chip tired" onClick={() => setNight(true)}>🌙 I'm tired, babe</button>
        </>,
        <>
            <h1>{ask(1, "Who was in your day?")}</h1>
            {picker("who", who, setWho, "add new person")}
        </>,
        <>
            <h1>{ask(2, "What was it all about?")}</h1>
            {picker("what", what, setWhat, "add new topic")}
        </>,
        <>
            <label className="line">
                <span>{ask(3, prompt(who, what))}</span>
                <textarea rows={6} value={text} onChange={(e) => setText(e.target.value)} />
            </label>
            <label className="line">
                <span>What made it good?</span>
                <textarea rows={2} placeholder="Only if you feel like it, no pressure" value={why} onChange={(e) => setWhy(e.target.value)} />
            </label>
            <VoiceNote date={date} onChange={setVoice} />
        </>,
        <>
            <div className="postcard" data-mood={mood}>
                <div className="art">{mood && <Weather mood={mood} size={84} />}</div>
                <h2>{fromKey(date).toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" })}</h2>
                <p>{[feeling, ...who, ...what].filter(Boolean).join(" · ")}</p>
                {text && <p className="words"><em>{text}</em></p>}
                {voice && <p>🎙️ Voice note</p>}
            </div>
            {partner && (
                <label className="share">
                    <span><strong>Share this day with {partner}</strong><small>{shared ? "💞 They can read this day once it's kept" : "🔒 Only you can read it"}</small></span>
                    <input type="checkbox" role="switch" checked={shared} onChange={(e) => {
                        setShared(e.target.checked)
                        // On a kept day the switch takes effect at once, without keeping again.
                        if (saved) save(saveEntry(journal, { ...saved, shared: e.target.checked || undefined, updatedAt: Date.now() }))
                    }} />
                </label>
            )}
            <button type="button" className="keep" onClick={keep}>Keep it, love 🎉</button>
            {saved && (
                <button type="button" className="quiet" onClick={() => {
                    if (!window.confirm("Delete this day, love? It won't come back.")) return
                    save(removeEntry(journal, date))
                    void dropVoice(date); setVoice(false)
                    setMood(undefined); setShared(false); setFeeling(undefined); setWho([]); setWhat([]); setText(""); setWhy(""); setStep([0, -1]); setStatus("Deleted.")
                }}>Delete this entry</button>
            )}
        </>,
    ]

    return (
        <div className="deck-screen">
            <div className="petals" role="img" aria-label={`Card ${step + 1} of ${CARDS}`}>
                {kinds.map((_, i) => <motion.i key={i} animate={{ scale: i <= step ? 1.25 : 0.8, opacity: i <= step ? 1 : 0.3, rotate: (i - (CARDS - 1) / 2) * 16 }} />)}
            </div>
            <div className="stack">
                <AnimatePresence mode="popLayout" initial={false} custom={dir}>
                    <motion.div
                        key={step} custom={dir} className="deal"
                        variants={{ in: (d: number) => ({ x: d * 340, opacity: 0, rotate: d * 8 }), at: { x: 0, opacity: 1, rotate: 0 }, out: (d: number) => ({ x: d * -340, opacity: 0, rotate: d * -8 }) }}
                        initial="in" animate="at" exit="out" transition={{ type: "spring", stiffness: 260, damping: 28 }}
                    >
                        <motion.div
                            className="qcard" data-card={kinds[step]} data-mood={mood} style={{ x, rotate: tilt }}
                            onPointerDown={(e) => {
                                swiped.current = false
                                if (arranging || (e.target as Element).closest("input, textarea, audio")) return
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
                            {cards[kinds[step]]}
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
                    date={date} onVoice={setVoice} notes={notes} happy={happy[Math.floor(memory * happy.length)]} light={light}
                    back={() => setNight(false)}
                    done={() => { setNight(false); setStep([CARDS - 1, 1]) }}
                />
            )}
            {support && <SupportPopup close={() => setSupport(false)} />}
        </div>
    )
}
