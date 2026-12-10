import { useEffect, useRef, useState } from "react";
import { useVisuallyJsModel } from "@visuallyjs/browser-ui-react";
import type { ScadaDesignNodeData } from "./constants";
import { useScadaRuntime } from "./ScadaRuntimeContext";
import { SimulatedPlantHarness } from "./harness/SimulatedPlantHarness";
import {
    FAULT_PRESETS,
    type FaultPresetId,
    type HarnessStatus,
    type ScadaTelemetryHarness,
    type SimulationSpeed
} from "./harness/types";

const SPEEDS: SimulationSpeed[] = [1, 2, 5];

const INITIAL_STATUS: HarnessStatus = {
    running: false,
    speed: 1,
    activeFault: "normal",
    tickCount: 0
};

export default function HarnessControlBar() {
    const model = useVisuallyJsModel();
    const { getRuntimeSnapshot, applyTelemetryBatch, resetRuntime } = useScadaRuntime();
    const harnessRef = useRef<ScadaTelemetryHarness | null>(null);
    const modelRef = useRef(model);
    modelRef.current = model;

    const [status, setStatus] = useState<HarnessStatus>(INITIAL_STATUS);

    useEffect(() => {
        const harness = new SimulatedPlantHarness({
            getDesignMap: () => {
                const map: Record<string, ScadaDesignNodeData> = {};
                const currentModel = modelRef.current;
                if (currentModel) {
                    for (const node of currentModel.getNodes()) {
                        map[node.id] = node.data as ScadaDesignNodeData;
                    }
                }
                return map;
            },
            getRuntimeSnapshot,
            applyTelemetryBatch,
            resetRuntime,
            onStatusChange: next => setStatus(next)
        });

        harnessRef.current = harness;
        // Start simulation immediately upon entering Operate mode
        harness.start();

        return () => {
            harness.destroy();
            harnessRef.current = null;
        };
    }, [getRuntimeSnapshot, applyTelemetryBatch, resetRuntime]);

    const handleToggleRun = () => {
        const harness = harnessRef.current;
        if (!harness) return;
        if (status.running) {
            harness.stop();
        } else {
            harness.start();
        }
    };

    const handleStep = () => {
        harnessRef.current?.stepOnce();
    };

    const handleSpeed = (speed: SimulationSpeed) => {
        harnessRef.current?.setSpeed(speed);
    };

    const handleFault = (fault: FaultPresetId) => {
        harnessRef.current?.injectFault(fault);
    };

    const handleReset = () => {
        harnessRef.current?.reset();
    };

    return (
        <div className="vjs-harness-bar" role="region" aria-label="Plant Simulation Harness Controls">
            <div className="vjs-harness-group">
                <span className="vjs-harness-title">
                    <span className={`vjs-harness-dot ${status.running ? "is-running" : ""}`} />
                    SIMULATOR
                </span>

                <button
                    type="button"
                    className={`vjs-harness-btn ${status.running ? "is-active" : ""}`}
                    onClick={handleToggleRun}
                    title={status.running ? "Pause telemetry simulation" : "Resume telemetry simulation"}
                >
                    {status.running ? "Pause" : "Play"}
                </button>

                <button
                    type="button"
                    className="vjs-harness-btn"
                    onClick={handleStep}
                    title="Advance simulation by one tick"
                >
                    Step
                </button>

                <div className="vjs-harness-segmented" role="group" aria-label="Simulation speed">
                    {SPEEDS.map(spd => (
                        <button
                            key={spd}
                            type="button"
                            className={`vjs-harness-seg-btn ${status.speed === spd ? "is-active" : ""}`}
                            onClick={() => handleSpeed(spd)}
                        >
                            {spd}×
                        </button>
                    ))}
                </div>
            </div>

            <div className="vjs-harness-group vjs-harness-faults">
                <span className="vjs-harness-label">SCENARIO:</span>
                {FAULT_PRESETS.map(preset => (
                    <button
                        key={preset.id}
                        type="button"
                        className={`vjs-harness-preset-btn ${
                            status.activeFault === preset.id ? "is-active" : ""
                        } ${preset.id !== "normal" ? "is-fault" : ""}`}
                        onClick={() => handleFault(preset.id)}
                        title={preset.description}
                    >
                        {preset.label}
                    </button>
                ))}
            </div>

            <div className="vjs-harness-group">
                <span className="vjs-harness-ticks" title="Simulation ticks elapsed">
                    T+{status.tickCount}
                </span>
                <button
                    type="button"
                    className="vjs-harness-btn"
                    onClick={handleReset}
                    title="Restore initial baseline runtime snapshot"
                >
                    Reset
                </button>
            </div>
        </div>
    );
}
