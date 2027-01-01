// His letters for tired nights: unseen until she lights the lamp, one at a time.
import type { Note } from "./link"
import { readPref, writePref } from "./prefs"

const opened = (): string[] => { try { return JSON.parse(readPref("opened") || "[]") } catch { return [] } }
export const markOpened = (id: string) => writePref("opened", JSON.stringify([...new Set([...opened(), id])]))
export const visibleNotes = (notes: Note[]) => notes.filter((n) => !n.letter || opened().includes(n.id))

/** A letter she has not read; once all are read, an old one again. */
export function chooseLetter(notes: Note[], random = Math.random) {
    const letters = notes.filter((n) => n.letter)
    const unread = letters.filter((n) => !opened().includes(n.id))
    const from = unread.length ? unread : letters
    return from[Math.floor(random() * from.length)] as Note | undefined
}
