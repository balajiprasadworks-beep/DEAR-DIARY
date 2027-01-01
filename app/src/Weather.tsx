import type { Mood } from "./journal"

export const MOOD_NAME: Record<Mood, string> = {
    sunny: "Bright", fair: "Good", cloudy: "Okay", rainy: "Low", stormy: "Hard",
}

const cloud = <path d="M9 24h15a5.5 5.5 0 0 0 .6-11A7.5 7.5 0 0 0 10.4 12 6 6 0 0 0 9 24Z" fill="#b9cdd0" />
const sun = (cx: number, cy: number, r: number) => (
    <g stroke="#e9a23b" strokeWidth="2.2" strokeLinecap="round">
        <circle cx={cx} cy={cy} r={r} fill="#f6c453" stroke="none" />
        {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
            <path key={a} d={`M${cx} ${cy - r - 2.5}v-3`} transform={`rotate(${a} ${cx} ${cy})`} />
        ))}
    </g>
)

const art: Record<Mood, React.ReactNode> = {
    sunny: sun(16, 16, 7),
    fair: <>{sun(21, 11, 5)}{cloud}</>,
    cloudy: cloud,
    rainy: <>{cloud}<path d="M11 27l-1.5 3M17 27l-1.5 3M23 27l-1.5 3" stroke="#3e7c9a" strokeWidth="2.2" strokeLinecap="round" /></>,
    stormy: <>{cloud}<path d="M17 20l-4 7h4l-2 5 7-8h-4l2-4Z" fill="#e9a23b" /></>,
}

export const Weather = ({ mood, size = 36 }: { mood: Mood; size?: number }) => (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
        {art[mood]}
    </svg>
)
