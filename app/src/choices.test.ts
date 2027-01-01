import { describe, expect, it } from "vitest"
import { addChip, addFeeling, arrange, choices, emptyJournal, hide, merge, parse, recaps, saveEntry } from "./journal"

const day = "2027-01-01", next = "2027-01-02"

describe("her own buttons", () => {
    it("offers a new feeling from the next day", () => {
        const j = addFeeling(emptyJournal(), "Sleepy", "cloudy", day)
        expect(choices(j, "feeling", day)).not.toContain("Sleepy")
        expect(choices(j, "feeling", next)).toContain("Sleepy")
    })
    it("keeps a removed person until tomorrow, and typing the name brings them back", () => {
        const j = hide(emptyJournal(), "who", "Amma", day)
        expect(choices(j, "who", day)).toContain("Amma")
        expect(choices(j, "who", next)).not.toContain("Amma")
        expect(choices(addChip(j, "who", "amma"), "who", next)).toContain("Amma")
    })
    it("remembers her order, also through a backup", () => {
        const j = arrange(emptyJournal(), "who", ["God", "Amma"])
        expect(choices(j, "who", day).slice(0, 2)).toEqual(["God", "Amma"])
        const back = merge(emptyJournal(), parse(JSON.stringify(j)))
        expect(choices(back, "who", day)[0]).toBe("God")
    })
    it("never brings a hard or tired day back by itself", () => {
        const base = { date: "2026-12-25", who: [], what: [], text: "x", updatedAt: 1 }
        for (const e of [{ ...base, mood: "rainy" as const }, { ...base, mood: "fair" as const, tired: true }])
            expect(recaps(saveEntry(emptyJournal(), e), day)).toEqual([])
    })
})

it("lets her remove a topic from tomorrow and keeps her emoji through a restore", () => {
    const j = hide(emptyJournal(), "what", "Rain", "2027-01-01")
    expect(choices(j, "what", "2027-01-01")).toContain("Rain")
    expect(choices(j, "what", "2027-01-02")).not.toContain("Rain")
    expect(merge(emptyJournal(), { ...j, icons: { Cricket: "🏏" } }).icons).toEqual({ Cricket: "🏏" })
})
