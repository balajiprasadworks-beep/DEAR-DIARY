// Small choices kept on the phone only.
export const readPref = (key: string) => {
    try { return localStorage.getItem(`pref:${key}`) ?? "" } catch { return "" }
}
export const writePref = (key: string, value: string) => {
    try { localStorage.setItem(`pref:${key}`, value) } catch { /* not kept */ }
}
