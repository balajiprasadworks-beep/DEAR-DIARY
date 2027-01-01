import { motion } from "motion/react"
import { useState } from "react"
import { Bloom } from "./Bloom"
import { visibleNotes } from "./letters"
import { VoiceNote } from "./VoiceNote"
import { Jar } from "./Jar"
import { dayKey, fromKey, recaps, type Entry, type Journal } from "./journal"
import type { Note } from "./link"
import { Weather } from "./Weather"

const longDate = (key: string) =>
    fromKey(key).toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" })

export function Memories({ journal, open, notes }: { journal: Journal; open: (date: string) => void; notes: Note[] }) {
    const [filter, setFilter] = useState("")
    const entries = Object.values(journal.entries).sort((a, b) => b.date.localeCompare(a.date))
    const used = [...new Set(entries.flatMap((e) => [...e.who, ...e.what]))]
    const returning = recaps(journal, dayKey(new Date()))

    const card = (e: Entry, label?: string) => (
        <motion.li key={(label ?? "") + e.date} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            <button data-mood={e.mood} onClick={() => open(e.date)}>
                <Weather mood={e.mood} />
                <span>
                    <strong>{label ?? longDate(e.date)}</strong>
                    {e.text && <span className="words">{e.text}</span>}
                    {e.why && <span className="words why">{e.why}</span>}
                    <small>{[...e.who, ...e.what].join(", ")}</small>
                </span>
            </button>
            {e.voice && <VoiceNote date={e.date} playOnly />}
        </motion.li>
    )

    const shownNotes = visibleNotes(notes)
    const letters = shownNotes.length > 0 && (
        <>
            <h2>Notes from me</h2>
            <ul className="cards">
                {shownNotes.map((n) => (
                    <li key={n.id} className="card note">
                        <span className="words">{n.body}</span>
                        <small>{new Date(n.created_at).toLocaleDateString(undefined, { day: "numeric", month: "long" })}</small>
                    </li>
                ))}
            </ul>
        </>
    )

    if (!entries.length)
        return (
            <section>
                <h1>Memories</h1>
                <div className="empty panel"><Bloom size={150} /><p>Your happy days will come back to you here. Start with today, love.</p></div>
                {letters}
            </section>
        )

    const shown = filter ? entries.filter((e) => e.who.includes(filter) || e.what.includes(filter)) : entries
    return (
        <section>
            <h1>Memories</h1>
            {!filter && <Jar days={entries.length} />}
            {!filter && returning.length > 0 && <ul className="cards returning">{returning.map((r) => card(r.entry, r.label))}</ul>}
            {!filter && letters}
            <div className="chips">
                {["", ...used].map((c) => (
                    <button key={c} className="chip" aria-pressed={filter === c} onClick={() => setFilter(c)}>
                        {c || "All days"}
                    </button>
                ))}
            </div>
            <ul className="cards">{shown.map((e) => card(e))}</ul>
        </section>
    )
}
