import { createClient } from "@supabase/supabase-js"
import { useEffect, useState, type ReactNode } from "react"
import { api, SUPABASE_KEY, SUPABASE_URL } from "./api"
import { currentProfile, signedIn, slot } from "./profile"

// No session is kept: signing in only proves who she is, so the diary still opens offline.
const auth = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false, autoRefreshToken: false, storageKey: "diary-auth" } }).auth

/** Asks for a sign-in once the server offers profiles. Until then the diary opens as before. */
export function ProfileGate({ children }: { children: ReactNode }) {
    const [on, setOn] = useState(() => !!localStorage.getItem("profilesOn"))
    useEffect(() => {
        if (on) return
        api<{ profiles?: boolean }>({ action: "config" })
            .then((c) => { if (c.profiles) { localStorage.setItem("profilesOn", "1"); setOn(true) } })
            .catch(() => {})
    }, [on])
    return !on || currentProfile() ? children : <SignIn />
}

function SignIn() {
    const [fresh, setFresh] = useState(false)
    const [code, setCode] = useState("")
    const [email, setEmail] = useState("")
    const [password, setPassword] = useState("")
    const [status, setStatus] = useState("")
    const [busy, setBusy] = useState(false)

    const submit = async () => {
        setBusy(true); setStatus("")
        try {
            const made = fresh ? await api<{ token?: string }>({ action: "register", code, email, password }) : undefined
            const { data, error } = await auth.signInWithPassword({ email, password })
            if (error) throw new Error("That email and password do not match.")
            signedIn(data.user.id)
            if (made?.token) localStorage.setItem(slot("link"), JSON.stringify({ token: made.token, nudgeTime: "21:00", nudgeOn: true, previews: false, recaps: true }))
            location.reload()
        } catch (e) {
            setStatus(e instanceof Error ? e.message : "Something went wrong.")
            setBusy(false)
        }
    }

    return (
        <main>
            <div className="sky-bg" aria-hidden="true"><i /><i /><i /></div>
            <form className="panel" onSubmit={(e) => { e.preventDefault(); void submit() }}>
                <h1>{fresh ? "Create your profile" : "Sign in"}</h1>
                {fresh && <label className="field">One-time code<input type="text" value={code} onChange={(e) => setCode(e.target.value)} autoCapitalize="characters" autoComplete="off" required /></label>}
                <label className="field">Email<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" required /></label>
                <label className="field">Password<input type="password" value={password} minLength={fresh ? 10 : undefined} onChange={(e) => setPassword(e.target.value)} autoComplete={fresh ? "new-password" : "current-password"} required /></label>
                {fresh && <p>At least 10 characters. The first profile on this phone keeps the diary already here.</p>}
                <button className="keep" disabled={busy}>{fresh ? "Create profile" : "Sign in"}</button>
                <button type="button" className="quiet" onClick={() => { setFresh(!fresh); setStatus("") }}>{fresh ? "I already have a profile" : "New here? I have a code"}</button>
                <p className="status" role="status">{status}</p>
            </form>
        </main>
    )
}
