import type { ModelOptions } from "@visuallyjs/browser-ui";
import { getCatalogItem } from "./constants.ts";

let nextTagCounter = 201;

const modelOptions: ModelOptions = {
    modelLeftAttribute: "x",
    modelTopAttribute: "y",
    nodeFactory: (_model, type, data, continueCallback) => {
        const item = getCatalogItem(type);
        const prefix = item?.tagPrefix || "EQ";
        continueCallback(Object.assign(
            {
                tag: `${prefix}-${nextTagCounter++}`,
                label: item?.label || type,
                width: item?.defaultWidth || 88,
                height: item?.defaultHeight || 80
            },
            item?.defaultPayload || {},
            data
        ));
        return true;
    }
};

export default modelOptions;
