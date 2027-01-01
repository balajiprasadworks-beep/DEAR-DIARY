import { describe, expect, it } from "vitest"
import { emptyJournal, parse, saveEntry, type Entry, type Journal } from "./journal"
import { backupDue, makeLock, opens } from "./safety"

const DAY = 86_400_000
const now = new Date(2027, 2, 1).getTime()
const withDays = (n: number, extra: Partial<Journal> = {}) =>
    Array.from({ length: n }, (_, i): Entry => ({ date: `2027-01-${String(i + 1).padStart(2, "0")}`, mood: "sunny", who: [], what: [], text: "x", updatedAt: 1 }))
        .reduce((j, e) => saveEntry(j, e), { ...emptyJournal(), ...extra })

describe("backup reminder", () => {
    it("waits until there is something worth keeping", () => {
        const early = new Date(2027, 0, 6).getTime()
        expect(backupDue(emptyJournal(), now)).toBe(false)
        expect(backupDue(withDays(4), early)).toBe(false)
        expect(backupDue(withDays(5), early)).toBe(true)
    })
    it("asks about even one entry once it is three weeks old", () => {
        expect(backupDue(withDays(1), new Date(2027, 0, 23).getTime())).toBe(true)
    })
    it("asks again three weeks after the last backup", () => {
        expect(backupDue(withDays(9, { lastBackup: now - 20 * DAY }), now)).toBe(false)
        expect(backupDue(withDays(9, { lastBackup: now - 22 * DAY }), now)).toBe(true)
    })
})

describe("lock", () => {
    it("opens with the PIN or the recovery word, not anything else", async () => {
        const lock = await makeLock("2468", " Jasmine ")
        expect(await opens(lock, "2468")).toBe("pin")
        expect(await opens(lock, "jasmine")).toBe("word")
        expect(await opens(lock, "1111")).toBe(null)
        expect(JSON.stringify(lock)).not.toMatch(/2468|jasmine/i)
    })
})

describe("why line", () => {
    const entry = { date: "2027-01-01", mood: "sunny", who: [], what: [], text: "x", updatedAt: 1 }
    const file = (e: object) => JSON.stringify({ ...emptyJournal(), entries: { "2027-01-01": e } })
    it("is optional, so older backups still restore", () => {
        expect(parse(file(entry)).entries["2027-01-01"].why).toBeUndefined()
        expect(parse(file({ ...entry, why: "because" })).entries["2027-01-01"].why).toBe("because")
    })
    it("must be text when present", () => expect(() => parse(file({ ...entry, why: 5 }))).toThrow())
})
