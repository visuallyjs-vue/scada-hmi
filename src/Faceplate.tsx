import { useMemo } from "react";
import { InspectorComponent, SparklineComponent, useSurface } from "@visuallyjs/browser-ui-react";
import { isNode, type Node, type SparklineOptions } from "@visuallyjs/browser-ui";
import {
    ALARM_META,
    isControllableEquipment,
    isEquipmentActive,
    isValveType,
    type ScadaDesignNodeData
} from "./constants";
import { useScadaRuntime } from "./ScadaRuntimeContext";
import { MovingAnalogIndicator } from "./MovingAnalogIndicator";

interface FaceplateTrendProps {
    values: number[];
    min: number;
    max: number;
    nroz?: [number, number];
    sp?: number;
    unit?: string;
    strokeColor: string;
}

function FaceplateTrend({
    values,
    min,
    max,
    nroz,
    sp,
    unit,
    strokeColor
}: FaceplateTrendProps) {
    const nrozLow = nroz?.[0];
    const nrozHigh = nroz?.[1];

    const options = useMemo<Omit<SparklineOptions, "data" | "url" | "dataSource" | "dataSourceFilter" | "vertex">>(() => ({
        variant: "area",
        curve: "linear",
        strokeWidth: 1.8,
        strokeColor,
        fillColor: strokeColor,
        fillOpacity: 0.12,
        min,
        max,
        maxPoints: 30,
        referenceBand:
            nrozLow !== undefined && nrozHigh !== undefined
                ? { from: nrozLow, to: nrozHigh, color: "#8E98A6", opacity: 0.25 }
                : undefined,
        referenceLine:
            sp !== undefined
                ? { value: sp, color: "#52606D", dashed: true }
                : undefined,
        markers: { last: true, radius: 2.5 },
        valueFormatter: (v: number) => `${v}${unit ? ` ${unit}` : ""}`
    }), [min, max, nrozLow, nrozHigh, sp, strokeColor, unit]);

    return (
        <SparklineComponent
            className="vjs-faceplate-sparkline"
            data={values}
            options={options}
            interactive
        />
    );
}

export default function Faceplate() {
    const diagram = useSurface();
    const {
        getDeviceRuntime,
        ackAlarm,
        clearAlarm,
        toggleEquipmentState,
        setControlMode,
        setRuntimeSetpoint
    } = useScadaRuntime();

    return (
        <aside className="vjs-right-dock" aria-label="Level 3 Equipment Faceplate">
            <InspectorComponent>
                {(current) => {
                    if (diagram == null || !current || !isNode(current)) {
                        return (
                            <div className="vjs-dock-empty">
                                <div className="vjs-dock-empty-title">LEVEL 3 FACEPLATE</div>
                                <p className="vjs-dock-empty-desc">
                                    Select any equipment symbol on the Level 2 canvas to monitor live values,
                                    trends, interlocks, setpoints, and alarms.
                                </p>
                            </div>
                        );
                    }

                    const node = current as Node;
                    const data = node.data as ScadaDesignNodeData;
                    const isValve = isValveType(data.type);
                    const controllable = isControllableEquipment(data.type);

                    const runtime = getDeviceRuntime(node.id, isValve, data.sp);
                    const active = isEquipmentActive(runtime);
                    const alarm = runtime.alarm;
                    const hasAlarm = alarm !== "None";
                    const alarmMeta = ALARM_META[alarm];
                    const interlockTripped = runtime.interlock === "TRIPPED";

                    const pv = runtime.pv ?? data.sp;
                    const activeSp = runtime.sp ?? data.sp;
                    const min = data.min ?? 0;
                    const max = data.max ?? 100;
                    const step = (max - min) >= 200 ? 10 : (max - min) <= 15 ? 0.5 : 1;

                    const stateLabel = isValve
                        ? (active ? "OPEN" : "CLOSED")
                        : (active ? "RUNNING" : "STOPPED");

                    const nudgeSp = (delta: number) => {
                        if (activeSp === undefined) return;
                        const next = Math.max(min, Math.min(max, Number((activeSp + delta).toFixed(2))));
                        setRuntimeSetpoint(node.id, next);
                    };

                    return (
                        <div className="vjs-faceplate">
                            <div
                                className="vjs-faceplate-header"
                                style={
                                    hasAlarm
                                        ? { backgroundColor: alarmMeta.color, color: alarmMeta.textColor }
                                        : undefined
                                }
                            >
                                <div>
                                    <div className="vjs-faceplate-tag">{data.tag || node.id}</div>
                                    <div className="vjs-faceplate-name">{data.label || data.type}</div>
                                </div>
                                <span className="vjs-faceplate-status-pill">
                                    {hasAlarm ? `P${alarmMeta.priority} ${alarmMeta.shortLabel}` : "NORMAL"}
                                </span>
                            </div>

                            <div className="vjs-faceplate-body">
                                {pv !== undefined && (
                                    <section className="vjs-faceplate-card">
                                        <div className="vjs-faceplate-row">
                                            <span className="vjs-fp-label">PROCESS VALUE</span>
                                            <span className="vjs-fp-pv">
                                                {pv}{" "}
                                                <span className="vjs-fp-unit">{data.unit || ""}</span>
                                            </span>
                                        </div>

                                        {activeSp !== undefined && (
                                            <div className="vjs-faceplate-row vjs-fp-sp-row">
                                                <span className="vjs-fp-muted">Setpoint (SP)</span>
                                                <div className="vjs-fp-stepper">
                                                    <button
                                                        type="button"
                                                        className="vjs-fp-step-btn"
                                                        onClick={() => nudgeSp(-step)}
                                                        title={`Decrease setpoint by ${step}`}
                                                    >
                                                        −
                                                    </button>
                                                    <span className="vjs-fp-mono vjs-fp-sp-val">
                                                        {activeSp} {data.unit || ""}
                                                    </span>
                                                    <button
                                                        type="button"
                                                        className="vjs-fp-step-btn"
                                                        onClick={() => nudgeSp(step)}
                                                        title={`Increase setpoint by ${step}`}
                                                    >
                                                        +
                                                    </button>
                                                </div>
                                            </div>
                                        )}

                                        {data.nroz && (
                                            <div className="vjs-faceplate-row">
                                                <span className="vjs-fp-muted">Normal Zone</span>
                                                <span className="vjs-fp-mono">
                                                    {data.nroz[0]}–{data.nroz[1]} {data.unit || ""}
                                                </span>
                                            </div>
                                        )}

                                        <MovingAnalogIndicator
                                            pv={pv}
                                            min={min}
                                            max={max}
                                            nroz={data.nroz}
                                            alarm={alarm}
                                        />
                                    </section>
                                )}

                                {Array.isArray(runtime.trend) && runtime.trend.length > 1 && (
                                    <section className="vjs-faceplate-card">
                                        <div className="vjs-faceplate-row">
                                            <span className="vjs-fp-label">30-MIN TREND</span>
                                            <span className="vjs-fp-muted">
                                                {String(data.tankType || data.pumpType || data.exchangerType || data.type)}
                                            </span>
                                        </div>
                                        <FaceplateTrend
                                            values={runtime.trend}
                                            min={min}
                                            max={max}
                                            nroz={data.nroz}
                                            sp={activeSp}
                                            unit={data.unit}
                                            strokeColor={hasAlarm ? alarmMeta.color : "#38404A"}
                                        />
                                    </section>
                                )}

                                <section className="vjs-faceplate-section">
                                    <div className="vjs-faceplate-row">
                                        <span className="vjs-fp-label">OPERATING STATE</span>
                                        <span className="vjs-fp-state">{stateLabel}</span>
                                    </div>

                                    {controllable && (
                                        <>
                                            <div className="vjs-faceplate-row">
                                                <span className="vjs-fp-label">CONTROL MODE</span>
                                                <div className="vjs-fp-mode-toggle">
                                                    <button
                                                        type="button"
                                                        className={`vjs-fp-mode-btn ${runtime.controlMode === "AUTO" ? "is-active" : ""}`}
                                                        onClick={() => setControlMode(node.id, "AUTO")}
                                                    >
                                                        AUTO
                                                    </button>
                                                    <button
                                                        type="button"
                                                        className={`vjs-fp-mode-btn ${runtime.controlMode === "MAN" ? "is-active is-man" : ""}`}
                                                        onClick={() => setControlMode(node.id, "MAN")}
                                                    >
                                                        MAN
                                                    </button>
                                                </div>
                                            </div>

                                            <button
                                                type="button"
                                                className="vjs-fp-action-btn"
                                                disabled={interlockTripped}
                                                onClick={() => toggleEquipmentState(node.id, isValve)}
                                            >
                                                {isValve
                                                    ? (active ? "Close Valve" : "Open Valve")
                                                    : (active ? "Stop Equipment" : "Start Equipment")}
                                            </button>
                                        </>
                                    )}
                                </section>

                                {hasAlarm && (
                                    <section
                                        className="vjs-faceplate-alarm-box"
                                        style={{ borderColor: alarmMeta.color }}
                                    >
                                        <div
                                            className="vjs-fp-alarm-msg"
                                            style={{ color: alarmMeta.color }}
                                        >
                                            {runtime.alarmMessage || `${alarm} Alarm Condition`}
                                        </div>
                                        <div className="vjs-fp-alarm-actions">
                                            {!runtime.ack ? (
                                                <button
                                                    type="button"
                                                    className="vjs-fp-ack-btn"
                                                    style={{
                                                        backgroundColor: alarmMeta.color,
                                                        color: alarmMeta.textColor
                                                    }}
                                                    onClick={() => ackAlarm(node.id)}
                                                >
                                                    Acknowledge
                                                </button>
                                            ) : (
                                                <span className="vjs-fp-acked">Acknowledged</span>
                                            )}
                                            <button
                                                type="button"
                                                className="vjs-fp-clear-btn"
                                                onClick={() => clearAlarm(node.id, activeSp)}
                                            >
                                                Clear Upset
                                            </button>
                                        </div>
                                    </section>
                                )}
                            </div>

                            <div className="vjs-faceplate-footer">
                                MODE: {runtime.controlMode} · INTERLOCK: {runtime.interlock}
                            </div>
                        </div>
                    );
                }}
            </InspectorComponent>
        </aside>
    );
}
