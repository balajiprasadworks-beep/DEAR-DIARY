// A real SQLite database shaped like D1, for tests.
import { readFileSync } from "node:fs"
import { DatabaseSync } from "node:sqlite"

export function testD1() {
    const sqlite = new DatabaseSync(":memory:")
    sqlite.exec(readFileSync(new URL("./schema.sql", import.meta.url), "utf8"))
    const prepare = (sql: string) => {
        let values: any[] = []
        const statement = {
            bind: (...v: any[]) => { values = v; return statement },
            all: async () => ({ results: sqlite.prepare(sql).all(...values).map((r) => ({ ...r })) }),
        }
        return statement
    }
    return { prepare } as unknown as D1Database
}
