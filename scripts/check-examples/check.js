// Type-checks every ts/tsx/vue code block in the plugin against the pinned packages.
import { execFileSync } from "node:child_process"
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs"
import { dirname, join, relative } from "node:path"
import { fileURLToPath } from "node:url"

const here = dirname(fileURLToPath(import.meta.url))
const plugin = join(here, "../../motion-helper")
const out = join(here, ".generated")
rmSync(out, { recursive: true, force: true })
mkdirSync(out)

let count = 0
for (const entry of readdirSync(plugin, { recursive: true })) {
    if (!entry.endsWith(".md")) continue
    const path = join(plugin, entry)
    const text = readFileSync(path, "utf8")
    for (const [, lang, code] of text.matchAll(/^```(tsx|ts|vue)\n([\s\S]*?)^```$/gm)) {
        const name = `${relative(plugin, path).replace(/\W+/g, "-")}-${++count}.${lang}`
        // `export {}` keeps each ts/tsx block in its own module scope.
        writeFileSync(join(out, name), lang === "vue" ? code : `${code}\nexport {}\n`)
    }
}
if (!count) {
    console.error("No code examples found")
    process.exit(1)
}

writeFileSync(
    join(out, "tsconfig.json"),
    JSON.stringify({
        compilerOptions: {
            strict: true,
            noEmit: true,
            skipLibCheck: true,
            target: "ES2022",
            module: "ESNext",
            moduleResolution: "Bundler",
            jsx: "react-jsx",
            lib: ["ES2022", "DOM", "DOM.Iterable"],
        },
        vueCompilerOptions: { strictTemplates: false },
        include: ["*.ts", "*.tsx", "*.vue"],
    })
)

try {
    execFileSync(join(here, "node_modules/.bin/vue-tsc"), ["-p", out], { stdio: "inherit" })
} catch {
    process.exit(1)
}
console.log(`${count} examples type-check`)
