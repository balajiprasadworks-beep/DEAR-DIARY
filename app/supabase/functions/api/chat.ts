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
    const byToken = async (token: unknown): Promise<any> => {
        if (!token) return null
        const row: any = await check(db.from("chat_token").select("*").eq("token_hash", await t.hash(String(token))).maybeSingle())
        return row ? await check(db.from("chat_member").select("*").eq("id", row.member).maybeSingle()) : null
    }
    const byUser = async (user_id: string | null): Promise<any> =>
        user_id ? await check(db.from("chat_member").select("*").eq("user_id", user_id).maybeSingle()) : null
    /** Each browser gets its own token; earlier ones keep working. */
    const issue = async (member: any) => {
        const token = t.newToken()
        await check(db.from("chat_token").insert({ token_hash: await t.hash(token), member: member.id }))
        return token
    }
    const add = async (row: Record<string, unknown>) => {
        const token = t.newToken()
        const token_hash = await t.hash(token)
        const member: any = await check(db.from("chat_member").insert({ ...row, token_hash, name: cleanName(body.name) }).select().single())
        await check(db.from("chat_token").insert({ token_hash, member: member.id }))
        return { member, token }
    }
    const membersOf = async (pair: string): Promise<any[]> => await check(db.from("chat_member").select("*").eq("pair", pair))
    /** A code-maker nobody joined has nothing to keep. */
    const dropIfAlone = async (member: any) => {
        if ((await membersOf(member.pair)).length > 1) return false
        await check(db.from("chat_token").delete().eq("member", member.id))
        await check(db.from("chat_code").delete().eq("pair", member.pair))
        await check(db.from("chat_member").delete().eq("id", member.id))
        return true
    }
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
        let member = await byUser(user_id)
        let token: string
        if (member) token = await issue(member)
        else ({ member, token } = await add({ pair: crypto.randomUUID(), user_id }))
        return { body: { token, code: await codeFor(member) } }
    }

    if (body.action === "chatJoin") {
        const typed = String(body.code ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "")
        const used: any = await check(db.from("chat_code").delete().eq("code_hash", await t.hash(typed)).gt("expires_at", new Date().toISOString()).select())
        if (!used?.length) return no("That code is wrong or has expired. Ask for a new one.", 403)
        const { pair, maker } = used[0]
        const user_id = await t.userId()
        const mine = await byUser(user_id)
        if (mine?.id === maker) return no("That is your own code. Enter it on their phone.", 409)
        if (mine && mine.pair !== pair && !(await dropIfAlone(mine))) return no("This diary is already linked to someone.", 409)
        // A chat holds two. Joining again (new phone, reinstall) takes over the second place and keeps the words.
        const other = (await membersOf(pair)).find((m) => m.id !== maker)
        if (!other) return { body: { token: (await add({ pair, user_id })).token } }
        if (user_id && other.user_id === user_id) return { body: { token: await issue(other) } }
        // Somebody new in that place: the old links stop working.
        await check(db.from("chat_token").delete().eq("member", other.id))
        await check(db.from("chat_entry").delete().eq("sender", other.id))
        await check(db.from("chat_member").update({ user_id, subscription: null }).eq("id", other.id))
        return { body: { token: await issue(other) } }
    }

    // Signing in brings the chat with it, so no new code is needed.
    if (body.action === "chatRestore") {
        const user_id = await t.userId()
        if (!user_id) return no("That password does not match this diary.", 401)
        const held = await byToken(body.token)
        const mine = await byUser(user_id)
        if (held?.user_id === user_id) return { body: { token: body.token } }
        if (held && !held.user_id && (!mine || await dropIfAlone(mine))) {
            await check(db.from("chat_member").update({ user_id }).eq("id", held.id))
            return { body: { token: body.token } }
        }
        return { body: { token: mine ? await issue(mine) : null } }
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
                    kept: !!me.user_id,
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
