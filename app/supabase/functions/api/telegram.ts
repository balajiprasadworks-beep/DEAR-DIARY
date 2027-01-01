// Alerts to him. The bot token is a project secret; it never reaches either phone.
const token = () => Deno.env.get("TELEGRAM_BOT_TOKEN")

export async function telegram<T = any>(method: string, body: unknown = {}): Promise<T | null> {
    if (!token()) return null
    try {
        const res = await fetch(`https://api.telegram.org/bot${token()}/${method}`, {
            method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
        })
        const data = await res.json()
        return data.ok ? data.result : null
    } catch {
        return null
    }
}
