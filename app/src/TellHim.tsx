import { useState } from "react"
import { api } from "./api"
import { readPref } from "./prefs"
import { slot } from "./profile"

const linkToken = () => { try { return JSON.parse(localStorage.getItem(slot("link")) ?? "null")?.token as string | undefined } catch { return undefined } }

/** Sends only when she taps. Nothing she wrote goes with it. */
export function TellHim({ kind, label, text }: { kind: "hug" | "danger"; label: string; text: string }) {
    const [state, setState] = useState<"" | "busy" | "sent" | "failed">("")
    const token = linkToken()
    const number = readPref("callNumber").replace(/[^+\d]/g, "")

    const send = async () => {
        setState("busy")
        try {
            const { sent } = await api<{ sent: boolean }>({ action: "alert", token, kind })
            setState(sent ? "sent" : "failed")
        } catch { setState("failed") }
    }

    return (
        <div className="tell">
            {token && (state === "sent"
                ? <p role="status">Sent to him. If it's urgent, call too.</p>
                : <>
                    {kind === "danger" && <p>Shall I let him know? Nothing you wrote is sent.</p>}
                    <button type="button" className="chip" disabled={state === "busy"} onClick={send}>{label}</button>
                </>)}
            {state === "failed" && <p role="status">The alert did not go. Text or call him instead.</p>}
            {number && (!token || state === "failed") && <a className="chip" href={`sms:${number}?&body=${encodeURIComponent(text)}`}>Text him</a>}
        </div>
    )
}
