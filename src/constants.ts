export const PROPERTY_LINE_TYPE = "lineType";

export const LINE_TYPE_PROCESS_MAJOR = "process-major";
export const LINE_TYPE_PROCESS_MINOR = "process-minor";
export const LINE_TYPE_ELECTRICAL = "electrical";
export const LINE_TYPE_PNEUMATIC = "pneumatic";
export const LINE_TYPE_DATA_LINK = "data-link";

export const ALL_LINE_TYPES = [
    LINE_TYPE_PROCESS_MAJOR,
    LINE_TYPE_PROCESS_MINOR,
    LINE_TYPE_ELECTRICAL,
    LINE_TYPE_PNEUMATIC,
    LINE_TYPE_DATA_LINK
];

export type AlarmLevel = "None" | "Low" | "Medium" | "High" | "Critical";
export type ViewMode = "operate" | "edit";
export type ControlMode = "AUTO" | "MAN";
export type InterlockState = "OK" | "TRIPPED";

/**
 * Pure design-time P&ID blueprint properties stored on VisuallyJs nodes (dataset.json).
 */
export interface ScadaDesignNodeData {
    id: string;
    type: string;
    category?: string;
    tag?: string;
    label?: string;
    // Hardware / ISA-5.1 design properties
    tankType?: "Silo" | "Domed Roof" | "Open Top";
    pumpType?: "Centrifugal" | "Positive Displacement";
    exchangerType?: "Shell & Tube" | "Plate" | "Reboiler";
    function?: "" | "I" | "R" | "C" | "T" | "S";
    loop?: string;
    // Engineering analog range & default setpoint
    unit?: string;
    sp?: number;
    min?: number;
    max?: number;
    nroz?: [number, number];
    [key: string]: unknown;
}

/**
 * Ephemeral runtime operational state held in ScadaRuntimeContext (separate from P&ID blueprint).
 */
export interface RuntimeDeviceState {
    pv?: number;
    sp?: number;
    trend?: number[];
    state: "Open" | "Closed" | "On" | "Off";
    alarm: AlarmLevel;
    ack: boolean;
    alarmMessage?: string;
    controlMode: ControlMode;
    interlock: InterlockState;
}

export const ALARM_META: Record<AlarmLevel, {
    priority: number;
    color: string;
    textColor: string;
    shape: "square" | "triangle" | "diamond" | "circle" | "none";
    shortLabel: string;
}> = {
    Critical: { priority: 1, color: "#D32F2F", textColor: "#FFFFFF", shape: "square", shortLabel: "CRIT" },
    High:     { priority: 2, color: "#F57C00", textColor: "#111111", shape: "triangle", shortLabel: "HIGH" },
    Medium:   { priority: 3, color: "#FBC02D", textColor: "#111111", shape: "diamond", shortLabel: "MED" },
    Low:      { priority: 4, color: "#1976D2", textColor: "#FFFFFF", shape: "circle", shortLabel: "LOW" },
    None:     { priority: 0, color: "transparent", textColor: "transparent", shape: "none", shortLabel: "NORM" }
};

export interface EquipmentCatalogItem {
    type: string;
    label: string;
    category: "Fluid Handling" | "Heating & Cooling" | "ISA-5.1 Instrumentation";
    tagPrefix: string;
    defaultWidth: number;
    defaultHeight: number;
    isValve?: boolean;
    isControllable?: boolean;
    isInstrument?: boolean;
    instrumentVariable?: string;
    defaultPayload?: Partial<ScadaDesignNodeData>;
}

export const EQUIPMENT_CATALOG: EquipmentCatalogItem[] = [
    // Fluid Handling
    { type: "tank", label: "Tank", category: "Fluid Handling", tagPrefix: "TK", defaultWidth: 100, defaultHeight: 112, defaultPayload: { tankType: "Domed Roof", unit: "%", min: 0, max: 100, sp: 75, nroz: [45, 85] } },
    { type: "pump", label: "Pump", category: "Fluid Handling", tagPrefix: "P", defaultWidth: 92, defaultHeight: 82, isControllable: true, defaultPayload: { pumpType: "Centrifugal", unit: "RPM", min: 0, max: 2000, sp: 1450, nroz: [1200, 1650] } },
    { type: "gate-valve", label: "Gate Valve", category: "Fluid Handling", tagPrefix: "XV", defaultWidth: 84, defaultHeight: 62, isValve: true, isControllable: true },
    { type: "globe-valve", label: "Globe Valve", category: "Fluid Handling", tagPrefix: "FV", defaultWidth: 84, defaultHeight: 62, isValve: true, isControllable: true },
    { type: "ball-valve", label: "Ball Valve", category: "Fluid Handling", tagPrefix: "XV", defaultWidth: 84, defaultHeight: 62, isValve: true, isControllable: true },
    { type: "butterfly-valve", label: "Butterfly Valve", category: "Fluid Handling", tagPrefix: "XV", defaultWidth: 84, defaultHeight: 62, isValve: true, isControllable: true },
    { type: "mixer", label: "Mixer", category: "Fluid Handling", tagPrefix: "MX", defaultWidth: 90, defaultHeight: 100, isControllable: true, defaultPayload: { unit: "RPM", min: 0, max: 500, sp: 360, nroz: [330, 400] } },
    { type: "fan", label: "Fan", category: "Fluid Handling", tagPrefix: "FN", defaultWidth: 84, defaultHeight: 80, isControllable: true },
    { type: "compressor", label: "Compressor", category: "Fluid Handling", tagPrefix: "C", defaultWidth: 84, defaultHeight: 80, isControllable: true },

    // Heating & Cooling
    { type: "heat-exchanger", label: "Heat Exchanger", category: "Heating & Cooling", tagPrefix: "HX", defaultWidth: 110, defaultHeight: 84, defaultPayload: { exchangerType: "Shell & Tube", unit: "°C", min: 20, max: 120, sp: 65, nroz: [55, 75] } },
    { type: "furnace", label: "Furnace", category: "Heating & Cooling", tagPrefix: "BLR", defaultWidth: 108, defaultHeight: 98, isControllable: true, defaultPayload: { unit: "°C", min: 200, max: 550, sp: 450, nroz: [410, 475] } },
    { type: "cooling-tower", label: "Cooling Tower", category: "Heating & Cooling", tagPrefix: "CT", defaultWidth: 92, defaultHeight: 106, isControllable: true, defaultPayload: { unit: "°C", min: 15, max: 45, sp: 29, nroz: [24, 32] } },

    // ISA-5.1 Instrumentation
    { type: "flow-instrument", label: "Flow Instrument", category: "ISA-5.1 Instrumentation", tagPrefix: "FT", defaultWidth: 76, defaultHeight: 76, isInstrument: true, instrumentVariable: "F", defaultPayload: { function: "T", loop: "101", unit: "m³/h", min: 0, max: 100, sp: 72, nroz: [55, 80] } },
    { type: "level-instrument", label: "Level Instrument", category: "ISA-5.1 Instrumentation", tagPrefix: "LT", defaultWidth: 76, defaultHeight: 76, isInstrument: true, instrumentVariable: "L", defaultPayload: { function: "T", loop: "101", unit: "%", min: 0, max: 100, sp: 75, nroz: [45, 85] } },
    { type: "pressure-instrument", label: "Pressure Instrument", category: "ISA-5.1 Instrumentation", tagPrefix: "PS", defaultWidth: 76, defaultHeight: 76, isInstrument: true, instrumentVariable: "P", defaultPayload: { function: "S", loop: "101", unit: "bar", min: 0, max: 8, sp: 4.8, nroz: [3.8, 5.6] } },
    { type: "temperature-instrument", label: "Temp Instrument", category: "ISA-5.1 Instrumentation", tagPrefix: "TI", defaultWidth: 76, defaultHeight: 76, isInstrument: true, instrumentVariable: "T", defaultPayload: { function: "I", loop: "101", unit: "°C", min: 20, max: 120, sp: 65, nroz: [55, 75] } },
    { type: "analysis-instrument", label: "Analysis Instrument", category: "ISA-5.1 Instrumentation", tagPrefix: "AI", defaultWidth: 76, defaultHeight: 76, isInstrument: true, instrumentVariable: "A", defaultPayload: { function: "I", loop: "101", unit: "pH", min: 0, max: 14, sp: 7.0, nroz: [6.5, 7.5] } }
];

export function getCatalogItem(type?: string): EquipmentCatalogItem | undefined {
    return EQUIPMENT_CATALOG.find(item => item.type === type);
}

export function isValveType(type?: string): boolean {
    return Boolean(getCatalogItem(type)?.isValve);
}

export function isControllableEquipment(type?: string): boolean {
    return Boolean(getCatalogItem(type)?.isControllable);
}

export function isEquipmentActive(runtime: RuntimeDeviceState): boolean {
    return runtime.state === "Open" || runtime.state === "On";
}
