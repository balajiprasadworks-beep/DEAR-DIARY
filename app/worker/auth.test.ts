import bcrypt from "bcryptjs"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { bcryptHasher, changePassword, createUser, signIn, signOut, userFrom } from "./auth"
import { database } from "./db"
import { testD1 } from "./testing"

const PASSWORD = "invented-password-1"
const email = "name@example.com"
const h = bcryptHasher

async function account() {
    const db = database(testD1())
    const made = await createUser(db, h, email, PASSWORD)
    return { db, id: (made as { id: string }).id }
}
const token = async (db: ReturnType<typeof database>, password = PASSWORD) => ((await signIn(db, h, email, password)) as { token: string }).token

beforeEach(() => vi.useFakeTimers({ toFake: ["Date"] }))
afterEach(() => vi.useRealTimers())

describe("accounts", () => {
    it("verifies a $2a$10$ hash like the ones being imported", async () => {
        const hash = (await bcrypt.hash(PASSWORD, 10)).replace("$2b$", "$2a$")
        expect(await h.verify(PASSWORD, hash)).toBe(true)
    })
    it("ignores capitals and spaces in the email", async () => {
        const { db, id } = await account()
        expect(await signIn(db, h, " Name@Example.com ", PASSWORD)).toMatchObject({ userId: id })
    })
    it("refuses a second account for one email", async () => {
        const { db } = await account()
        expect(await createUser(db, h, "NAME@example.com", PASSWORD)).toEqual({ error: "A user with this email address has already been registered" })
    })
    it("refuses a password over 72 bytes", async () => {
        const { db } = await account()
        expect(await createUser(db, h, "other@example.com", "x".repeat(73))).toHaveProperty("error")
        expect(await signIn(db, h, email, "x".repeat(73))).toMatchObject({ status: 400 })
    })
    it("locks for 15 minutes after 10 wrong passwords", async () => {
        const { db } = await account()
        for (let i = 0; i < 10; i++) expect(await signIn(db, h, email, "wrong")).toMatchObject({ status: 400 })
        expect(await signIn(db, h, email, PASSWORD)).toMatchObject({ status: 429 })
        vi.advanceTimersByTime(15 * 60_000 + 1)
        expect(await signIn(db, h, email, PASSWORD)).toHaveProperty("token")
    })
    it("counts guesses made all at once", async () => {
        const { db } = await account()
        const all = await Promise.all(Array.from({ length: 15 }, () => signIn(db, h, email, "wrong")))
        expect(all.filter((r) => "status" in r && r.status === 429)).toHaveLength(5)
    })
    it("keeps a session for 180 days and no longer", async () => {
        const { db, id } = await account()
        const t = await token(db)
        vi.advanceTimersByTime(179 * 86400_000)
        expect(await userFrom(db, t)).toBe(id)
        vi.advanceTimersByTime(2 * 86400_000)
        expect(await userFrom(db, t)).toBeNull()
    })
    it("ends a session on sign out", async () => {
        const { db } = await account()
        const t = await token(db)
        await signOut(db, t)
        expect(await userFrom(db, t)).toBeNull()
    })
    it("changes the password, ending other sessions but not this one", async () => {
        const { db, id } = await account()
        const mine = await token(db), other = await token(db)
        expect(await changePassword(db, h, mine, PASSWORD)).toMatchObject({ error: expect.stringContaining("different") })
        expect(await changePassword(db, h, mine, "invented-password-2")).toEqual({ ok: true })
        expect(await userFrom(db, mine)).toBe(id)
        expect(await userFrom(db, other)).toBeNull()
        expect(await signIn(db, h, email, "invented-password-2")).toHaveProperty("token")
    })
    it("needs a session to change a password", async () => {
        const { db } = await account()
        expect(await changePassword(db, h, "nope", "invented-password-2")).toMatchObject({ status: 401 })
    })
})
