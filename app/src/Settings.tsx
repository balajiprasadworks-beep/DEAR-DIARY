import { useState } from "react"
import type { LinkState } from "./link"
import { NoteSettings } from "./NoteSettings"
import { dayKey, merge, parse, removeChip, type ChipKind, type Journal } from "./journal"

export function Settings({ journal, save, link }: { journal: Journal; save: (j: Journal) => boolean; link: LinkState }) {
    const [status, setStatus] = useState("")

    const backUp = async () => {
        const name = `journal-backup-${dayKey(new Date())}.json`
        const file = new File([JSON.stringify(journal)], name, { type: "application/json" })
        try {
            if (navigator.canShare?.({ files: [file] })) {
                await navigator.share({ files: [file] }) // iPhone: "Save to Files"
            } else {
                const a = document.createElement("a")
                a.href = URL.createObjectURL(file)
                a.download = name
                a.click()
                setTimeout(() => URL.revokeObjectURL(a.href), 1000)
            }
        } catch {
            return setStatus("Backup was not saved.")
        }
        save({ ...journal, lastBackup: Date.now() })
        setStatus("Backup made. Check that it is in your Files app.")
    }

    const restore = async (file: File) => {
        try {
            const ok = save(merge(journal, parse(await file.text())))
            setStatus(ok ? "Restored. Nothing on this phone was removed." : "Your phone could not save this. Free some space.")
        } catch {
            setStatus("That file is not a journal backup. Choose a file named journal-backup.")
        }
    }

    const chips = (kind: ChipKind, label: string) => (
        <div className="chips" aria-label={label}>
            {journal.chips[kind].map((c) => (
                <button
                    key={c} className="chip" aria-label={`Remove ${c}`}
                    onClick={() => window.confirm(`Remove "${c}" from your choices? Old entries keep it.`) && save(removeChip(journal, kind, c))}
                >
                    {c} ×
                </button>
            ))}
        </div>
    )

    return (
        <section>
            <h1>Settings</h1>
            <div className="panel">
            <h2>Keep your journal safe</h2>
            <p>Your entries are only on this phone. Removing the app or losing the phone erases what is not backed up.</p>
            <p>{journal.lastBackup ? `Last backup: ${new Date(journal.lastBackup).toLocaleDateString()}` : "Not backed up yet."}</p>
            <button className="keep" onClick={backUp}>Back up</button>
            <label className="file">
                Restore from a backup
                <input
                    type="file" accept="application/json,.json"
                    onChange={(e) => { const f = e.target.files?.[0]; if (f) void restore(f); e.target.value = "" }}
                />
            </label>
            <p className="status" role="status">{status}</p>
            </div>
            <div className="panel"><NoteSettings {...link} /></div>
            <div className="panel">
            <h2>Your choices</h2>
            {chips("who", "Who")}
            {chips("what", "What")}
            </div>
            <div className="panel">
            <h2>Add to Home Screen</h2>
            <p>In Safari, tap Share, then “Add to Home Screen”. Start writing after you have added it: the Home Screen app keeps its own journal.</p>
            </div>
        </section>
    )
}
