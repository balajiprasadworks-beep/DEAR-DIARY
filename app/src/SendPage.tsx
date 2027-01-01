import { createClient, type Session } from "@supabase/supabase-js"
import { useEffect, useState } from "react"
import { api, SUPABASE_KEY, SUPABASE_URL } from "./api"

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY)
type Sent = { id: string; body: string; created_at: string; alerted: boolean; letter: boolean }

export function SendPage() {
    const [session, setSession] = useState<Session | null>(null)
    const [claimed, setClaimed] = useState<boolean>()
    const [email, setEmail] = useState("")
    const [password, setPassword] = useState("")
    const [setup, setSetup] = useState("")
    const [note, setNote] = useState("")
    const [letter, setLetter] = useState(false)
    const [sent, setSent] = useState<Sent[]>([])
    const [code, setCode] = useState("")
    const [status, setStatus] = useState("")
    const [busy, setBusy] = useState(false)

    const [bot, setBot] = useState<{ ready: boolean; connected?: boolean; url?: string }>()
    const run = async (job: () => Promise<void>) => {
        setBusy(true)
        setStatus("")
        try { await job() } catch (e) { setStatus(e instanceof Error ? e.message : "Something went wrong.") }
        setBusy(false)
    }
    const token = async () => (await supabase.auth.getSession()).data.session?.access_token
    const load = async () => setSent((await api<{ notes: Sent[] }>({ action: "sent" }, await token())).notes)

    useEffect(() => {
        void supabase.auth.getSession().then(({ data }) => setSession(data.session))
        const { data } = supabase.auth.onAuthStateChange((_, s) => setSession(s))
        void run(async () => setClaimed((await api({ action: "config" })).claimed))
        return () => data.subscription.unsubscribe()
    }, [])
    useEffect(() => { if (session) void run(load) }, [session?.user.id])

    const signIn = () => run(async () => {
        if (!claimed) {
            await api({ action: "claim", code: setup.trim(), email, password })
            setClaimed(true)
        }
        const { error } = await supabase.auth.signInWithPassword({ email, password })
        if (error) throw error
    })

    if (!session)
        return (
            <main>
                <div className="sky-bg" aria-hidden="true"><i /><i /><i /></div>
                <form onSubmit={(e) => { e.preventDefault(); void signIn() }}>
                    <h1>{claimed === false ? "Set up your notes page" : "Sign in"}</h1>
                    {claimed === false && (
                        <label className="field">Setup code<input value={setup} onChange={(e) => setSetup(e.target.value)} autoComplete="off" required /></label>
                    )}
                    <label className="field">Email<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" required /></label>
                    <label className="field">
                        {claimed === false ? "Choose a password (10 characters or more)" : "Password"}
                        <input type="password" minLength={claimed === false ? 10 : undefined} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={claimed === false ? "new-password" : "current-password"} required />
                    </label>
                    <button className="keep" disabled={busy || claimed === undefined}>{claimed === false ? "Create my sign-in" : "Sign in"}</button>
                    <p className="status" role="status">{status}</p>
                </form>
            </main>
        )

    return (
        <main>
            <div className="sky-bg" aria-hidden="true"><i /><i /><i /></div>
            <form onSubmit={(e) => {
                e.preventDefault()
                void run(async () => {
                    const { alerted } = await api({ action: "send", body: note, letter }, await token())
                    setNote("")
                    await load()
                    setStatus(letter ? "Saved. She sees it only after lighting the lamp on a tired night." : alerted ? "Sent, with an alert." : "Sent. No alert reached the phone; the note appears when the app is opened.")
                })
            }}>
                <h1>Send a note</h1>
                <label className="line">
                    <span>Your note</span>
                    <textarea rows={4} maxLength={2000} value={note} onChange={(e) => setNote(e.target.value)} required />
                </label>
                <label className="toggle">
                    A letter for a tired night
                    <input type="checkbox" checked={letter} onChange={(e) => setLetter(e.target.checked)} />
                </label>
                <button className="keep" disabled={busy}>{letter ? "Save letter" : "Send"}</button>
                <p className="status" role="status">{status}</p>
            </form>
            <section>
                {sent.length > 0 && <h2>Sent</h2>}
                <ul className="cards">
                    {sent.map((n) => (
                        <li key={n.id} className="card">
                            <span className="words">{n.body}</span>
                            <small>{new Date(n.created_at).toLocaleString()}, {n.letter ? "tired-night letter" : n.alerted ? "alert sent" : "no alert"}</small>
                        </li>
                    ))}
                </ul>
                <h2>Alerts on Telegram</h2>
                {!bot && <button className="chip" disabled={busy} onClick={() => void run(async () => setBot(await api({ action: "telegram" }, await token())))}>Set up alerts</button>}
                {bot && !bot.ready && <p>Add TELEGRAM_BOT_TOKEN in Supabase first.</p>}
                {bot?.ready && (
                    <>
                        {bot.connected && <p>Connected.</p>}
                        <p><a href={bot.url} target="_blank" rel="noreferrer">1. Open your bot and press Start</a></p>
                        <button className="chip" disabled={busy} onClick={() => void run(async () => {
                            const { connected } = await api({ action: "telegramCheck" }, await token())
                            setBot({ ...bot, connected })
                            setStatus(connected ? "Alerts connected." : "Not seen yet. Press Start in Telegram, then check again.")
                        })}>2. Check connection</button>
                    </>
                )}
                <h2>Create a profile or link a phone</h2>
                <button className="chip" disabled={busy} onClick={() => void run(async () => setCode((await api({ action: "linkCode" }, await token())).code))}>
                    Make a one-time code
                </button>
                {code && <p><strong className="code">{code}</strong><br />Use it in the app within 15 minutes.</p>}
                <button className="quiet" onClick={() => void supabase.auth.signOut()}>Sign out</button>
            </section>
        </main>
    )
}
