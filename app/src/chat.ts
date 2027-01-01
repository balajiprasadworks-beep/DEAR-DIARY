// The phone's side of "Us". The chat token is the only thing kept.
import { createClient } from "@supabase/supabase-js"
import { useCallback, useEffect, useRef, useState } from "react"
import { api, ApiError, SUPABASE_KEY, SUPABASE_URL } from "./api"
import type { Entry, Journal } from "./journal"
import { currentProfile, loginEmail, slot } from "./profile"

export type Message = { id: string; body: string; created_at: string; mine: boolean; letter: boolean }
export type SharedDay = Pick<Entry, "date" | "mood" | "feeling" | "who" | "what" | "text" | "why">
type List = { joined: boolean; kept?: boolean; partner?: string | null; messages: Message[]; letters: Message[] }

const EMPTY: List = { joined: false, messages: [], letters: [] }
const read = <T,>(key: string, fallback: T): T => {
    try { return JSON.parse(localStorage.getItem(slot(key)) ?? "") ?? fallback } catch { return fallback }
}
export const chatToken = () => read<string>("chat", "")
export const myName = () => localStorage.getItem(slot("username")) ?? read("chatName", "")
export const setMyName = (name: string) => localStorage.setItem(slot("chatName"), JSON.stringify(name.trim()))

/** Also used by the hug button, which sends outside the chat screen. */
export const sendToChat = (body: string, letter = false) => {
    const token = chatToken()
    return token ? api<{ alerted: boolean }>({ action: "chatSend", token, body, letter }) : Promise.reject(new Error("Not connected"))
}

const auth = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false, autoRefreshToken: false, storageKey: "diary-chat" } }).auth

/** Proves this is the signed-in diary's owner. The password is not kept. */
const ownerToken = async (password: string) => {
    const email = loginEmail(myName())
    const signIn = email ? await auth.signInWithPassword({ email, password }) : undefined
    if (!signIn || signIn.error || signIn.data.user.id !== currentProfile()) throw new Error("That username and password do not match this diary.")
    return signIn.data.session.access_token
}

/** Brings the account's chat to this browser, or ties this browser's chat to the account. */
export async function restoreChat(accessToken: string) {
    const { token } = await api<{ token: string | null }>({ action: "chatRestore", token: chatToken() || undefined }, accessToken)
    if (token && token !== chatToken()) {
        localStorage.setItem(slot("chat"), JSON.stringify(token))
        localStorage.removeItem(slot("shared"))
    }
    return !!token
}

export function useChat(open: boolean) {
    const [token, setToken] = useState(chatToken)
    const [list, setList] = useState<List>(() => read("chatList", EMPTY))

    const keep = (next: string) => {
        localStorage.setItem(slot("chat"), JSON.stringify(next))
        localStorage.removeItem(slot("shared"))
        setToken(next)
    }
    const forget = () => {
        localStorage.removeItem(slot("chat"))
        localStorage.removeItem(slot("chatList"))
        localStorage.removeItem(slot("shared"))
        setToken(""); setList(EMPTY)
    }

    const refresh = useCallback(async () => {
        const token = chatToken()
        if (!token) return
        try {
            const next = await api<List>({ action: "chatList", token, name: myName() })
            localStorage.setItem(slot("chatList"), JSON.stringify(next))
            setList(next)
        } catch (e) {
            if (e instanceof ApiError && e.status === 401) forget()
        }
    }, [])

    // Look for new words every few seconds while the chat is on screen, and on every return to the app.
    useEffect(() => {
        if (!token) return
        const look = () => { if (document.visibilityState === "visible") void refresh() }
        look()
        const timer = open ? setInterval(look, 4000) : undefined
        document.addEventListener("visibilitychange", look)
        return () => { clearInterval(timer); document.removeEventListener("visibilitychange", look) }
    }, [token, open, refresh])

    /** `ask` shows the phone's Allow box, so call it from a tap. */
    const alerts = async (ask = false) => {
        if (!("serviceWorker" in navigator && "PushManager" in window))
            throw new Error("Add the app to your Home Screen as a web app first, then turn on alerts there.")
        if (ask && (await Notification.requestPermission()) !== "granted")
            throw new Error("Alerts are off. Allow them in your phone's settings for Dear Diary.")
        if (Notification.permission !== "granted") return
        const { vapidPublicKey } = await api({ action: "config" })
        const reg = await navigator.serviceWorker.ready
        const subscription = (await reg.pushManager.getSubscription()) ??
            (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: vapidPublicKey }))
        await api({ action: "chatAlerts", token: chatToken(), subscription })
    }
    // A phone can renew its push address, so send it again on each launch.
    useEffect(() => { if (token) void alerts().catch(() => {}) }, [token])

    // Proof of account from the password step. Held in memory only.
    const owner = useRef<string>(undefined)
    const [proven, setProven] = useState(false)
    /** The one password step: brings this account's chat here, or readies a code. */
    const link = async (password: string) => {
        owner.current = await ownerToken(password)
        setProven(true)
        const found = await restoreChat(owner.current)
        if (found) { setToken(chatToken()); await refresh() }
        return found
    }
    const createCode = async () => {
        if (token) return (await api<{ code: string }>({ action: "chatCode", token })).code
        const made = await api<{ token: string; code: string }>({ action: "chatStart", name: myName() }, owner.current)
        keep(made.token)
        return made.code
    }
    const join = async (code: string) => keep((await api<{ token: string }>({ action: "chatJoin", code, name: myName() }, owner.current)).token)
    const send = async (body: string, letter: boolean) => {
        const result = await sendToChat(body, letter)
        await refresh()
        return result
    }

    const diary = useCallback(async () => (await api<{ days: SharedDay[] }>({ action: "chatDiary", token: chatToken() })).days, [])

    return { connected: !!token, ...list, refresh, diary, createCode, join, link, proven, send, alerts, forget }
}
export type ChatState = ReturnType<typeof useChat>

/**
 * Keeps the server's copy matching the switches on this phone: shared days go up (again after an edit),
 * switched-off or deleted days come down. What failed is tried again on the next change or return.
 */
export function useShareSync(journal: Journal, connected: boolean) {
    const latest = useRef(journal)
    latest.current = journal
    const queue = useRef(Promise.resolve())

    useEffect(() => {
        if (!connected) return
        const sync = async () => {
            const token = chatToken()
            const sent = read<Record<string, string>>("shared", {})
            const want: Record<string, string> = {}
            for (const e of Object.values(latest.current.entries))
                if (e.shared) want[e.date] = JSON.stringify({ mood: e.mood, feeling: e.feeling, who: e.who, what: e.what, text: e.text, why: e.why })
            for (const date of new Set([...Object.keys(sent), ...Object.keys(want)])) {
                if (sent[date] === want[date]) continue
                await api({ action: "chatShare", token, date, entry: want[date] ? JSON.parse(want[date]) : null })
                if (want[date]) sent[date] = want[date]
                else delete sent[date]
                localStorage.setItem(slot("shared"), JSON.stringify(sent))
            }
        }
        const run = () => { queue.current = queue.current.then(sync).catch(() => {}) }
        run()
        window.addEventListener("online", run)
        document.addEventListener("visibilitychange", run)
        return () => { window.removeEventListener("online", run); document.removeEventListener("visibilitychange", run) }
    }, [journal, connected])
}
