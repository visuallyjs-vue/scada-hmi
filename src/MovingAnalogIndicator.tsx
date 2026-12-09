import { ALARM_META, type AlarmLevel } from "./constants";

interface MaiProps {
    pv: number;
    min?: number;
    max?: number;
    nroz?: [number, number];
    alarm?: AlarmLevel;
    compact?: boolean;
}

/**
 * ISA-101 Moving Analog Indicator (MAI):
 * Displays current PV pointer against the instrument scale (min..max) and Normal Operating Range Zone (NROZ).
 */
export function MovingAnalogIndicator({
    pv,
    min = 0,
    max = 100,
    nroz,
    alarm = "None",
    compact = false
}: MaiProps) {
    const range = max - min || 1;
    const pct = Math.max(0, Math.min(1, (pv - min) / range));
    const zone: [number, number] = nroz ?? [min + range * 0.25, min + range * 0.75];
    const nMin = Math.max(0, Math.min(1, (zone[0] - min) / range));
    const nMax = Math.max(0, Math.min(1, (zone[1] - min) / range));

    const viewW = compact ? 84 : 220;
    const viewH = compact ? 13 : 22;
    const trackW = viewW - 4;
    const trackY = compact ? 5 : 10;
    const trackH = compact ? 6 : 9;

    const px = 2 + pct * trackW;
    const nx = 2 + nMin * trackW;
    const nw = Math.max(2, (nMax - nMin) * trackW);
    const pointerColor = alarm !== "None" ? ALARM_META[alarm].color : "#1F2933";
    const triHalf = compact ? 3 : 4;

    return (
        <svg
            viewBox={`0 0 ${viewW} ${viewH}`}
            className={compact ? "vjs-mai-mini-svg" : "vjs-mai-svg"}
            aria-label="Moving Analog Indicator"
        >
            <rect
                x="2"
                y={trackY}
                width={trackW}
                height={trackH}
                rx="1.5"
                fill="#B8BEC6"
                stroke="#7D8692"
                strokeWidth="1"
            />
            <rect x={nx} y={trackY + 1} width={nw} height={trackH - 2} fill="#8E98A6" />
            <polygon
                points={`${px},${trackY - 1} ${px - triHalf},${trackY - (compact ? 4.5 : 7)} ${px + triHalf},${trackY - (compact ? 4.5 : 7)}`}
                fill={pointerColor}
            />
            <line x1={px} y1={trackY} x2={px} y2={trackY + trackH} stroke={pointerColor} strokeWidth={compact ? 1.8 : 2} />
        </svg>
    );
}

export function TrendSparkline({ values, color }: { values: number[]; color: string }) {
    const min = Math.min(...values) * 0.96;
    const max = Math.max(...values) * 1.04 || 1;
    const w = 212;
    const h = 36;
    const pts = values
        .map((v, i) => {
            const x = 4 + (i / Math.max(1, values.length - 1)) * w;
            const y = 4 + h - ((v - min) / (max - min || 1)) * h;
            return `${x.toFixed(1)},${y.toFixed(1)}`;
        })
        .join(" ");

    return (
        <svg viewBox="0 0 220 44" className="vjs-trend-svg" aria-label="30-Minute Trend">
            <line x1="2" y1="22" x2="218" y2="22" stroke="#A7B0BC" strokeDasharray="3 3" strokeWidth="1" />
            <polyline
                points={pts}
                fill="none"
                stroke={color}
                strokeWidth="1.8"
                strokeLinejoin="round"
                strokeLinecap="round"
            />
        </svg>
    );
}

/**
 * ISA-101 / ISA-18.2 redundant alarm badge (Color + Geometric Shape + Priority Number).
 */
export function AlarmPriorityBadge({
    alarm,
    ack = true,
    size = 22
}: {
    alarm: AlarmLevel;
    ack?: boolean;
    size?: number;
}) {
    if (alarm === "None") return null;
    const meta = ALARM_META[alarm];

    return (
        <svg
            width={size}
            height={size}
            viewBox="0 0 24 24"
            className={`vjs-alarm-badge ${!ack ? "is-unack" : ""}`}
            aria-label={`Priority ${meta.priority} ${alarm} Alarm`}
        >
            {meta.shape === "square" && (
                <rect x="2" y="2" width="20" height="20" rx="2.5" fill={meta.color} stroke="#111111" strokeWidth="1.4" />
            )}
            {meta.shape === "triangle" && (
                <polygon points="12,1.5 22.5,21 1.5,21" fill={meta.color} stroke="#111111" strokeWidth="1.4" />
            )}
            {meta.shape === "diamond" && (
                <polygon points="12,1.5 22.5,12 12,22.5 1.5,12" fill={meta.color} stroke="#111111" strokeWidth="1.4" />
            )}
            {meta.shape === "circle" && (
                <circle cx="12" cy="12" r="10.5" fill={meta.color} stroke="#111111" strokeWidth="1.4" />
            )}
            <text
                x="12"
                y={meta.shape === "triangle" ? "17.5" : "16"}
                textAnchor="middle"
                fill={meta.textColor}
                fontSize="12"
                fontWeight="800"
            >
                {meta.priority}
            </text>
        </svg>
    );
}
