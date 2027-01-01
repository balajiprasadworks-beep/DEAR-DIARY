import { beforeEach, expect, it } from "vitest"
import { chooseLetter, markOpened, visibleNotes } from "./letters"

const data = new Map<string, string>()
beforeEach(() => {
    data.clear()
    globalThis.localStorage = { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v), removeItem: (k: string) => void data.delete(k) } as Storage
})
const note = (id: string, letter = true) => ({ id, body: id, created_at: "", letter })

it("hides letters until opened and offers unread ones first", () => {
    const notes = [note("a"), note("b"), note("plain", false)]
    expect(visibleNotes(notes).map((n) => n.id)).toEqual(["plain"])
    markOpened("a")
    expect(visibleNotes(notes).map((n) => n.id)).toEqual(["a", "plain"])
    expect(chooseLetter(notes, () => 0)?.id).toBe("b")
    markOpened("b")
    expect(chooseLetter(notes, () => 0)?.id).toBe("a")
    expect(chooseLetter([note("plain", false)])).toBeUndefined()
})
