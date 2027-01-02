// Turns the Supabase export into SQL for D1, and checks what D1 holds against it.
//   node worker/import.mjs export.json > import.sql
//   node worker/import.mjs export.json --check rows.json   (rows.json: { table: [rows] })
import { readFileSync } from "node:fs"
import { pathToFileURL } from "node:url"

// Parents before children.
const TABLES = ["app", "users", "device", "notes", "link_codes", "chat_member", "chat_token", "chat_code", "chat_message", "chat_entry"]
const TIMES = new Set(["created_at", "expires_at", "last_hug"])
const JSONS = new Set(["vapid", "subscription", "entry"])

/** The exported rows as D1 should hold them. */
function expected(dump) {
    // A missing or misnamed table must stop the import, never pass as empty.
    const keys = TABLES.map((t) => (t === "users" ? "auth_users" : t))
    const bad = [...keys.filter((k) => !Array.isArray(dump[k])), ...Object.keys(dump).filter((k) => !keys.includes(k))]
    if (bad.length) throw new Error(`Export is missing or has unknown tables: ${bad.join(", ")}`)
    const users = dump.auth_users.map((u) => ({ id: u.id, email: u.email.trim().toLowerCase(), password_hash: u.encrypted_password, created_at: u.created_at }))
    const value = (k, v) =>
        v === null || v === undefined ? null
        : typeof v === "boolean" ? Number(v)
        : TIMES.has(k) ? new Date(v).toISOString()
        : JSONS.has(k) ? JSON.stringify(v)
        : v
    return Object.fromEntries(TABLES.map((t) => [t, (t === "users" ? users : dump[t]).map((row) => Object.fromEntries(Object.entries(row).map(([k, v]) => [k, value(k, v)])))]))
}

const literal = (v) => (v === null ? "null" : typeof v === "number" ? String(v) : `'${v.replaceAll("'", "''")}'`)

export function toSql(dump) {
    const data = expected(dump)
    return TABLES.flatMap((t) => data[t].map((row) =>
        // "or replace": the schema already holds the one app row.
        `insert or replace into ${t} (${Object.keys(row).join(", ")}) values (${Object.values(row).map(literal).join(", ")});\n`)).join("")
}

/** Differences as "table: ..." lines; empty when every row matches. */
export function compare(dump, rows) {
    const want = expected(dump)
    const print = (t, row) => JSON.stringify(Object.keys(want[t][0] ?? row).sort().map((k) => [k, row[k] ?? null]))
    return TABLES.flatMap((t) => {
        const a = want[t].map((r) => print(t, r)).sort()
        const b = (rows[t] ?? []).map((r) => print(t, r)).sort()
        const wrong = a.filter((x) => !b.includes(x)).length
        return a.length === b.length && !wrong ? [] : [`${t}: expected ${a.length} rows, found ${b.length}, ${wrong} not matching`]
    })
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    const [file, flag, rowsFile] = process.argv.slice(2)
    const dump = JSON.parse(readFileSync(file, "utf8"))
    if (flag === "--check") {
        const out = compare(dump, JSON.parse(readFileSync(rowsFile, "utf8")))
        console.log(out.length ? out.join("\n") : `Every row matches. ${Object.entries(expected(dump)).map(([t, r]) => `${t} ${r.length}`).join(", ")}`)
        process.exitCode = out.length ? 1 : 0
    } else process.stdout.write(toSql(dump))
}
