import {
    createContext,
    useCallback,
    useContext,
    useMemo,
    useRef,
    useState,
    type ReactNode
} from "react";
import type { ControlMode, RuntimeDeviceState, ViewMode } from "./constants";

export type TelemetryPatch = Partial<RuntimeDeviceState>;

/**
 * Initial static runtime snapshot for the Area 01 Thermal Utility Loop.
 * Separate from public/dataset.json (which holds pure design-time P&ID geometry & limits).
 * A future live harness, WebSocket, or OPC-UA adapter can push updates via applyTelemetryPatch / applyTelemetryBatch.
 */
export const INITIAL_RUNTIME_STATE: Record<string, RuntimeDeviceState> = {
    "tank-1": {
        pv: 74.2,
        trend: [71.0, 72.0, 72.5, 73.0, 73.4, 74.0, 74.2],
        state: "On",
        alarm: "None",
        ack: true,
        controlMode: "AUTO",
        interlock: "OK"
    },
    "valve-1": {
        state: "Open",
        alarm: "None",
        ack: true,
        controlMode: "AUTO",
        interlock: "OK"
    },
    "pump-1": {
        pv: 1450,
        trend: [1445, 1452, 1448, 1451, 1450, 1449, 1450],
        state: "On",
        alarm: "None",
        ack: true,
        controlMode: "AUTO",
        interlock: "OK"
    },
    "fi-1": {
        pv: 88.4,
        trend: [71.0, 73.0, 76.0, 80.0, 84.0, 86.5, 88.4],
        state: "On",
        alarm: "Medium",
        ack: false,
        alarmMessage: "High Flow Deviation (+16.4 m³/h)",
        controlMode: "AUTO",
        interlock: "OK"
    },
    "hx-1": {
        pv: 64.1,
        trend: [63.0, 63.5, 64.0, 64.2, 64.0, 64.1, 64.1],
        state: "On",
        alarm: "None",
        ack: true,
        controlMode: "AUTO",
        interlock: "OK"
    },
    "ti-1": {
        pv: 64.1,
        trend: [63.8, 64.0, 64.2, 64.1, 64.0, 64.1, 64.1],
        state: "On",
        alarm: "None",
        ack: true,
        controlMode: "AUTO",
        interlock: "OK"
    },
    "valve-2": {
        state: "Open",
        alarm: "None",
        ack: true,
        controlMode: "AUTO",
        interlock: "OK"
    },
    "furnace-1": {
        pv: 518.6,
        trend: [448.0, 455.0, 468.0, 482.0, 496.0, 510.0, 518.6],
        state: "On",
        alarm: "Critical",
        ack: false,
        alarmMessage: "HI-HI Firebox Temp (> 500 °C)",
        controlMode: "AUTO",
        interlock: "OK"
    },
    "pi-1": {
        pv: 4.82,
        trend: [4.75, 4.78, 4.80, 4.81, 4.80, 4.82, 4.82],
        state: "On",
        alarm: "None",
        ack: true,
        controlMode: "AUTO",
        interlock: "OK"
    },
    "mixer-1": {
        pv: 312,
        trend: [360, 355, 348, 338, 326, 318, 312],
        state: "On",
        alarm: "Low",
        ack: false,
        alarmMessage: "Low Agitator Speed (< 330 RPM)",
        controlMode: "AUTO",
        interlock: "OK"
    },
    "valve-3": {
        state: "Open",
        alarm: "None",
        ack: true,
        controlMode: "AUTO",
        interlock: "OK"
    },
    "tower-1": {
        pv: 28.4,
        trend: [28.8, 28.6, 28.5, 28.5, 28.4, 28.4, 28.4],
        state: "On",
        alarm: "None",
        ack: true,
        controlMode: "AUTO",
        interlock: "OK"
    }
};

export function createDefaultRuntimeState(isValve: boolean, defaultSp?: number): RuntimeDeviceState {
    return {
        pv: defaultSp,
        trend: defaultSp !== undefined ? [defaultSp, defaultSp, defaultSp, defaultSp, defaultSp] : undefined,
        state: isValve ? "Open" : "On",
        alarm: "None",
        ack: true,
        controlMode: "AUTO",
        interlock: "OK"
    };
}

export interface ScadaRuntimeContextValue {
    mode: ViewMode;
    setMode: (mode: ViewMode) => void;
    runtimeMap: Record<string, RuntimeDeviceState>;
    getRuntimeSnapshot: () => Record<string, RuntimeDeviceState>;
    getDeviceRuntime: (id: string, isValve?: boolean, defaultSp?: number) => RuntimeDeviceState;
    applyTelemetryPatch: (id: string, patch: TelemetryPatch) => void;
    applyTelemetryBatch: (batch: Record<string, TelemetryPatch>) => void;
    resetRuntime: () => void;
    ackAlarm: (id: string) => void;
    ackAllAlarms: () => void;
    clearAlarm: (id: string, resetPv?: number) => void;
    toggleEquipmentState: (id: string, isValve: boolean) => void;
    setControlMode: (id: string, controlMode: ControlMode) => void;
    setRuntimeSetpoint: (id: string, sp: number) => void;
}

const ScadaRuntimeContext = createContext<ScadaRuntimeContextValue | null>(null);

interface ScadaRuntimeProviderProps {
    initialMode?: ViewMode;
    initialRuntime?: Record<string, RuntimeDeviceState>;
    children: ReactNode;
}

function cloneRuntimeState(
    source: Record<string, RuntimeDeviceState>
): Record<string, RuntimeDeviceState> {
    const copy: Record<string, RuntimeDeviceState> = {};
    for (const [id, state] of Object.entries(source)) {
        copy[id] = {
            ...state,
            trend: state.trend ? [...state.trend] : undefined
        };
    }
    return copy;
}

export function ScadaRuntimeProvider({
    initialMode = "edit",
    initialRuntime = INITIAL_RUNTIME_STATE,
    children
}: ScadaRuntimeProviderProps) {
    const [mode, setMode] = useState<ViewMode>(initialMode);
    const [runtimeMap, setRuntimeMap] = useState<Record<string, RuntimeDeviceState>>(() =>
        cloneRuntimeState(initialRuntime)
    );
    const runtimeMapRef = useRef<Record<string, RuntimeDeviceState>>(runtimeMap);
    runtimeMapRef.current = runtimeMap;

    const getRuntimeSnapshot = useCallback((): Record<string, RuntimeDeviceState> => {
        return runtimeMapRef.current;
    }, []);

    const resetRuntime = useCallback(() => {
        setRuntimeMap(cloneRuntimeState(initialRuntime));
    }, [initialRuntime]);

    const getDeviceRuntime = useCallback(
        (id: string, isValve = false, defaultSp?: number): RuntimeDeviceState => {
            return runtimeMap[id] ?? createDefaultRuntimeState(isValve, defaultSp);
        },
        [runtimeMap]
    );

    const applyTelemetryPatch = useCallback((id: string, patch: TelemetryPatch) => {
        setRuntimeMap(prev => {
            const current = prev[id] ?? createDefaultRuntimeState(false);
            return {
                ...prev,
                [id]: { ...current, ...patch }
            };
        });
    }, []);

    const applyTelemetryBatch = useCallback((batch: Record<string, TelemetryPatch>) => {
        setRuntimeMap(prev => {
            const next = { ...prev };
            for (const [id, patch] of Object.entries(batch)) {
                const current = next[id] ?? createDefaultRuntimeState(false);
                next[id] = { ...current, ...patch };
            }
            return next;
        });
    }, []);

    const ackAlarm = useCallback((id: string) => {
        applyTelemetryPatch(id, { ack: true });
    }, [applyTelemetryPatch]);

    const ackAllAlarms = useCallback(() => {
        setRuntimeMap(prev => {
            const next: Record<string, RuntimeDeviceState> = {};
            for (const [id, state] of Object.entries(prev)) {
                next[id] = state.alarm !== "None" ? { ...state, ack: true } : state;
            }
            return next;
        });
    }, []);

    const clearAlarm = useCallback((id: string, resetPv?: number) => {
        const patch: TelemetryPatch = { alarm: "None", ack: true, alarmMessage: undefined };
        if (resetPv !== undefined) {
            patch.pv = resetPv;
        }
        applyTelemetryPatch(id, patch);
    }, [applyTelemetryPatch]);

    const toggleEquipmentState = useCallback((id: string, isValve: boolean) => {
        setRuntimeMap(prev => {
            const current = prev[id] ?? createDefaultRuntimeState(isValve);
            if (current.interlock === "TRIPPED") return prev;
            const nextState = isValve
                ? (current.state === "Open" ? "Closed" : "Open")
                : (current.state === "On" ? "Off" : "On");
            // Manual operator command automatically places equipment into MAN override
            return {
                ...prev,
                [id]: {
                    ...current,
                    state: nextState,
                    controlMode: "MAN"
                }
            };
        });
    }, []);

    const setControlMode = useCallback((id: string, controlMode: ControlMode) => {
        applyTelemetryPatch(id, { controlMode });
    }, [applyTelemetryPatch]);

    const setRuntimeSetpoint = useCallback((id: string, sp: number) => {
        applyTelemetryPatch(id, { sp });
    }, [applyTelemetryPatch]);

    const value = useMemo<ScadaRuntimeContextValue>(() => ({
        mode,
        setMode,
        runtimeMap,
        getRuntimeSnapshot,
        getDeviceRuntime,
        applyTelemetryPatch,
        applyTelemetryBatch,
        resetRuntime,
        ackAlarm,
        ackAllAlarms,
        clearAlarm,
        toggleEquipmentState,
        setControlMode,
        setRuntimeSetpoint
    }), [
        mode,
        runtimeMap,
        getRuntimeSnapshot,
        getDeviceRuntime,
        applyTelemetryPatch,
        applyTelemetryBatch,
        resetRuntime,
        ackAlarm,
        ackAllAlarms,
        clearAlarm,
        toggleEquipmentState,
        setControlMode,
        setRuntimeSetpoint
    ]);

    return (
        <ScadaRuntimeContext.Provider value={value}>
            {children}
        </ScadaRuntimeContext.Provider>
    );
}

export function useScadaRuntime(): ScadaRuntimeContextValue {
    const ctx = useContext(ScadaRuntimeContext);
    if (!ctx) {
        throw new Error("useScadaRuntime must be used inside a ScadaRuntimeProvider");
    }
    return ctx;
}
