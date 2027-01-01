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
    feeling?: string // the word she tapped
    tired?: boolean // saved by lighting the lamp
    voice?: boolean // a voice note is stored for this day
    shared?: boolean // she switched on "share this day"
    updatedAt: number
}
export type Journal = {
    version: 1
    entries: Record<string, Entry>
    chips: Record<ChipKind, string[]>
    lastBackup?: number
    feelings?: Feeling[] // her own words
    icons?: Record<string, string> // emoji she gave a person or topic
    hidden?: Record<string, string> // "kind:name" -> first day it is no longer offered
    order?: Partial<Record<Arrangeable, string[]>>
}
export type Feeling = { name: string; icon: string; mood: Mood; from?: string }
export type Arrangeable = "feeling" | ChipKind

const f = (name: string, icon: string, mood: Mood): Feeling => ({ name, icon, mood })
export const FEELINGS: Feeling[] = [
    f("Happy", "😄", "sunny"), f("Loved", "🥰", "sunny"), f("Calm", "😌", "fair"), f("Excited", "🤩", "sunny"), f("Good", "🙂", "fair"),
    f("Adipoli", "😎", "sunny"), f("Santhosham", "🌼", "sunny"), f("Okay", "😐", "cloudy"), f("Kuzhappamilla", "👌", "cloudy"),
    f("Stressed", "😵", "rainy"), f("Madi", "😴", "cloudy"), f("Sad", "😢", "rainy"), f("Vishamam", "💧", "rainy"), f("Angry", "😠", "stormy"),
]
export const isHard = (m: Mood) => m === "rainy" || m === "stormy"
export const nextDay = (key: string) => {
    const d = fromKey(key)
    return dayKey(new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1))
}
export const allFeelings = (j: Journal) => [...FEELINGS, ...(j.feelings ?? [])]

/** The buttons to offer today, in her order. Anything already picked stays visible. */
export function choices(j: Journal, kind: Arrangeable, today: string, picked: string[] = []): string[] {
    const names = kind === "who" ? j.chips.who : kind === "what" ? orderedChips(j, "what") : allFeelings(j).filter((x) => !x.from || x.from <= today).map((x) => x.name)
    const order = j.order?.[kind] ?? []
    const rank = (n: string) => (order.includes(n) ? order.indexOf(n) : order.length + names.indexOf(n))
    return names
        .filter((n) => picked.includes(n) || !((j.hidden?.[`${kind}:${n}`] ?? "9999") <= today))
        .sort((a, b) => rank(a) - rank(b))
}

/** Offered from tomorrow. Typing a word that exists brings it back. */
export function addFeeling(j: Journal, name: string, mood: Mood, today: string): Journal {
    const hidden = { ...j.hidden }
    const known = allFeelings(j).find((x) => x.name.toLowerCase() === name.toLowerCase())
    if (known) {
        delete hidden[`feeling:${known.name}`]
        return { ...j, hidden }
    }
    return { ...j, feelings: [...(j.feelings ?? []), { name, icon: "✨", mood, from: nextDay(today) }] }
}

export const arrange = (j: Journal, kind: Arrangeable, names: string[]): Journal => ({ ...j, order: { ...j.order, [kind]: names } })

/** Stays for the rest of today; gone from tomorrow. Old entries keep the word. */
export const hide = (j: Journal, kind: Arrangeable, name: string, today: string): Journal => ({
    ...j, hidden: { ...j.hidden, [`${kind}:${name}`]: nextDay(today) },
})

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
    const back = j.chips[kind].find((c) => c.toLowerCase() === clean.toLowerCase())
    if (back && j.hidden?.[`${kind}:${back}`]) {
        const hidden = { ...j.hidden }
        delete hidden[`${kind}:${back}`]
        return { ...j, hidden }
    }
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
    if (who.length === 1 && who[0] === "Myself") return "What did you do for yourself, love?"
    if (who.length) return `What happened with ${list(who)}? Tell me.`
    if (what.length) return `Tell me about the ${list(what.map((w) => w.toLowerCase()))}, pretty.`
    return "What was one good thing, love?"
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
    for (const x of backup.feelings ?? []) if (!allFeelings(out).some((y) => y.name === x.name)) out = { ...out, feelings: [...(out.feelings ?? []), x] }
    out = { ...out, icons: { ...backup.icons, ...out.icons }, hidden: { ...backup.hidden, ...out.hidden }, order: { ...backup.order, ...out.order } }
    for (const kind of ["who", "what"] as const) for (const c of backup.chips[kind]) out = addChip(out, kind, c)
    return out
}

const plural = (n: number, unit: string) => `${n} ${unit}${n === 1 ? "" : "s"} ago`

/** Older entries worth bringing back today: a week ago, and this date in earlier months. */
export function recaps(j: Journal, today: string): { label: string; entry: Entry }[] {
    const now = fromKey(today)
    const weekAgo = dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 7))
    const gentle = (e: Entry) => !e.tired && !isHard(e.mood)
    const week = j.entries[weekAgo]
    const out = week && gentle(week) ? [{ label: "A week ago", entry: week }] : []
    const older = Object.values(j.entries)
        .filter((e) => gentle(e) && e.date < weekAgo && e.date.slice(8) === today.slice(8))
        .sort((a, b) => b.date.localeCompare(a.date))
    for (const entry of older) {
        const then = fromKey(entry.date)
        const months = (now.getFullYear() - then.getFullYear()) * 12 + now.getMonth() - then.getMonth()
        out.push({ label: months % 12 === 0 ? plural(months / 12, "year") : plural(months, "month"), entry })
    }
    return out
}
