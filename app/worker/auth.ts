// Accounts and sessions, in place of Supabase Auth.
import bcrypt from "bcryptjs"
import type { Database } from "./db"

export type Hasher = { hash(password: string): Promise<string>; verify(password: string, hash: string): Promise<boolean> }
export const bcryptHasher: Hasher = { hash: (p) => bcrypt.hash(p, 10), verify: (p, h) => bcrypt.compare(p, h) }

export const sha256 = async (s: string) =>
    [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map((x) => x.toString(16).padStart(2, "0")).join("")
export const randomHex = () => [...crypto.getRandomValues(new Uint8Array(32))].map((x) => x.toString(16).padStart(2, "0")).join("")

const clean = (email: unknown) => String(email ?? "").trim().toLowerCase()
// bcrypt reads only the first 72 bytes, so anything longer is refused, not quietly cut.
const tooLong = (p: string) => new TextEncoder().encode(p).length > 72
const WRONG = { error: "Invalid login credentials", status: 400 as const }
const SESSION_MS = 180 * 86400_000
const WINDOW_MS = 15 * 60_000

async function run<T>(q: PromiseLike<{ data: T; error: unknown }>) {
    const { data, error } = await q
    if (error) throw error
    return data
}

export async function createUser(db: Database, hasher: Hasher, email: unknown, password: string): Promise<{ id: string } | { error: string }> {
    const address = clean(email)
    if (!/^[^@\s]+@[^@\s]+$/.test(address)) return { error: "Unable to validate email address: invalid format" }
    if (tooLong(password)) return { error: "Password cannot be longer than 72 bytes" }
    const taken = { error: "A user with this email address has already been registered" }
    if (await run(db.from("users").select("id").eq("email", address).maybeSingle())) return taken
    const id = crypto.randomUUID()
    const { error } = await db.from("users").insert({ id, email: address, password_hash: await hasher.hash(password) })
    if (error) return taken
    return { id }
}

export async function signIn(db: Database, hasher: Hasher, email: unknown, password: unknown): Promise<{ token: string; userId: string } | { error: string; status: 400 | 429 }> {
    const address = clean(email)
    const secret = String(password ?? "")
    if (!address || !secret || tooLong(secret)) return WRONG
    const now = Date.now()
    const stale = new Date(now - WINDOW_MS).toISOString()
    // Counted before the password is checked, in one statement, so guesses sent together still count.
    const [attempt] = await db.raw(
        `insert into login_attempts (email, failed, window_start) values (?1, 1, ?2)
         on conflict (email) do update set
           failed = case when window_start < ?3 then 1 else failed + 1 end,
           window_start = case when window_start < ?3 then ?2 else window_start end
         returning failed`,
        address, new Date(now).toISOString(), stale,
    )
    if (attempt.failed > 10) return { error: "Too many tries. Wait 15 minutes, then try again.", status: 429 }
    const user: any = await run(db.from("users").select("*").eq("email", address).maybeSingle())
    if (!user || !(await hasher.verify(secret, user.password_hash))) return WRONG
    await run(db.from("login_attempts").delete().eq("email", address))
    const token = randomHex()
    await run(db.from("sessions").insert({ token_hash: await sha256(token), user_id: user.id, expires_at: new Date(now + SESSION_MS).toISOString() }))
    return { token, userId: user.id }
}

export async function userFrom(db: Database, token: string): Promise<string | null> {
    if (!token) return null
    const row: any = await run(db.from("sessions").select("user_id").eq("token_hash", await sha256(token)).gt("expires_at", new Date().toISOString()).maybeSingle())
    return row?.user_id ?? null
}

export async function signOut(db: Database, token: string): Promise<void> {
    await run(db.from("sessions").delete().eq("token_hash", await sha256(token)))
}

export async function changePassword(db: Database, hasher: Hasher, token: string, password: unknown): Promise<{ ok: true } | { error: string; status: 400 | 401 }> {
    const id = await userFrom(db, token)
    if (!id) return { error: "Sign in first.", status: 401 }
    const next = String(password ?? "")
    if (next.length < 10) return { error: "Use a password of at least 10 characters.", status: 400 }
    if (tooLong(next)) return { error: "Password cannot be longer than 72 bytes", status: 400 }
    const user: any = await run(db.from("users").select("*").eq("id", id).single())
    if (await hasher.verify(next, user.password_hash)) return { error: "New password should be different from the old password.", status: 400 }
    await run(db.from("users").update({ password_hash: await hasher.hash(next) }).eq("id", id))
    await run(db.from("sessions").delete().eq("user_id", id).neq("token_hash", await sha256(token)))
    return { ok: true }
}
