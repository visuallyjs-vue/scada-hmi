import { defineComponent } from 'vue';
import { SurfaceProvider } from "@visuallyjs/browser-ui-vue";
import { ScadaRuntimeProvider, useScadaRuntime } from "./ScadaRuntimeContext";
import AlarmBanner from "./AlarmBanner";
import HierarchyBar from "./HierarchyBar";
import ScadaPalette from "./ScadaPalette";
import Level2Canvas from "./Level2Canvas";
import Faceplate from "./Faceplate";
import Inspector from "./Inspector";
const ScadaWorkstation = defineComponent({
  name: "ScadaWorkstation",
  inheritAttrs: false,
  props: ["url"],
  setup(props) {
    const plant = useScadaRuntime();
    return () => <div class="vjs-shmi-container">
            <SurfaceProvider>{() => <>
                {plant.value.mode === "operate" ? <AlarmBanner /> : <header class="vjs-design-banner">
                        <div class="vjs-design-banner-left">
                            <span class="vjs-design-pill">P&amp;ID DESIGNER</span>
                            <span class="vjs-design-title">AREA 01 · THERMAL UTILITY LOOP</span>
                        </div>
                        <div class="vjs-design-banner-meta">
                            ISA-101 / ISA-5.1 · GRID 20px · FIXED SYMBOL SCALE
                        </div>
                        <div class="vjs-design-banner-status">
                            RUNTIME: OFFLINE (EDIT MODE)
                        </div>
                    </header>}

                <HierarchyBar />

                <div class="vjs-shmi-workspace">
                    {plant.value.mode === "edit" && <ScadaPalette />}
                    <Level2Canvas url={props.url} />
                    <div style={{
              display: plant.value.mode === "operate" ? "contents" : "none"
            }}><Faceplate /></div>
                    <div style={{
              display: plant.value.mode === "edit" ? "contents" : "none"
            }}><Inspector /></div>
                </div>
            </>}</SurfaceProvider>
        </div>;
  }
});
const App = defineComponent({
  name: "App",
  inheritAttrs: false,
  props: ["url"],
  setup(props) {
    return () => <ScadaRuntimeProvider initialMode="edit">{() => <ScadaWorkstation url={props.url} />}</ScadaRuntimeProvider>;
  }
});
export default App;
