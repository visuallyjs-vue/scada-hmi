import { defineComponent, shallowRef, computed, triggerRef } from 'vue';
import { InspectorComponent, SparklineComponent, useSurface } from "@visuallyjs/browser-ui-vue";
import { isNode } from "@visuallyjs/browser-ui";
import { ALARM_META, isControllableEquipment, isEquipmentActive, isValveType } from "./constants";
import { useScadaRuntime } from "./ScadaRuntimeContext";
import { MovingAnalogIndicator } from "./MovingAnalogIndicator";
const FaceplateTrend = defineComponent({
  name: "FaceplateTrend",
  inheritAttrs: false,
  props: ["values", "min", "max", "nroz", "sp", "unit", "strokeColor"],
  setup(props) {
    const nrozLow = computed(() => props.nroz?.[0]);
    const nrozHigh = computed(() => props.nroz?.[1]);
    const options = computed(() => ({
      variant: "area",
      curve: "linear",
      strokeWidth: 1.8,
      strokeColor: props.strokeColor,
      fillColor: props.strokeColor,
      fillOpacity: 0.12,
      min: props.min,
      max: props.max,
      maxPoints: 30,
      referenceBand: nrozLow.value !== undefined && nrozHigh.value !== undefined ? {
        from: nrozLow.value,
        to: nrozHigh.value,
        color: "#8E98A6",
        opacity: 0.25
      } : undefined,
      referenceLine: props.sp !== undefined ? {
        value: props.sp,
        color: "#52606D",
        dashed: true
      } : undefined,
      markers: {
        last: true,
        radius: 2.5
      },
      valueFormatter: v => `${v}${props.unit ? ` ${props.unit}` : ""}`
    }));
    return () => <SparklineComponent class="vjs-faceplate-sparkline" data={props.values} options={options.value} interactive />;
  }
});
const Faceplate = defineComponent({
  name: "Faceplate",
  inheritAttrs: false,
  props: [],
  setup() {
    const diagram = useSurface();
    const plant = useScadaRuntime();
    const selection = shallowRef(null);
    function updateSelection(value) {
      selection.value = value;
      triggerRef(selection);
    }
    const renderSelection = current => {
      if (diagram.value == null || !current || !isNode(current)) {
        return <div class="vjs-dock-empty">
                                <div class="vjs-dock-empty-title">LEVEL 3 FACEPLATE</div>
                                <p class="vjs-dock-empty-desc">
                                    Select any equipment symbol on the Level 2 canvas to monitor live values,
                                    trends, interlocks, setpoints, and alarms.
                                </p>
                            </div>;
      }
      const node = current;
      const data = node.data;
      const isValve = isValveType(data.type);
      const controllable = isControllableEquipment(data.type);
      const runtime = plant.value.getDeviceRuntime(node.id, isValve, data.sp);
      const active = isEquipmentActive(runtime);
      const alarm = runtime.alarm;
      const hasAlarm = alarm !== "None";
      const alarmMeta = ALARM_META[alarm];
      const interlockTripped = runtime.interlock === "TRIPPED";
      const pv = runtime.pv ?? data.sp;
      const activeSp = runtime.sp ?? data.sp;
      const min = data.min ?? 0;
      const max = data.max ?? 100;
      const step = max - min >= 200 ? 10 : max - min <= 15 ? 0.5 : 1;
      const stateLabel = isValve ? active ? "OPEN" : "CLOSED" : active ? "RUNNING" : "STOPPED";
      const nudgeSp = delta => {
        if (activeSp === undefined) return;
        const next = Math.max(min, Math.min(max, Number((activeSp + delta).toFixed(2))));
        plant.value.setRuntimeSetpoint(node.id, next);
      };
      return <div class="vjs-faceplate">
                            <div class="vjs-faceplate-header" style={hasAlarm ? {
          backgroundColor: alarmMeta.color,
          color: alarmMeta.textColor
        } : undefined}>
                                <div>
                                    <div class="vjs-faceplate-tag">{data.tag || node.id}</div>
                                    <div class="vjs-faceplate-name">{data.label || data.type}</div>
                                </div>
                                <span class="vjs-faceplate-status-pill">
                                    {hasAlarm ? `P${alarmMeta.priority} ${alarmMeta.shortLabel}` : "NORMAL"}
                                </span>
                            </div>

                            <div class="vjs-faceplate-body">
                                {pv !== undefined && <section class="vjs-faceplate-card">
                                        <div class="vjs-faceplate-row">
                                            <span class="vjs-fp-label">PROCESS VALUE</span>
                                            <span class="vjs-fp-pv">
                                                {pv}{" "}
                                                <span class="vjs-fp-unit">{data.unit || ""}</span>
                                            </span>
                                        </div>

                                        {activeSp !== undefined && <div class="vjs-faceplate-row vjs-fp-sp-row">
                                                <span class="vjs-fp-muted">Setpoint (SP)</span>
                                                <div class="vjs-fp-stepper">
                                                    <button type="button" class="vjs-fp-step-btn" onClick={() => nudgeSp(-step)} title={`Decrease setpoint by ${step}`}>
                                                        −
                                                    </button>
                                                    <span class="vjs-fp-mono vjs-fp-sp-val">
                                                        {activeSp} {data.unit || ""}
                                                    </span>
                                                    <button type="button" class="vjs-fp-step-btn" onClick={() => nudgeSp(step)} title={`Increase setpoint by ${step}`}>
                                                        +
                                                    </button>
                                                </div>
                                            </div>}

                                        {data.nroz && <div class="vjs-faceplate-row">
                                                <span class="vjs-fp-muted">Normal Zone</span>
                                                <span class="vjs-fp-mono">
                                                    {data.nroz[0]}–{data.nroz[1]} {data.unit || ""}
                                                </span>
                                            </div>}

                                        <MovingAnalogIndicator pv={pv} min={min} max={max} nroz={data.nroz} alarm={alarm} />
                                    </section>}

                                {Array.isArray(runtime.trend) && runtime.trend.length > 1 && <section class="vjs-faceplate-card">
                                        <div class="vjs-faceplate-row">
                                            <span class="vjs-fp-label">30-MIN TREND</span>
                                            <span class="vjs-fp-muted">
                                                {String(data.tankType || data.pumpType || data.exchangerType || data.type)}
                                            </span>
                                        </div>
                                        <FaceplateTrend values={runtime.trend} min={min} max={max} nroz={data.nroz} sp={activeSp} unit={data.unit} strokeColor={hasAlarm ? alarmMeta.color : "#38404A"} />
                                    </section>}

                                <section class="vjs-faceplate-section">
                                    <div class="vjs-faceplate-row">
                                        <span class="vjs-fp-label">OPERATING STATE</span>
                                        <span class="vjs-fp-state">{stateLabel}</span>
                                    </div>

                                    {controllable && <>
                                            <div class="vjs-faceplate-row">
                                                <span class="vjs-fp-label">CONTROL MODE</span>
                                                <div class="vjs-fp-mode-toggle">
                                                    <button type="button" class={`vjs-fp-mode-btn ${runtime.controlMode === "AUTO" ? "is-active" : ""}`} onClick={() => plant.value.setControlMode(node.id, "AUTO")}>
                                                        AUTO
                                                    </button>
                                                    <button type="button" class={`vjs-fp-mode-btn ${runtime.controlMode === "MAN" ? "is-active is-man" : ""}`} onClick={() => plant.value.setControlMode(node.id, "MAN")}>
                                                        MAN
                                                    </button>
                                                </div>
                                            </div>

                                            <button type="button" class="vjs-fp-action-btn" disabled={interlockTripped} onClick={() => plant.value.toggleEquipmentState(node.id, isValve)}>
                                                {isValve ? active ? "Close Valve" : "Open Valve" : active ? "Stop Equipment" : "Start Equipment"}
                                            </button>
                                        </>}
                                </section>

                                {hasAlarm && <section class="vjs-faceplate-alarm-box" style={{
            borderColor: alarmMeta.color
          }}>
                                        <div class="vjs-fp-alarm-msg" style={{
              color: alarmMeta.color
            }}>
                                            {runtime.alarmMessage || `${alarm} Alarm Condition`}
                                        </div>
                                        <div class="vjs-fp-alarm-actions">
                                            {!runtime.ack ? <button type="button" class="vjs-fp-ack-btn" style={{
                backgroundColor: alarmMeta.color,
                color: alarmMeta.textColor
              }} onClick={() => plant.value.ackAlarm(node.id)}>
                                                    Acknowledge
                                                </button> : <span class="vjs-fp-acked">Acknowledged</span>}
                                            <button type="button" class="vjs-fp-clear-btn" onClick={() => plant.value.clearAlarm(node.id, activeSp)}>
                                                Clear Upset
                                            </button>
                                        </div>
                                    </section>}
                            </div>

                            <div class="vjs-faceplate-footer">
                                MODE: {runtime.controlMode} · INTERLOCK: {runtime.interlock}
                            </div>
                        </div>;
    };
    return () => <aside class="vjs-right-dock" aria-label="Level 3 Equipment Faceplate">
            <InspectorComponent onUpdate:modelValue={updateSelection}>{() => selection.value != null ? renderSelection(selection.value) : null}</InspectorComponent>
        </aside>;
  }
});
export default Faceplate;
