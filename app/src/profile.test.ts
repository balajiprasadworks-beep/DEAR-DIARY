import { beforeEach, expect, it } from "vitest"
import { signedIn, signOut, slot } from "./profile"

const data = new Map<string, string>()
beforeEach(() => {
    data.clear()
    globalThis.localStorage = { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v), removeItem: (k: string) => void data.delete(k) } as Storage
})

it("gives the existing diary to the first profile and a separate one to the next", () => {
    expect(slot("journal")).toBe("journal")
    signedIn("her")
    expect(slot("journal")).toBe("journal")
    signOut(); signedIn("second")
    expect(slot("journal")).toBe("journal@second")
    signOut(); signedIn("her")
    expect(slot("journal")).toBe("journal")
})
