import { useEffect, useState } from "react";
import { useVisuallyJsModel } from "@visuallyjs/browser-ui-react";
import {
    EVENT_DATA_LOAD_END,
    EVENT_DATA_UPDATED,
    EVENT_NODE_ADDED,
    EVENT_NODE_REMOVED,
    EVENT_NODE_UPDATED,
    type Node
} from "@visuallyjs/browser-ui";
import { ALARM_META, type AlarmLevel, type ScadaDesignNodeData } from "./constants";
import { useScadaRuntime } from "./ScadaRuntimeContext";
import { AlarmPriorityBadge } from "./MovingAnalogIndicator";

function formatUtcClock(date: Date): string {
    return date.toISOString().slice(11, 19) + " UTC";
}

export default function AlarmBanner() {
    const model = useVisuallyJsModel();
    const { runtimeMap, ackAlarm, ackAllAlarms } = useScadaRuntime();
    const [nodes, setNodes] = useState<Node[]>([]);
    const [drawerOpen, setDrawerOpen] = useState(false);
    const [clock, setClock] = useState<string>(() => formatUtcClock(new Date()));

    useEffect(() => {
        const timer = window.setInterval(() => {
            setClock(formatUtcClock(new Date()));
        }, 1000);
        return () => window.clearInterval(timer);
    }, []);

    useEffect(() => {
        if (!model) return;
        const sync = () => setNodes([...model.getNodes()]);
        sync();
        const events = [
            EVENT_DATA_LOAD_END,
            EVENT_DATA_UPDATED,
            EVENT_NODE_ADDED,
            EVENT_NODE_REMOVED,
            EVENT_NODE_UPDATED
        ] as const;
        events.forEach(ev => model.bind(ev, sync));
        return () => {
            events.forEach(ev => model.unbind(ev, sync));
        };
    }, [model]);

    const counts: Record<Exclude<AlarmLevel, "None">, number> = {
        Critical: 0,
        High: 0,
        Medium: 0,
        Low: 0
    };

    const activeAlarms: Array<{
        node: Node;
        data: ScadaDesignNodeData;
        level: Exclude<AlarmLevel, "None">;
        ack: boolean;
        message: string;
    }> = [];

    for (const node of nodes) {
        const rt = runtimeMap[node.id];
        if (!rt || rt.alarm === "None") continue;
        const level = rt.alarm;
        counts[level]++;
        activeAlarms.push({
            node,
            data: node.data as ScadaDesignNodeData,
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
    const priorityLevels: Array<Exclude<AlarmLevel, "None">> = ["Critical", "High", "Medium", "Low"];

    const handleFocusNode = (node: Node) => {
        if (!model) return;
        model.setSelection(node);
        setDrawerOpen(false);
    };

    return (
        <div className="vjs-alarm-banner-wrap">
            <header className="vjs-alarm-banner">
                <div className="vjs-alarm-counts">
                    <button
                        type="button"
                        className="vjs-alarm-drawer-toggle"
                        onClick={() => setDrawerOpen(o => !o)}
                        aria-expanded={drawerOpen}
                        title="Toggle Active Alarm List"
                    >
                        <span>ALARMS ({activeAlarms.length})</span>
                        <span className="vjs-caret">{drawerOpen ? "▴" : "▾"}</span>
                    </button>

                    {priorityLevels.map(level => {
                        const meta = ALARM_META[level];
                        const count = counts[level];
                        const isActive = count > 0;
                        return (
                            <button
                                type="button"
                                key={level}
                                className={`vjs-alarm-count-pill ${isActive ? "is-active" : ""}`}
                                style={isActive ? { backgroundColor: meta.color, color: meta.textColor } : undefined}
                                onClick={() => setDrawerOpen(o => !o)}
                                title={`${level} Priority Alarms (P${meta.priority})`}
                            >
                                P{meta.priority}: {count}
                            </button>
                        );
                    })}
                </div>

                <div className="vjs-alarm-ticker">
                    {topAlarm ? (
                        <>
                            <button
                                type="button"
                                className="vjs-alarm-ticker-btn"
                                onClick={() => handleFocusNode(topAlarm.node)}
                                title="Select alarming equipment"
                            >
                                <span
                                    className={`vjs-alarm-dot ${!topAlarm.ack ? "is-unack" : ""}`}
                                    style={{ backgroundColor: ALARM_META[topAlarm.level].color }}
                                />
                                <span className="vjs-alarm-ticker-tag">{topAlarm.data.tag || topAlarm.node.id}</span>
                                <span className="vjs-alarm-ticker-sep">·</span>
                                <span className="vjs-alarm-ticker-msg">{topAlarm.message}</span>
                            </button>
                            {!topAlarm.ack ? (
                                <button
                                    type="button"
                                    className="vjs-alarm-ack-btn"
                                    onClick={() => ackAlarm(topAlarm.node.id)}
                                >
                                    ACK
                                </button>
                            ) : (
                                <span className="vjs-alarm-acked-tag">[ACK]</span>
                            )}
                        </>
                    ) : (
                        <span className="vjs-alarm-normal-msg">
                            ALL PROCESS VARIABLES WITHIN NORMAL OPERATING RANGE
                        </span>
                    )}
                </div>

                <div className="vjs-alarm-clock">
                    UNIT-01 · {clock}
                </div>
            </header>

            {drawerOpen && (
                <div className="vjs-alarm-drawer" role="region" aria-label="Active Alarm List">
                    <div className="vjs-alarm-drawer-header">
                        <span>
                            ACTIVE ALARMS ({activeAlarms.length}) · {unackedCount} UNACKNOWLEDGED
                        </span>
                        <div className="vjs-alarm-drawer-actions">
                            {unackedCount > 0 && (
                                <button
                                    type="button"
                                    className="vjs-alarm-ack-btn"
                                    onClick={ackAllAlarms}
                                >
                                    ACK ALL
                                </button>
                            )}
                            <button
                                type="button"
                                className="vjs-alarm-close-btn"
                                onClick={() => setDrawerOpen(false)}
                            >
                                Close
                            </button>
                        </div>
                    </div>

                    {activeAlarms.length === 0 ? (
                        <div className="vjs-alarm-drawer-empty">
                            No active alarms. All equipment operating within normal bounds.
                        </div>
                    ) : (
                        <div className="vjs-alarm-drawer-list">
                            {activeAlarms.map(item => (
                                <div key={item.node.id} className="vjs-alarm-drawer-row">
                                    <button
                                        type="button"
                                        className="vjs-alarm-row-focus"
                                        onClick={() => handleFocusNode(item.node)}
                                    >
                                        <AlarmPriorityBadge alarm={item.level} ack={item.ack} size={18} />
                                        <span className="vjs-alarm-row-tag">
                                            {item.data.tag || item.node.id}
                                        </span>
                                        <span className="vjs-alarm-row-name">
                                            {item.data.label || item.data.type}
                                        </span>
                                        <span className="vjs-alarm-row-msg">{item.message}</span>
                                    </button>
                                    <div className="vjs-alarm-row-right">
                                        {!item.ack ? (
                                            <button
                                                type="button"
                                                className="vjs-alarm-ack-btn"
                                                onClick={() => ackAlarm(item.node.id)}
                                            >
                                                ACK
                                            </button>
                                        ) : (
                                            <span className="vjs-alarm-acked-tag">ACK</span>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
