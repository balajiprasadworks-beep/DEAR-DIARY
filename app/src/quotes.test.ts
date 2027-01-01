import { describe, expect, it } from "vitest"
import { QUOTES, quoteAt } from "./quotes"

describe("quotes", () => {
    it("has exactly 360", () => expect(QUOTES).toHaveLength(360))
    it("never repeats one", () => expect(new Set(QUOTES.map((q) => q.toLowerCase())).size).toBe(QUOTES.length))
    it("keeps each short enough for one popup", () => expect(QUOTES.filter((q) => q.length > 48 || !q)).toEqual([]))
    it("shows every quote before repeating", () => {
        expect(new Set(QUOTES.map((_, n) => quoteAt(n))).size).toBe(QUOTES.length)
    })
})
