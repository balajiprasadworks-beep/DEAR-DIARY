// bcrypt is too slow for a free Worker request, so it runs in a Durable Object, which gets more time.
import { DurableObject } from "cloudflare:workers"
import { bcryptHasher } from "./auth"

export class Passwords extends DurableObject {
    hash(password: string) { return bcryptHasher.hash(password) }
    verify(password: string, hash: string) { return bcryptHasher.verify(password, hash) }
}
