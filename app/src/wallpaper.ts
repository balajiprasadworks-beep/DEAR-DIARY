// Pictures in ./wallpapers are picked up at build time; 00-default is hers until she changes it.
const files = import.meta.glob<string>("./wallpapers/*.jpg", { eager: true, query: "?url", import: "default" })

export const WALLPAPERS = Object.keys(files)
    .filter((path) => !path.endsWith(".thumb.jpg"))
    .sort()
    .map((path) => ({
        id: path.slice("./wallpapers/".length, -".jpg".length),
        src: files[path],
        thumb: files[path.replace(/\.jpg$/, ".thumb.jpg")] ?? files[path],
    }))

export const findWallpaper = (id: string) =>
    id === "none" ? undefined : WALLPAPERS.find((w) => w.id === id) ?? WALLPAPERS[0]
