import { defineComponent, shallowRef, watch, onMounted, onUnmounted } from 'vue';
import { useSurface } from '@visuallyjs/browser-ui-vue';
import { EVENT_DATA_LOAD_END, EVENT_DATA_UPDATED, EVENT_NODE_ADDED, EVENT_NODE_REMOVED, EVENT_NODE_UPDATED } from "@visuallyjs/browser-ui";
import { ALARM_META } from "./constants";
import { useScadaRuntime } from "./ScadaRuntimeContext";
import { AlarmPriorityBadge } from "./MovingAnalogIndicator";
function formatUtcClock(date) {
  return date.toISOString().slice(11, 19) + " UTC";
}
const AlarmBanner = defineComponent({
  name: "AlarmBanner",
  inheritAttrs: false,
  props: [],
  setup() {
    const surface = useSurface();
    const plant = useScadaRuntime();
    const nodes = shallowRef([]);
    const drawerOpen = shallowRef(false);
    const clock = shallowRef(formatUtcClock(new Date()));
    onMounted(() => {
      const timer = window.setInterval(() => {
        clock.value = formatUtcClock(new Date());
      }, 1000);
      onUnmounted(() => window.clearInterval(timer));
    });
    onMounted(() => watch([() => surface.value?.model], (_, __, onCleanup) => {
      if (!surface.value?.model) return;
      const sync = () => nodes.value = [...surface.value.model.getNodes()];
      sync();
      const events = [EVENT_DATA_LOAD_END, EVENT_DATA_UPDATED, EVENT_NODE_ADDED, EVENT_NODE_REMOVED, EVENT_NODE_UPDATED];
      events.forEach(ev => surface.value.model.bind(ev, sync));
      onCleanup(() => {
        events.forEach(ev => surface.value.model.unbind(ev, sync));
      });
    }, {
      immediate: true,
      flush: "post"
    }));
    const handleFocusNode = node => {
      if (!surface.value?.model) return;
      surface.value.model.setSelection(node);
      drawerOpen.value = false;
    };
    return () => {
      const counts = {
        Critical: 0,
        High: 0,
        Medium: 0,
        Low: 0
      };
      const activeAlarms = [];
      for (const node of nodes.value) {
        const rt = plant.value.runtimeMap[node.id];
        if (!rt || rt.alarm === "None") continue;
        const level = rt.alarm;
        counts[level]++;
        activeAlarms.push({
          node,
          data: node.data,
          level,
          ack: rt.ack,
          message: rt.alarmMessage || `${level} Alarm Condition`
        });
      }
      // Sort: Unacknowledged first, then highest priority (P1 -> P4)
      activeAlarms.sort((a, b) => {
        const aUnack = a.ack ? 1 : 0;
        const bUnack = b.ack ? 1 : 0;
        if (aUnack !== bUnack) return aUnack - bUnack;
        return ALARM_META[a.level].priority - ALARM_META[b.level].priority;
      });
      const topAlarm = activeAlarms[0];
      const unackedCount = activeAlarms.filter(a => !a.ack).length;
      const priorityLevels = ["Critical", "High", "Medium", "Low"];
      return <div class="vjs-alarm-banner-wrap">
            <header class="vjs-alarm-banner">
                <div class="vjs-alarm-counts">
                    <button type="button" class="vjs-alarm-drawer-toggle" onClick={() => drawerOpen.value = !drawerOpen.value} aria-expanded={drawerOpen.value} title="Toggle Active Alarm List">
                        <span>ALARMS ({activeAlarms.length})</span>
                        <span class="vjs-caret">{drawerOpen.value ? "▴" : "▾"}</span>
                    </button>

                    {priorityLevels.map(level => {
              const meta = ALARM_META[level];
              const count = counts[level];
              const isActive = count > 0;
              return <button type="button" key={level} class={`vjs-alarm-count-pill ${isActive ? "is-active" : ""}`} style={isActive ? {
                backgroundColor: meta.color,
                color: meta.textColor
              } : undefined} onClick={() => drawerOpen.value = !drawerOpen.value} title={`${level} Priority Alarms (P${meta.priority})`}>
                                P{meta.priority}: {count}
                            </button>;
            })}
                </div>

                <div class="vjs-alarm-ticker">
                    {topAlarm ? <>
                            <button type="button" class="vjs-alarm-ticker-btn" onClick={() => handleFocusNode(topAlarm.node)} title="Select alarming equipment">
                                <span class={`vjs-alarm-dot ${!topAlarm.ack ? "is-unack" : ""}`} style={{
                  backgroundColor: ALARM_META[topAlarm.level].color
                }} />
                                <span class="vjs-alarm-ticker-tag">{topAlarm.data.tag || topAlarm.node.id}</span>
                                <span class="vjs-alarm-ticker-sep">·</span>
                                <span class="vjs-alarm-ticker-msg">{topAlarm.message}</span>
                            </button>
                            {!topAlarm.ack ? <button type="button" class="vjs-alarm-ack-btn" onClick={() => plant.value.ackAlarm(topAlarm.node.id)}>
                                    ACK
                                </button> : <span class="vjs-alarm-acked-tag">[ACK]</span>}
                        </> : <span class="vjs-alarm-normal-msg">
                            ALL PROCESS VARIABLES WITHIN NORMAL OPERATING RANGE
                        </span>}
                </div>

                <div class="vjs-alarm-clock">
                    UNIT-01 · {clock.value}
                </div>
            </header>

            {drawerOpen.value && <div class="vjs-alarm-drawer" role="region" aria-label="Active Alarm List">
                    <div class="vjs-alarm-drawer-header">
                        <span>
                            ACTIVE ALARMS ({activeAlarms.length}) · {unackedCount} UNACKNOWLEDGED
                        </span>
                        <div class="vjs-alarm-drawer-actions">
                            {unackedCount > 0 && <button type="button" class="vjs-alarm-ack-btn" onClick={plant.value.ackAllAlarms}>
                                    ACK ALL
                                </button>}
                            <button type="button" class="vjs-alarm-close-btn" onClick={() => drawerOpen.value = false}>
                                Close
                            </button>
                        </div>
                    </div>

                    {activeAlarms.length === 0 ? <div class="vjs-alarm-drawer-empty">
                            No active alarms. All equipment operating within normal bounds.
                        </div> : <div class="vjs-alarm-drawer-list">
                            {activeAlarms.map(item => <div key={item.node.id} class="vjs-alarm-drawer-row">
                                    <button type="button" class="vjs-alarm-row-focus" onClick={() => handleFocusNode(item.node)}>
                                        <AlarmPriorityBadge alarm={item.level} ack={item.ack} size={18} />
                                        <span class="vjs-alarm-row-tag">
                                            {item.data.tag || item.node.id}
                                        </span>
                                        <span class="vjs-alarm-row-name">
                                            {item.data.label || item.data.type}
                                        </span>
                                        <span class="vjs-alarm-row-msg">{item.message}</span>
                                    </button>
                                    <div class="vjs-alarm-row-right">
                                        {!item.ack ? <button type="button" class="vjs-alarm-ack-btn" onClick={() => plant.value.ackAlarm(item.node.id)}>
                                                ACK
                                            </button> : <span class="vjs-alarm-acked-tag">ACK</span>}
                                    </div>
                                </div>)}
                        </div>}
                </div>}
        </div>;
    };
  }
});
export default AlarmBanner;
