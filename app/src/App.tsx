import { AnimatePresence, MotionConfig, motion } from "motion/react"
import { useEffect, useState } from "react"
import { applyTheme } from "./PersonaliseSettings"
import { Welcome } from "./Welcome"
import { Calendar } from "./Calendar"
import { Celebrate } from "./Celebrate"
import { Intro } from "./Intro"
import { dayKey } from "./journal"
import { useLink } from "./link"
import { LockScreen } from "./LockScreen"
import { Memories } from "./Memories"
import { QuoteToast } from "./QuoteToast"
import { backUp, backupDue, readLock } from "./safety"
import { Settings } from "./Settings"
import { readPref, writePref } from "./prefs"
import { useJournal } from "./store"
import { useChat, useShareSync } from "./chat"
import { Us } from "./Us"
import { findWallpaper } from "./wallpaper"
import { Today } from "./Today"

const ICONS = {
    Today: "M12 20C7 16 4 13 4 9.5A4 4 0 0 1 12 8a4 4 0 0 1 8 1.500C20 13 17 16 12 20Z",
    Calendar: "M5 6h14v14H5zM5 10h14M9 3v5M15 3v5",
    Memories: "M12 3l2.300 5.700L20 11l-5.700 2.300L12 19l-2.300-5.700L4 11l5.700-2.300ZM19 17v4M17 19h4",
    Us: "M21 12a8 8 0 0 1-8 8H4l2-3a8 8 0 1 1 15-5ZM9 11h.01M13 11h.01M17 11h.01",
    Settings: "M4 7h16M4 17h16M9 4v6M15 14v6",
}
type Tab = keyof typeof ICONS
const TABS = Object.keys(ICONS) as Tab[]
const AWAY = 60 * 1000

export function App() {
    const [journal, save] = useJournal()
    const asked = new URLSearchParams(location.search).get("tab")
    const [tab, setTab] = useState<Tab>(() => TABS.find((t) => t === asked) ?? "Today")
    const [date, setDate] = useState(() => dayKey(new Date()))
    // The bloom plays once per launch, and not when she arrives from an alert.
    const [intro, setIntro] = useState(() => !asked && !sessionStorage.getItem("intro"))
    const [celebrating, setCelebrating] = useState<string>()
    const [wall, setWall] = useState(() => readPref("wallpaper"))
    const picture = findWallpaper(wall)
    const chooseWall = (id: string) => { writePref("wallpaper", id); setWall(id) }
    const [locked, setLocked] = useState(() => !!readLock())
    // Lock again after a minute away. The screens stay mounted, so nothing half-written is lost.
    useEffect(() => {
        let left = 0
        const watch = () => {
            if (document.visibilityState === "hidden") left = Date.now()
            else if (left && Date.now() - left > AWAY && readLock()) { setLocked(true); setCelebrating(undefined) }
        }
        document.addEventListener("visibilitychange", watch)
        return () => document.removeEventListener("visibilitychange", watch)
    }, [])

    const [welcome, setWelcome] = useState(() => !readPref("welcomed") && !Object.keys(journal.entries).length)
    useEffect(() => applyTheme(readPref("theme")), [])
    const first = Object.keys(journal.entries).sort()[0]
    const linked = useLink(first ? Number(first.slice(8)) : null)

    const chat = useChat(tab === "Us" && !locked)
    useShareSync(journal, chat.connected)
    // Their tired-night letters join the ones the lamp can open.
    const notes = [...chat.letters, ...linked.notes]

    useEffect(() => { window.scrollTo(0, 0) }, [tab, date])

    const open = (d: string) => { setDate(d); setTab("Today") }
    const due = backupDue(journal)
    const offerBackup = async () => {
        const ok = await backUp(journal)
        if (ok) save({ ...journal, lastBackup: Date.now() })
        return ok
    }

    return (
        <MotionConfig reducedMotion="user">
            {picture
                ? <div className={tab === "Today" ? "wall" : "wall veil"} style={{ backgroundImage: `url("${picture.src}")` }} aria-hidden="true" />
                : <div className="sky-bg" aria-hidden="true"><i /><i /><i /></div>}
            <AnimatePresence>
                {intro && <Intro key="intro" done={() => { sessionStorage.setItem("intro", "1"); setIntro(false) }} />}
                {celebrating && <Celebrate key="celebrate" line={celebrating} close={() => setCelebrating(undefined)} offerBackup={due ? offerBackup : undefined} />}
            </AnimatePresence>
            {!intro && !celebrating && !locked && !welcome && <QuoteToast />}
            {welcome && !intro && !locked && <Welcome done={() => setWelcome(false)} />}
            {locked && !intro && <LockScreen unlock={() => setLocked(false)} />}
            <div hidden={locked} inert={intro || !!celebrating}>
                <main className={picture ? "has-wall" : undefined}>
                    {due && tab !== "Settings" && (
                        <button className="reminder" onClick={() => setTab("Settings")}>
                            Your days are precious, love. Back them up.
                        </button>
                    )}
                    <motion.div key={tab} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.35 }}>
                        {tab === "Today" && <Today key={date} journal={journal} save={save} date={date} setDate={setDate} notes={notes} partner={chat.joined ? chat.partner || "my love" : undefined} onKept={setCelebrating} />}
                        {tab === "Calendar" && <Calendar journal={journal} open={open} />}
                        {tab === "Memories" && <Memories journal={journal} open={open} notes={linked.notes} />}
                        {tab === "Us" && <Us chat={chat} />}
                        {tab === "Settings" && <Settings journal={journal} save={save} link={linked} wall={wall} chooseWall={chooseWall} />}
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
