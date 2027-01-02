// Alerts to him. The bot token is a Worker secret; it never reaches either phone.
export async function telegram<T = any>(token: string | undefined, method: string, body: unknown = {}): Promise<T | null> {
    if (!token) return null
    try {
        const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
            method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
        })
        const data: any = await res.json()
        return data.ok ? data.result : null
    } catch {
        return null
    }
}
