import { createClient } from "@supabase/supabase-js"
import { useState } from "react"
import { SUPABASE_KEY, SUPABASE_URL } from "./api"
import { currentProfile, loginEmail, slot } from "./profile"

// Nothing is stored on the phone: she proves the old password, then sets the new one.
const auth = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false, autoRefreshToken: false, storageKey: "diary-password" } }).auth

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
        try {
            const email = loginEmail(username)
            const signIn = email ? await auth.signInWithPassword({ email, password: old }) : undefined
            // The username must be the profile that is open, never another one.
            if (!signIn || signIn.error || signIn.data.user.id !== currentProfile()) return setStatus("That username and password do not match this diary.")
            const { error } = await auth.updateUser({ password: next })
            if (error) return setStatus(/different/i.test(error.message) ? "Choose a password you are not using now." : "Password not changed. Try again.")
            setOld(""); setNext(""); setAgain("")
            setStatus("Password changed.")
        } catch {
            setStatus("Password not changed. Check your internet and try again.")
        } finally {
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
