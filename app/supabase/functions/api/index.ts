import { createClient } from "npm:@supabase/supabase-js@2"
import webpush from "npm:web-push@3.6.7"
import { due, indiaNow } from "./schedule.ts"
import { telegram } from "./telegram.ts"
import { chat } from "./chat.ts"

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false, autoRefreshToken: false },
})
const cors = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "authorization, content-type, x-client-info, apikey",
}
const reply = (body: unknown, status = 200) => Response.json(body, { status, headers: cors })
const fail = (message: string, status = 400) => reply({ error: message }, status)

const hex = (b: ArrayBuffer | Uint8Array) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("")
const hash = async (s: string) => hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))
const CODE_LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
const linkCode = () => [...crypto.getRandomValues(new Uint8Array(8))].map((b) => CODE_LETTERS[b % 32]).join("")

async function check<T>(q: PromiseLike<{ data: T; error: unknown }>): Promise<T> {
    const { data, error } = await q
    if (error) throw error
    return data
}

async function app() {
    const row: any = await check(db.from("app").select("*").single())
    if (row.vapid) return row
    // First run: make the push keys here so the private key never leaves the project.
    await check(db.from("app").update({ vapid: webpush.generateVAPIDKeys() }).eq("id", 1).is("vapid", null))
    return await check(db.from("app").select("*").single()) as any
}

/** Returns false if the phone could not be reached. */
async function push(device: any, vapid: any, title: string, url: string) {
    if (!device?.subscription) return false
    try {
        await webpush.sendNotification(device.subscription, JSON.stringify({ title, url }), {
            vapidDetails: { subject: "https://supabase.com", ...vapid },
            TTL: 24 * 3600,
        })
        return true
    } catch (e: any) {
        if (e.statusCode === 404 || e.statusCode === 410) {
            await db.from("device").update({ subscription: null }).eq("token_hash", device.token_hash)
        }
        console.error("push failed", e.statusCode)
        return false
    }
}

Deno.serve(async (req) => {
    if (req.method === "OPTIONS") return new Response("ok", { headers: cors })
    if (req.method !== "POST") return fail("Not found", 404)
    try {
        const body = await req.json()
        const settings: any = await app()

        switch (body.action) {
            case "config":
                return reply({ vapidPublicKey: settings.vapid.publicKey, claimed: !!settings.owner, profiles: true })

            case "claim": {
                if (settings.owner || !settings.setup_code || body.code !== settings.setup_code) return fail("That setup code is not valid.", 403)
                if (typeof body.password !== "string" || body.password.length < 10) return fail("Use a password of at least 10 characters.")
                const { data, error } = await db.auth.admin.createUser({ email: body.email, password: body.password, email_confirm: true })
                if (error) return fail(error.message)
                await check(db.from("app").update({ owner: data.user.id, setup_code: null }).eq("id", 1))
                return reply({ ok: true })
            }

            case "link": {
                const code = String(body.code ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "")
                const used: any = await check(db.from("link_codes").delete().eq("code_hash", await hash(code)).gt("expires_at", new Date().toISOString()).select())
                if (!used?.length) return fail("That code is wrong or has expired. Ask for a new one.", 403)
                const token = hex(crypto.getRandomValues(new Uint8Array(32)))
                await check(db.from("device").delete().neq("token_hash", "")) // one phone only
                await check(db.from("device").insert({ token_hash: await hash(token) }))
                return reply({ token })
            }

            // A new profile needs a code from him, so strangers cannot sign up.
            case "register": {
                const code_hash = await hash(String(body.code ?? "").toUpperCase().replace(/[^A-Z0-9]/g, ""))
                const found: any = await check(db.from("link_codes").select("code_hash").eq("code_hash", code_hash).gt("expires_at", new Date().toISOString()))
                if (!found?.length) return fail("That code is wrong or has expired. Ask for a new one.", 403)
                if (typeof body.password !== "string" || body.password.length < 10) return fail("Use a password of at least 10 characters.")
                // Supabase Auth keeps only a scrambled (hashed) password.
                const { error } = await db.auth.admin.createUser({ email: body.email, password: body.password, email_confirm: true })
                if (error) return fail(error.message)
                await check(db.from("link_codes").delete().eq("code_hash", code_hash))
                // If no phone is linked yet, the same code links this one. A linked phone is never replaced here.
                const linked: any = await check(db.from("device").select("token_hash").limit(1))
                if (linked.length) return reply({})
                const token = hex(crypto.getRandomValues(new Uint8Array(32)))
                await check(db.from("device").insert({ token_hash: await hash(token) }))
                return reply({ token })
            }

            case "telegram":
            case "telegramCheck":
            case "linkCode":
            case "send":
            case "sent": {
                const jwt = req.headers.get("authorization")?.replace(/^Bearer /, "") ?? ""
                const { data } = await db.auth.getUser(jwt)
                if (!data.user || data.user.id !== settings.owner) return fail("Sign in first.", 401)

                if (body.action === "telegram") {
                    const bot = await telegram("getMe")
                    if (!bot) return reply({ ready: false })
                    const code = linkCode()
                    await check(db.from("app").update({ telegram_code: code }).eq("id", 1))
                    return reply({ ready: true, connected: !!settings.telegram_chat, url: `https://t.me/${bot.username}?start=${code}` })
                }
                if (body.action === "telegramCheck") {
                    // Only the chat that pressed Start with this page's code becomes the alert chat.
                    const updates: any[] = await telegram("getUpdates") ?? []
                    const hit = updates.find((u) => settings.telegram_code && u.message?.chat?.type === "private" && u.message.text === `/start ${settings.telegram_code}`)
                    if (!hit) return reply({ connected: false })
                    await check(db.from("app").update({ telegram_chat: hit.message.chat.id, telegram_code: null }).eq("id", 1))
                    await telegram("sendMessage", { chat_id: hit.message.chat.id, text: "Dear Diary alerts are connected." })
                    return reply({ connected: true })
                }
                if (body.action === "linkCode") {
                    const code = linkCode()
                    await check(db.from("link_codes").delete().neq("code_hash", ""))
                    await check(db.from("link_codes").insert({ code_hash: await hash(code), expires_at: new Date(Date.now() + 15 * 60_000).toISOString() }))
                    return reply({ code })
                }
                if (body.action === "send") {
                    const text = String(body.body ?? "").trim()
                    if (!text || text.length > 2000) return fail("Write a note of up to 2000 characters.")
                    const note: any = await check(db.from("notes").insert({ body: text, letter: body.letter === true }).select().single())
                    // A tired-night letter waits unannounced.
                    if (note.letter) return reply({ alerted: false })
                    const device: any = await check(db.from("device").select("*").maybeSingle())
                    const alerted = await push(device, settings.vapid, device?.previews ? text.slice(0, 180) : "I left you a little note, love", "/?tab=Memories")
                    await check(db.from("notes").update({ alerted }).eq("id", note.id))
                    return reply({ alerted })
                }
                return reply({ notes: await check(db.from("notes").select("*").order("created_at", { ascending: false }).limit(20)) })
            }

            case "chatStart":
            case "chatJoin":
            case "chatCode":
            case "chatAlerts":
            case "chatList":
            case "chatShare":
            case "chatDiary":
            case "chatRestore":
            case "chatSend": {
                const out = await chat(body, {
                    db, check, hash, newCode: linkCode,
                    newToken: () => hex(crypto.getRandomValues(new Uint8Array(32))),
                    userId: async () => {
                        const jwt = req.headers.get("authorization")?.replace(/^Bearer /, "") ?? ""
                        return (await db.auth.getUser(jwt)).data.user?.id ?? null
                    },
                    send: async (subscription) => {
                        try {
                            await webpush.sendNotification(subscription as any, JSON.stringify({ title: "A little message is waiting for you", url: "/?tab=Us" }), {
                                vapidDetails: { subject: "https://supabase.com", ...settings.vapid },
                                TTL: 24 * 3600,
                            })
                            return "sent"
                        } catch (e: any) {
                            console.error("push failed", e.statusCode)
                            return e.statusCode === 404 || e.statusCode === 410 ? "gone" : "failed"
                        }
                    },
                })
                return reply(out.body, out.status)
            }

            case "alert":
            case "notes":
            case "settings": {
                const token_hash = await hash(String(body.token ?? ""))
                const device = await check(db.from("device").select("*").eq("token_hash", token_hash).maybeSingle())
                if (!device) return fail("This phone is no longer linked.", 401)

                if (body.action === "alert") {
                    const danger = body.kind === "danger"
                    // A hug at most every 5 minutes. A call-me alert is never held back.
                    if (!danger && device.last_hug && Date.now() - Date.parse(device.last_hug) < 5 * 60_000) return reply({ sent: true })
                    if (!settings.telegram_chat) return reply({ sent: false })
                    const sent = !!await telegram("sendMessage", {
                        chat_id: settings.telegram_chat,
                        text: danger ? "🚨 Please call her now. She asked Dear Diary to tell you." : "🤗 She could use a hug.",
                    })
                    if (sent && !danger) await check(db.from("device").update({ last_hug: new Date().toISOString() }).eq("token_hash", token_hash))
                    return reply({ sent })
                }
                if (body.action === "notes") {
                    return reply({ notes: await check(db.from("notes").select("id, body, created_at, letter").order("created_at", { ascending: false }).limit(200)) })
                }
                const s = body.settings ?? {}
                await check(db.from("device").update({
                    subscription: s.subscription?.endpoint?.startsWith("https://") ? s.subscription : null,
                    nudge_time: /^([01]\d|2[0-3]):[0-5]\d$/.test(s.nudgeTime) ? s.nudgeTime : null,
                    previews: s.previews === true,
                    recaps: s.recaps === true,
                    monthly_day: Number.isInteger(s.monthlyDay) && s.monthlyDay >= 1 && s.monthlyDay <= 31 ? s.monthlyDay : null,
                }).eq("token_hash", token_hash))
                return reply({ ok: true })
            }

            case "cron": {
                if (req.headers.get("x-cron-secret") !== settings.cron_secret) return fail("Not allowed", 403)
                const device: any = await check(db.from("device").select("*").maybeSingle())
                if (!device?.subscription) return reply({ sent: [] })
                const now = indiaNow()
                const sent = due(device, now)
                for (const kind of sent) {
                    // Mark first: a repeated run must not send twice.
                    await check(db.from("device").update({ [`last_${kind}`]: now.date }).eq("token_hash", device.token_hash))
                    await push(device, settings.vapid, kind === "nudge" ? "Tell me one good thing, love?" : "A happy memory wants you", kind === "nudge" ? "/" : "/?tab=Memories")
                }
                return reply({ sent })
            }

            default:
                return fail("Not found", 404)
        }
    } catch (e) {
        console.error(e)
        return fail("Something went wrong. Try again.", 500)
    }
})
