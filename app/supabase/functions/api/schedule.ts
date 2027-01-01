export type Device = {
    nudge_time: string | null // "HH:MM" India time; null is off
    recaps: boolean
    monthly_day: number | null
    last_nudge: string | null
    last_recap: string | null
}
type Now = { date: string; time: string }

export function indiaNow(d = new Date()): Now {
    const iso = new Date(d.getTime() + 330 * 60_000).toISOString()
    return { date: iso.slice(0, 10), time: iso.slice(11, 16) }
}

const minutes = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3))
/** True for the hour after `target`, so a missed run catches up but nothing arrives at night. */
const within = (time: string, target: string) => {
    const late = minutes(time) - minutes(target)
    return late >= 0 && late < 60
}

export function due(d: Device, now: Now): ("nudge" | "recap")[] {
    const out: ("nudge" | "recap")[] = []
    const day = new Date(`${now.date}T00:00:00Z`)
    const recapDay = day.getUTCDay() === 0 || day.getUTCDate() === d.monthly_day
    if (d.recaps && recapDay && d.last_recap !== now.date && within(now.time, "18:00")) out.push("recap")
    if (d.nudge_time && d.last_nudge !== now.date && within(now.time, d.nudge_time)) out.push("nudge")
    return out
}
