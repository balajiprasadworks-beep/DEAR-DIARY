import { alert, app, type Deps } from "./api"
import type { Database } from "./db"
import { due, indiaNow } from "./schedule"

export async function runReminders(db: Database, push: Deps["push"], at: Date): Promise<string[]> {
    const { data: device, error } = await db.from("device").select("*").maybeSingle()
    if (error) throw error
    if (!device?.subscription) return []
    const { vapid } = await app(db)
    const now = indiaNow(at)
    const sent = due(device, now)
    for (const kind of sent) {
        // Mark first: a repeated run must not send twice.
        const marked = await db.from("device").update({ [`last_${kind}`]: now.date }).eq("token_hash", device.token_hash)
        if (marked.error) throw marked.error
        await alert({ db, push }, device, vapid, kind === "nudge" ? "Tell me one good thing, love?" : "A happy memory wants you", kind === "nudge" ? "/" : "/?tab=Memories")
    }
    return sent
}
