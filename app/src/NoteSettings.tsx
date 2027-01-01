import { useState } from "react"
import type { LinkState } from "./link"

export function NoteSettings({ link, connect, sync }: LinkState) {
    const [code, setCode] = useState("")
    const [status, setStatus] = useState("")
    const [busy, setBusy] = useState(false)

    const run = async (job: () => Promise<void>, done: string) => {
        setBusy(true)
        setStatus("")
        try { await job(); setStatus(done) }
        catch (e) { setStatus(e instanceof Error ? e.message : "Something went wrong.") }
        setBusy(false)
    }

    if (!link)
        return (
            <>
                <h2>Notes and reminders</h2>
                <form onSubmit={(e) => { e.preventDefault(); void run(() => connect(code), "Connected.") }}>
                    <label className="field">
                        One-time code
                        <input value={code} onChange={(e) => setCode(e.target.value)} autoCapitalize="characters" autoComplete="off" required />
                    </label>
                    <button className="keep" disabled={busy}>Connect</button>
                </form>
                <p className="status" role="status">{status}</p>
            </>
        )

    const change = (patch: Partial<typeof link>) => void run(() => sync({ ...link, ...patch }), "Saved.")
    return (
        <>
            <h2>Notes and reminders</h2>
            <button className="keep" disabled={busy} onClick={() => void run(() => sync(link, true), "Alerts are on.")}>
                Turn on alerts
            </button>
            <label className="toggle">
                Daily nudge
                <input type="checkbox" checked={link.nudgeOn} disabled={busy} onChange={(e) => change({ nudgeOn: e.target.checked })} />
            </label>
            {link.nudgeOn && (
                <label className="toggle">
                    Nudge time (India)
                    <input type="time" value={link.nudgeTime} disabled={busy} onChange={(e) => e.target.value && change({ nudgeTime: e.target.value })} />
                </label>
            )}
            <label className="toggle">
                Memory alerts
                <input type="checkbox" checked={link.recaps} disabled={busy} onChange={(e) => change({ recaps: e.target.checked })} />
            </label>
            <label className="toggle">
                Show note words on lock screen
                <input type="checkbox" checked={link.previews} disabled={busy} onChange={(e) => change({ previews: e.target.checked })} />
            </label>
            <div className="lockscreen" aria-label="Lock screen preview">
                <strong>Dear Diary</strong>
                <span>{link.previews ? "The first words of the note show here" : "A note is waiting for you"}</span>
            </div>
            <p className="status" role="status">{status}</p>
        </>
    )
}
