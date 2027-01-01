import { useState } from "react"
import { emptyJournal, parse, type Journal } from "./journal"
import { slot } from "./profile"

function load(): Journal {
    const KEY = slot("journal")
    const raw = localStorage.getItem(KEY)
    if (!raw) return emptyJournal()
    try {
        return parse(raw)
    } catch {
        // Keep the unreadable copy so a later save cannot destroy it.
        localStorage.setItem(`${KEY}-unreadable-${Date.now()}`, raw)
        return emptyJournal()
    }
}

export function useJournal() {
    const [journal, setJournal] = useState(load)
    /** Returns false when the phone refused the write; nothing changes then. */
    const save = (next: Journal) => {
        try {
            localStorage.setItem(slot("journal"), JSON.stringify(next))
        } catch {
            return false
        }
        setJournal(next)
        void navigator.storage?.persist?.()
        return true
    }
    return [journal, save] as const
}
