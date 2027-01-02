/** Without the server address the live app could not sign in or send anything, so that build must fail. */
export function checkApiUrl(env: Record<string, string | undefined>) {
    if (env.VERCEL_ENV === "production" && !env.VITE_API_URL) throw new Error("Set VITE_API_URL to the Cloudflare Worker's address before deploying.")
}
