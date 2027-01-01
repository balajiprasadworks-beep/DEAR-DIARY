import { describe, expect, it } from "vitest"
import * as j from "./journal"

const entry = (date: string, extra: Partial<j.Entry> = {}): j.Entry => ({
    date, mood: "sunny", who: [], what: [], text: "x", updatedAt: 1, ...extra,
})

describe("dates", () => {
    it("uses the phone's local day, not UTC", () => {
        expect(j.dayKey(new Date(2027, 0, 5, 0, 10))).toBe("2027-01-05")
    })
})

describe("saving", () => {
    it("keeps one entry per day and replaces it on edit", () => {
        let d = j.saveEntry(j.emptyJournal(), entry("2027-01-01"))
        d = j.saveEntry(d, entry("2027-01-01", { text: "y", updatedAt: 2 }))
        expect(Object.keys(d.entries)).toEqual(["2027-01-01"])
        expect(d.entries["2027-01-01"].text).toBe("y")
    })
    it("counts a chip once per day, not once per edit", () => {
        let d = j.saveEntry(j.emptyJournal(), entry("2027-01-01", { who: ["Amma"] }))
        d = j.saveEntry(d, entry("2027-01-01", { who: ["Amma"], updatedAt: 2 }))
        d = j.saveEntry(d, entry("2027-01-02", { who: ["Achan"] }))
        d = j.saveEntry(d, entry("2027-01-03", { who: ["Achan"] }))
        expect(j.orderedChips(d, "who").slice(0, 2)).toEqual(["Achan", "Amma"])
    })
})

describe("chips", () => {
    it("adds a new word once, ignoring case and spaces", () => {
        let d = j.addChip(j.emptyJournal(), "what", "  Chai ")
        d = j.addChip(d, "what", "chai")
        expect(d.chips.what.filter((c) => c.toLowerCase() === "chai")).toEqual(["Chai"])
    })
    it("ignores a blank word", () => {
        const d = j.emptyJournal()
        expect(j.addChip(d, "who", "   ")).toBe(d)
    })
})

describe("writing line", () => {
    it("follows her picks", () => {
        expect(j.prompt(["Amma"], [])).toBe("What happened with Amma? Tell me.")
        expect(j.prompt(["Myself"], [])).toBe("What did you do for yourself, love?")
        expect(j.prompt(["Amma", "Achan"], [])).toBe("What happened with Amma and Achan? Tell me.")
        expect(j.prompt([], ["Rain"])).toBe("Tell me about the rain, pretty.")
        expect(j.prompt([], [])).toBe("What was one good thing, love?")
    })
})

describe("restore", () => {
    it("merges a backup without losing newer or extra entries", () => {
        const mine = j.saveEntry(j.saveEntry(j.emptyJournal(), entry("2027-01-01", { text: "new", updatedAt: 5 })), entry("2027-01-03"))
        const old = j.saveEntry(j.saveEntry(j.emptyJournal(), entry("2027-01-01", { text: "old" })), entry("2027-01-02"))
        const merged = j.merge(mine, j.parse(JSON.stringify(old)))
        expect(Object.keys(merged.entries).sort()).toEqual(["2027-01-01", "2027-01-02", "2027-01-03"])
        expect(merged.entries["2027-01-01"].text).toBe("new")
    })
    it.each(["nonsense", "{}", '{"version":1,"entries":{"a":{}},"chips":{"who":[],"what":[]}}'])(
        "rejects a file that is not a backup: %s",
        (raw) => expect(() => j.parse(raw)).toThrow()
    )
})

describe("memories", () => {
    const d = ["2027-03-01", "2027-03-24", "2027-02-28", "2026-03-31", "2027-03-31"]
        .reduce((acc, date) => j.saveEntry(acc, entry(date)), j.emptyJournal())
    it("brings back a week ago, and the same date in earlier months", () => {
        expect(j.recaps(d, "2027-03-31").map((r) => [r.label, r.entry.date])).toEqual([
            ["A week ago", "2027-03-24"],
            ["1 year ago", "2026-03-31"],
        ])
    })
    it("shows nothing when there is nothing old enough", () => {
        expect(j.recaps(d, "2027-03-02")).toEqual([])
    })
})
