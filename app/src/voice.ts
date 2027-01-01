// Her voice notes. Too big for localStorage, so they sit in IndexedDB, one per day per profile. Never sent anywhere.
import { slot } from "./profile"

async function run<T>(mode: IDBTransactionMode, job: (s: IDBObjectStore) => IDBRequest): Promise<T> {
    const db = await new Promise<IDBDatabase>((ok, no) => {
        const r = indexedDB.open("voice", 1)
        r.onupgradeneeded = () => r.result.createObjectStore("notes")
        r.onsuccess = () => ok(r.result)
        r.onerror = () => no(r.error)
    })
    return new Promise<T>((ok, no) => {
        const t = db.transaction("notes", mode)
        const r = job(t.objectStore("notes"))
        t.oncomplete = () => { db.close(); ok(r.result as T) }
        t.onerror = t.onabort = () => { db.close(); no(t.error) }
    })
}

const key = (date: string) => slot(`voice:${date}`)
export const getVoice = (date: string) => run<Blob | undefined>("readonly", (s) => s.get(key(date)))
export const putVoice = (date: string, note: Blob) => run<void>("readwrite", (s) => s.put(note, key(date)))
export const dropVoice = (date: string) => run<void>("readwrite", (s) => s.delete(key(date)))

const toText = (b: Blob) => new Promise<string>((ok, no) => {
    const r = new FileReader()
    r.onload = () => ok(r.result as string)
    r.onerror = () => no(r.error)
    r.readAsDataURL(b)
})

/** For the backup file: the voice notes of these days, as text. */
export async function packVoices(dates: string[]) {
    const out: Record<string, string> = {}
    for (const d of dates) {
        const note = await getVoice(d).catch(() => undefined)
        if (note) out[d] = await toText(note)
    }
    return out
}

/** From a backup file. A note already on the phone is kept. */
export async function unpackVoices(voices: unknown) {
    for (const [d, data] of Object.entries((voices ?? {}) as Record<string, unknown>))
        if (typeof data === "string" && data.startsWith("data:audio/") && !(await getVoice(d))) await putVoice(d, await (await fetch(data)).blob())
}
