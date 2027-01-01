// Which profile is signed in on this phone. The first one keeps the diary that was already here;
// every later one gets its own keys, so nothing is ever copied or moved.
const get = (k: string) => { try { return localStorage.getItem(k) ?? "" } catch { return "" } }

export const currentProfile = () => get("profile")
export const slot = (key: string) => {
    const id = currentProfile()
    return !id || id === get("profileFirst") ? key : `${key}@${id}`
}
export function signedIn(id: string) {
    if (!get("profileFirst")) localStorage.setItem("profileFirst", id)
    localStorage.setItem("profile", id)
}
export const signOut = () => localStorage.removeItem("profile")

// The login service wants an email address, so a username gets a made-up one that is never mailed.
export function loginEmail(username: string) {
    const name = username.trim().toLowerCase()
    return /^[a-z0-9][a-z0-9._-]{2,29}$/.test(name) && !name.includes("..") && !name.endsWith(".") ? `${name}@deardiary.example.com` : null
}
