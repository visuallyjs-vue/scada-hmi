import { defineComponent, shallowRef, watch, onMounted } from 'vue';
import { useSurface } from '@visuallyjs/browser-ui-vue';
import { EVENT_DESELECT, EVENT_SELECT, EVENT_SELECTION_CLEARED, isNode } from "@visuallyjs/browser-ui";
import { useScadaRuntime } from "./ScadaRuntimeContext";
const HierarchyBar = defineComponent({
  name: "HierarchyBar",
  inheritAttrs: false,
  props: [],
  setup() {
    const surface = useSurface();
    const plant = useScadaRuntime();
    const selectedTag = shallowRef(null);
    onMounted(() => watch([() => surface.value?.model], (_, __, onCleanup) => {
      if (!surface.value?.model) return;
      const syncSelection = () => {
        const sel = surface.value.model.getSelection();
        const firstNode = sel.getNodes()[0];
        if (firstNode && isNode(firstNode)) {
          const data = firstNode.data;
          selectedTag.value = data.tag || data.label || firstNode.id;
        } else {
          selectedTag.value = null;
        }
      };
      syncSelection();
      surface.value.model.bind(EVENT_SELECT, syncSelection);
      surface.value.model.bind(EVENT_DESELECT, syncSelection);
      surface.value.model.bind(EVENT_SELECTION_CLEARED, syncSelection);
      onCleanup(() => {
        surface.value.model.unbind(EVENT_SELECT, syncSelection);
        surface.value.model.unbind(EVENT_DESELECT, syncSelection);
        surface.value.model.unbind(EVENT_SELECTION_CLEARED, syncSelection);
      });
    }, {
      immediate: true,
      flush: "post"
    }));
    return () => <div class="vjs-hierarchy-bar">
            <nav class="vjs-hierarchy-crumbs" aria-label="ISA-101 Display Hierarchy">
                <span class="vjs-crumb">L1 Plant</span>
                <span class="vjs-crumb-sep">/</span>
                <span class="vjs-crumb is-active">L2 Thermal Loop</span>
                {selectedTag.value && <>
                        <span class="vjs-crumb-sep">/</span>
                        <span class="vjs-crumb">L3 {selectedTag.value}</span>
                    </>}
            </nav>

            <div class="vjs-mode-switcher">
                <span class="vjs-mode-label">View Mode:</span>
                <button type="button" class={`vjs-mode-btn ${plant.value.mode === "operate" ? "is-active" : ""}`} onClick={() => plant.value.setMode("operate")}>
                    Operate
                </button>
                <button type="button" class={`vjs-mode-btn ${plant.value.mode === "edit" ? "is-active" : ""}`} onClick={() => plant.value.setMode("edit")}>
                    Edit P&amp;ID
                </button>
            </div>
        </div>;
  }
});
export default HierarchyBar;
