import { useEffect, useRef, useState } from "react"
import { myName, setMyName, type ChatState, type SharedDay } from "./chat"
import { fromKey } from "./journal"
import { Weather } from "./Weather"
import { slot } from "./profile"

export function Us({ chat }: { chat: ChatState }) {
    const [code, setCode] = useState("")
    const [typed, setTyped] = useState("")
    const [name, setName] = useState("")
    const [password, setPassword] = useState("")
    const [text, setText] = useState("")
    const [letter, setLetter] = useState(false)
    const [status, setStatus] = useState("")
    const [busy, setBusy] = useState(false)
    const [allowed, setAllowed] = useState(() => "Notification" in window && Notification.permission === "granted")
    const end = useRef<HTMLDivElement>(null)
    const saved = localStorage.getItem(slot("username"))
    const [reading, setReading] = useState(false)
    const [days, setDays] = useState<SharedDay[]>()
    const [named, setNamed] = useState(() => !!myName())
    const partner = chat.partner || "My love"

    const read = () => {
        setReading(true); setStatus("")
        window.scrollTo(0, 0)
        chat.diary().then(setDays).catch((e) => setStatus(e instanceof Error ? e.message : "Something went wrong."))
    }

    const run = async (job: () => Promise<unknown>) => {
        setBusy(true); setStatus("")
        try { await job() } catch (e) { setStatus(e instanceof Error ? e.message : "Something went wrong.") }
        setBusy(false)
    }
    const prove = (
        <form className="panel" onSubmit={(e) => {
            e.preventDefault()
            void run(async () => {
                if (!saved) setMyName(name)
                const found = await chat.link(password)
                setPassword("")
                if (!found) setStatus("Now make a code, or enter theirs. Only this once.")
            })
        }}>
            <h2>{chat.joined ? "Keep us linked for good" : "First, it's you"}</h2>
            {!saved && <label className="field">Your username<input type="text" value={name} onChange={(e) => setName(e.target.value)} autoCapitalize="none" autoCorrect="off" autoComplete="username" required /></label>}
            <label className="field">Your diary password, just this once<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required /></label>
            <button className="keep" disabled={busy}>Link this diary</button>
        </form>
    )
    const showCode = code && <p><strong className="code">{code}</strong><br />Tell them to enter it under Join with a code. It works for 15 minutes.</p>
    const create = () => run(async () => setCode(await chat.createCode()))
    useEffect(() => { if (chat.joined) setCode("") }, [chat.joined])
    const last = chat.messages.at(-1)?.id
    useEffect(() => { end.current?.scrollIntoView({ block: "end" }) }, [last])

    if (!chat.joined)
        return (
            <>
                <h1>Us</h1>
                {!chat.connected && !chat.proven ? prove : (
                    <>
                        <form className="panel" onSubmit={(e) => { e.preventDefault(); void create() }}>
                            <h2>Create a code</h2>
                            <button className="keep" disabled={busy}>{chat.connected ? "Make a new code" : "Create code"}</button>
                            {showCode}
                        </form>
                        <form className="panel" onSubmit={(e) => { e.preventDefault(); void run(() => chat.join(typed)) }}>
                            <h2>Join with a code</h2>
                            <label className="field">Their code<input type="text" value={typed} onChange={(e) => setTyped(e.target.value)} autoCapitalize="characters" autoComplete="off" required /></label>
                            <button className="keep" disabled={busy}>Join</button>
                        </form>
                    </>
                )}
                <p className="status" role="status">{status}</p>
            </>
        )

    if (reading)
        return (
            <>
                <button type="button" className="chip" onClick={() => setReading(false)}>← Back to chat</button>
                <h1>{partner}'s diary</h1>
                {days?.length === 0 && <p>No days shared yet.</p>}
                {!days && !status && <p>Opening…</p>}
                <ul className="cards">
                    {days?.map((d) => (
                        <li key={d.date} className="card shared-day" data-mood={d.mood}>
                            <Weather mood={d.mood} />
                            <span>
                                <strong>{fromKey(d.date).toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "long", year: "numeric" })}</strong>
                                {d.text && <span className="words">{d.text}</span>}
                                {d.why && <span className="words why">{d.why}</span>}
                                <small>{[d.feeling, ...d.who, ...d.what].filter(Boolean).join(" · ")}</small>
                            </span>
                        </li>
                    ))}
                </ul>
                <p className="status" role="status">{status}</p>
            </>
        )

    return (
        <>
            <button type="button" className="who" onClick={read}>
                <span className="face" aria-hidden="true">{partner[0].toUpperCase()}</span>
                <span><strong>{partner}</strong><small>Tap to read their diary ›</small></span>
            </button>
            {chat.kept === false && prove}
            {!named && (
                <form className="composer" onSubmit={(e) => { e.preventDefault(); setMyName(name); setNamed(true); void chat.refresh() }}>
                    <input type="text" aria-label="Your name" placeholder="Your name, for them to see" value={name} onChange={(e) => setName(e.target.value)} required />
                    <button className="keep">Save</button>
                </form>
            )}
            {!allowed && (
                <button className="keep" disabled={busy} onClick={() => void run(async () => { await chat.alerts(true); setAllowed(true) })}>Turn on alerts</button>
            )}
            <ul className="chat" aria-live="polite">
                {chat.messages.map((m) => (
                    <li key={m.id} className={m.mine ? "mine" : "theirs"}>
                        <span>{m.body}</span>
                        <small>{m.letter ? "Letter for a tired night · " : ""}{new Date(m.created_at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</small>
                    </li>
                ))}
            </ul>
            <div ref={end} className="chat-end" />
            <form className="composer" onSubmit={(e) => {
                e.preventDefault()
                if (!text.trim()) return
                void run(async () => {
                    await chat.send(text, letter)
                    if (letter) setStatus("Saved. They see it after lighting the lamp.")
                    setText(""); setLetter(false)
                })
            }}>
                <input type="text" aria-label="Message" placeholder="Say something sweet" maxLength={2000} value={text} onChange={(e) => setText(e.target.value)} />
                <button className="keep" disabled={busy || !text.trim()}>Send</button>
            </form>
            <label className="toggle">
                Save as a letter for their tired night
                <input type="checkbox" checked={letter} onChange={(e) => setLetter(e.target.checked)} />
            </label>
            <button type="button" className="quiet" disabled={busy} onClick={() => void create()}>Their phone lost the chat? Make a new code</button>
            {showCode}
            <p className="status" role="status">{status}</p>
        </>
    )
}
