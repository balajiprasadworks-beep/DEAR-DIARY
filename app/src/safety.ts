import { slot } from "./profile"
import { packVoices } from "./voice"
import { dayKey, fromKey, type Journal } from "./journal"

const DAY = 86_400_000

/** Due after five entries, then three weeks after the last backup. */
export function backupDue(j: Journal, now = Date.now()) {
    const dates = Object.keys(j.entries).sort()
    if (j.lastBackup) return dates.length > 0 && now - j.lastBackup > 21 * DAY
    return dates.length >= 5 || (dates.length > 0 && now - fromKey(dates[0]).getTime() > 21 * DAY)
}

/** Saves a copy to Files. Returns false if she cancelled or it failed. */
export async function backUp(j: Journal) {
    const name = `journal-backup-${dayKey(new Date())}.json`
    const voices = await packVoices(Object.values(j.entries).filter((e) => e.voice).map((e) => e.date))
    const file = new File([JSON.stringify({ ...j, voices })], name, { type: "application/json" })
    try {
        if (navigator.canShare?.({ files: [file] })) {
            await navigator.share({ files: [file] }) // iPhone: "Save to Files"
        } else {
            const a = document.createElement("a")
            a.href = URL.createObjectURL(file)
            a.download = name
            a.click()
            setTimeout(() => URL.revokeObjectURL(a.href), 1000)
        }
        return true
    } catch {
        return false
    }
}

// A screen lock against casual readers. The journal itself is not encrypted.
export type Lock = { salt: string; pin: string; word: string }

const hash = async (salt: string, value: string) =>
    [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(salt + value.trim().toLowerCase())))]
        .map((b) => b.toString(16).padStart(2, "0")).join("")

export async function makeLock(pin: string, word: string): Promise<Lock> {
    const salt = crypto.randomUUID()
    return { salt, pin: await hash(salt, pin), word: await hash(salt, word) }
}

export async function opens(lock: Lock, typed: string): Promise<"pin" | "word" | null> {
    const h = await hash(lock.salt, typed)
    return h === lock.pin ? "pin" : h === lock.word ? "word" : null
}

export function readLock(): Lock | null {
    try { return JSON.parse(localStorage.getItem(slot("lock")) ?? "null") } catch { return null }
}
export function writeLock(lock: Lock | null) {
    if (lock) localStorage.setItem(slot("lock"), JSON.stringify(lock))
    else localStorage.removeItem(slot("lock"))
}
