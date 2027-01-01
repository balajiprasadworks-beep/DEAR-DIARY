import { useState } from "react"
import { readPref, writePref } from "./prefs"

export function CareSettings() {
    const [name, setName] = useState(() => readPref("name"))
    const [number, setNumber] = useState(() => readPref("callNumber"))
    return (
        <>
            <h2>About you</h2>
            <label className="field">Your name<input value={name} onChange={(e) => { setName(e.target.value); writePref("name", e.target.value.trim()) }} /></label>
            <label className="field">Number to call on a very hard day<input type="tel" placeholder="+91" value={number} onChange={(e) => { setNumber(e.target.value); writePref("callNumber", e.target.value.trim()) }} /></label>
        </>
    )
}
