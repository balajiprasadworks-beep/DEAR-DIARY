import { useState } from "react"
import { ThemePick } from "./PersonaliseSettings"
import { readPref, writePref } from "./prefs"

/** Shown once, before the first entry. Everything here can be skipped and changed later. */
export function Welcome({ done }: { done: () => void }) {
    const [name, setName] = useState(() => readPref("name"))
    const close = () => { writePref("name", name.trim()); writePref("welcomed", "1"); done() }
    return (
        <div className="welcome" role="dialog" aria-modal="true" aria-label="Welcome">
            <div className="panel">
                <h2>Welcome to your diary</h2>
                <label className="field">What should I call you?<input type="text" maxLength={24} value={name} onChange={(e) => setName(e.target.value)} /></label>
                <ThemePick />
                <button type="button" className="keep" onClick={close}>Start</button>
                <button type="button" className="quiet" onClick={close}>Skip</button>
            </div>
        </div>
    )
}
