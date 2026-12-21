import { defineComponent, shallowRef, triggerRef } from 'vue';
import { InspectorComponent, useSurface, EdgePropertyMappingsInspectorComponent } from "@visuallyjs/browser-ui-vue";
import { isEdge, isNode } from "@visuallyjs/browser-ui";
import { getCatalogItem, isValveType } from "./constants";
const INSTRUMENT_FUNCTIONS = [{
  value: "",
  label: "None"
}, {
  value: "I",
  label: "Indicator (I)"
}, {
  value: "R",
  label: "Recorder (R)"
}, {
  value: "C",
  label: "Controller (C)"
}, {
  value: "T",
  label: "Transmitter (T)"
}, {
  value: "S",
  label: "Switch (S)"
}];
/**
 * Engineering Inspector (shown in Edit P&ID mode).
 * Edits strictly design-time ISA-5.1 blueprint properties (tag, description, hardware subtype,
 * instrument loop/function, analog engineering limits, and edge lineType).
 */
const Inspector = defineComponent({
  name: "Inspector",
  inheritAttrs: false,
  props: [],
  setup() {
    const diagram = useSurface();
    const selection = shallowRef(null);
    function updateSelection(value) {
      selection.value = value;
      triggerRef(selection);
    }
    const renderSelection = (current, model) => {
      if (diagram.value != null && isNode(current)) {
        const node = current;
        const data = node.data;
        const catalog = getCatalogItem(data.type);
        const supportsAnalog = !isValveType(data.type);
        const hasAnalog = data.unit !== undefined;
        const updateNum = (field, raw) => {
          const val = parseFloat(raw);
          if (!Number.isNaN(val)) {
            model.updateNode(node, {
              [field]: val
            });
          }
        };
        const updateNroz = (index, raw) => {
          const val = parseFloat(raw);
          if (Number.isNaN(val)) return;
          const prev = data.nroz ? [data.nroz[0], data.nroz[1]] : [0, 100];
          prev[index] = val;
          model.updateNode(node, {
            nroz: prev
          });
        };
        const handleEnableAnalog = () => {
          model.updateNode(node, {
            sp: 50,
            unit: "%",
            min: 0,
            max: 100,
            nroz: [30, 80]
          });
        };
        return <div class="vjs-inspector-dock-inner">
                                <div class="vjs-inspector-header">
                                    <div class="vjs-inspector-title">
                                        <div class="vjs-inspector-kicker">EDIT EQUIPMENT</div>
                                        <h3>{data.tag || data.label || data.type}</h3>
                                    </div>
                                    <button type="button" class="close-button" onClick={() => model.clearSelection()} title="Clear selection">
                                        <svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round">
                                            <line x1="18" y1="6" x2="6" y2="18"></line>
                                            <line x1="6" y1="6" x2="18" y2="18"></line>
                                        </svg>
                                    </button>
                                </div>

                                <div class="vjs-inspector-properties">
                                    <div class="vjs-inspector-field">
                                        <label class="vjs-inspector-property-label">ISA Tag</label>
                                        <input type="text" value={data.tag ?? ""} placeholder="e.g. BLR-101" onInput={e => model.updateNode(node, {
                tag: e.target.value
              })} />
                                    </div>

                                    <div class="vjs-inspector-field">
                                        <label class="vjs-inspector-property-label">Description</label>
                                        <input type="text" value={data.label ?? ""} placeholder="Equipment description" onInput={e => model.updateNode(node, {
                label: e.target.value
              })} />
                                    </div>

                                    {data.type === "tank" && <div class="vjs-inspector-field">
                                            <label class="vjs-inspector-property-label">Tank Type</label>
                                            <select value={data.tankType ?? "Domed Roof"} onChange={e => model.updateNode(node, {
                tankType: e.target.value
              })}>
                                                <option value="Domed Roof">Domed Roof</option>
                                                <option value="Silo">Silo</option>
                                                <option value="Open Top">Open Top</option>
                                            </select>
                                        </div>}

                                    {data.type === "pump" && <div class="vjs-inspector-field">
                                            <label class="vjs-inspector-property-label">Pump Type</label>
                                            <select value={data.pumpType ?? "Centrifugal"} onChange={e => model.updateNode(node, {
                pumpType: e.target.value
              })}>
                                                <option value="Centrifugal">Centrifugal</option>
                                                <option value="Positive Displacement">Positive Displacement</option>
                                            </select>
                                        </div>}

                                    {data.type === "heat-exchanger" && <div class="vjs-inspector-field">
                                            <label class="vjs-inspector-property-label">Exchanger Type</label>
                                            <select value={data.exchangerType ?? "Shell & Tube"} onChange={e => model.updateNode(node, {
                exchangerType: e.target.value
              })}>
                                                <option value="Shell & Tube">Shell &amp; Tube</option>
                                                <option value="Plate">Plate</option>
                                                <option value="Reboiler">Reboiler</option>
                                            </select>
                                        </div>}

                                    {catalog?.isInstrument && <div class="vjs-inspector-row-2col">
                                            <div class="vjs-inspector-field">
                                                <label class="vjs-inspector-property-label">Function</label>
                                                <select value={data.function ?? "I"} onChange={e => model.updateNode(node, {
                  function: e.target.value
                })}>
                                                    {INSTRUMENT_FUNCTIONS.map(fn => <option key={fn.value} value={fn.value}>{fn.label}</option>)}
                                                </select>
                                            </div>
                                            <div class="vjs-inspector-field">
                                                <label class="vjs-inspector-property-label">Loop #</label>
                                                <input type="text" value={data.loop ?? "101"} onInput={e => model.updateNode(node, {
                  loop: e.target.value
                })} />
                                            </div>
                                        </div>}

                                    {supportsAnalog && <div class="vjs-inspector-divider">
                                            <div class="vjs-inspector-section-title">ANALOG ENGINEERING LIMITS</div>
                                            {hasAnalog ? <div class="vjs-inspector-analog-grid">
                                                    <div class="vjs-inspector-row-2col">
                                                        <div class="vjs-inspector-field">
                                                            <label class="vjs-inspector-property-label">Unit</label>
                                                            <input type="text" value={data.unit ?? ""} placeholder="°C, %, bar" onInput={e => model.updateNode(node, {
                      unit: e.target.value
                    })} />
                                                        </div>
                                                        <div class="vjs-inspector-field">
                                                            <label class="vjs-inspector-property-label">Default SP</label>
                                                            <input type="number" step="any" value={data.sp ?? ""} onInput={e => updateNum("sp", e.target.value)} />
                                                        </div>
                                                    </div>

                                                    <div class="vjs-inspector-row-2col">
                                                        <div class="vjs-inspector-field">
                                                            <label class="vjs-inspector-property-label">Scale Min</label>
                                                            <input type="number" step="any" value={data.min ?? 0} onInput={e => updateNum("min", e.target.value)} />
                                                        </div>
                                                        <div class="vjs-inspector-field">
                                                            <label class="vjs-inspector-property-label">Scale Max</label>
                                                            <input type="number" step="any" value={data.max ?? 100} onInput={e => updateNum("max", e.target.value)} />
                                                        </div>
                                                    </div>

                                                    <div class="vjs-inspector-row-2col">
                                                        <div class="vjs-inspector-field">
                                                            <label class="vjs-inspector-property-label">Normal Low</label>
                                                            <input type="number" step="any" value={data.nroz ? data.nroz[0] : ""} onInput={e => updateNroz(0, e.target.value)} />
                                                        </div>
                                                        <div class="vjs-inspector-field">
                                                            <label class="vjs-inspector-property-label">Normal High</label>
                                                            <input type="number" step="any" value={data.nroz ? data.nroz[1] : ""} onInput={e => updateNroz(1, e.target.value)} />
                                                        </div>
                                                    </div>
                                                </div> : <button type="button" class="vjs-fp-action-btn" onClick={handleEnableAnalog}>
                                                    + Bind Analog Process Variable
                                                </button>}
                                        </div>}
                                </div>
                            </div>;
      }
      if (diagram.value != null && isEdge(current)) {
        return <div class="vjs-inspector-dock-inner">
                                <div class="vjs-inspector-header">
                                    <div class="vjs-inspector-title">
                                        <div class="vjs-inspector-kicker">EDIT PIPING / SIGNAL</div>
                                        <h3>Line Properties</h3>
                                    </div>
                                    <button type="button" class="close-button" onClick={() => model.clearSelection()} title="Clear selection">
                                        <svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round">
                                            <line x1="18" y1="6" x2="6" y2="18"></line>
                                            <line x1="6" y1="6" x2="18" y2="18"></line>
                                        </svg>
                                    </button>
                                </div>
                                <div class="vjs-inspector-properties">
                                    <EdgePropertyMappingsInspectorComponent />
                                </div>
                            </div>;
      }
      return <div class="vjs-dock-empty">
                            <div class="vjs-dock-empty-title">P&amp;ID INSPECTOR</div>
                            <p class="vjs-dock-empty-desc">
                                Select an equipment symbol or pipe to configure its ISA-5.1 tag, hardware
                                subtype, analog engineering limits, or line type — or drag new symbols from
                                the left palette.
                            </p>
                        </div>;
    };
    return () => <aside class="vjs-right-dock" aria-label="P&ID Engineering Inspector">
            <InspectorComponent onUpdate:modelValue={updateSelection}>{() => selection.value != null ? renderSelection(selection.value, diagram.value.model) : null}</InspectorComponent>
        </aside>;
  }
});
export default Inspector;
