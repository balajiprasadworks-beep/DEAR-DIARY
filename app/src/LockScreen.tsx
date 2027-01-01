import { useState } from "react"
import { Bloom } from "./Bloom"
import { opens, readLock, writeLock } from "./safety"

export function LockScreen({ unlock }: { unlock: () => void }) {
    const [typed, setTyped] = useState("")
    const [forgot, setForgot] = useState(false)
    const [status, setStatus] = useState("")
    const [tries, setTries] = useState(0)
    const [waiting, setWaiting] = useState(false)

    const submit = async () => {
        const lock = readLock()
        if (!lock) return unlock()
        const how = await opens(lock, typed)
        setTyped("")
        if (how === "pin" && !forgot) return unlock()
        if (how === "word" && forgot) {
            writeLock(null) // she can set a new PIN in Settings
            return unlock()
        }
        const n = tries + 1
        setTries(n)
        setStatus(forgot ? "That is not your recovery word." : "That PIN is not right.")
        if (n % 5 === 0) {
            setWaiting(true)
            setStatus("Too many tries. Wait half a minute.")
            setTimeout(() => { setWaiting(false); setStatus("") }, 30_000)
        }
    }

    return (
        <div className="celebrate lock">
            <Bloom size={170} />
            <form onSubmit={(e) => { e.preventDefault(); void submit() }}>
                <label className="field">
                    {forgot ? "Your recovery word" : "Your PIN"}
                    <input
                        key={String(forgot)} autoFocus type="password" value={typed} autoComplete="off"
                        inputMode={forgot ? "text" : "numeric"} maxLength={forgot ? 40 : 4}
                        onChange={(e) => { setTyped(e.target.value); setStatus("") }}
                    />
                </label>
                <button className="keep" disabled={waiting || !typed}>{forgot ? "Remove the lock" : "Open"}</button>
            </form>
            <p className="status" role="status">{status}</p>
            <button className="quiet" onClick={() => { setForgot(!forgot); setTyped(""); setStatus("") }}>
                {forgot ? "Use my PIN" : "I forgot my PIN"}
            </button>
        </div>
    )
}
