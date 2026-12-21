import { AnchorLocations, CONNECTOR_TYPE_ORTHOGONAL, DEFAULT, EVENT_CANVAS_CLICK, EVENT_TAP, PLUGIN_TYPE_LINE_CROSSINGS } from "@visuallyjs/browser-ui";
import { getEdgeMappings } from "./edge-mappings";
import ScadaNode from "./ScadaNode";
export function createDiagramOptions(isEditModeRef) {
  return {
    zoomToFit: true,
    grid: {
      size: {
        width: 20,
        height: 20
      }
    },
    plugins: [PLUGIN_TYPE_LINE_CROSSINGS],
    events: {
      [EVENT_CANVAS_CLICK]: surface => {
        surface.model.clearSelection();
      }
    },
    edges: {
      layerIndex: 0,
      allowUnattached: false,
      paintOutline: true,
      anchors: [AnchorLocations.Continuous, AnchorLocations.Continuous],
      propertyMappings: getEdgeMappings(),
      connector: {
        type: CONNECTOR_TYPE_ORTHOGONAL,
        options: {
          cornerRadius: 4
        }
      },
      types: {
        [DEFAULT]: {
          events: {
            [EVENT_TAP]: p => {
              p.model.setSelection(p.obj);
            }
          }
        }
      }
    },
    vertices: {
      dragOptions: {
        filter: () => isEditModeRef.value
      },
      nodeTypes: {
        [DEFAULT]: {
          events: {
            [EVENT_TAP]: p => {
              p.model.setSelection(p.obj);
            }
          },
          component: {
            inheritAttrs: false,
            setup(ctx) {
              return () => <ScadaNode ctx={{...ctx}} />;
            }
          }
        }
      }
    }
  };
}
