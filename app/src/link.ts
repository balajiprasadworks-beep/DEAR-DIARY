// Her phone's connection to the server: notes in, alert settings out. Never entries.
import { useCallback, useEffect, useState } from "react"
import { api, ApiError } from "./api"
import { slot } from "./profile"

export type Note = { id: string; body: string; created_at: string; letter?: boolean }
export type Link = { token: string; nudgeTime: string; nudgeOn: boolean; previews: boolean; recaps: boolean }

const read = <T,>(key: string, fallback: T): T => {
    try { return JSON.parse(localStorage.getItem(slot(key)) ?? "") } catch { return fallback }
}
const write = (key: string, value: unknown) => {
    try { localStorage.setItem(slot(key), JSON.stringify(value)) } catch { /* full: the server still has notes */ }
}

export function useLink(monthlyDay: number | null) {
    const [link, setLink] = useState<Link | null>(() => read("link", null))
    const [notes, setNotes] = useState<Note[]>(() => read("notes", []))

    const store = (next: Link | null) => {
        if (next) write("link", next)
        else localStorage.removeItem(slot("link"))
        setLink(next)
    }

    const refresh = useCallback(async (token: string) => {
        try {
            const { notes } = await api<{ notes: Note[] }>({ action: "notes", token })
            write("notes", notes)
            setNotes(notes)
        } catch (e) {
            if (e instanceof ApiError && e.status === 401) { localStorage.removeItem(slot("link")); setLink(null) }
        }
    }, [])

    useEffect(() => {
        if (!link) return
        const onShow = () => document.visibilityState === "visible" && void refresh(link.token)
        onShow()
        document.addEventListener("visibilitychange", onShow)
        return () => document.removeEventListener("visibilitychange", onShow)
    }, [link?.token, refresh])

    /** Sends her alert choices. `ask` shows iPhone's Allow box, so call it from a tap. */
    const sync = async (next: Link, ask = false) => {
        let subscription: PushSubscription | null = null
        if ("serviceWorker" in navigator && "PushManager" in window) {
            if (ask && (await Notification.requestPermission()) !== "granted")
                throw new Error("Alerts are off. Allow them in iPhone Settings, under Dear Diary.")
            if (Notification.permission === "granted") {
                const { vapidPublicKey } = await api({ action: "config" })
                const reg = await navigator.serviceWorker.ready
                subscription = (await reg.pushManager.getSubscription()) ??
                    (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: vapidPublicKey }))
            }
        } else if (ask) throw new Error("Add the app to your Home Screen first, then turn on alerts there.")
        await api({
            action: "settings", token: next.token,
            settings: { subscription, nudgeTime: next.nudgeOn ? next.nudgeTime : null, previews: next.previews, recaps: next.recaps, monthlyDay: next.recaps ? monthlyDay : null },
        })
        store(next)
    }

    useEffect(() => {
        if (link) void sync(link).catch(() => {})
    }, [monthlyDay])

    const connect = async (code: string) => {
        const { token } = await api<{ token: string }>({ action: "link", code })
        const next = { token, nudgeTime: "21:00", nudgeOn: true, previews: false, recaps: true }
        store(next)
        await sync(next)
    }

    return { link, notes, connect, sync }
}
export type LinkState = ReturnType<typeof useLink>
