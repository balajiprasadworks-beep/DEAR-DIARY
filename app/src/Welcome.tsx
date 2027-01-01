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
                <h2>Hi love, this is yours</h2>
                <p>I made it for you. The little replies are notes I had ready in advance, so I can't see what you write.</p>
                <label className="field">What should I call you, pretty?<input type="text" maxLength={24} value={name} onChange={(e) => setName(e.target.value)} /></label>
                <ThemePick />
                <button type="button" className="keep" onClick={close}>Let's start</button>
                <button type="button" className="quiet" onClick={close}>Skip</button>
            </div>
        </div>
    )
}
