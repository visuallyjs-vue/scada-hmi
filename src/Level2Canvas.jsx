import { defineComponent, computed } from 'vue';
import { ControlsComponent, GridBackgroundComponent, SurfaceComponent } from "@visuallyjs/browser-ui-vue";
import { createDiagramOptions } from "./diagram-options.jsx";
import modelOptions from "./model-options.ts";
import { useScadaRuntime } from "./ScadaRuntimeContext";
import HarnessControlBar from "./HarnessControlBar";
const Level2Canvas = defineComponent({
  name: "Level2Canvas",
  inheritAttrs: false,
  props: ["url"],
  setup(props) {
    const plant = useScadaRuntime();
    const isEditModeRef = computed(() => plant.value.mode === "edit");
    const diagramOptions = computed(() => createDiagramOptions(isEditModeRef));
    return () => <div class={`vjs-level2-canvas ${plant.value.mode === "operate" ? "is-operate-mode" : "is-edit-mode"}`}>
            <div class="vjs-canvas-watermark">
                AREA 01 · THERMAL UTILITY LOOP · LEVEL 2 OVERVIEW
            </div>
            <SurfaceComponent options={diagramOptions.value} modelOptions={modelOptions} url={props.url}>{() => <>
                <ControlsComponent />
                <GridBackgroundComponent />
            </>}</SurfaceComponent>
            {plant.value.mode === "operate" && <HarnessControlBar />}
        </div>;
  }
});
export default Level2Canvas;
