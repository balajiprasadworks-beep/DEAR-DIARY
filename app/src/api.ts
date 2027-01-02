// The Cloudflare Worker. Nothing secret is needed to call it.
export const API_URL: string = import.meta.env.VITE_API_URL ?? ""

export class ApiError extends Error {
    constructor(message: string, public status: number) { super(message) }
}

export async function api<T = any>(body: Record<string, unknown>, accessToken?: string): Promise<T> {
    let res: Response
    try {
        res = await fetch(API_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json", ...(accessToken && { Authorization: `Bearer ${accessToken}` }) },
            body: JSON.stringify(body),
        })
    } catch {
        throw new ApiError("No internet. Try again when you are online.", 0)
    }
    const data = await res.json().catch(() => ({}))
    if (!res.ok) throw new ApiError(data.error ?? "Something went wrong. Try again.", res.status)
    return data
}
