import { quoteAt } from "./quotes"

/** The next unseen quote; the place is remembered on the phone. */
export function nextQuote() {
    let n = 0
    try {
        n = Number(localStorage.getItem("quote")) || 0
        localStorage.setItem("quote", String(n + 1))
    } catch { /* still show one */ }
    return quoteAt(n)
}
