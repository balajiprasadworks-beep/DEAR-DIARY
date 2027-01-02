import { alert, app, type Deps } from "./api"
import type { Database } from "./db"
import { due, indiaNow } from "./schedule"

export async function runReminders(db: Database, push: Deps["push"], at: Date): Promise<string[]> {
    const { data: device, error } = await db.from("device").select("*").maybeSingle()
    if (error) throw error
    if (!device?.subscription) return []
    const { vapid } = await app(db)
    const now = indiaNow(at)
    const sent: string[] = []
    for (const kind of due(device, now)) {
        // Claim it in one statement first: a repeated or overlapping run must not send twice.
        const claimed = await db.raw(`update device set last_${kind} = ?1 where token_hash = ?2 and last_${kind} is not ?1 returning token_hash`, now.date, device.token_hash)
        if (!claimed.length) continue
        sent.push(kind)
        await alert({ db, push }, device, vapid, kind === "nudge" ? "Tell me one good thing, love?" : "A happy memory wants you", kind === "nudge" ? "/" : "/?tab=Memories")
    }
    return sent
}
