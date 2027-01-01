import { useState } from "react"
import { readPref, writePref } from "./prefs"

export const THEMES = ["rose", "lavender", "ocean", "forest"]
const PARTIES = ["petals", "hearts", "stars", "confetti"]
const QUESTIONS = ["How was today?", "Who was in it?", "What was it about?", "One good thing"]
export const applyTheme = (theme: string) => { document.documentElement.dataset.theme = theme }

function Pick({ pref, options, after }: { pref: string; options: string[]; after?: (v: string) => void }) {
    const [value, setValue] = useState(() => readPref(pref) || options[0])
    return (
        <div className="chips">
            {options.map((o) => (
                <button type="button" key={o} className="chip" aria-pressed={value === o} onClick={() => { writePref(pref, o); setValue(o); after?.(o) }}>
                    {o[0].toUpperCase() + o.slice(1)}
                </button>
            ))}
        </div>
    )
}

export const ThemePick = () => <Pick pref="theme" options={THEMES} after={applyTheme} />

function Text({ pref, label }: { pref: string; label: string }) {
    const [value, setValue] = useState(() => readPref(pref))
    return <label className="field">{label}<input type="text" maxLength={60} placeholder={label} value={value} onChange={(e) => { setValue(e.target.value); writePref(pref, e.target.value.trim() && e.target.value) }} /></label>
}

function Show({ pref, label }: { pref: string; label: string }) {
    const [off, setOff] = useState(() => !!readPref(pref))
    return <label className="check"><input type="checkbox" checked={!off} onChange={(e) => { writePref(pref, e.target.checked ? "" : "1"); setOff(!e.target.checked) }} /> {label}</label>
}

export function PersonaliseSettings() {
    return (
        <div className="panel">
            <h2>Make it yours</h2>
            <h3>Colour</h3>
            <ThemePick />
            <h3>Celebration</h3>
            <Pick pref="party" options={PARTIES} />
            <h3>Cards</h3>
            <Show pref="hideWho" label="Ask who was in it" />
            <Show pref="hideWhat" label="Ask what it was about" />
            <h3>Your own words for the questions</h3>
            {QUESTIONS.map((q, i) => <Text key={q} pref={`q${i}`} label={q} />)}
        </div>
    )
}
