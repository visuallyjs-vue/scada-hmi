import { defineComponent, shallowRef, watch, onMounted } from 'vue';
import { useSurface } from '@visuallyjs/browser-ui-vue';
import { useScadaRuntime } from "./ScadaRuntimeContext";
import { SimulatedPlantHarness } from "./harness/SimulatedPlantHarness";
import { FAULT_PRESETS } from "./harness/types";
const SPEEDS = [1, 2, 5];
const INITIAL_STATUS = {
  running: false,
  speed: 1,
  activeFault: "normal",
  tickCount: 0
};
const HarnessControlBar = defineComponent({
  name: "HarnessControlBar",
  inheritAttrs: false,
  props: [],
  setup() {
    const surface = useSurface();
    const plant = useScadaRuntime();
    const harnessRef = shallowRef(null);
    const status = shallowRef(INITIAL_STATUS);
    onMounted(() => watch([() => plant.value.getRuntimeSnapshot, () => plant.value.applyTelemetryBatch, () => plant.value.resetRuntime], (_, __, onCleanup) => {
      const harness = new SimulatedPlantHarness({
        getDesignMap: () => {
          const map = {};
          const currentModel = surface.value?.model;
          if (currentModel) {
            for (const node of currentModel.getNodes()) {
              map[node.id] = node.data;
            }
          }
          return map;
        },
        getRuntimeSnapshot: plant.value.getRuntimeSnapshot,
        applyTelemetryBatch: plant.value.applyTelemetryBatch,
        resetRuntime: plant.value.resetRuntime,
        onStatusChange: next => status.value = next
      });
      harnessRef.value = harness;
      // Start simulation immediately upon entering Operate mode
      harness.start();
      onCleanup(() => {
        harness.destroy();
        harnessRef.value = null;
      });
    }, {
      immediate: true,
      flush: "post"
    }));
    const handleToggleRun = () => {
      const harness = harnessRef.value;
      if (!harness) return;
      if (status.value.running) {
        harness.stop();
      } else {
        harness.start();
      }
    };
    const handleStep = () => {
      harnessRef.value?.stepOnce();
    };
    const handleSpeed = speed => {
      harnessRef.value?.setSpeed(speed);
    };
    const handleFault = fault => {
      harnessRef.value?.injectFault(fault);
    };
    const handleReset = () => {
      harnessRef.value?.reset();
    };
    return () => <div class="vjs-harness-bar" role="region" aria-label="Plant Simulation Harness Controls">
            <div class="vjs-harness-group">
                <span class="vjs-harness-title">
                    <span class={`vjs-harness-dot ${status.value.running ? "is-running" : ""}`} />
                    SIMULATOR
                </span>

                <button type="button" class={`vjs-harness-btn ${status.value.running ? "is-active" : ""}`} onClick={handleToggleRun} title={status.value.running ? "Pause telemetry simulation" : "Resume telemetry simulation"}>
                    {status.value.running ? "Pause" : "Play"}
                </button>

                <button type="button" class="vjs-harness-btn" onClick={handleStep} title="Advance simulation by one tick">
                    Step
                </button>

                <div class="vjs-harness-segmented" role="group" aria-label="Simulation speed">
                    {SPEEDS.map(spd => <button key={spd} type="button" class={`vjs-harness-seg-btn ${status.value.speed === spd ? "is-active" : ""}`} onClick={() => handleSpeed(spd)}>
                            {spd}×
                        </button>)}
                </div>
            </div>

            <div class="vjs-harness-group vjs-harness-faults">
                <span class="vjs-harness-label">SCENARIO:</span>
                {FAULT_PRESETS.map(preset => <button key={preset.id} type="button" class={`vjs-harness-preset-btn ${status.value.activeFault === preset.id ? "is-active" : ""} ${preset.id !== "normal" ? "is-fault" : ""}`} onClick={() => handleFault(preset.id)} title={preset.description}>
                        {preset.label}
                    </button>)}
            </div>

            <div class="vjs-harness-group">
                <span class="vjs-harness-ticks" title="Simulation ticks elapsed">
                    T+{status.value.tickCount}
                </span>
                <button type="button" class="vjs-harness-btn" onClick={handleReset} title="Restore initial baseline runtime snapshot">
                    Reset
                </button>
            </div>
        </div>;
  }
});
export default HarnessControlBar;
