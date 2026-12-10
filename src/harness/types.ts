export type FaultPresetId =
    | "normal"
    | "furnace-overtemp"
    | "flow-surge"
    | "tank-low-interlock";

export type SimulationSpeed = 1 | 2 | 5;

export interface HarnessStatus {
    running: boolean;
    speed: SimulationSpeed;
    activeFault: FaultPresetId;
    tickCount: number;
}

export interface FaultPresetOption {
    id: FaultPresetId;
    label: string;
    description: string;
}

export const FAULT_PRESETS: FaultPresetOption[] = [
    {
        id: "normal",
        label: "Normal Plant",
        description: "All controllers track setpoints within normal operating range"
    },
    {
        id: "furnace-overtemp",
        label: "Furnace Overtemp (P1)",
        description: "Drives BLR-101 firebox temperature into HI-HI Critical alarm"
    },
    {
        id: "flow-surge",
        label: "Flow Surge (P3)",
        description: "Causes FT-101 flow surge above upper NROZ limit"
    },
    {
        id: "tank-low-interlock",
        label: "Tank Low-Low Interlock",
        description: "Drains TK-101 below 15% and trips P-101 dry-run safety interlock"
    }
];

/**
 * Transport-agnostic runtime telemetry harness contract.
 * Implemented by SimulatedPlantHarness locally; can be swapped for WebSocket, MQTT, or OPC-UA feeds.
 */
export interface ScadaTelemetryHarness {
    start(): void;
    stop(): void;
    setSpeed(speed: SimulationSpeed): void;
    injectFault(fault: FaultPresetId): void;
    reset(): void;
    stepOnce(): void;
    getStatus(): HarnessStatus;
    destroy(): void;
}
