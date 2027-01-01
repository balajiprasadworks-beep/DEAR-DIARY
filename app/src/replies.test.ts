import { expect, test } from "vitest"
import { emptyJournal, MOODS } from "./journal"
import { allLines, librarySize, reply, SUPPORT, type Day } from "./replies"

const day = (p: Partial<Day>): Day => ({ mood: "cloudy", who: [], what: [], text: "", ...p })

test("every mood and chip gets a line with no leftover placeholder", () => {
    const { who, what } = emptyJournal().chips
    for (const mood of MOODS) {
        for (const c of who) expect(reply(day({ mood, who: [c] })).text).not.toContain("{who}")
        for (const c of [...what, "Something new"]) expect(reply(day({ mood, what: [c] })).text.length).toBeGreaterThan(5)
    }
})
test("risk words get support, whatever the mood or tiredness", () => {
    for (const text of ["I want to die", "i don’t want to live anymore", "thinking of hurting myself"])
        for (const mood of MOODS) expect(reply(day({ mood, text, tired: true })).text).toBe(SUPPORT)
})
test("a bright mood with troubled words stays neutral", () => {
    expect(reply(day({ mood: "sunny", who: ["Amma"], text: "Amma is in hospital" })).id).toBe("mixed.0")
})
test("typed situation wins over chips", () => {
    expect(reply(day({ mood: "rainy", what: ["Food"], text: "fought with my friend" })).id).toMatch(/^fight/)
})
test("does not repeat a line while others remain", () => {
    const used: string[] = []
    for (let i = 0; i < 8; i++) used.push(reply(day({ mood: "rainy", what: ["College"] }), used).id)
    expect(new Set(used).size).toBe(8)
})
test("uses the name on the chip", () => {
    expect(reply(day({ mood: "sunny", who: ["Umma"] }), [], () => 0).text).toContain("Umma")
})
test("a large library with no blank lines, and feeling words count", () => {
    console.log("lines:", librarySize(), "unique:", new Set(allLines().flatMap(([, l]) => l)).size)
    expect(librarySize()).toBeGreaterThan(900)
    for (const [title, lines] of allLines()) for (const l of lines) {
        expect(l.trim().length).toBeGreaterThan(2)
        // Replies pop up as a small message bubble.
        if (!title.startsWith("Words suggesting danger")) expect(l.length, l).toBeLessThanOrEqual(45)
    }
    expect(reply(day({ mood: "sunny", feeling: "Adipoli" })).id).toMatch(/^feel-Adipoli/)
    expect(reply(day({ mood: "cloudy", text: "funeral today" })).id).toMatch(/^loss/)
    expect(reply(day({ mood: "sunny", text: "my grandfather passed away" })).id).toBe("mixed.0")
})
