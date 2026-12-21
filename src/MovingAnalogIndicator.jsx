import { defineComponent } from 'vue';
import { ALARM_META } from "./constants";
/**
 * ISA-101 Moving Analog Indicator (MAI):
 * Displays current PV pointer against the instrument scale (min..max) and Normal Operating Range Zone (NROZ).
 */
export const MovingAnalogIndicator = defineComponent({
  name: "MovingAnalogIndicator",
  inheritAttrs: false,
  props: ["pv", "min", "max", "nroz", "alarm", "compact"],
  setup(props) {
    return () => {
      const range = (props.max ?? 100) - (props.min ?? 0) || 1;
      const pct = Math.max(0, Math.min(1, (props.pv - (props.min ?? 0)) / range));
      const zone = props.nroz ?? [(props.min ?? 0) + range * 0.25, (props.min ?? 0) + range * 0.75];
      const nMin = Math.max(0, Math.min(1, (zone[0] - (props.min ?? 0)) / range));
      const nMax = Math.max(0, Math.min(1, (zone[1] - (props.min ?? 0)) / range));
      const viewW = props.compact ?? false ? 84 : 220;
      const viewH = props.compact ?? false ? 13 : 22;
      const trackW = viewW - 4;
      const trackY = props.compact ?? false ? 5 : 10;
      const trackH = props.compact ?? false ? 6 : 9;
      const px = 2 + pct * trackW;
      const nx = 2 + nMin * trackW;
      const nw = Math.max(2, (nMax - nMin) * trackW);
      const pointerColor = (props.alarm ?? "None") !== "None" ? ALARM_META[props.alarm ?? "None"].color : "#1F2933";
      const triHalf = props.compact ?? false ? 3 : 4;
      return <svg viewBox={`0 0 ${viewW} ${viewH}`} class={props.compact ?? false ? "vjs-mai-mini-svg" : "vjs-mai-svg"} aria-label="Moving Analog Indicator">
            <rect x="2" y={trackY} width={trackW} height={trackH} rx="1.5" fill="#B8BEC6" stroke="#7D8692" stroke-width="1" />
            <rect x={nx} y={trackY + 1} width={nw} height={trackH - 2} fill="#8E98A6" />
            <polygon points={`${px},${trackY - 1} ${px - triHalf},${trackY - (props.compact ?? false ? 4.5 : 7)} ${px + triHalf},${trackY - (props.compact ?? false ? 4.5 : 7)}`} fill={pointerColor} />
            <line x1={px} y1={trackY} x2={px} y2={trackY + trackH} stroke={pointerColor} stroke-width={props.compact ?? false ? 1.8 : 2} />
        </svg>;
    };
  }
});
/**
 * ISA-101 / ISA-18.2 redundant alarm badge (Color + Geometric Shape + Priority Number).
 */
export const AlarmPriorityBadge = defineComponent({
  name: "AlarmPriorityBadge",
  inheritAttrs: false,
  props: ["alarm", "ack", "size"],
  setup(props) {
    return () => {
      if (props.alarm === "None") return null;
      const meta = ALARM_META[props.alarm];
      return <svg width={props.size ?? 22} height={props.size ?? 22} viewBox="0 0 24 24" class={`vjs-alarm-badge ${!(props.ack ?? true) ? "is-unack" : ""}`} aria-label={`Priority ${meta.priority} ${props.alarm} Alarm`}>
            {meta.shape === "square" && <rect x="2" y="2" width="20" height="20" rx="2.5" fill={meta.color} stroke="#111111" stroke-width="1.4" />}
            {meta.shape === "triangle" && <polygon points="12,1.5 22.5,21 1.5,21" fill={meta.color} stroke="#111111" stroke-width="1.4" />}
            {meta.shape === "diamond" && <polygon points="12,1.5 22.5,12 12,22.5 1.5,12" fill={meta.color} stroke="#111111" stroke-width="1.4" />}
            {meta.shape === "circle" && <circle cx="12" cy="12" r="10.5" fill={meta.color} stroke="#111111" stroke-width="1.4" />}
            <text x="12" y={meta.shape === "triangle" ? "17.5" : "16"} text-anchor="middle" fill={meta.textColor} font-size="12" font-weight="800">
                {meta.priority}
            </text>
        </svg>;
    };
  }
});
