import { AnimatePresence, motion } from "motion/react"
import { useEffect, useState } from "react"
import { nextQuote } from "./quoteStore"

const AGAIN = 60 * 60 * 1000
let lastShown = 0

/** A notification-style popup inside the app: on opening, and on return after an hour. */
export function QuoteToast() {
    const [quote, setQuote] = useState("")

    useEffect(() => {
        let timer: ReturnType<typeof setTimeout>
        const show = () => {
            if (document.visibilityState !== "visible" || Date.now() - lastShown < AGAIN) return
            clearTimeout(timer)
            timer = setTimeout(() => { lastShown = Date.now(); setQuote(nextQuote()) }, 900)
        }
        show()
        document.addEventListener("visibilitychange", show)
        return () => { clearTimeout(timer); document.removeEventListener("visibilitychange", show) }
    }, [])

    useEffect(() => {
        if (!quote) return
        const hide = setTimeout(() => setQuote(""), 7000)
        return () => clearTimeout(hide)
    }, [quote])

    return (
        <div className="toast-slot" role="status">
            <AnimatePresence>
                {quote && (
                    <motion.button
                        className="toast" aria-label={`${quote} Dismiss`}
                        initial={{ y: -120, opacity: 0, scale: 0.9 }} animate={{ y: 0, opacity: 1, scale: 1 }} exit={{ y: -120, opacity: 0 }}
                        transition={{ type: "spring", visualDuration: 0.5, bounce: 0.35 }}
                        drag="y" dragConstraints={{ top: 0, bottom: 0 }} onDragEnd={(_, i) => i.offset.y < -20 && setQuote("")}
                        onClick={() => setQuote("")}
                    >
                        <img src="/icon-192.png" alt="" width="40" height="40" />
                        <span><small>Dear Diary, just now</small><strong>{quote}</strong></span>
                    </motion.button>
                )}
            </AnimatePresence>
        </div>
    )
}
