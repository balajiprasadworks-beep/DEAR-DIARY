import { describe, expect, it } from "vitest"
import { database } from "./db"
import { compare, toSql } from "./import.mjs"
import { testD1 } from "./testing"

const at = "2027-01-01T10:00:00.123456+00:00"
const dump = () => ({
    app: [{ id: 1, owner: "u1", setup_code: null, vapid: { publicKey: "p", privateKey: "k" }, telegram_chat: 5, telegram_code: null }],
    auth_users: [{ id: "u1", email: "Name@Example.com", encrypted_password: "$2a$10$invented", created_at: at }],
    device: [{ token_hash: "t", subscription: null, nudge_time: "21:00", previews: true, recaps: false, monthly_day: 1, last_nudge: null, last_recap: null, last_hug: null }],
    notes: [{ id: "n1", body: "it's\na 'test' 😭", created_at: at, alerted: false, letter: false }],
    link_codes: [],
    chat_member: [{ id: "m1", pair: "p1", user_id: "u1", token_hash: "h", subscription: null, name: null }],
    chat_token: [{ token_hash: "h", member: "m1" }],
    chat_code: [],
    chat_message: [{ id: "c1", pair: "p1", sender: "m1", body: "hello", letter: false, created_at: at }],
    chat_entry: [{ pair: "p1", sender: "m1", day: "2027-01-01", entry: { text: "x", who: [] } }],
})

async function loaded() {
    const d1 = testD1()
    for (const sql of toSql(dump()).split(";\n").filter((s) => s.trim())) await d1.prepare(sql).bind().all()
    const rows = {}
    for (const table of ["app", "users", "device", "notes", "link_codes", "chat_member", "chat_token", "chat_code", "chat_message", "chat_entry"])
        rows[table] = (await d1.prepare(`select * from ${table}`).bind().all()).results
    return { d1, rows }
}

describe("import", () => {
    it("refuses an export with a table missing or misnamed", () => {
        const { auth_users, ...without } = dump()
        expect(() => toSql(without)).toThrow("auth_users")
        expect(() => compare(without, {})).toThrow("auth_users")
        expect(() => toSql({ ...dump(), notess: [] })).toThrow("notess")
    })
    it("keeps quotes, emoji and newlines", async () => {
        const { d1 } = await loaded()
        expect((await database(d1).from("notes").select("body").single()).data.body).toBe("it's\na 'test' 😭")
    })
    it("moves accounts to users with lowercased emails and plain timestamps", async () => {
        const { rows } = await loaded()
        expect(rows.users).toEqual([{ id: "u1", email: "name@example.com", password_hash: "$2a$10$invented", created_at: "2027-01-01T10:00:00.123Z" }])
        expect(rows.app[0].setup_code).toBeNull()
    })
    it("finds no differences after a faithful load, and reports a changed message", async () => {
        const { rows } = await loaded()
        expect(compare(dump(), rows)).toEqual([])
        rows.chat_message[0].body = "changed"
        expect(compare(dump(), rows)).toEqual([expect.stringContaining("chat_message")])
    })
})
