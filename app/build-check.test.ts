import { describe, expect, it } from "vitest"
import { checkApiUrl } from "./build-check"

describe("build check", () => {
    it("stops a production build that has no server address", () => {
        expect(() => checkApiUrl({ VERCEL_ENV: "production" })).toThrow("VITE_API_URL")
    })
    it("allows previews, local builds, and production with an address", () => {
        expect(() => checkApiUrl({ VERCEL_ENV: "preview" })).not.toThrow()
        expect(() => checkApiUrl({})).not.toThrow()
        expect(() => checkApiUrl({ VERCEL_ENV: "production", VITE_API_URL: "https://api.example.com" })).not.toThrow()
    })
})
