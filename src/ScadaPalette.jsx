import { defineComponent } from 'vue';
import { PaletteComponent } from "@visuallyjs/browser-ui-vue";
import { EQUIPMENT_CATALOG, getCatalogItem } from "./constants";
import EquipmentGlyph from "./EquipmentGlyph";
const CATEGORIES = ["Fluid Handling", "Heating & Cooling", "ISA-5.1 Instrumentation"];
const ScadaPalette = defineComponent({
  name: "ScadaPalette",
  inheritAttrs: false,
  props: [],
  setup() {
    return () => {
      function dataGenerator(el) {
        const type = el.getAttribute("data-vjs-type") || "tank";
        const item = getCatalogItem(type);
        return {
          type,
          label: item?.label || type,
          width: item?.defaultWidth || 88,
          height: item?.defaultHeight || 80,
          ...(item?.defaultPayload || {})
        };
      }
      return <aside class="vjs-palette-dock" aria-label="ISA-5.1 Symbol Palette">
            <div class="vjs-palette-dock-header">
                <span>ISA-5.1 SYMBOLS</span>
                <span class="vjs-palette-dock-hint">Drag to canvas</span>
            </div>
            <div class="vjs-palette-dock-body">
                <PaletteComponent class="vjs-scada-palette-list" dataGenerator={dataGenerator}>{() => <>
                    {CATEGORIES.map(category => {
                const items = EQUIPMENT_CATALOG.filter(i => i.category === category);
                return <div class="vjs-palette-group" key={category}>
                                <div class="vjs-palette-group-title">{category}</div>
                                <div class="vjs-palette-grid">
                                    {items.map(item => <div key={item.type} data-vjs-type={item.type} class="vjs-palette-item" title={`Drag to add ${item.label}`}>
                                            <div class="vjs-palette-item-icon">
                                                <EquipmentGlyph type={item.type} instrumentFunction={item.defaultPayload?.function} loop={item.defaultPayload?.loop} width={38} height={34} />
                                            </div>
                                            <span class="vjs-palette-item-label">{item.label}</span>
                                        </div>)}
                                </div>
                            </div>;
              })}
                </>}</PaletteComponent>
            </div>
        </aside>;
    };
  }
});
export default ScadaPalette;
