import type { Node } from "@visuallyjs/browser-ui";
import type { JsxWrapperProps } from "@visuallyjs/browser-ui-react";
import {
    ALARM_META,
    getCatalogItem,
    isEquipmentActive,
    isValveType,
    type ScadaDesignNodeData
} from "./constants";
import { useScadaRuntime } from "./ScadaRuntimeContext";
import EquipmentGlyph from "./EquipmentGlyph";
import { AlarmPriorityBadge, MovingAnalogIndicator } from "./MovingAnalogIndicator";

export default function ScadaNode({ ctx }: { ctx: JsxWrapperProps<Node> }) {
    const { obj } = ctx;
    const data = obj.data as ScadaDesignNodeData;
    const { mode, getDeviceRuntime } = useScadaRuntime();

    const catalog = getCatalogItem(data.type);
    const width = Number(data.width) || catalog?.defaultWidth || 88;
    const height = Number(data.height) || catalog?.defaultHeight || 80;
    const isValve = isValveType(data.type);
    const isOperate = mode === "operate";

    const runtime = getDeviceRuntime(obj.id, isValve, data.sp);
    const active = isOperate ? isEquipmentActive(runtime) : true;
    const alarm = isOperate ? runtime.alarm : "None";
    const hasAlarm = alarm !== "None";
    const hasAnalog = data.unit !== undefined;
    const showManualBadge = isOperate && runtime.controlMode === "MAN";
    const pv = runtime.pv ?? data.sp;

    return (
        <div
            className={`vjs-scada-node ${isOperate ? "is-operate" : "is-edit"} ${hasAlarm ? `is-alarm-${alarm.toLowerCase()}` : ""}`}
            style={{ width, height }}
        >
            {/* Top ISA-5.1 Tag */}
            <div className="vjs-scada-node-tag">{data.tag || obj.id}</div>

            {/* Equipment Silhouette */}
            <div className="vjs-scada-node-glyph">
                <EquipmentGlyph
                    type={data.type}
                    active={active}
                    alarm={alarm}
                    instrumentFunction={data.function}
                    loop={data.loop}
                    tankLevelPct={pv}
                    showLiveFill={isOperate}
                />
            </div>

            {/* Top-Right Status Badges (Operate Mode Only) */}
            {isOperate && (hasAlarm || showManualBadge) && (
                <div className="vjs-scada-node-badges">
                    {showManualBadge && (
                        <span className="vjs-manual-badge" title="Manual Override (MAN)">
                            M
                        </span>
                    )}
                    {hasAlarm && <AlarmPriorityBadge alarm={alarm} ack={runtime.ack} size={22} />}
                </div>
            )}

            {/* Bottom Readout: Live PV + Mini MAI (Operate) or Dashed Placeholder (Edit) */}
            {hasAnalog && (
                <div
                    className={`vjs-scada-readout ${isOperate ? "is-live" : "is-placeholder"}`}
                    style={
                        isOperate && hasAlarm
                            ? { borderColor: ALARM_META[alarm].color }
                            : undefined
                    }
                >
                    {isOperate && pv !== undefined ? (
                        <>
                            <div className="vjs-scada-readout-val">
                                <span>{pv}</span>
                                <span className="vjs-scada-readout-unit">{data.unit}</span>
                            </div>
                            <MovingAnalogIndicator
                                pv={pv}
                                min={data.min}
                                max={data.max}
                                nroz={data.nroz}
                                alarm={alarm}
                                compact
                            />
                        </>
                    ) : (
                        <div className="vjs-scada-readout-placeholder">--- {data.unit}</div>
                    )}
                </div>
            )}

            {/* Discrete Valve State Label (Operate Mode Only) */}
            {!hasAnalog && isValve && isOperate && (
                <div className="vjs-scada-discrete-state">
                    {active ? "OPEN" : "CLOSED"}
                </div>
            )}
        </div>
    );
}
