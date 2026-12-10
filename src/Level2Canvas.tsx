import { useMemo, useRef } from "react";
import {
    ControlsComponent,
    GridBackgroundComponent,
    SurfaceComponent
} from "@visuallyjs/browser-ui-react";
import { createDiagramOptions } from "./diagram-options.tsx";
import modelOptions from "./model-options.ts";
import { useScadaRuntime } from "./ScadaRuntimeContext";
import HarnessControlBar from "./HarnessControlBar";

interface Level2CanvasProps {
    url?: string;
}

export default function Level2Canvas({ url }: Level2CanvasProps) {
    const { mode } = useScadaRuntime();
    const isEditModeRef = useRef<boolean>(mode === "edit");
    isEditModeRef.current = mode === "edit";

    const diagramOptions = useMemo(() => createDiagramOptions(isEditModeRef), []);

    return (
        <div className={`vjs-level2-canvas ${mode === "operate" ? "is-operate-mode" : "is-edit-mode"}`}>
            <div className="vjs-canvas-watermark">
                AREA 01 · THERMAL UTILITY LOOP · LEVEL 2 OVERVIEW
            </div>
            <SurfaceComponent options={diagramOptions} modelOptions={modelOptions} url={url}>
                <ControlsComponent />
                <GridBackgroundComponent />
            </SurfaceComponent>
            {mode === "operate" && <HarnessControlBar />}
        </div>
    );
}
