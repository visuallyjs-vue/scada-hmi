import {
    ALARM_META,
    isValveType,
    type AlarmLevel,
    type RuntimeDeviceState,
    type ScadaDesignNodeData
} from "../constants";
import { createDefaultRuntimeState, type TelemetryPatch } from "../ScadaRuntimeContext";
import type {
    FaultPresetId,
    HarnessStatus,
    ScadaTelemetryHarness,
    SimulationSpeed
} from "./types";

const BASE_TICK_MS = 1000;
const MAX_TREND_POINTS = 30;
const TANK_INTERLOCK_TRIP_PCT = 15;
const TANK_INTERLOCK_CLEAR_PCT = 22;

export interface SimulatedPlantHarnessConfig {
    getDesignMap: () => Record<string, ScadaDesignNodeData>;
    getRuntimeSnapshot: () => Record<string, RuntimeDeviceState>;
    applyTelemetryBatch: (batch: Record<string, TelemetryPatch>) => void;
    resetRuntime: () => void;
    onStatusChange?: (status: HarnessStatus) => void;
}

function clamp(value: number, min: number, max: number): number {
    return Math.max(min, Math.min(max, value));
}

function approach(current: number, target: number, rate: number): number {
    return current + (target - current) * rate;
}

function jitter(amplitude: number): number {
    return (Math.random() * 2 - 1) * amplitude;
}

function roundForSpan(value: number, min: number, max: number): number {
    const span = max - min;
    if (span >= 300) return Math.round(value);
    if (span <= 15) return Number(value.toFixed(2));
    return Number(value.toFixed(1));
}

function appendTrend(prevTrend: number[] | undefined, value: number): number[] {
    const base = Array.isArray(prevTrend) ? prevTrend : [];
    const next = [...base, value];
    return next.length > MAX_TREND_POINTS ? next.slice(next.length - MAX_TREND_POINTS) : next;
}

function evaluateAnalogAlarm(
    pv: number,
    design: ScadaDesignNodeData,
    prev: RuntimeDeviceState
): Pick<RuntimeDeviceState, "alarm" | "ack" | "alarmMessage"> {
    const nroz = design.nroz;
    if (!nroz) {
        return { alarm: "None", ack: true, alarmMessage: undefined };
    }

    const [low, high] = nroz;
    if (pv >= low && pv <= high) {
        return { alarm: "None", ack: true, alarmMessage: undefined };
    }

    const min = design.min ?? 0;
    const max = design.max ?? 100;
    const unit = design.unit ? ` ${design.unit}` : "";
    const isHigh = pv > high;
    const margin = isHigh ? Math.max(1, max - high) : Math.max(1, low - min);
    const excess = isHigh ? pv - high : low - pv;
    const ratio = excess / margin;

    let level: Exclude<AlarmLevel, "None">;
    if (ratio >= 0.55) {
        level = "Critical";
    } else if (ratio >= 0.3) {
        level = "High";
    } else if (ratio >= 0.12) {
        level = "Medium";
    } else {
        level = "Low";
    }

    const label = design.label || design.tag || design.id;
    let alarmMessage: string;
    if (level === "Critical") {
        alarmMessage = isHigh
            ? `HI-HI ${label} (> ${high}${unit})`
            : `LO-LO ${label} (< ${low}${unit})`;
    } else if (level === "High") {
        alarmMessage = isHigh
            ? `High ${label} (> ${high}${unit})`
            : `Low ${label} (< ${low}${unit})`;
    } else if (level === "Medium") {
        const sp = prev.sp ?? design.sp;
        const delta = sp !== undefined ? pv - sp : isHigh ? excess : -excess;
        const sign = delta >= 0 ? "+" : "";
        alarmMessage = `${isHigh ? "High" : "Low"} ${label} Deviation (${sign}${roundForSpan(delta, min, max)}${unit})`;
    } else {
        alarmMessage = isHigh
            ? `High ${label} Advisory (> ${high}${unit})`
            : `Low ${label} Advisory (< ${low}${unit})`;
    }

    // Preserve ack when alarm persists at same or lower priority (larger priority number)
    const escalated =
        prev.alarm === "None" ||
        ALARM_META[level].priority < ALARM_META[prev.alarm].priority;

    return {
        alarm: level,
        ack: escalated ? false : prev.ack,
        alarmMessage
    };
}

/**
 * Physically-coupled Area 01 Thermal Utility Loop simulator.
 */
export class SimulatedPlantHarness implements ScadaTelemetryHarness {
    private readonly config: SimulatedPlantHarnessConfig;
    private timerId: number | null = null;
    private running = false;
    private speed: SimulationSpeed = 1;
    private activeFault: FaultPresetId = "normal";
    private tickCount = 0;

    constructor(config: SimulatedPlantHarnessConfig) {
        this.config = config;
    }

    start(): void {
        if (this.running) return;
        this.running = true;
        this.scheduleTimer();
        this.emitStatus();
    }

    stop(): void {
        if (!this.running && this.timerId === null) return;
        this.running = false;
        this.clearTimer();
        this.emitStatus();
    }

    setSpeed(speed: SimulationSpeed): void {
        if (this.speed === speed) return;
        this.speed = speed;
        if (this.running) {
            this.scheduleTimer();
        }
        this.emitStatus();
    }

    injectFault(fault: FaultPresetId): void {
        this.activeFault = fault;
        this.emitStatus();
        // Run one immediate step so the operator sees immediate response even when paused
        this.stepOnce();
    }

    reset(): void {
        this.activeFault = "normal";
        this.tickCount = 0;
        this.config.resetRuntime();
        this.emitStatus();
    }

    stepOnce(): void {
        const designMap = this.config.getDesignMap();
        const runtimeMap = this.config.getRuntimeSnapshot();
        const batch: Record<string, TelemetryPatch> = {};

        const getRt = (id: string): RuntimeDeviceState => {
            const design = designMap[id];
            const isValve = design ? isValveType(design.type) : false;
            return runtimeMap[id] ?? createDefaultRuntimeState(isValve, design?.sp);
        };

        const handled = new Set<string>();

        // 1. Tank Level (TK-101) & Dry-Run Safety Interlock
        const tankDesign = designMap["tank-1"];
        const valve1Rt = getRt("valve-1");
        const pump1Rt = getRt("pump-1");
        let tankLevel = getRt("tank-1").pv ?? tankDesign?.sp ?? 75;

        if (tankDesign) {
            handled.add("tank-1");
            const prev = getRt("tank-1");
            const min = tankDesign.min ?? 0;
            const max = tankDesign.max ?? 100;
            const sp = prev.sp ?? tankDesign.sp ?? 75;

            let nextLevel: number;
            if (this.activeFault === "tank-low-interlock") {
                const drainStep = pump1Rt.state === "On" ? 6.5 : 3.5;
                nextLevel = tankLevel > 11 ? tankLevel - drainStep : 11 + jitter(0.4);
            } else {
                const pumpDraw = pump1Rt.state === "On" && valve1Rt.state === "Open" ? -0.35 : 0.25;
                nextLevel = approach(tankLevel, sp, 0.14) + pumpDraw + jitter(0.35);
            }

            tankLevel = roundForSpan(clamp(nextLevel, min, max), min, max);
            batch["tank-1"] = {
                pv: tankLevel,
                trend: appendTrend(prev.trend, tankLevel),
                ...evaluateAnalogAlarm(tankLevel, tankDesign, prev)
            };
        }

        // 2. Feed Pump (P-101) with Tank Low-Low Interlock
        const pumpDesign = designMap["pump-1"];
        let pumpRpm = pump1Rt.pv ?? pumpDesign?.sp ?? 1450;
        let pumpRunning = pump1Rt.state === "On";

        if (pumpDesign) {
            handled.add("pump-1");
            const min = pumpDesign.min ?? 0;
            const max = pumpDesign.max ?? 2000;
            const sp = pump1Rt.sp ?? pumpDesign.sp ?? 1450;

            let interlock = pump1Rt.interlock;
            let state = pump1Rt.state;

            if (tankLevel < TANK_INTERLOCK_TRIP_PCT) {
                interlock = "TRIPPED";
                state = "Off";
            } else if (
                interlock === "TRIPPED" &&
                tankLevel >= TANK_INTERLOCK_CLEAR_PCT &&
                this.activeFault !== "tank-low-interlock"
            ) {
                interlock = "OK";
                if (pump1Rt.controlMode === "AUTO") {
                    state = "On";
                }
            }

            pumpRunning = state === "On";
            const targetRpm = pumpRunning ? sp : 0;
            const rate = pumpRunning ? 0.3 : 0.45;
            const nextRpm = approach(pumpRpm, targetRpm, rate) + (pumpRunning ? jitter(6) : 0);
            pumpRpm = roundForSpan(clamp(nextRpm, min, max), min, max);

            const evalResult =
                interlock === "TRIPPED"
                    ? {
                        alarm: "Critical" as AlarmLevel,
                        ack: pump1Rt.alarm === "Critical" ? pump1Rt.ack : false,
                        alarmMessage: "Interlock Tripped: TK-101 Low-Low Level (< 15%)"
                    }
                    : evaluateAnalogAlarm(pumpRpm, pumpDesign, pump1Rt);

            batch["pump-1"] = {
                pv: pumpRpm,
                trend: appendTrend(pump1Rt.trend, pumpRpm),
                state,
                interlock,
                ...evalResult
            };
        }

        // 3. Flow Transmitter (FT-101) coupled to XV-101 and P-101
        const flowDesign = designMap["fi-1"];
        let flowPv = getRt("fi-1").pv ?? flowDesign?.sp ?? 72;

        if (flowDesign) {
            handled.add("fi-1");
            const prev = getRt("fi-1");
            const min = flowDesign.min ?? 0;
            const max = flowDesign.max ?? 100;
            const sp = prev.sp ?? flowDesign.sp ?? 72;
            const pumpSp = pump1Rt.sp ?? pumpDesign?.sp ?? 1450;
            const flowOpen = valve1Rt.state === "Open" && pumpRunning;

            let targetFlow: number;
            if (!flowOpen) {
                targetFlow = 0;
            } else if (this.activeFault === "flow-surge") {
                targetFlow = Math.min(max - 2, Math.max(sp + 19, 91));
            } else {
                const pumpFactor = pumpSp > 0 ? clamp(pumpRpm / pumpSp, 0, 1.35) : 1;
                targetFlow = sp * pumpFactor;
            }

            const nextFlow =
                approach(flowPv, targetFlow, flowOpen ? 0.25 : 0.4) + (flowOpen ? jitter(0.6) : 0);
            flowPv = roundForSpan(clamp(nextFlow, min, max), min, max);

            batch["fi-1"] = {
                pv: flowPv,
                trend: appendTrend(prev.trend, flowPv),
                ...evaluateAnalogAlarm(flowPv, flowDesign, prev)
            };
        }

        // 4. Heat Exchanger (HX-101) & Temp Indicator (TI-101)
        const hxDesign = designMap["hx-1"];
        let hxTemp = getRt("hx-1").pv ?? hxDesign?.sp ?? 65;

        if (hxDesign) {
            handled.add("hx-1");
            const prev = getRt("hx-1");
            const min = hxDesign.min ?? 20;
            const max = hxDesign.max ?? 120;
            const sp = prev.sp ?? hxDesign.sp ?? 65;
            const lowFlowPenalty = flowPv < 20 ? 14 : 0;
            const nextTemp = approach(hxTemp, sp + lowFlowPenalty, 0.16) + jitter(0.25);
            hxTemp = roundForSpan(clamp(nextTemp, min, max), min, max);

            batch["hx-1"] = {
                pv: hxTemp,
                trend: appendTrend(prev.trend, hxTemp),
                ...evaluateAnalogAlarm(hxTemp, hxDesign, prev)
            };
        }

        const tiDesign = designMap["ti-1"];
        if (tiDesign) {
            handled.add("ti-1");
            const prev = getRt("ti-1");
            const min = tiDesign.min ?? 20;
            const max = tiDesign.max ?? 120;
            const nextTi = roundForSpan(clamp(hxTemp + jitter(0.15), min, max), min, max);
            batch["ti-1"] = {
                pv: nextTi,
                trend: appendTrend(prev.trend, nextTi),
                ...evaluateAnalogAlarm(nextTi, tiDesign, prev)
            };
        }

        // 5. Boiler Furnace (BLR-101)
        const furnaceDesign = designMap["furnace-1"];
        let furnaceTemp = getRt("furnace-1").pv ?? furnaceDesign?.sp ?? 450;

        if (furnaceDesign) {
            handled.add("furnace-1");
            const prev = getRt("furnace-1");
            const min = furnaceDesign.min ?? 200;
            const max = furnaceDesign.max ?? 550;
            const sp = prev.sp ?? furnaceDesign.sp ?? 450;
            const burnerOn = prev.state === "On";

            let targetTemp: number;
            if (!burnerOn) {
                targetTemp = min + 20;
            } else if (this.activeFault === "furnace-overtemp") {
                targetTemp = Math.min(max - 10, 526);
            } else {
                targetTemp = sp;
            }

            const nextTemp = approach(furnaceTemp, targetTemp, burnerOn ? 0.2 : 0.15) + jitter(1.4);
            furnaceTemp = roundForSpan(clamp(nextTemp, min, max), min, max);

            batch["furnace-1"] = {
                pv: furnaceTemp,
                trend: appendTrend(prev.trend, furnaceTemp),
                ...evaluateAnalogAlarm(furnaceTemp, furnaceDesign, prev)
            };
        }

        // 6. Pressure Switch (PS-101)
        const piDesign = designMap["pi-1"];
        if (piDesign) {
            handled.add("pi-1");
            const prev = getRt("pi-1");
            const min = piDesign.min ?? 0;
            const max = piDesign.max ?? 8;
            const sp = prev.sp ?? piDesign.sp ?? 4.8;
            const thermalBoost = furnaceTemp > 480 ? ((furnaceTemp - 480) / 70) * 0.45 : 0;
            const currentPi = prev.pv ?? sp;
            const nextPi = approach(currentPi, sp + thermalBoost, 0.2) + jitter(0.03);
            const roundedPi = roundForSpan(clamp(nextPi, min, max), min, max);

            batch["pi-1"] = {
                pv: roundedPi,
                trend: appendTrend(prev.trend, roundedPi),
                ...evaluateAnalogAlarm(roundedPi, piDesign, prev)
            };
        }

        // 7. Product Mixer (MX-101)
        const mixerDesign = designMap["mixer-1"];
        if (mixerDesign) {
            handled.add("mixer-1");
            const prev = getRt("mixer-1");
            const min = mixerDesign.min ?? 0;
            const max = mixerDesign.max ?? 500;
            const sp = prev.sp ?? mixerDesign.sp ?? 360;
            const currentRpm = prev.pv ?? sp;
            const targetRpm = prev.state === "On" ? sp : 0;
            const nextRpm = approach(currentRpm, targetRpm, 0.22) + (prev.state === "On" ? jitter(2.5) : 0);
            const roundedRpm = roundForSpan(clamp(nextRpm, min, max), min, max);

            batch["mixer-1"] = {
                pv: roundedRpm,
                trend: appendTrend(prev.trend, roundedRpm),
                ...evaluateAnalogAlarm(roundedRpm, mixerDesign, prev)
            };
        }

        // 8. Cooling Tower (CT-101)
        const towerDesign = designMap["tower-1"];
        if (towerDesign) {
            handled.add("tower-1");
            const prev = getRt("tower-1");
            const min = towerDesign.min ?? 15;
            const max = towerDesign.max ?? 45;
            const sp = prev.sp ?? towerDesign.sp ?? 29;
            const currentTemp = prev.pv ?? sp;
            const targetTemp = prev.state === "On" ? sp : Math.min(max - 2, sp + 10);
            const nextTemp = approach(currentTemp, targetTemp, 0.18) + jitter(0.15);
            const roundedTemp = roundForSpan(clamp(nextTemp, min, max), min, max);

            batch["tower-1"] = {
                pv: roundedTemp,
                trend: appendTrend(prev.trend, roundedTemp),
                ...evaluateAnalogAlarm(roundedTemp, towerDesign, prev)
            };
        }

        // 9. Any additional user-added analog equipment from Edit P&ID mode
        for (const [id, design] of Object.entries(designMap)) {
            if (handled.has(id) || design.unit === undefined || design.sp === undefined) continue;
            const prev = getRt(id);
            const min = design.min ?? 0;
            const max = design.max ?? 100;
            const sp = prev.sp ?? design.sp;
            const current = prev.pv ?? sp;
            const target = prev.state === "On" ? sp : min;
            const span = Math.max(1, max - min);
            const next = approach(current, target, 0.2) + jitter(span * 0.005);
            const rounded = roundForSpan(clamp(next, min, max), min, max);

            batch[id] = {
                pv: rounded,
                trend: appendTrend(prev.trend, rounded),
                ...evaluateAnalogAlarm(rounded, design, prev)
            };
        }

        this.tickCount += 1;
        this.config.applyTelemetryBatch(batch);
        this.emitStatus();
    }

    getStatus(): HarnessStatus {
        return {
            running: this.running,
            speed: this.speed,
            activeFault: this.activeFault,
            tickCount: this.tickCount
        };
    }

    destroy(): void {
        this.clearTimer();
        this.running = false;
    }

    private scheduleTimer(): void {
        this.clearTimer();
        const intervalMs = Math.max(100, Math.round(BASE_TICK_MS / this.speed));
        this.timerId = window.setInterval(() => {
            this.stepOnce();
        }, intervalMs);
    }

    private clearTimer(): void {
        if (this.timerId !== null) {
            window.clearInterval(this.timerId);
            this.timerId = null;
        }
    }

    private emitStatus(): void {
        this.config.onStatusChange?.(this.getStatus());
    }
}
