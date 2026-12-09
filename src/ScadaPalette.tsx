import { PaletteComponent } from "@visuallyjs/browser-ui-react";
import type { BrowserElement } from "@visuallyjs/browser-ui";
import { EQUIPMENT_CATALOG, getCatalogItem } from "./constants";
import EquipmentGlyph from "./EquipmentGlyph";

const CATEGORIES: Array<"Fluid Handling" | "Heating & Cooling" | "ISA-5.1 Instrumentation"> = [
    "Fluid Handling",
    "Heating & Cooling",
    "ISA-5.1 Instrumentation"
];

export default function ScadaPalette() {
    function dataGenerator(el: BrowserElement) {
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

    return (
        <aside className="vjs-palette-dock" aria-label="ISA-5.1 Symbol Palette">
            <div className="vjs-palette-dock-header">
                <span>ISA-5.1 SYMBOLS</span>
                <span className="vjs-palette-dock-hint">Drag to canvas</span>
            </div>
            <div className="vjs-palette-dock-body">
                <PaletteComponent className="vjs-scada-palette-list" dataGenerator={dataGenerator}>
                    {CATEGORIES.map(category => {
                        const items = EQUIPMENT_CATALOG.filter(i => i.category === category);
                        return (
                            <div className="vjs-palette-group" key={category}>
                                <div className="vjs-palette-group-title">{category}</div>
                                <div className="vjs-palette-grid">
                                    {items.map(item => (
                                        <div
                                            key={item.type}
                                            data-vjs-type={item.type}
                                            className="vjs-palette-item"
                                            title={`Drag to add ${item.label}`}
                                        >
                                            <div className="vjs-palette-item-icon">
                                                <EquipmentGlyph
                                                    type={item.type}
                                                    instrumentFunction={item.defaultPayload?.function}
                                                    loop={item.defaultPayload?.loop}
                                                    width={38}
                                                    height={34}
                                                />
                                            </div>
                                            <span className="vjs-palette-item-label">{item.label}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        );
                    })}
                </PaletteComponent>
            </div>
        </aside>
    );
}
