// Built-in replies for Dear Diary. Runs on the phone: no network, no AI, nothing stored but ids of lines used.
import { FEELINGS, type Mood } from "./journal"
import { FEELING, GENERAL as ALL_GENERAL, OPENERS, SITUATIONS as ALL_SITUATIONS, TIRED as ALL_TIRED, WHAT as ALL_WHAT, WHO as ALL_WHO, type Three } from "./replies.lines"

export type Tone = "good" | "okay" | "hard"
type Lines = Record<Tone, string[]>
export type Day = { mood: Mood; who: string[]; what: string[]; text: string; tired?: boolean; feeling?: string }
export type Reply = { text: string; support: boolean }

const toneOf = (d: Day): Tone => d.mood === "sunny" || d.mood === "fair" ? "good" : d.mood === "cloudy" ? "okay" : "hard"
const TONES = ["good", "okay", "hard"] as const
// An empty string means no lines for that tone.
const split = (t: Three): Lines => ({ good: t[0] ? t[0].split("|") : [], okay: t[1].split("|"), hard: t[2].split("|") })
const each = (r: Record<string, Three>) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, split(v)])) as Record<string, Lines>
const WHO = each(ALL_WHO)
const WHAT = each(ALL_WHAT)
const SITUATIONS = ALL_SITUATIONS.map((s) => ({ id: s.id, match: s.match, lines: split(s.lines) }))
const GENERAL = split(ALL_GENERAL)
const TIRED = ALL_TIRED.split("|")

// Fixed support message. Never rotated, never mixed with cheerful lines.
export const SUPPORT = "Stay with me a second, love. It sounds like things are very painful right now, and I don't want you alone with it. Please call me, or someone you trust, now. Tele-MANAS is free on 14416, day or night. If you are in immediate danger, call 112."

// A safety net only: it will miss things and sometimes fire when it need not.
const RISK = /\b(suicid\w*|kill (myself|me)|end (my|this) life|want(ed)? to die|wanna die|don'?t want to (live|be here|wake up)|better off dead|hurt(ing)? myself|self[- ]?harm\w*|cut(ting)? myself|no reason to live|can'?t go on|marikk?ann?am|chaav\w*nam|saaganum|sethuralam)\b/
const NEGATIVE = /\b(not|no|never|didn'?t|can'?t|couldn'?t|bad|sad|cry|cried|hate|worst|lost|hurt|alone|lonely|worried|scared|anxious|failed|died|death|hospital|funeral|passed away)\b/

const ALIAS: Record<string, string> = { Umma: "Amma", Uppa: "Achan" }

export function reply(day: Day, used: string[] = [], random = Math.random): Reply & { id: string } {
    const text = day.text.toLowerCase().replace(/’/g, "'")
    if (RISK.test(text)) return { text: SUPPORT, support: true, id: "support" }

    const tone = toneOf(day)
    const pool: { id: string; text: string }[] = []
    const add = (key: string, lines: string[] = [], who = "") =>
        lines.forEach((line, i) => pool.push({ id: `${key}.${tone}.${i}`, text: line.replaceAll("{who}", who) }))
    const fresh = () => pool.filter((p) => !used.includes(p.id))

    // Good mood but troubled words: we can't tell what she means, so stay neutral.
    const mixed = tone === "good" && NEGATIVE.test(text)
    if (day.tired) add("tired", TIRED)
    else if (mixed) pool.push({ id: "mixed.0", text: OPENERS.mixed })
    else {
        // Most specific first: what she typed, then what she tapped, then the mood alone.
        for (const s of SITUATIONS) if (s.match.test(text)) add(s.id, s.lines[tone])
        if (!fresh().length) {
            const known = FEELINGS.find((f) => f.name === day.feeling)
            if (known && toneOf({ ...day, mood: known.mood }) === tone) add(`feel-${known.name}`, FEELING[known.name]?.split("|"))
            for (const c of day.what) add(c, WHAT[c]?.[tone])
            for (const c of day.who) { const k = ALIAS[c] ?? c; add(k, WHO[k]?.[tone], c) }
        }
    }
    if (!fresh().length) add("general", GENERAL[tone])

    const options = fresh().length ? fresh() : pool
    const pick = options[Math.floor(random() * options.length)]
    return { ...pick, support: false }
}

export const librarySize = () => allLines().reduce((n, [, lines]) => n + lines.length, 0)

/** Every line, grouped, for reading through. */
export function allLines(): [string, string[]][] {
    const by = (label: string, l: Partial<Lines>) => TONES.flatMap((t) => (l[t]?.length ? [[`${label}, ${t} day`, l[t]!] as [string, string[]]] : []))
    return [
        ...Object.entries(FEELING).map(([k, v]) => [`Feeling: ${k}`, v.split("|")] as [string, string[]]),
        ...SITUATIONS.flatMap((s) => by(`She typed about: ${s.id}`, s.lines)),
        ...Object.entries(WHO).flatMap(([k, v]) => by(`Person: ${k}`, v)),
        ...Object.entries(WHAT).flatMap(([k, v]) => by(`Topic: ${k}`, v)),
        ...by("When nothing else fits", GENERAL),
        ["Tired night", TIRED],
        ["Good mood but troubled words", [OPENERS.mixed]],
        ["Words suggesting danger (fixed)", [SUPPORT]],
    ]
}
