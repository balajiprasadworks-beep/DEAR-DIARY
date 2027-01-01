import { motion } from "motion/react"
import { useState } from "react"
import { addChip, dayKey, MOODS, orderedChips, prompt, removeEntry, saveEntry, type ChipKind, type Journal, type Mood } from "./journal"
import { MOOD_NAME, Weather } from "./Weather"

const ICON: Record<string, string> = {
    Amma: "🌸", Achan: "🌳", Brother: "🤝", Balaji: "💌", Friends: "🎈", Classmates: "📚", Teacher: "✏️", Myself: "🪞", God: "🪔",
    Food: "🍛", "Call home": "📞", College: "🎓", Learning: "💡", "Small win": "🏆", Travel: "🚌", Rain: "🌧️", Rest: "😴", Laugh: "😄", Surprise: "🎁", Health: "🌿", Music: "🎵",
}

const greeting = () => {
    const h = new Date().getHours()
    return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening"
}

type Props = { journal: Journal; save: (j: Journal) => boolean; date: string; setDate: (d: string) => void; onKept: () => void }

export function Today({ journal, save, date, setDate, onKept }: Props) {
    const saved = journal.entries[date]
    const [mood, setMood] = useState<Mood | undefined>(saved?.mood)
    const [who, setWho] = useState(saved?.who ?? [])
    const [what, setWhat] = useState(saved?.what ?? [])
    const [text, setText] = useState(saved?.text ?? "")
    const [why, setWhy] = useState(saved?.why ?? "")
    const [status, setStatus] = useState("")
    const today = dayKey(new Date())

    const keep = () => {
        if (!mood) return setStatus("Pick the weather for your day first.")
        const ok = save(saveEntry(journal, { date, mood, who, what, text: text.trim(), why: why.trim() || undefined, updatedAt: Date.now() }))
        if (!ok) return setStatus("Your phone could not save this. Free some space, then try again.")
        setStatus("Kept.")
        onKept()
    }

    const chips = (kind: ChipKind, picked: string[], set: (v: string[]) => void, label: string) => (
        <fieldset className="panel">
            <legend>{label}</legend>
            <div className="chips">
                {orderedChips(journal, kind).map((c) => (
                    <motion.button
                        type="button" key={c} className="chip" aria-pressed={picked.includes(c)}
                        whileTap={{ scale: 0.9 }}
                        onClick={() => {
                            set(picked.includes(c) ? picked.filter((p) => p !== c) : [...picked, c])
                            setStatus("")
                        }}
                    >
                        <span aria-hidden="true">{ICON[c] ?? "✨"}</span> {c}
                    </motion.button>
                ))}
                <button
                    type="button" className="chip add"
                    onClick={() => {
                        const word = window.prompt(`Add to "${label}"`)?.trim()
                        if (!word) return
                        const next = addChip(journal, kind, word)
                        save(next)
                        const name = next.chips[kind].find((x) => x.toLowerCase() === word.toLowerCase())!
                        if (!picked.includes(name)) set([...picked, name])
                    }}
                >
                    + add
                </button>
            </div>
        </fieldset>
    )

    return (
        <form onSubmit={(e) => { e.preventDefault(); keep() }}>
            <header className="sky" data-mood={mood}>
                <p className="hello">{greeting()}</p>
                <h1>{date === today ? "How was today?" : "How was that day?"}</h1>
                <input
                    type="date" aria-label="Day" value={date} max={today}
                    onChange={(e) => e.target.value && setDate(e.target.value)}
                />
                <div className="moods" role="group" aria-label="Weather of your day">
                    {MOODS.map((m) => (
                        <motion.button
                            type="button" key={m} aria-pressed={mood === m} whileTap={{ scale: 0.85 }}
                            onClick={() => { setMood(m); setStatus("") }}
                        >
                            <Weather mood={m} size={40} />
                            <span>{MOOD_NAME[m]}</span>
                        </motion.button>
                    ))}
                </div>
            </header>
            {chips("who", who, setWho, "Who was in it?")}
            {chips("what", what, setWhat, "What was it about?")}
            <label className="line panel">
                <span>{prompt(who, what)}</span>
                <textarea rows={3} value={text} onChange={(e) => { setText(e.target.value); setStatus("") }} />
            </label>
            {(text.trim() || why) && (
                <label className="line panel">
                    <span>Why was it good?</span>
                    <textarea rows={2} placeholder="Only if you feel like it" value={why} onChange={(e) => { setWhy(e.target.value); setStatus("") }} />
                </label>
            )}
            <motion.button className="keep" whileTap={{ scale: 0.97 }}>Keep it</motion.button>
            <p className="status" role="status">{status}</p>
            {saved && (
                <button
                    type="button" className="quiet"
                    onClick={() => {
                        if (!window.confirm("Delete this day's entry?")) return
                        save(removeEntry(journal, date))
                        setMood(undefined); setWho([]); setWhat([]); setText(""); setWhy(""); setStatus("Deleted.")
                    }}
                >
                    Delete this entry
                </button>
            )}
        </form>
    )
}
