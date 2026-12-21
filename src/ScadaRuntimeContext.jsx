import { defineComponent, shallowRef, computed, inject, provide } from 'vue';
/**
 * Initial static runtime snapshot for the Area 01 Thermal Utility Loop.
 * Separate from public/dataset.json (which holds pure design-time P&ID geometry & limits).
 * A future live harness, WebSocket, or OPC-UA adapter can push updates via applyTelemetryPatch / applyTelemetryBatch.
 */
export const INITIAL_RUNTIME_STATE = {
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
export function createDefaultRuntimeState(isValve, defaultSp) {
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
const ScadaRuntimeContext = Symbol("ScadaRuntimeContext");
function cloneRuntimeState(source) {
  const copy = {};
  for (const [id, state] of Object.entries(source)) {
    copy[id] = {
      ...state,
      trend: state.trend ? [...state.trend] : undefined
    };
  }
  return copy;
}
export const ScadaRuntimeProvider = defineComponent({
  name: "ScadaRuntimeProvider",
  inheritAttrs: false,
  props: ["initialMode", "initialRuntime"],
  setup(props, {
    slots
  }) {
    const mode = shallowRef(props.initialMode ?? "edit");
    const setMode = next => {
      mode.value = next;
    };
    const runtimeMap = shallowRef(cloneRuntimeState(props.initialRuntime ?? INITIAL_RUNTIME_STATE));
    const getRuntimeSnapshot = () => {
      return runtimeMap.value;
    };
    const resetRuntime = () => {
      runtimeMap.value = cloneRuntimeState(props.initialRuntime ?? INITIAL_RUNTIME_STATE);
    };
    const getDeviceRuntime = (id, isValve = false, defaultSp) => {
      return runtimeMap.value[id] ?? createDefaultRuntimeState(isValve, defaultSp);
    };
    const applyTelemetryPatch = (id, patch) => {
      runtimeMap.value = (prev => {
        const current = prev[id] ?? createDefaultRuntimeState(false);
        return {
          ...prev,
          [id]: {
            ...current,
            ...patch
          }
        };
      })(runtimeMap.value);
    };
    const applyTelemetryBatch = batch => {
      runtimeMap.value = (prev => {
        const next = {
          ...prev
        };
        for (const [id, patch] of Object.entries(batch)) {
          const current = next[id] ?? createDefaultRuntimeState(false);
          next[id] = {
            ...current,
            ...patch
          };
        }
        return next;
      })(runtimeMap.value);
    };
    const ackAlarm = id => {
      applyTelemetryPatch(id, {
        ack: true
      });
    };
    const ackAllAlarms = () => {
      runtimeMap.value = (prev => {
        const next = {};
        for (const [id, state] of Object.entries(prev)) {
          next[id] = state.alarm !== "None" ? {
            ...state,
            ack: true
          } : state;
        }
        return next;
      })(runtimeMap.value);
    };
    const clearAlarm = (id, resetPv) => {
      const patch = {
        alarm: "None",
        ack: true,
        alarmMessage: undefined
      };
      if (resetPv !== undefined) {
        patch.pv = resetPv;
      }
      applyTelemetryPatch(id, patch);
    };
    const toggleEquipmentState = (id, isValve) => {
      runtimeMap.value = (prev => {
        const current = prev[id] ?? createDefaultRuntimeState(isValve);
        if (current.interlock === "TRIPPED") return prev;
        const nextState = isValve ? current.state === "Open" ? "Closed" : "Open" : current.state === "On" ? "Off" : "On";
        // Manual operator command automatically places equipment into MAN override
        return {
          ...prev,
          [id]: {
            ...current,
            state: nextState,
            controlMode: "MAN"
          }
        };
      })(runtimeMap.value);
    };
    const setControlMode = (id, controlMode) => {
      applyTelemetryPatch(id, {
        controlMode
      });
    };
    const setRuntimeSetpoint = (id, sp) => {
      applyTelemetryPatch(id, {
        sp
      });
    };
    const value = computed(() => ({
      mode: mode.value,
      setMode,
      runtimeMap: runtimeMap.value,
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
    }));
    provide(ScadaRuntimeContext, value);
    return () => <>
            {slots.default?.()}
        </>;
  }
});
export function useScadaRuntime() {
  const ctx = inject(ScadaRuntimeContext);
  if (!ctx) {
    throw new Error("useScadaRuntime must be used inside a ScadaRuntimeProvider");
  }
  return ctx;
}
