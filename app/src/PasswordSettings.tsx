import { useState } from "react"
import { api, ApiError } from "./api"
import { currentProfile, loginEmail, slot } from "./profile"

// Nothing is stored on the phone: she proves the old password, then sets the new one.

export function PasswordSettings() {
    const saved = localStorage.getItem(slot("username")) ?? ""
    const [username, setUsername] = useState(saved)
    const [old, setOld] = useState("")
    const [next, setNext] = useState("")
    const [again, setAgain] = useState("")
    const [status, setStatus] = useState("")
    const [busy, setBusy] = useState(false)

    const change = async () => {
        if (next.length < 10) return setStatus("Use at least 10 characters for the new password.")
        if (next !== again) return setStatus("The two new passwords do not match.")
        setBusy(true); setStatus("")
        let token = ""
        try {
            const email = loginEmail(username)
            const signIn = email ? await api<{ token: string; userId: string }>({ action: "signIn", email, password: old }) : undefined
            token = signIn?.token ?? ""
            // The username must be the profile that is open, never another one.
            if (!signIn || signIn.userId !== currentProfile()) return setStatus("That username and password do not match this diary.")
            await api({ action: "changePassword", password: next }, token)
            setOld(""); setNext(""); setAgain("")
            setStatus("Password changed.")
        } catch (e) {
            const message = e instanceof ApiError ? e.message : ""
            setStatus(/different/i.test(message) ? "Choose a password you are not using now."
                : /invalid login/i.test(message) ? "That username and password do not match this diary."
                : /too many/i.test(message) ? message
                : "Password not changed. Check your internet and try again.")
        } finally {
            if (token) void api({ action: "signOut" }, token).catch(() => {})
            setBusy(false)
        }
    }

    const field = (label: string, value: string, set: (v: string) => void, autoComplete: string) => (
        <label className="field">{label}<input type="password" value={value} onChange={(e) => set(e.target.value)} autoComplete={autoComplete} required /></label>
    )

    return (
        <form onSubmit={(e) => { e.preventDefault(); void change() }}>
            {saved && <p>Your username: <strong>{saved}</strong></p>}
            <h3>Change password</h3>
            <label className="field">Username<input type="text" value={username} onChange={(e) => setUsername(e.target.value)} autoCapitalize="none" autoCorrect="off" spellCheck={false} autoComplete="username" required /></label>
            {field("Current password", old, setOld, "current-password")}
            {field("New password, 10 characters or more", next, setNext, "new-password")}
            {field("New password again", again, setAgain, "new-password")}
            <button className="keep" disabled={busy}>Change password</button>
            <p className="status" role="status">{status}</p>
        </form>
    )
}
