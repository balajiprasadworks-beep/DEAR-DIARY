// The notes page stays signed in; other screens use a sign-in once and drop it.
import { ApiError } from "./api"

const KEY = "ownerSession"
export const ownerSession = () => localStorage.getItem(KEY) ?? ""
export const saveSession = (token: string) => localStorage.setItem(KEY, token)
export const clearSession = () => localStorage.removeItem(KEY)

/** True, and signed out, when the server no longer accepts the session. */
export function endOnUnauthorized(error: unknown) {
    if (!(error instanceof ApiError) || error.status !== 401) return false
    clearSession()
    return true
}
