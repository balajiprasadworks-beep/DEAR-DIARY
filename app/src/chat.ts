// The phone's side of "Us". The chat token is the only thing kept.
import { createClient } from "@supabase/supabase-js"
import { useCallback, useEffect, useState } from "react"
import { api, ApiError, SUPABASE_KEY, SUPABASE_URL } from "./api"
import { currentProfile, loginEmail, slot } from "./profile"

export type Message = { id: string; body: string; created_at: string; mine: boolean; letter: boolean }
type List = { joined: boolean; messages: Message[]; letters: Message[] }

const EMPTY: List = { joined: false, messages: [], letters: [] }
const read = <T,>(key: string, fallback: T): T => {
    try { return JSON.parse(localStorage.getItem(slot(key)) ?? "") ?? fallback } catch { return fallback }
}
export const chatToken = () => read<string>("chat", "")

/** Also used by the hug button, which sends outside the chat screen. */
export const sendToChat = (body: string, letter = false) => {
    const token = chatToken()
    return token ? api<{ alerted: boolean }>({ action: "chatSend", token, body, letter }) : Promise.reject(new Error("Not connected"))
}

const auth = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false, autoRefreshToken: false, storageKey: "diary-chat" } }).auth

export function useChat(open: boolean) {
    const [token, setToken] = useState(chatToken)
    const [list, setList] = useState<List>(() => read("chatList", EMPTY))

    const keep = (next: string) => {
        localStorage.setItem(slot("chat"), JSON.stringify(next))
        setToken(next)
    }
    const forget = () => {
        localStorage.removeItem(slot("chat"))
        localStorage.removeItem(slot("chatList"))
        setToken(""); setList(EMPTY)
    }

    const refresh = useCallback(async () => {
        const token = chatToken()
        if (!token) return
        try {
            const next = await api<List>({ action: "chatList", token })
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

    /** Makes a code. The first time, the password shows this really is a diary owner. */
    const createCode = async (password?: string) => {
        if (token) return (await api<{ code: string }>({ action: "chatCode", token })).code
        const email = loginEmail(localStorage.getItem(slot("username")) ?? read("chatName", ""))
        const signIn = email ? await auth.signInWithPassword({ email, password: password ?? "" }) : undefined
        if (!signIn || signIn.error || signIn.data.user.id !== currentProfile()) throw new Error("That username and password do not match this diary.")
        const made = await api<{ token: string; code: string }>({ action: "chatStart" }, signIn.data.session.access_token)
        keep(made.token)
        return made.code
    }
    const join = async (code: string) => keep((await api<{ token: string }>({ action: "chatJoin", code })).token)
    const send = async (body: string, letter: boolean) => {
        const result = await sendToChat(body, letter)
        await refresh()
        return result
    }

    return { connected: !!token, ...list, createCode, join, send, alerts, forget }
}
export type ChatState = ReturnType<typeof useChat>
