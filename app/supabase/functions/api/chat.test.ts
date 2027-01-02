import { describe, expect, it } from "vitest"
import { chat } from "./chat"

/** Just enough of the database client for chat.ts. */
function fakeDb() {
    const tables: Record<string, any[]> = { chat_member: [], chat_code: [], chat_message: [], chat_entry: [], chat_token: [] }
    let n = 0
    const from = (name: string) => {
        const where: ((r: any) => boolean)[] = []
        let op = "select", value: any, one = false, newest = false
        const q: any = {
            select: () => q, limit: () => q,
            order: () => { newest = true; return q },
            insert: (v: any) => { op = "insert"; value = v; return q },
            update: (v: any) => { op = "update"; value = v; return q },
            delete: () => { op = "delete"; return q },
            eq: (k: string, v: any) => { where.push((r) => r[k] === v); return q },
            gt: (k: string, v: any) => { where.push((r) => r[k] > v); return q },
            single: () => { one = true; return q },
            maybeSingle: () => { one = true; return q },
            then: (done: any) => {
                const rows = tables[name]
                let hit = rows.filter((r) => where.every((w) => w(r)))
                if (op === "insert") { const row = { id: `id${++n}`, created_at: new Date(Date.now() + n).toISOString(), ...value }; rows.push(row); hit = [row] }
                if (op === "update") hit.forEach((r) => Object.assign(r, value))
                if (op === "delete") tables[name] = rows.filter((r) => !hit.includes(r))
                if (newest) hit = [...hit].reverse()
                return Promise.resolve({ data: one ? hit[0] ?? null : hit, error: null }).then(done)
            },
        }
        return q
    }
    return { from }
}

function server() {
    const db = fakeDb()
    let n = 0
    const alerts: unknown[] = []
    return {
        alerts,
        call: async (body: any, user: string | null = null) => {
            const out = await chat(body, {
                db,
                check: async (q: any) => (await q).data,
                hash: async (s) => `#${s}`,
                newToken: () => `token${++n}`,
                newCode: () => `CODE${++n}`,
                userId: async () => user,
                send: async (s) => { alerts.push(s); return "sent" },
            })
            return { status: out.status ?? 200, ...(out.body as any) }
        },
    }
}

async function joined() {
    const s = server()
    const him = await s.call({ action: "chatStart" }, "him")
    const her = await s.call({ action: "chatJoin", code: him.code })
    return { ...s, him: him.token as string, her: her.token as string }
}

describe("chat", () => {
    it("only a signed-in profile can start one", async () => {
        expect((await server().call({ action: "chatStart" })).status).toBe(401)
    })
    it("two phones joined by a code read each other, and a code works once", async () => {
        const s = server()
        const him = await s.call({ action: "chatStart" }, "him")
        const her = await s.call({ action: "chatJoin", code: him.code.toLowerCase() })
        expect((await s.call({ action: "chatJoin", code: him.code })).status).toBe(403)
        await s.call({ action: "chatSend", token: him.token, body: "hello" })
        await s.call({ action: "chatSend", token: her.token, body: "hi" })
        const seen = await s.call({ action: "chatList", token: her.token })
        expect(seen.joined).toBe(true)
        expect(seen.messages.map((m: any) => [m.body, m.mine])).toEqual([["hello", false], ["hi", true]])
    })
    it("says so when nobody has joined, and refuses a stranger", async () => {
        const s = server()
        const him = await s.call({ action: "chatStart" }, "him")
        expect((await s.call({ action: "chatSend", token: him.token, body: "x" })).status).toBe(409)
        expect((await s.call({ action: "chatList", token: "nope" })).status).toBe(401)
    })
    it("alerts the other phone, but stays quiet for a letter and hides it from their chat", async () => {
        const s = await joined()
        await s.call({ action: "chatAlerts", token: s.her, subscription: { endpoint: "https://push/her" } })
        expect((await s.call({ action: "chatSend", token: s.him, body: "now" })).alerted).toBe(true)
        expect((await s.call({ action: "chatSend", token: s.him, body: "later", letter: true })).alerted).toBe(false)
        expect(s.alerts).toEqual([{ endpoint: "https://push/her" }])
        const hers = await s.call({ action: "chatList", token: s.her })
        expect(hers.messages.map((m: any) => m.body)).toEqual(["now"])
        expect(hers.letters.map((m: any) => m.body)).toEqual(["later"])
    })
    it("a reinstalled phone rejoins with a new code and keeps its words", async () => {
        const s = await joined()
        await s.call({ action: "chatSend", token: s.her, body: "old" })
        const { code } = await s.call({ action: "chatCode", token: s.him })
        const again = await s.call({ action: "chatJoin", code })
        expect((await s.call({ action: "chatList", token: again.token })).messages[0].mine).toBe(true)
        expect((await s.call({ action: "chatList", token: s.her })).status).toBe(401)
    })
    it("shows the other one only the days that were shared, and takes them back", async () => {
        const s = await joined()
        const entry = { mood: "sunny", who: ["Amma"], what: [], text: "good day", voice: true }
        await s.call({ action: "chatShare", token: s.her, date: "2027-01-01", entry })
        const seen = await s.call({ action: "chatDiary", token: s.him })
        expect(seen.days).toEqual([{ date: "2027-01-01", mood: "sunny", who: ["Amma"], what: [], text: "good day" }])
        expect((await s.call({ action: "chatDiary", token: s.her })).days).toEqual([])
        await s.call({ action: "chatShare", token: s.her, date: "2027-01-01", entry: null })
        expect((await s.call({ action: "chatDiary", token: s.him })).days).toEqual([])
    })
    it("passes on the name each one goes by, and forgets shared days when a phone is replaced", async () => {
        const s = await joined()
        await s.call({ action: "chatList", token: s.her, name: "her-name" })
        expect((await s.call({ action: "chatList", token: s.him })).partner).toBe("her-name")
        await s.call({ action: "chatShare", token: s.her, date: "2027-01-01", entry: { mood: "sunny", text: "x" } })
        const { code } = await s.call({ action: "chatCode", token: s.him })
        await s.call({ action: "chatJoin", code })
        expect((await s.call({ action: "chatDiary", token: s.him })).days).toEqual([])
    })
    it("signing in on another browser brings the chat back, and the first one stays linked", async () => {
        const s = server()
        const him = await s.call({ action: "chatStart" }, "him")
        const her = await s.call({ action: "chatJoin", code: him.code }, "her")
        await s.call({ action: "chatSend", token: her.token, body: "hi" })
        for (const [user, first] of [["him", him.token], ["her", her.token]]) {
            const again = await s.call({ action: "chatRestore" }, user)
            expect(again.token).toBeTruthy()
            expect((await s.call({ action: "chatList", token: again.token })).messages).toHaveLength(1)
            expect((await s.call({ action: "chatList", token: first })).status).toBe(200)
        }
    })
    it("making a code again from another browser does not unlink the first", async () => {
        const s = server()
        const first = await s.call({ action: "chatStart" }, "him")
        await s.call({ action: "chatStart" }, "him")
        expect((await s.call({ action: "chatList", token: first.token })).status).toBe(200)
    })
    it("a phone joined without an account is kept once it proves one", async () => {
        const s = await joined()
        expect((await s.call({ action: "chatList", token: s.her })).kept).toBe(false)
        expect((await s.call({ action: "chatRestore", token: s.her }, "her")).token).toBe(s.her)
        expect((await s.call({ action: "chatList", token: s.her })).kept).toBe(true)
        const again = await s.call({ action: "chatRestore" }, "her")
        expect((await s.call({ action: "chatList", token: again.token })).joined).toBe(true)
    })
    it("keeping a link drops the account's own unused code-maker", async () => {
        const s = await joined()
        const solo = await s.call({ action: "chatStart" }, "her")
        await s.call({ action: "chatRestore", token: s.her }, "her")
        expect((await s.call({ action: "chatList", token: solo.token })).status).toBe(401)
        const again = await s.call({ action: "chatRestore" }, "her")
        expect((await s.call({ action: "chatList", token: again.token })).joined).toBe(true)
    })
    it("restores nothing for a stranger or an account without a chat", async () => {
        const s = await joined()
        expect((await s.call({ action: "chatRestore" })).status).toBe(401)
        expect((await s.call({ action: "chatRestore" }, "someone")).token).toBe(null)
    })
    it("someone else joining in her place shuts the old links out", async () => {
        const s = await joined()
        await s.call({ action: "chatRestore", token: s.her }, "her")
        const second = await s.call({ action: "chatRestore" }, "her")
        const { code } = await s.call({ action: "chatCode", token: s.him })
        await s.call({ action: "chatJoin", code }, "her-new")
        expect((await s.call({ action: "chatList", token: s.her })).status).toBe(401)
        expect((await s.call({ action: "chatList", token: second.token })).status).toBe(401)
        expect((await s.call({ action: "chatRestore" }, "her")).token).toBe(null)
    })
    it("joining with an account that only made an unused code moves it over", async () => {
        const s = server()
        await s.call({ action: "chatStart" }, "her")
        const him = await s.call({ action: "chatStart" }, "him")
        const her = await s.call({ action: "chatJoin", code: him.code }, "her")
        const again = await s.call({ action: "chatRestore" }, "her")
        expect((await s.call({ action: "chatList", token: again.token })).joined).toBe(true)
        expect((await s.call({ action: "chatList", token: her.token })).joined).toBe(true)
    })
    it("refuses your own code", async () => {
        const s = server()
        const him = await s.call({ action: "chatStart" }, "him")
        expect((await s.call({ action: "chatJoin", code: him.code }, "him")).status).toBe(409)
    })
})
