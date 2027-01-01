import { useState } from "react"
import { dayKey, type Journal } from "./journal"
import { Weather } from "./Weather"

export function Calendar({ journal, open }: { journal: Journal; open: (date: string) => void }) {
    const today = dayKey(new Date())
    const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1))
    const y = month.getFullYear()
    const m = month.getMonth()
    const days = new Date(y, m + 1, 0).getDate()
    const blanks = month.getDay()
    const title = month.toLocaleDateString(undefined, { month: "long", year: "numeric" })

    return (
        <section>
            <div className="monthbar">
                <button aria-label="Previous month" onClick={() => setMonth(new Date(y, m - 1, 1))}>‹</button>
                <h1>{title}</h1>
                <button aria-label="Next month" onClick={() => setMonth(new Date(y, m + 1, 1))}>›</button>
            </div>
            <div className="grid panel">
                {["S", "M", "T", "W", "T", "F", "S"].map((d, i) => <span key={i} className="weekday">{d}</span>)}
                {Array.from({ length: blanks }, (_, i) => <span key={`b${i}`} />)}
                {Array.from({ length: days }, (_, i) => {
                    const key = dayKey(new Date(y, m, i + 1))
                    const e = journal.entries[key]
                    return (
                        <button
                            key={key} disabled={key > today} onClick={() => open(key)}
                            className={key === today ? "today" : undefined}
                            data-mood={e?.mood}
                            aria-label={`${i + 1} ${title}${e ? `, has an entry` : ""}`}
                        >
                            {i + 1}
                            {e && (e.tired ? <span aria-hidden="true">🪔</span> : <Weather mood={e.mood} size={26} />)}
                        </button>
                    )
                })}
            </div>
        </section>
    )
}
