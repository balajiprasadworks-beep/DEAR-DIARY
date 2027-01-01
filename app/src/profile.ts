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
