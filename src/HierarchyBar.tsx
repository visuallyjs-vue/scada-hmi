import { useEffect, useState } from "react";
import { useVisuallyJsModel } from "@visuallyjs/browser-ui-react";
import {
    EVENT_DESELECT,
    EVENT_SELECT,
    EVENT_SELECTION_CLEARED,
    isNode
} from "@visuallyjs/browser-ui";
import type { ScadaDesignNodeData } from "./constants";
import { useScadaRuntime } from "./ScadaRuntimeContext";

export default function HierarchyBar() {
    const model = useVisuallyJsModel();
    const { mode, setMode } = useScadaRuntime();
    const [selectedTag, setSelectedTag] = useState<string | null>(null);

    useEffect(() => {
        if (!model) return;
        const syncSelection = () => {
            const sel = model.getSelection();
            const firstNode = sel.getNodes()[0];
            if (firstNode && isNode(firstNode)) {
                const data = firstNode.data as ScadaDesignNodeData;
                setSelectedTag(data.tag || data.label || firstNode.id);
            } else {
                setSelectedTag(null);
            }
        };
        syncSelection();
        model.bind(EVENT_SELECT, syncSelection);
        model.bind(EVENT_DESELECT, syncSelection);
        model.bind(EVENT_SELECTION_CLEARED, syncSelection);
        return () => {
            model.unbind(EVENT_SELECT, syncSelection);
            model.unbind(EVENT_DESELECT, syncSelection);
            model.unbind(EVENT_SELECTION_CLEARED, syncSelection);
        };
    }, [model]);

    return (
        <div className="vjs-hierarchy-bar">
            <nav className="vjs-hierarchy-crumbs" aria-label="ISA-101 Display Hierarchy">
                <span className="vjs-crumb">L1 Plant</span>
                <span className="vjs-crumb-sep">/</span>
                <span className="vjs-crumb is-active">L2 Thermal Loop</span>
                {selectedTag && (
                    <>
                        <span className="vjs-crumb-sep">/</span>
                        <span className="vjs-crumb">L3 {selectedTag}</span>
                    </>
                )}
            </nav>

            <div className="vjs-mode-switcher">
                <span className="vjs-mode-label">View Mode:</span>
                <button
                    type="button"
                    className={`vjs-mode-btn ${mode === "operate" ? "is-active" : ""}`}
                    onClick={() => setMode("operate")}
                >
                    Operate
                </button>
                <button
                    type="button"
                    className={`vjs-mode-btn ${mode === "edit" ? "is-active" : ""}`}
                    onClick={() => setMode("edit")}
                >
                    Edit P&amp;ID
                </button>
            </div>
        </div>
    );
}
