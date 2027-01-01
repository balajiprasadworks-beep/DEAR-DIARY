import { useEffect, useRef, useState } from "react"
import type { ChatState } from "./chat"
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

    const run = async (job: () => Promise<unknown>) => {
        setBusy(true); setStatus("")
        try { await job() } catch (e) { setStatus(e instanceof Error ? e.message : "Something went wrong.") }
        setBusy(false)
    }
    const create = () => run(async () => {
        if (!saved) localStorage.setItem(slot("chatName"), JSON.stringify(name))
        setCode(await chat.createCode(password))
        setPassword("")
    })
    useEffect(() => { if (chat.joined) setCode("") }, [chat.joined])
    const last = chat.messages.at(-1)?.id
    useEffect(() => { end.current?.scrollIntoView({ block: "end" }) }, [last])

    const showCode = code && <p><strong className="code">{code}</strong><br />Tell them to enter it under Join with a code. It works for 15 minutes.</p>

    if (!chat.joined)
        return (
            <>
                <h1>Us</h1>
                <form className="panel" onSubmit={(e) => { e.preventDefault(); void create() }}>
                    <h2>Create a code</h2>
                    {!chat.connected && !saved && <label className="field">Your username<input type="text" value={name} onChange={(e) => setName(e.target.value)} autoCapitalize="none" autoCorrect="off" autoComplete="username" required /></label>}
                    {!chat.connected && <label className="field">Your diary password, just this once<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required /></label>}
                    <button className="keep" disabled={busy}>{chat.connected ? "Make a new code" : "Create code"}</button>
                    {showCode}
                </form>
                <form className="panel" onSubmit={(e) => { e.preventDefault(); void run(() => chat.join(typed)) }}>
                    <h2>Join with a code</h2>
                    <label className="field">Their code<input type="text" value={typed} onChange={(e) => setTyped(e.target.value)} autoCapitalize="characters" autoComplete="off" required /></label>
                    <button className="keep" disabled={busy}>Join</button>
                </form>
                <p className="status" role="status">{status}</p>
            </>
        )

    return (
        <>
            <h1>Us</h1>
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
