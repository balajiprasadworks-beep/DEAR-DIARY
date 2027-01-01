export const MOODS = ["sunny", "fair", "cloudy", "rainy", "stormy"] as const
export type Mood = (typeof MOODS)[number]
export type ChipKind = "who" | "what"
export type Entry = {
    date: string // YYYY-MM-DD, the phone's local day
    mood: Mood
    who: string[]
    what: string[]
    text: string
    why?: string // why it was good
    updatedAt: number
}
export type Journal = {
    version: 1
    entries: Record<string, Entry>
    chips: Record<ChipKind, string[]>
    lastBackup?: number
}

export const emptyJournal = (): Journal => ({
    version: 1,
    entries: {},
    chips: {
        who: ["Amma", "Achan", "Brother", "Balaji", "Friends", "Classmates", "Teacher", "Myself", "God"],
        what: ["Food", "Call home", "College", "Learning", "Small win", "Travel", "Rain", "Rest", "Laugh", "Surprise", "Health", "Music"],
    },
})

const pad = (n: number) => String(n).padStart(2, "0")
export const dayKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const fromKey = (key: string) => {
    const [y, m, d] = key.split("-").map(Number)
    return new Date(y, m - 1, d)
}

export const saveEntry = (j: Journal, e: Entry): Journal => ({ ...j, entries: { ...j.entries, [e.date]: e } })

export const removeEntry = (j: Journal, date: string): Journal => {
    const entries = { ...j.entries }
    delete entries[date]
    return { ...j, entries }
}

export function addChip(j: Journal, kind: ChipKind, word: string): Journal {
    const clean = word.trim()
    if (!clean || j.chips[kind].some((c) => c.toLowerCase() === clean.toLowerCase())) return j
    return { ...j, chips: { ...j.chips, [kind]: [...j.chips[kind], clean] } }
}

export const removeChip = (j: Journal, kind: ChipKind, word: string): Journal => ({
    ...j,
    chips: { ...j.chips, [kind]: j.chips[kind].filter((c) => c !== word) },
})

/** Most used first; ties keep their original order. */
export function orderedChips(j: Journal, kind: ChipKind): string[] {
    const uses = new Map<string, number>()
    for (const e of Object.values(j.entries)) for (const c of e[kind]) uses.set(c, (uses.get(c) ?? 0) + 1)
    return [...j.chips[kind]].sort((a, b) => (uses.get(b) ?? 0) - (uses.get(a) ?? 0))
}

const list = (words: string[]) =>
    words.length < 2 ? words.join("") : `${words.slice(0, -1).join(", ")} and ${words.at(-1)}`

export function prompt(who: string[], what: string[]): string {
    if (who.length === 1 && who[0] === "Myself") return "What did you do for yourself?"
    if (who.length) return `What happened with ${list(who)}?`
    if (what.length) return `Tell me about the ${list(what.map((w) => w.toLowerCase()))}.`
    return "What was one good thing?"
}

const isEntry = (key: string, e: any): e is Entry =>
    /^\d{4}-\d{2}-\d{2}$/.test(key) &&
    e?.date === key &&
    MOODS.includes(e.mood) &&
    typeof e.text === "string" &&
    (e.why === undefined || typeof e.why === "string") &&
    typeof e.updatedAt === "number" &&
    [e.who, e.what].every((a) => Array.isArray(a) && a.every((s) => typeof s === "string"))

/** Reads a saved journal or backup file; throws if it is not one. */
export function parse(raw: string): Journal {
    const data = JSON.parse(raw)
    const valid =
        data?.version === 1 &&
        data.entries &&
        Object.entries(data.entries).every(([k, e]) => isEntry(k, e)) &&
        [data.chips?.who, data.chips?.what].every((a) => Array.isArray(a) && a.every((s) => typeof s === "string"))
    if (!valid) throw new Error("This is not a journal backup file.")
    return data
}

/** Adds a backup to what is on the phone. The newer edit of a day wins. */
export function merge(mine: Journal, backup: Journal): Journal {
    let out = mine
    for (const e of Object.values(backup.entries)) {
        const current = out.entries[e.date]
        if (!current || e.updatedAt > current.updatedAt) out = saveEntry(out, e)
    }
    for (const kind of ["who", "what"] as const) for (const c of backup.chips[kind]) out = addChip(out, kind, c)
    return out
}

const plural = (n: number, unit: string) => `${n} ${unit}${n === 1 ? "" : "s"} ago`

/** Older entries worth bringing back today: a week ago, and this date in earlier months. */
export function recaps(j: Journal, today: string): { label: string; entry: Entry }[] {
    const now = fromKey(today)
    const weekAgo = dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 7))
    const out = j.entries[weekAgo] ? [{ label: "A week ago", entry: j.entries[weekAgo] }] : []
    const older = Object.values(j.entries)
        .filter((e) => e.date < weekAgo && e.date.slice(8) === today.slice(8))
        .sort((a, b) => b.date.localeCompare(a.date))
    for (const entry of older) {
        const then = fromKey(entry.date)
        const months = (now.getFullYear() - then.getFullYear()) * 12 + now.getMonth() - then.getMonth()
        out.push({ label: months % 12 === 0 ? plural(months / 12, "year") : plural(months, "month"), entry })
    }
    return out
}
