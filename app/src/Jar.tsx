/** One petal for every kept day. Missed days take nothing away. */
export function Jar({ days }: { days: number }) {
    return (
        <div className="jar-box panel">
            <div className="jar" aria-hidden="true">
                {Array.from({ length: Math.min(days, 60) }, (_, i) => <i key={i} style={{ rotate: `${(i * 47) % 360}deg`, animationDelay: `${-(i % 9) * 0.4}s` }} />)}
            </div>
            <p><strong>{days}</strong> {days === 1 ? "day" : "days"} in your jar</p>
        </div>
    )
}
