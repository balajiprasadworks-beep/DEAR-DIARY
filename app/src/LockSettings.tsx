import { useState } from "react"
import { makeLock, readLock, writeLock } from "./safety"

export function LockSettings() {
    const [on, setOn] = useState(() => !!readLock())
    const [pin, setPin] = useState("")
    const [word, setWord] = useState("")
    const [status, setStatus] = useState("")

    const turnOn = async () => {
        if (!/^\d{4}$/.test(pin)) return setStatus("Use 4 digits.")
        if (word.trim().length < 4) return setStatus("Use a recovery word of 4 letters or more.")
        try { writeLock(await makeLock(pin, word)) } catch { return setStatus("Your phone could not save the lock.") }
        setOn(true); setPin(""); setWord(""); setStatus("Lock is on.")
    }

    return (
        <>
            <h2>Privacy lock</h2>
            <p>Asks for a PIN when the app opens. It stops a casual reader; it does not encrypt your entries or backup files.</p>
            {on ? (
                <button className="chip" onClick={() => { writeLock(null); setOn(false); setStatus("Lock is off.") }}>Turn the lock off</button>
            ) : (
                <form onSubmit={(e) => { e.preventDefault(); void turnOn() }}>
                    <label className="field">New 4-digit PIN<input type="password" inputMode="numeric" maxLength={4} value={pin} onChange={(e) => setPin(e.target.value)} autoComplete="off" /></label>
                    <label className="field">Recovery word, in case you forget<input value={word} onChange={(e) => setWord(e.target.value)} autoComplete="off" /></label>
                    <button className="keep">Turn on the lock</button>
                </form>
            )}
            <p className="status" role="status">{status}</p>
        </>
    )
}
