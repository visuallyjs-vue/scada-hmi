import { SurfaceProvider } from "@visuallyjs/browser-ui-react";
import { ScadaRuntimeProvider, useScadaRuntime } from "./ScadaRuntimeContext";
import AlarmBanner from "./AlarmBanner";
import HierarchyBar from "./HierarchyBar";
import ScadaPalette from "./ScadaPalette";
import Level2Canvas from "./Level2Canvas";
import Faceplate from "./Faceplate";
import Inspector from "./Inspector";

function ScadaWorkstation({ url }: { url?: string }) {
    const { mode } = useScadaRuntime();

    return (
        <div className="vjs-shmi-container">
            <SurfaceProvider>
                {mode === "operate" ? (
                    <AlarmBanner />
                ) : (
                    <header className="vjs-design-banner">
                        <div className="vjs-design-banner-left">
                            <span className="vjs-design-pill">P&amp;ID DESIGNER</span>
                            <span className="vjs-design-title">AREA 01 · THERMAL UTILITY LOOP</span>
                        </div>
                        <div className="vjs-design-banner-meta">
                            ISA-101 / ISA-5.1 · GRID 20px · FIXED SYMBOL SCALE
                        </div>
                        <div className="vjs-design-banner-status">
                            RUNTIME: OFFLINE (EDIT MODE)
                        </div>
                    </header>
                )}

                <HierarchyBar />

                <div className="vjs-shmi-workspace">
                    {mode === "edit" && <ScadaPalette />}
                    <Level2Canvas url={url} />
                    {mode === "operate" ? <Faceplate /> : <Inspector />}
                </div>
            </SurfaceProvider>
        </div>
    );
}

export default function App({ url }: { url?: string }) {
    return (
        <ScadaRuntimeProvider initialMode="edit">
            <ScadaWorkstation url={url} />
        </ScadaRuntimeProvider>
    );
}
