import { useEffect, useRef, useState } from "react"
import { dropVoice, getVoice, putVoice } from "./voice"

const LIMIT = 3 * 60 * 1000

/** Record, play back, record again. `onChange` says whether the day has a note. */
export function VoiceNote({ date, onChange, playOnly }: { date: string; onChange?: (has: boolean) => void; playOnly?: boolean }) {
    const [url, setUrl] = useState("")
    const [recording, setRecording] = useState(false)
    const [problem, setProblem] = useState("")
    const recorder = useRef<MediaRecorder>(undefined)
    const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
    const mounted = useRef(true)

    const show = (b?: Blob) => setUrl((old) => { if (old) URL.revokeObjectURL(old); return b ? URL.createObjectURL(b) : "" })
    useEffect(() => {
        mounted.current = true
        void getVoice(date).then((b) => mounted.current && show(b)).catch(() => {})
        // Leaving the card mid-recording still saves what she said.
        return () => { mounted.current = false; clearTimeout(timer.current); if (recorder.current?.state === "recording") recorder.current.stop() }
    }, [date])

    const start = async () => {
        setProblem("")
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
            if (!mounted.current) return stream.getTracks().forEach((t) => t.stop())
            const chunks: Blob[] = []
            const r = new MediaRecorder(stream)
            r.ondataavailable = (e) => chunks.push(e.data)
            r.onstop = async () => {
                clearTimeout(timer.current)
                stream.getTracks().forEach((t) => t.stop())
                const note = new Blob(chunks, { type: r.mimeType || "audio/mp4" })
                try { await putVoice(date, note) } catch { return setProblem("Your phone could not save the voice note.") }
                onChange?.(true)
                if (mounted.current) { setRecording(false); show(note) }
            }
            recorder.current = r
            r.start()
            setRecording(true)
            timer.current = setTimeout(() => r.state === "recording" && r.stop(), LIMIT)
        } catch {
            setProblem("I can't reach the mic, love. Allow it in your phone's settings.")
        }
    }

    const remove = async () => {
        if (!window.confirm("Delete this voice note?")) return
        await dropVoice(date)
        onChange?.(false); show()
    }

    if (playOnly) return url ? <div className="voice"><audio controls src={url} /></div> : null
    return (
        <div className="voice">
            {url && !recording && <audio controls src={url} />}
            {recording
                ? <button type="button" className="chip recording" onClick={() => recorder.current?.stop()}>⏹ Stop recording</button>
                : <button type="button" className="chip" onClick={start}>🎙️ {url ? "Record again" : "Tell me in your voice"}</button>}
            {url && !recording && <button type="button" className="quiet" onClick={remove}>Delete voice note</button>}
            {problem && <p role="status">{problem}</p>}
        </div>
    )
}
