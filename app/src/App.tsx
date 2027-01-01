import { MotionConfig } from "motion/react"
import { useState } from "react"
import { useLink } from "./link"
import { Calendar } from "./Calendar"
import { dayKey } from "./journal"
import { Memories } from "./Memories"
import { Settings } from "./Settings"
import { useJournal } from "./store"
import { Today } from "./Today"

const TABS = ["Today", "Calendar", "Memories", "Settings"] as const
type Tab = (typeof TABS)[number]
const MONTH = 30 * 24 * 60 * 60 * 1000

export function App() {
    const [journal, save] = useJournal()
    const [tab, setTab] = useState<Tab>(() => {
        const asked = new URLSearchParams(location.search).get("tab")
        return TABS.find((t) => t === asked) ?? "Today"
    })
    const [date, setDate] = useState(() => dayKey(new Date()))

    const first = Object.keys(journal.entries).sort()[0]
    const linked = useLink(first ? Number(first.slice(8)) : null)

    const open = (d: string) => { setDate(d); setTab("Today") }
    const oldest = Object.values(journal.entries).reduce((min, e) => Math.min(min, e.updatedAt), Date.now())
    const backupDue = Date.now() - (journal.lastBackup ?? oldest) > MONTH

    return (
        <MotionConfig reducedMotion="user">
            <main>
                {backupDue && tab !== "Settings" && (
                    <button className="reminder" onClick={() => setTab("Settings")}>
                        It has been a while. Back up your journal.
                    </button>
                )}
                {tab === "Today" && <Today key={date} journal={journal} save={save} date={date} setDate={setDate} />}
                {tab === "Calendar" && <Calendar journal={journal} open={open} />}
                {tab === "Memories" && <Memories journal={journal} open={open} notes={linked.notes} />}
                {tab === "Settings" && <Settings journal={journal} save={save} link={linked} />}
            </main>
            <nav>
                {TABS.map((t) => (
                    <button
                        key={t} aria-current={tab === t ? "page" : undefined}
                        onClick={() => { if (t === "Today") setDate(dayKey(new Date())); setTab(t) }}
                    >
                        {t}
                    </button>
                ))}
            </nav>
        </MotionConfig>
    )
}
