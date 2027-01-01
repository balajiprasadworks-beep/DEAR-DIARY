import { AnimatePresence, MotionConfig, motion } from "motion/react"
import { useEffect, useState } from "react"
import { Calendar } from "./Calendar"
import { Celebrate } from "./Celebrate"
import { Intro } from "./Intro"
import { dayKey } from "./journal"
import { useLink } from "./link"
import { Memories } from "./Memories"
import { QuoteToast } from "./QuoteToast"
import { Settings } from "./Settings"
import { useJournal } from "./store"
import { Today } from "./Today"

const ICONS = {
    Today: "M12 20C7 16 4 13 4 9.5A4 4 0 0 1 12 8a4 4 0 0 1 8 1.500C20 13 17 16 12 20Z",
    Calendar: "M5 6h14v14H5zM5 10h14M9 3v5M15 3v5",
    Memories: "M12 3l2.300 5.700L20 11l-5.700 2.300L12 19l-2.300-5.700L4 11l5.700-2.300ZM19 17v4M17 19h4",
    Settings: "M4 7h16M4 17h16M9 4v6M15 14v6",
}
type Tab = keyof typeof ICONS
const TABS = Object.keys(ICONS) as Tab[]
const MONTH = 30 * 24 * 60 * 60 * 1000

export function App() {
    const [journal, save] = useJournal()
    const asked = new URLSearchParams(location.search).get("tab")
    const [tab, setTab] = useState<Tab>(() => TABS.find((t) => t === asked) ?? "Today")
    const [date, setDate] = useState(() => dayKey(new Date()))
    // The bloom plays once per launch, and not when she arrives from an alert.
    const [intro, setIntro] = useState(() => !asked && !sessionStorage.getItem("intro"))
    const [celebrating, setCelebrating] = useState(false)

    const first = Object.keys(journal.entries).sort()[0]
    const linked = useLink(first ? Number(first.slice(8)) : null)

    useEffect(() => { window.scrollTo(0, 0) }, [tab, date])

    const open = (d: string) => { setDate(d); setTab("Today") }
    const oldest = Object.values(journal.entries).reduce((min, e) => Math.min(min, e.updatedAt), Date.now())
    const backupDue = Date.now() - (journal.lastBackup ?? oldest) > MONTH

    return (
        <MotionConfig reducedMotion="user">
            <div className="sky-bg" aria-hidden="true"><i /><i /><i /></div>
            <AnimatePresence>
                {intro && <Intro key="intro" done={() => { sessionStorage.setItem("intro", "1"); setIntro(false) }} />}
                {celebrating && <Celebrate key="celebrate" close={() => setCelebrating(false)} />}
            </AnimatePresence>
            {!intro && !celebrating && <QuoteToast />}
            <div inert={intro || celebrating}>
                <main>
                    {backupDue && tab !== "Settings" && (
                        <button className="reminder" onClick={() => setTab("Settings")}>
                            It has been a while. Back up your journal.
                        </button>
                    )}
                    <motion.div key={tab} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
                        {tab === "Today" && <Today key={date} journal={journal} save={save} date={date} setDate={setDate} onKept={() => setCelebrating(true)} />}
                        {tab === "Calendar" && <Calendar journal={journal} open={open} />}
                        {tab === "Memories" && <Memories journal={journal} open={open} notes={linked.notes} />}
                        {tab === "Settings" && <Settings journal={journal} save={save} link={linked} />}
                    </motion.div>
                </main>
                <nav>
                    {TABS.map((t) => (
                        <button
                            key={t} aria-current={tab === t ? "page" : undefined}
                            onClick={() => { if (t === "Today") setDate(dayKey(new Date())); setTab(t) }}
                        >
                            {tab === t && <motion.span layoutId="pill" className="pill" />}
                            <svg viewBox="0 0 24 24" aria-hidden="true"><path d={ICONS[t]} /></svg>
                            <span>{t}</span>
                        </button>
                    ))}
                </nav>
            </div>
        </MotionConfig>
    )
}
