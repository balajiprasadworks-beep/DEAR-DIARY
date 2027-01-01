import { readPref } from "./prefs"
import { TellHim } from "./TellHim"

// Shown when replies.ts returns { support: true }. Closes only when she chooses to.

const button = { display: "flex", justifyContent: "center", alignItems: "center", minHeight: 52, borderRadius: 99, fontWeight: 800, textDecoration: "none", background: "#fff", color: "#14204a" } as const

export function SupportPopup({ close }: { close: () => void }) {
    const number = readPref("callNumber")
    return (
        <div role="alertdialog" aria-modal="true" aria-labelledby="support-title"
            style={{ position: "fixed", inset: 0, zIndex: 100, display: "grid", placeItems: "center", padding: "1rem", background: "rgb(8 14 40 / .82)" }}>
            <div style={{ width: "100%", maxWidth: "22rem", maxHeight: "100%", overflowY: "auto", display: "flex", flexDirection: "column", gap: ".75rem", padding: "1.5rem", borderRadius: "1.6rem", background: "#14204a", color: "#fff", textAlign: "center" }}>
                <h2 id="support-title">{number ? "Your problem-solving machine is one call away." : "Please don't stay alone with this, love."}</h2>
                <p>You don't have to carry this alone.</p>
                {number && <a style={button} href={`tel:${number.replace(/[^+\d]/g, "")}`}>Call {number}</a>}
                <div style={{ color: "#fff" }}><TellHim kind="danger" label="Yes, tell him now" text="Please call me." /></div>
                <a style={button} href="tel:14416">Call Tele-MANAS 14416</a>
                <a style={button} href="tel:112">Emergency: call 112</a>
                <button type="button" autoFocus onClick={close} style={{ minHeight: 44, color: "#c9d2ff" }}>Close</button>
            </div>
        </div>
    )
}
