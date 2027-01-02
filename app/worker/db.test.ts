import { describe, expect, it } from "vitest"
import { database } from "./db"
import { testD1 } from "./testing"

const db = () => database(testD1())

describe("d1 adapter", () => {
    it("inserts a note and reads it back with an id, booleans and a timestamp", async () => {
        const { data, error } = await db().from("notes").insert({ body: "hi", letter: false }).select().single()
        expect(error).toBeNull()
        expect(data.id).toMatch(/^[0-9a-f-]{36}$/)
        expect(data.letter).toBe(false)
        expect(data.created_at).toMatch(/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/)
    })
    it("round-trips JSON and booleans", async () => {
        const d = db()
        const subscription = { endpoint: "https://push.example.com/a", keys: { auth: "x" } }
        await d.from("device").insert({ token_hash: "t" })
        await d.from("device").update({ subscription, previews: true }).eq("token_hash", "t")
        const { data } = await d.from("device").select("*").eq("token_hash", "t").maybeSingle()
        expect(data.subscription).toEqual(subscription)
        expect(data.previews).toBe(true)
    })
    it("returns deleted rows once", async () => {
        const d = db()
        await d.from("link_codes").insert({ code_hash: "a", expires_at: "2999-01-01T00:00:00.000Z" })
        const take = () => d.from("link_codes").delete().eq("code_hash", "a").gt("expires_at", "2000-01-01").select()
        expect((await take()).data).toHaveLength(1)
        expect((await take()).data).toEqual([])
    })
    it("updates only while a column is still null", async () => {
        const d = db()
        await d.from("app").update({ vapid: { publicKey: "one" } }).eq("id", 1).is("vapid", null)
        await d.from("app").update({ vapid: { publicKey: "two" } }).eq("id", 1).is("vapid", null)
        expect((await d.from("app").select("*").single()).data.vapid.publicKey).toBe("one")
    })
    it("gives null for no row, filters with neq, orders and limits", async () => {
        const d = db()
        expect(await d.from("device").select("*").maybeSingle()).toEqual({ data: null, error: null })
        for (const [body, created_at] of [["old", "2000"], ["new", "2001"]]) await d.from("notes").insert({ body, created_at })
        expect((await d.from("notes").select("body").order("created_at", { ascending: false }).limit(1)).data).toEqual([{ body: "new" }])
        await d.from("notes").delete().neq("body", "new")
        expect((await d.from("notes").select("body")).data).toEqual([{ body: "new" }])
    })
    it("reports a broken constraint as an error", async () => {
        expect((await db().from("notes").insert({ body: "x".repeat(2001) })).error).toBeTruthy()
    })
    it("refuses a column name that is not a plain word", async () => {
        expect((await db().from("notes").select("*").eq("body = body or 1", "x")).error).toBeTruthy()
    })
})
