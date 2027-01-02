import webpush from "web-push"

export type Sent = "sent" | "gone" | "failed"
export type Push = (subscription: unknown, vapid: any, payload: { title: string; url: string }, subject: string) => Promise<Sent>

/** web-push builds the encrypted request; fetch sends it. */
export const sendPush: Push = async (subscription, vapid, payload, subject) => {
    try {
        const { endpoint, method, headers, body } = webpush.generateRequestDetails(subscription as any, JSON.stringify(payload), {
            vapidDetails: { subject, ...vapid },
            TTL: 24 * 3600,
        })
        const res = await fetch(endpoint, { method, headers: headers as Record<string, string>, body: body as any })
        if (res.ok) return "sent"
        console.error("push failed", res.status)
        return res.status === 404 || res.status === 410 ? "gone" : "failed"
    } catch (e) {
        console.error("push failed", e)
        return "failed"
    }
}
