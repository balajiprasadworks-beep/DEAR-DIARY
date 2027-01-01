export const SUPABASE_URL = "https://cfzpeywwtfoguojmihet.supabase.co"
// Publishable key: safe to ship. The tables cannot be read with it.
export const SUPABASE_KEY = "sb_publishable_2QNJkaY7SW1SeWOys7facg_wVmBZOyb"

export class ApiError extends Error {
    constructor(message: string, public status: number) { super(message) }
}

export async function api<T = any>(body: Record<string, unknown>, accessToken?: string): Promise<T> {
    let res: Response
    try {
        res = await fetch(`${SUPABASE_URL}/functions/v1/api`, {
            method: "POST",
            headers: { "Content-Type": "application/json", apikey: SUPABASE_KEY, ...(accessToken && { Authorization: `Bearer ${accessToken}` }) },
            body: JSON.stringify(body),
        })
    } catch {
        throw new ApiError("No internet. Try again when you are online.", 0)
    }
    const data = await res.json().catch(() => ({}))
    if (!res.ok) throw new ApiError(data.error ?? "Something went wrong. Try again.", res.status)
    return data
}
