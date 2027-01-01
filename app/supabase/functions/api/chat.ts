// "Us": two phones joined by a one-time code. A phone proves itself with its own random token.
type Tools = {
    db: any
    check: <T>(q: PromiseLike<{ data: T; error: unknown }>) => Promise<T>
    hash: (s: string) => Promise<string>
    newToken: () => string
    newCode: () => string
    userId: () => Promise<string | null>
    send: (subscription: unknown) => Promise<"sent" | "gone" | "failed">
}
type Reply = { body: unknown; status?: number }
const cleanName = (n: unknown) => String(n ?? "").trim().slice(0, 30) || null
const words = (v: unknown, n: number) => (typeof v === "string" ? v.slice(0, n) : undefined)
const list = (v: unknown) => (Array.isArray(v) ? v.slice(0, 30).map((s) => String(s).slice(0, 30)) : [])
/** Only what the other person is meant to read; anything else a phone sends is dropped. */
const day = (e: any) => ({ mood: words(e.mood, 10), feeling: words(e.feeling, 30), who: list(e.who), what: list(e.what), text: words(e.text, 4000) ?? "", why: words(e.why, 1000) })
const no = (error: string, status = 400): Reply => ({ body: { error }, status })

export async function chat(body: any, t: Tools): Promise<Reply> {
    const { db, check } = t
    const byToken = async (token: unknown): Promise<any> =>
        token ? await check(db.from("chat_member").select("*").eq("token_hash", await t.hash(String(token))).maybeSingle()) : null
    const codeFor = async (member: any) => {
        const code = t.newCode()
        await check(db.from("chat_code").delete().eq("pair", member.pair))
        await check(db.from("chat_code").insert({ code_hash: await t.hash(code), pair: member.pair, maker: member.id, expires_at: new Date(Date.now() + 15 * 60_000).toISOString() }))
        return code
    }

    // Starting needs a signed-in profile, so a stranger cannot open chats on this server.
    if (body.action === "chatStart") {
        const user_id = await t.userId()
        if (!user_id) return no("That password does not match this diary.", 401)
        const token = t.newToken()
        const token_hash = await t.hash(token)
        let member: any = await check(db.from("chat_member").select("*").eq("user_id", user_id).maybeSingle())
        if (member) {
            await check(db.from("chat_member").update({ token_hash, subscription: null }).eq("id", member.id))
            // A fresh phone shares again only what is still switched on there.
            await check(db.from("chat_entry").delete().eq("sender", member.id))
        } else member = await check(db.from("chat_member").insert({ pair: crypto.randomUUID(), user_id, token_hash, name: cleanName(body.name) }).select().single())
        return { body: { token, code: await codeFor(member) } }
    }

    if (body.action === "chatJoin") {
        const typed = String(body.code ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "")
        const used: any = await check(db.from("chat_code").delete().eq("code_hash", await t.hash(typed)).gt("expires_at", new Date().toISOString()).select())
        if (!used?.length) return no("That code is wrong or has expired. Ask for a new one.", 403)
        const { pair, maker } = used[0]
        const token = t.newToken()
        const token_hash = await t.hash(token)
        // A chat holds two. Joining again (new phone, reinstall) takes over the second place and keeps the words.
        const members: any[] = await check(db.from("chat_member").select("*").eq("pair", pair))
        const other = members.find((m) => m.id !== maker)
        if (other) {
            await check(db.from("chat_member").update({ token_hash, subscription: null }).eq("id", other.id))
            await check(db.from("chat_entry").delete().eq("sender", other.id))
        } else await check(db.from("chat_member").insert({ pair, token_hash, name: cleanName(body.name) }))
        return { body: { token } }
    }

    const me = await byToken(body.token)
    if (!me) return no("This chat is no longer connected on this phone.", 401)
    const partner = async (): Promise<any> => (await check(db.from("chat_member").select("*").eq("pair", me.pair)) as any[]).find((m) => m.id !== me.id)

    switch (body.action) {
        case "chatCode":
            return { body: { code: await codeFor(me) } }
        case "chatAlerts": {
            const s = body.subscription
            await check(db.from("chat_member").update({ subscription: s?.endpoint?.startsWith("https://") ? s : null }).eq("id", me.id))
            return { body: { ok: true } }
        }
        case "chatShare": {
            if (!/^\d{4}-\d{2}-\d{2}$/.test(body.date)) return no("That day is not valid.")
            await check(db.from("chat_entry").delete().eq("sender", me.id).eq("day", body.date))
            if (body.entry) await check(db.from("chat_entry").insert({ pair: me.pair, sender: me.id, day: body.date, entry: day(body.entry) }))
            return { body: { ok: true } }
        }
        case "chatDiary": {
            const other = await partner()
            const rows: any[] = other ? await check(db.from("chat_entry").select("*").eq("sender", other.id).order("day", { ascending: false }).limit(400)) : []
            return { body: { days: rows.map((r) => ({ ...r.entry, date: r.day })) } }
        }
        case "chatList": {
            const name = cleanName(body.name)
            if (name && name !== me.name) await check(db.from("chat_member").update({ name }).eq("id", me.id))
            const other = await partner()
            const rows: any[] = await check(db.from("chat_message").select("*").eq("pair", me.pair).order("created_at", { ascending: false }).limit(200))
            const out = (m: any) => ({ id: m.id, body: m.body, created_at: m.created_at, mine: m.sender === me.id, letter: m.letter })
            return {
                body: {
                    joined: !!other,
                    partner: other?.name ?? null,
                    // A letter for a tired night stays out of the other person's chat until the lamp is lit.
                    messages: rows.filter((m) => !m.letter || m.sender === me.id).reverse().map(out),
                    letters: rows.filter((m) => m.letter && m.sender !== me.id).map(out),
                },
            }
        }
        case "chatSend": {
            const text = String(body.body ?? "").trim()
            if (!text || text.length > 2000) return no("Write up to 2000 characters.")
            const other = await partner()
            if (!other) return no("Nobody has joined with your code yet.", 409)
            const letter = body.letter === true
            await check(db.from("chat_message").insert({ pair: me.pair, sender: me.id, body: text, letter }))
            if (letter || !other.subscription) return { body: { alerted: false } }
            const result = await t.send(other.subscription)
            if (result === "gone") await check(db.from("chat_member").update({ subscription: null }).eq("id", other.id))
            return { body: { alerted: result === "sent" } }
        }
        default:
            return no("Not found", 404)
    }
}
