import { describe, expect, it, vi } from "vitest"
import { handle, type Deps } from "./api"
import { bcryptHasher } from "./auth"
import { runReminders } from "./cron"
import { database } from "./db"
import { testD1 } from "./testing"

const PASSWORD = "invented-password-1"

function server() {
    const db = database(testD1())
    const push = vi.fn(async () => "sent" as const)
    const deps: Deps = { db, hasher: bcryptHasher, push, telegramToken: undefined }
    const call = async (body: Record<string, unknown>, token?: string) => {
        const res = await handle(new Request("https://api.test/", { method: "POST", body: JSON.stringify(body), headers: token ? { Authorization: `Bearer ${token}` } : {} }), deps)
        return { status: res.status, ...(await res.json() as any) }
    }
    return { db, push, call }
}

/** A claimed server with the owner signed in. */
async function owned() {
    const s = server()
    const setup = (await s.db.from("app").select("*").single()).data.setup_code
    await s.call({ action: "claim", code: setup, email: "owner@example.com", password: PASSWORD })
    const { token } = await s.call({ action: "signIn", email: "owner@example.com", password: PASSWORD })
    return { ...s, owner: token as string }
}

describe("api", () => {
    it("makes push keys once and returns the public one", async () => {
        const s = server()
        const first = await s.call({ action: "config" })
        expect(first.vapidPublicKey).toBeTruthy()
        expect((await s.call({ action: "config" })).vapidPublicKey).toBe(first.vapidPublicKey)
    })
    it("lets only the owner send a note", async () => {
        const s = await owned()
        expect((await s.call({ action: "send", body: "hi" })).status).toBe(401)
        expect((await s.call({ action: "send", body: "hi" }, s.owner)).status).toBe(200)
        expect((await s.call({ action: "sent" }, s.owner)).notes).toMatchObject([{ body: "hi" }])
    })
    it("registers with a code, linking a phone only when none is linked", async () => {
        const s = await owned()
        const register = async (email: string) => {
            const { code } = await s.call({ action: "linkCode" }, s.owner)
            return s.call({ action: "register", code, email, password: PASSWORD })
        }
        const first = await register("a@example.com")
        expect(first.token).toBeTruthy()
        expect((await register("b@example.com")).token).toBeUndefined()
        expect((await s.call({ action: "notes", token: first.token })).status).toBe(200)
    })
    it("signs out and changes passwords", async () => {
        const s = await owned()
        expect((await s.call({ action: "changePassword", password: "invented-password-2" }, s.owner)).status).toBe(200)
        await s.call({ action: "signOut" }, s.owner)
        expect((await s.call({ action: "sent" }, s.owner)).status).toBe(401)
    })
    it("has no public cron action", async () => {
        expect((await server().call({ action: "cron" })).status).toBe(404)
    })
    it("carries a chat between two phones on the real database", async () => {
        const s = await owned()
        const him = await s.call({ action: "chatStart" }, s.owner)
        const her = await s.call({ action: "chatJoin", code: him.code })
        await s.call({ action: "chatSend", token: her.token, body: "hello" })
        await s.call({ action: "chatShare", token: her.token, date: "2027-01-01", entry: { text: "a day", who: ["me"] } })
        expect((await s.call({ action: "chatList", token: him.token })).messages).toMatchObject([{ body: "hello", mine: false, letter: false }])
        expect((await s.call({ action: "chatDiary", token: him.token })).days).toMatchObject([{ date: "2027-01-01", text: "a day", who: ["me"] }])
    })
    it("sends one reminder when the timer fires twice", async () => {
        const s = server()
        await s.call({ action: "config" })
        await s.db.from("device").insert({ token_hash: "t", subscription: { endpoint: "https://push.test/a" }, recaps: false })
        const at = new Date("2027-01-05T15:35:00Z") // 21:05 in India
        expect(await runReminders(s.db, s.push, at)).toEqual(["nudge"])
        expect(await runReminders(s.db, s.push, at)).toEqual([])
        expect(s.push).toHaveBeenCalledTimes(1)
    })
    it("sends one reminder when two timer runs overlap", async () => {
        const s = server()
        await s.call({ action: "config" })
        await s.db.from("device").insert({ token_hash: "t", subscription: { endpoint: "https://push.test/a" }, recaps: false })
        const at = new Date("2027-01-05T15:35:00Z")
        await Promise.all([runReminders(s.db, s.push, at), runReminders(s.db, s.push, at)])
        expect(s.push).toHaveBeenCalledTimes(1)
    })
})
