import { handle, type Deps } from "./api"
import { runReminders } from "./cron"
import { database } from "./db"
import type { Passwords } from "./passwords"
import { sendPush } from "./push"

export { Passwords } from "./passwords"

type Env = { DB: D1Database; PASSWORDS: DurableObjectNamespace<Passwords>; APP_URL: string; TELEGRAM_BOT_TOKEN?: string }

const deps = (env: Env): Deps => ({
    db: database(env.DB),
    hasher: {
        hash: (p) => env.PASSWORDS.get(env.PASSWORDS.idFromName("bcrypt")).hash(p),
        verify: (p, h) => env.PASSWORDS.get(env.PASSWORDS.idFromName("bcrypt")).verify(p, h),
    },
    push: (subscription, vapid, payload) => sendPush(subscription, vapid, payload, env.APP_URL),
    telegramToken: env.TELEGRAM_BOT_TOKEN,
})

export default {
    fetch: (req, env) => handle(req, deps(env)),
    async scheduled(controller, env) {
        const { db, push } = deps(env)
        console.log("reminders sent", await runReminders(db, push, new Date(controller.scheduledTime)))
    },
} satisfies ExportedHandler<Env>
