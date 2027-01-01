import { useState } from "react"
import type { LinkState } from "./link"
import { NoteSettings } from "./NoteSettings"
import { LockSettings } from "./LockSettings"
import { PasswordSettings } from "./PasswordSettings"
import { CareSettings } from "./CareSettings"
import { currentProfile, signOut } from "./profile"
import { PersonaliseSettings } from "./PersonaliseSettings"
import { WallpaperSettings } from "./WallpaperSettings"
import { unpackVoices } from "./voice"
import { backUp as saveCopy } from "./safety"
import { merge, parse, removeChip, type ChipKind, type Journal } from "./journal"

type Props = { journal: Journal; save: (j: Journal) => boolean; link: LinkState; wall: string; chooseWall: (id: string) => void }

export function Settings({ journal, save, link, wall, chooseWall }: Props) {
    const [status, setStatus] = useState("")

    const backUp = async () => {
        if (!(await saveCopy(journal))) return setStatus("Backup was not saved.")
        save({ ...journal, lastBackup: Date.now() })
        setStatus("Backup made. Check that it is in your Files app.")
    }

    const restore = async (file: File) => {
        try {
            const backup = parse(await file.text())
            const ok = save(merge(journal, backup))
            if (ok) await unpackVoices((backup as Journal & { voices?: unknown }).voices).catch(() => {})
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
            <div className="panel"><CareSettings /></div>
            {currentProfile() && (
                <div className="panel">
                    <h2>Your profile</h2>
                    <button type="button" className="chip" onClick={() => { signOut(); location.reload() }}>Sign out</button>
                    <PasswordSettings />
                </div>
            )}
            <PersonaliseSettings />
            <WallpaperSettings value={wall} choose={chooseWall} />
            <div className="panel"><LockSettings /></div>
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
