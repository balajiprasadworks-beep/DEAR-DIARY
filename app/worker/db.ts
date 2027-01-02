// D1 behind the few query-builder calls the server code makes.
const BOOLEANS = new Set(["previews", "recaps", "alerted", "letter"])
const JSONS = new Set(["vapid", "subscription", "entry"])
const NEEDS_ID = new Set(["notes", "chat_member", "chat_message"])

const name = (s: string) => {
    if (!/^[a-z_]+$/.test(s)) throw new Error("Bad name")
    return s
}
const toSql = (key: string, v: unknown) =>
    v === undefined || v === null ? null : JSONS.has(key) ? JSON.stringify(v) : typeof v === "boolean" ? Number(v) : v
const fromSql = (row: Record<string, unknown>) =>
    Object.fromEntries(Object.entries(row).map(([k, v]) =>
        [k, v === null ? null : BOOLEANS.has(k) ? v === 1 : JSONS.has(k) ? JSON.parse(v as string) : v]))

export type Result = { data: any; error: unknown }

class Query implements PromiseLike<Result> {
    private op: "select" | "insert" | "update" | "delete" = "select"
    private columns = "*"
    private returning = false
    private values: Record<string, unknown> = {}
    private where: [string, string, unknown][] = []
    private sort = ""
    private max = 0
    private one: "" | "single" | "maybe" = ""

    constructor(private d1: D1Database, private table: string) {}

    select(columns = "*") { this.columns = columns; this.returning = true; return this }
    insert(values: Record<string, unknown>) { this.op = "insert"; this.values = values; return this }
    update(values: Record<string, unknown>) { this.op = "update"; this.values = values; return this }
    delete() { this.op = "delete"; return this }
    eq(k: string, v: unknown) { this.where.push([k, "=", v]); return this }
    neq(k: string, v: unknown) { this.where.push([k, "<>", v]); return this }
    gt(k: string, v: unknown) { this.where.push([k, ">", v]); return this }
    is(k: string, v: null) { this.where.push([k, "is", v]); return this }
    order(k: string, o?: { ascending?: boolean }) { this.sort = ` order by ${name(k)} ${o?.ascending === false ? "desc" : "asc"}`; return this }
    limit(n: number) { this.max = Math.trunc(n); return this }
    single() { this.one = "single"; return this }
    maybeSingle() { this.one = "maybe"; return this }

    private async run(): Promise<Result> {
        try {
            const table = name(this.table)
            const columns = this.columns === "*" ? "*" : this.columns.split(",").map((c) => name(c.trim())).join(", ")
            const given = this.op === "insert" && NEEDS_ID.has(table) ? { id: crypto.randomUUID(), ...this.values } : this.values
            const keys = Object.keys(given).filter((k) => given[k] !== undefined).map(name)
            const binds: unknown[] = keys.map((k) => toSql(k, given[k]))
            const where = this.where.map(([k, op, v]) => {
                if (op === "is") return `${name(k)} is null`
                binds.push(toSql(k, v))
                return `${name(k)} ${op} ?`
            })
            const filter = where.length ? ` where ${where.join(" and ")}` : ""
            const back = this.returning ? ` returning ${columns}` : ""
            const sql =
                this.op === "insert" ? `insert into ${table} (${keys.join(", ")}) values (${keys.map(() => "?").join(", ")})${back}`
                : this.op === "update" ? `update ${table} set ${keys.map((k) => `${k} = ?`).join(", ")}${filter}${back}`
                : this.op === "delete" ? `delete from ${table}${filter}${back}`
                : `select ${columns} from ${table}${filter}${this.sort}${this.max ? ` limit ${this.max}` : ""}`
            const { results } = await this.d1.prepare(sql).bind(...binds).all<Record<string, unknown>>()
            const rows = results.map(fromSql)
            if (!this.one) return { data: rows, error: null }
            if (rows.length > 1 || (this.one === "single" && !rows.length)) return { data: null, error: new Error("Expected one row") }
            return { data: rows[0] ?? null, error: null }
        } catch (error) {
            return { data: null, error }
        }
    }

    then<A = Result, B = never>(done?: ((r: Result) => A | PromiseLike<A>) | null, fail?: ((e: unknown) => B | PromiseLike<B>) | null) {
        return this.run().then(done, fail)
    }
}

export const database = (d1: D1Database) => ({
    from: (table: string) => new Query(d1, table),
    /** For the one statement the builder cannot say. Bound values only. */
    raw: async (sql: string, ...binds: unknown[]) => (await d1.prepare(sql).bind(...binds).all<any>()).results,
})
export type Database = ReturnType<typeof database>
