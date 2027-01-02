import { beforeEach, describe, expect, it, vi } from "vitest"
import { ApiError } from "./api"
import { endOnUnauthorized, ownerSession, saveSession } from "./session"

const store = new Map<string, string>()
vi.stubGlobal("localStorage", {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => store.set(k, v),
    removeItem: (k: string) => store.delete(k),
})
beforeEach(() => { store.clear(); saveSession("t") })

describe("owner session", () => {
    it("ends when the server no longer accepts it", () => {
        expect(endOnUnauthorized(new ApiError("Sign in first.", 401))).toBe(true)
        expect(ownerSession()).toBe("")
    })
    it("stays when the phone is offline", () => {
        expect(endOnUnauthorized(new ApiError("No internet.", 0))).toBe(false)
        expect(ownerSession()).toBe("t")
    })
})
