# SCADA/HMI - VisuallyJs React

A SCADA/HMI diagram is a visual schematic and operational dashboard used by engineers and operators to design, monitor, and control industrial processes in real time.

This application provides a modern, **ANSI/ISA-101** & **ISA-5.1** compliant SCADA/HMI starter app built with VisuallyJs React rich JSX nodes.

## HMI ISA-101 Standard

The design of this app follows the **ANSI/ISA-101** High-Performance HMI standard (https://hmilibrary.com/standards/isa-101) and **ISA-18.2** alarm management principles:

### Visual & Color Philosophy
- **Cool Neutral Grayscale Baseline**: Uses the classic ISA-101 light-gray control-room canvas (`#D4D8DC`) with docked industrial chrome to minimize glare and operator fatigue.
- **Luminance Coding for Normal States (No Green)**: Running/open equipment renders with a light fill (`#F2F4F7`) while stopped/closed equipment recedes into dark gray (`#7E8792`).
- **Color Reserved for Abnormal States + Redundant Alarm Coding**: Saturated color appears exclusively for active alarms, always paired with a distinct geometric shape and priority number (`P1` Red Square, `P2` Orange Triangle, `P3` Yellow Diamond, `P4` Blue Circle), pulsing until acknowledged.
- **Contextual Analog Data**: Analog equipment pairs numeric readouts with **Moving Analog Indicators (MAIs)** showing Normal Operating Range Zones (NROZ) and 30-minute trend sparklines.

### Architecture: Design Time vs. Runtime
- **Edit P&ID Mode (Default)**: Quiet engineering header, left-docked ISA-5.1 symbol palette (`ScadaPalette`), fixed-scale symbols, dashed binding placeholders (`--- °C`), and a design-time `Inspector` editing strictly blueprint metadata (`tag`, `label`, hardware subtype, `unit`, `sp`, `min`/`max`, `nroz`, pipe `lineType`).
- **Operate Mode**: Read-only `Level2Canvas`, top `AlarmBanner` with expandable Active Alarm List (`Ack` / `Ack All`), on-canvas mini MAI bars, dynamic tank fill, `M` manual-override badges, and a Level 3 `Faceplate` (`AUTO`/`MAN` switching, setpoint adjustment, Start/Stop, Open/Close, Acknowledge/Clear).
- **`ScadaRuntimeContext`**: Keeps ephemeral runtime telemetry (`pv`, `trend`, `state`, `alarm`, `ack`, `controlMode`, `interlock`) cleanly separated from the VisuallyJs P&ID blueprint (`public/dataset.json`), ready for a live simulation harness or WebSocket/OPC-UA feed.

https://visuallyjs.com/demonstrations/scada-hmi

## Screenshot

![SCADA/HMI editor screenshot](https://static.visuallyjs.com/img/app-card/scada-hmi-2400.png)
