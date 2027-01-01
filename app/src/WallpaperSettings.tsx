import { WALLPAPERS, findWallpaper } from "./wallpaper"

export function WallpaperSettings({ value, choose }: { value: string; choose: (id: string) => void }) {
    if (!WALLPAPERS.length) return null
    const current = value === "none" ? "none" : findWallpaper(value)?.id
    return (
        <div className="panel">
            <h2>Wallpaper</h2>
            <div className="walls">
                <button type="button" aria-pressed={current === "none"} onClick={() => choose("none")}>None</button>
                {WALLPAPERS.map((w, i) => (
                    <button type="button" key={w.id} aria-label={i ? `Wallpaper ${i}` : "Default wallpaper"} aria-pressed={current === w.id} onClick={() => choose(w.id)}>
                        <img src={w.thumb} alt="" loading="lazy" />
                    </button>
                ))}
            </div>
        </div>
    )
}
