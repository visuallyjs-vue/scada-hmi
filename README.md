# SCADA/HMI - VisuallyJs React

A SCADA/HMI diagram is a visual schematic and operational dashboard used by engineers and operators to design, monitor, and control industrial processes in real time.

This application provides a modern, **ANSI/ISA-101** & **ISA-5.1** compliant SCADA/HMI starter app built with VisuallyJs React rich JSX nodes, native `SparklineComponent` trends, and a physically-coupled plant telemetry simulator.

## Getting Started

```bash
npm install
npm run dev
```

Other scripts:
- `npm run build` — production Vite build (`dist/visuallyjs-react-scada-hmi.js`)
- `npm run lint` — run ESLint across the project
- `npm run preview` — preview the production build locally

---

## HMI ISA-101 Standard

The design of this app follows the **ANSI/ISA-101** High-Performance HMI standard (https://hmilibrary.com/standards/isa-101) and **ISA-18.2** alarm management principles:

### Visual & Color Philosophy
- **Cool Neutral Grayscale Baseline**: Uses the classic ISA-101 light-gray control-room canvas (`#D4D8DC`) with docked industrial chrome to minimize glare and operator fatigue.
- **Luminance Coding for Normal States (No Green)**: Running/open equipment renders with a light fill (`#F2F4F7`) while stopped/closed equipment recedes into dark gray (`#7E8792`).
- **Color Reserved for Abnormal States + Redundant Alarm Coding**: Saturated color appears exclusively for active alarms, always paired with a distinct geometric shape and priority number (`P1` Red Square, `P2` Orange Triangle, `P3` Yellow Diamond, `P4` Blue Circle), pulsing until acknowledged.
- **Contextual Analog Data**: Analog equipment pairs numeric readouts with **Moving Analog Indicators (MAIs)** showing Normal Operating Range Zones (NROZ) and interactive 30-point trend sparklines.

---

## Usage Guide

Use the **View Mode** switcher in the top-right of the `HierarchyBar` to switch between **Edit P&ID** (engineering/design time) and **Operate** (live runtime control room).

### 1. Edit P&ID Mode (Default)

Design and modify the process schematic in a calm, offline engineering workspace:
- **Symbol Palette (`ScadaPalette`)**: Drag and drop ISA-5.1 equipment from the left dock across three categories: *Fluid Handling* (Tanks, Pumps, Valves, Mixers, Fans, Compressors), *Heating & Cooling* (Heat Exchangers, Furnaces, Cooling Towers), and *ISA-5.1 Instrumentation* (Flow, Level, Pressure, Temperature, Analysis).
- **Piping & Signal Connections**: Connect equipment ports and assign line types (`process-major`, `process-minor`, `electrical`, `pneumatic`, `data-link`).
- **Blueprint Inspector (`Inspector`)**: Select any node or edge to edit its design-time metadata—`tag`, `label`, hardware subtype, engineering `unit`, default setpoint (`sp`), scale bounds (`min`/`max`), and Normal Operating Range Zone (`nroz`).
- **Offline Placeholders**: Analog readouts display dashed placeholders (`--- °C`) to make it visually unambiguous that live telemetry is offline.

### 2. Operate Mode (Live Control Room)

Switch to **Operate** in the `HierarchyBar` to enter the live operational view. The plant simulation starts ticking automatically on entry and pauses cleanly when switching back to **Edit P&ID**.

- **Global Alarm Banner (`AlarmBanner`)**:
  - Displays live alarm counts by ISA-18.2 priority (`P1` Critical, `P2` High, `P3` Medium, `P4` Low) and a live top-alarm ticker.
  - Click the ticker or any row in the expandable **ALARMS** drawer to select and focus that equipment on the canvas.
  - Click **ACK** or **ACK ALL** to acknowledge active alarms (stopping the pulse animation).
- **Level 2 Overview Canvas (`Level2Canvas`)**:
  - Read-only schematic displaying live Process Values (`PV`), compact on-canvas Moving Analog Indicators, dynamic tank liquid fill (`TK-101`), `M` manual-override badges, and priority alarm badges.
- **Level 3 Equipment Faceplate (`Faceplate`)**:
  - Click any equipment symbol to inspect and control it in the right dock:
    - **Process Value & Setpoint (`SP`)**: View live `PV`, NROZ limits, Moving Analog Indicator, and nudge the runtime `SP` up or down with the `−` / `+` stepper buttons.
    - **30-Min Trend (`SparklineComponent`)**: Powered by VisuallyJs's native `<SparklineComponent />`, locked to the instrument's full `min`/`max` engineering range. Displays the shaded NROZ `referenceBand`, live dashed `SP` `referenceLine`, trailing `last` point marker, and interactive hover scrub with formatted engineering units.
    - **Operating Controls**: Switch between `AUTO` and `MAN`, and issue **Start / Stop** or **Open / Close** commands. Issuing a manual command automatically switches the device to `MAN` and displays an `M` badge on the canvas. If a safety interlock is `TRIPPED`, the Start button is disabled until the interlock condition clears.
    - **Alarm Actions**: Acknowledge active alarms or click **Clear Upset** to reset the variable to its setpoint.

---

## Plant Simulation & Fault Scenarios

In **Operate** mode, a docked **Simulator** control bar (`HarnessControlBar`) appears at the bottom of the Level 2 canvas, backed by `SimulatedPlantHarness` (`src/harness/SimulatedPlantHarness.ts`).

### Playback Controls
- **Play / Pause**: Pause or resume live telemetry ticks.
- **Step**: Advance the plant simulation by exactly one tick (useful while paused).
- **Speed (`1×` / `2×` / `5×`)**: Adjust simulation cadence (`1000 ms`, `500 ms`, or `200 ms` per tick).
- **Reset**: Restore the initial baseline runtime snapshot (`INITIAL_RUNTIME_STATE`) and reset the tick counter (`T+0`).

### Built-In Scenarios
Select any scenario preset in the control bar to inject live plant conditions (triggers one immediate step so changes are visible even when paused):

| Scenario | Behavior |
|---|---|
| **Normal Plant** | All controllers smoothly track their setpoints within their normal operating range; active upsets settle back into NROZ and auto-clear. |
| **Furnace Overtemp (P1)** | Drives `BLR-101` firebox temperature toward `526 °C` (above the `410–475 °C` NROZ), raising a **P1 Critical** HI-HI alarm and elevating downstream `PS-101` pressure. |
| **Flow Surge (P3)** | Drives `FT-101` flow above its `55–80 m³/h` NROZ toward `91 m³/h`, raising a **High Flow** deviation alarm. |
| **Tank Low-Low Interlock** | Drains `TK-101` below `15%`, triggering a dry-run safety interlock (`interlock: "TRIPPED"`) that automatically stops `P-101`, disables its Start button in the Faceplate, and drops `FT-101` flow toward `0`. |

### Things to Try
1. **Live Sparkline Scrubbing & Setpoint Tracking**: Select `BLR-101` or `FT-101` in Operate mode, hover across the Faceplate sparkline to scrub historical values while ticks continue updating in-place, and click `−` / `+` on the Setpoint stepper to watch the dashed `SP` line move and the process value follow.
2. **Coupled Flow Loop**: Select `XV-101` (Outlet Valve) and click **Close Valve**. Notice the `M` manual-override badge appear on `XV-101`, while `FT-101` flow smoothly drops toward `0 m³/h` and raises a Low-Flow alarm.
3. **Safety Interlock Recovery**: Click **Tank Low-Low Interlock** and watch `TK-101` drain until `P-101` trips. Then switch back to **Normal Plant**—once `TK-101` refills above `22%`, `P-101`'s interlock clears and (if in `AUTO`) the pump restarts automatically.
4. **Custom Equipment**: Add a new analog instrument or tank in **Edit P&ID** mode, set its `sp`/`min`/`max`/`nroz`, and switch to **Operate** mode—the simulator automatically tracks newly added analog equipment too.

---

## Architecture: Design Time vs. Runtime

- **Design-Time Blueprint (`public/dataset.json` + VisuallyJs Model)**: Stores P&ID topology, node geometry, tags, and engineering limits (`sp`, `min`, `max`, `nroz`).
- **Ephemeral Runtime State (`ScadaRuntimeContext`)**: Holds live `pv`, runtime `sp`, 30-point `trend` ring buffers, `state`, `alarm`, `ack`, `controlMode`, and `interlock` cleanly separated from the blueprint.
- **Swappable Telemetry Transport (`src/harness/types.ts`)**: `SimulatedPlantHarness` implements the transport-agnostic `ScadaTelemetryHarness` interface and pushes updates via `applyTelemetryBatch`. To connect a real plant backend (WebSocket, MQTT, or OPC-UA), implement `ScadaTelemetryHarness` and swap it in without changing any UI components.

https://visuallyjs.com/demonstrations/scada-hmi

## Screenshots

### Operate Mode (Furnace Overtemp P1 Scenario & Level 3 Faceplate)

![SCADA/HMI Operate mode showing Furnace Overtemp P1 scenario, Level 3 Faceplate, and SparklineComponent trend](./screenshots/operate-mode.png)

### Edit P&ID Mode (Engineering Designer)

![SCADA/HMI Edit P&ID mode showing ISA-5.1 symbol palette and design-time blueprint inspector](./screenshots/edit-mode.png)
