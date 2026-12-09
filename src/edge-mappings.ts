import { ArrowOverlay, LabelOverlay } from "@visuallyjs/browser-ui";
import {
    LINE_TYPE_DATA_LINK,
    LINE_TYPE_ELECTRICAL,
    LINE_TYPE_PNEUMATIC,
    LINE_TYPE_PROCESS_MAJOR,
    LINE_TYPE_PROCESS_MINOR,
    PROPERTY_LINE_TYPE
} from "./constants";

export function getEdgeMappings() {
    return [
        {
            property: PROPERTY_LINE_TYPE,
            name: "Line Type",
            mappings: {
                [LINE_TYPE_PROCESS_MAJOR]: {
                    lineWidth: 3.5,
                    color: "#4A525D",
                    overlays: [
                        {
                            type: ArrowOverlay.type,
                            options: {
                                location: 0.52,
                                width: 10,
                                length: 10,
                                foldback: 1
                            }
                        }
                    ]
                },
                [LINE_TYPE_PROCESS_MINOR]: {
                    lineWidth: 2,
                    color: "#5C6570"
                },
                [LINE_TYPE_ELECTRICAL]: {
                    lineWidth: 1.6,
                    color: "#6E7784",
                    dashArray: "6 4"
                },
                [LINE_TYPE_PNEUMATIC]: {
                    lineWidth: 1.8,
                    color: "#6E7784",
                    overlays: [
                        {
                            type: LabelOverlay.type,
                            options: {
                                label: "//",
                                location: 0.25,
                                backgroundStyle: { fill: "transparent" },
                                rotatable: "strict"
                            }
                        },
                        {
                            type: LabelOverlay.type,
                            options: {
                                label: "//",
                                location: 0.75,
                                backgroundStyle: { fill: "transparent" },
                                rotatable: "strict"
                            }
                        }
                    ]
                },
                [LINE_TYPE_DATA_LINK]: {
                    lineWidth: 2.5,
                    color: "#6E7784",
                    dashArray: "2 4",
                    strokeLinecap: "round",
                    cssClass: "data-link-edge"
                }
            }
        }
    ];
}
