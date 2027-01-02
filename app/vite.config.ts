import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"
import { VitePWA } from "vite-plugin-pwa"
import { checkApiUrl } from "./build-check"

checkApiUrl(process.env)

export default defineConfig({
    plugins: [
        react(),
        VitePWA({
            registerType: "autoUpdate",
            workbox: { runtimeCaching: [{ urlPattern: /\.jpg$/, handler: "CacheFirst", options: { cacheName: "wallpapers" } }], importScripts: ["/push-sw.js"], globPatterns: ["**/*.{js,css,html,png,woff2}"] },
            manifest: {
                name: "Dear Diary",
                short_name: "Dear Diary",
                display: "standalone",
                background_color: "#f8eef6",
                theme_color: "#f8eef6",
                icons: [
                    { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
                    { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
                ],
            },
        }),
    ],
})
