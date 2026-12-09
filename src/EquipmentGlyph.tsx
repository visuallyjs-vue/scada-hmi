import { ALARM_META, getCatalogItem, type AlarmLevel } from "./constants";

interface EquipmentGlyphProps {
    type: string;
    active?: boolean;
    alarm?: AlarmLevel;
    // Instrument bubble details
    instrumentFunction?: string;
    loop?: string;
    // Tank dynamic fill (0..100%) — shown only when showLiveFill is true
    tankLevelPct?: number;
    showLiveFill?: boolean;
    width?: number | string;
    height?: number | string;
}

export default function EquipmentGlyph({
    type,
    active = true,
    alarm = "None",
    instrumentFunction = "I",
    loop = "101",
    tankLevelPct,
    showLiveFill = false,
    width = "100%",
    height = "100%"
}: EquipmentGlyphProps) {
    const fill = active ? "#F2F4F7" : "#7E8792";
    const stroke = alarm !== "None" ? ALARM_META[alarm].color : "#38404A";
    const strokeW = alarm !== "None" ? 2.8 : 2.1;

    const catalogItem = getCatalogItem(type);
    if (catalogItem?.isInstrument) {
        const variable = catalogItem.instrumentVariable || "X";
        return (
            <svg viewBox="0 0 64 64" width={width} height={height} preserveAspectRatio="xMidYMid meet">
                <circle cx="32" cy="32" r="28" fill={fill} stroke={stroke} strokeWidth={strokeW} />
                <line x1="5" y1="32" x2="59" y2="32" stroke={stroke} strokeWidth="1.2" />
                <text x="32" y="21" fontSize="13" fontWeight="700" textAnchor="middle" dominantBaseline="central" fill="#1E242B">
                    {variable}{instrumentFunction}
                </text>
                <text x="32" y="44" fontSize="10" fontWeight="600" textAnchor="middle" dominantBaseline="central" fill="#4B5563">
                    {loop}
                </text>
            </svg>
        );
    }

    switch (type) {
        case "tank": {
            const pct = Math.max(0, Math.min(100, tankLevelPct ?? 0));
            const maxFillH = 74;
            const fillH = Math.round((pct / 100) * maxFillH);
            const fillY = 102 - fillH;
            return (
                <svg viewBox="0 0 96 110" width={width} height={height} preserveAspectRatio="none">
                    <path
                        d="M 8 24 C 8 4, 88 4, 88 24 L 88 102 L 8 102 Z"
                        fill={fill}
                        stroke={stroke}
                        strokeWidth={strokeW}
                    />
                    {showLiveFill && tankLevelPct !== undefined && (
                        <>
                            <rect x="10" y={fillY} width="76" height={fillH} fill="#9AA4B0" opacity="0.65" />
                            <line x1="10" y1={fillY} x2="86" y2={fillY} stroke={stroke} strokeWidth="1.5" />
                            <text
                                x="48"
                                y="74"
                                textAnchor="middle"
                                fontSize="13"
                                fontWeight="700"
                                fill="#111827"
                            >
                                {Math.round(pct)}%
                            </text>
                        </>
                    )}
                </svg>
            );
        }

        case "pump":
            return (
                <svg viewBox="0 0 90 80" width={width} height={height} preserveAspectRatio="none">
                    <line x1="0" y1="40" x2="17" y2="40" stroke={stroke} strokeWidth="2.5" />
                    <line x1="45" y1="12" x2="90" y2="12" stroke={stroke} strokeWidth="3" />
                    <circle cx="45" cy="40" r="28" fill={fill} stroke={stroke} strokeWidth={strokeW} />
                    <polygon points="35,28 61,40 35,52" fill="none" stroke={stroke} strokeWidth="2" />
                </svg>
            );

        case "gate-valve":
            return (
                <svg viewBox="0 0 80 60" width={width} height={height} preserveAspectRatio="none">
                    <line x1="0" y1="30" x2="16" y2="30" stroke={stroke} strokeWidth="2.5" />
                    <line x1="64" y1="30" x2="80" y2="30" stroke={stroke} strokeWidth="2.5" />
                    <polygon points="16,15 40,30 16,45" fill={fill} stroke={stroke} strokeWidth={strokeW} />
                    <polygon points="64,15 40,30 64,45" fill={fill} stroke={stroke} strokeWidth={strokeW} />
                    <line x1="40" y1="30" x2="40" y2="8" stroke={stroke} strokeWidth="2" />
                    <line x1="28" y1="8" x2="52" y2="8" stroke={stroke} strokeWidth="2.5" />
                </svg>
            );

        case "globe-valve":
            return (
                <svg viewBox="0 0 80 60" width={width} height={height} preserveAspectRatio="none">
                    <line x1="0" y1="30" x2="16" y2="30" stroke={stroke} strokeWidth="2.5" />
                    <line x1="64" y1="30" x2="80" y2="30" stroke={stroke} strokeWidth="2.5" />
                    <polygon points="16,15 40,30 16,45" fill={fill} stroke={stroke} strokeWidth={strokeW} />
                    <polygon points="64,15 40,30 64,45" fill={fill} stroke={stroke} strokeWidth={strokeW} />
                    <circle cx="40" cy="30" r="5" fill={stroke} />
                    <line x1="40" y1="30" x2="40" y2="8" stroke={stroke} strokeWidth="2" />
                    <line x1="28" y1="8" x2="52" y2="8" stroke={stroke} strokeWidth="2.5" />
                </svg>
            );

        case "ball-valve":
            return (
                <svg viewBox="0 0 80 60" width={width} height={height} preserveAspectRatio="none">
                    <line x1="0" y1="30" x2="16" y2="30" stroke={stroke} strokeWidth="2.5" />
                    <line x1="64" y1="30" x2="80" y2="30" stroke={stroke} strokeWidth="2.5" />
                    <polygon points="16,15 40,30 16,45" fill={fill} stroke={stroke} strokeWidth={strokeW} />
                    <polygon points="64,15 40,30 64,45" fill={fill} stroke={stroke} strokeWidth={strokeW} />
                    <circle cx="40" cy="30" r="7" fill={fill} stroke={stroke} strokeWidth={strokeW} />
                    <line x1="40" y1="23" x2="40" y2="8" stroke={stroke} strokeWidth="2" />
                    <line x1="28" y1="8" x2="52" y2="8" stroke={stroke} strokeWidth="2.5" />
                </svg>
            );

        case "butterfly-valve":
            return (
                <svg viewBox="0 0 80 60" width={width} height={height} preserveAspectRatio="none">
                    <line x1="0" y1="30" x2="16" y2="30" stroke={stroke} strokeWidth="2.5" />
                    <line x1="64" y1="30" x2="80" y2="30" stroke={stroke} strokeWidth="2.5" />
                    <polygon points="16,15 40,30 16,45" fill={fill} stroke={stroke} strokeWidth={strokeW} />
                    <polygon points="64,15 40,30 64,45" fill={fill} stroke={stroke} strokeWidth={strokeW} />
                    <line x1="40" y1="15" x2="40" y2="45" stroke={stroke} strokeWidth="2" />
                    <circle cx="40" cy="30" r="4" fill={stroke} />
                    <line x1="40" y1="15" x2="40" y2="8" stroke={stroke} strokeWidth="2" />
                    <line x1="28" y1="8" x2="52" y2="8" stroke={stroke} strokeWidth="2.5" />
                </svg>
            );

        case "mixer":
            return (
                <svg viewBox="0 0 84 90" width={width} height={height} preserveAspectRatio="none">
                    <rect x="30" y="4" width="24" height="14" rx="2" fill={fill} stroke={stroke} strokeWidth="2" />
                    <rect x="8" y="18" width="68" height="64" rx="6" fill={fill} stroke={stroke} strokeWidth={strokeW} />
                    <line x1="42" y1="18" x2="42" y2="62" stroke={stroke} strokeWidth="2" />
                    <polygon points="42,62 24,72 60,72" fill="none" stroke={stroke} strokeWidth="2" />
                </svg>
            );

        case "fan":
            return (
                <svg viewBox="0 0 80 80" width={width} height={height} preserveAspectRatio="xMidYMid meet">
                    <circle cx="40" cy="40" r="28" fill={fill} stroke={stroke} strokeWidth={strokeW} />
                    <path d="M 40 40 L 23 23 M 40 40 L 57 23 M 40 40 L 23 57 M 40 40 L 57 57" stroke={stroke} strokeWidth="2" fill="none" />
                </svg>
            );

        case "compressor":
            return (
                <svg viewBox="0 0 80 80" width={width} height={height} preserveAspectRatio="xMidYMid meet">
                    <circle cx="40" cy="40" r="28" fill={fill} stroke={stroke} strokeWidth={strokeW} />
                    <line x1="20" y1="22" x2="62" y2="30" stroke={stroke} strokeWidth="2" />
                    <line x1="20" y1="58" x2="62" y2="50" stroke={stroke} strokeWidth="2" />
                </svg>
            );

        case "heat-exchanger":
            return (
                <svg viewBox="0 0 104 76" width={width} height={height} preserveAspectRatio="none">
                    <rect x="6" y="10" width="92" height="56" rx="16" fill={fill} stroke={stroke} strokeWidth={strokeW} />
                    <path d="M 16 38 L 34 38 L 42 23 L 54 53 L 62 38 L 88 38" stroke={stroke} strokeWidth="2" fill="none" />
                </svg>
            );

        case "furnace":
            return (
                <svg viewBox="0 0 104 92" width={width} height={height} preserveAspectRatio="none">
                    <path d="M 10 86 L 10 30 L 30 8 L 74 8 L 94 30 L 94 86 Z" fill={fill} stroke={stroke} strokeWidth={strokeW} />
                    <path d="M 24 62 L 38 40 L 52 62 L 66 40 L 80 62" stroke={stroke} strokeWidth="2" fill="none" />
                    <line x1="24" y1="74" x2="80" y2="74" stroke={stroke} strokeWidth="2" />
                </svg>
            );

        case "cooling-tower":
            return (
                <svg viewBox="0 0 88 98" width={width} height={height} preserveAspectRatio="none">
                    <path d="M 10 92 L 22 10 L 66 10 L 78 92 Z" fill={fill} stroke={stroke} strokeWidth={strokeW} />
                    <line x1="20" y1="64" x2="68" y2="64" stroke={stroke} strokeWidth="1.6" strokeDasharray="4 3" />
                    <line x1="24" y1="44" x2="64" y2="44" stroke={stroke} strokeWidth="1.6" strokeDasharray="4 3" />
                    <circle cx="44" cy="24" r="6" fill="none" stroke={stroke} strokeWidth="1.6" />
                </svg>
            );

        default:
            return (
                <svg viewBox="0 0 80 60" width={width} height={height}>
                    <rect x="4" y="4" width="72" height="52" rx="4" fill={fill} stroke={stroke} strokeWidth="2" />
                </svg>
            );
    }
}
