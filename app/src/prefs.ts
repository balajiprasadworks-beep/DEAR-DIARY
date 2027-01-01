import { slot } from "./profile"

// Small choices kept on the phone only.
export const readPref = (key: string) => {
    try { return localStorage.getItem(slot(`pref:${key}`)) ?? "" } catch { return "" }
}
export const writePref = (key: string, value: string) => {
    try { localStorage.setItem(slot(`pref:${key}`), value) } catch { /* not kept */ }
}
