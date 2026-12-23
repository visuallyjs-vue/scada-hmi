---
documentationVersion: 1
visuallyjsVersion: 2
ready: true
---

# SCADA HMI in Vue

Build interactive SCADA/HMI displays with drag-and-drop industrial equipment, pumps, valves, tanks, pipework and instrumentation. Switch between design and operating modes to explore simulated process telemetry, equipment controls, alarms, historical trends and fault scenarios.

> **For coding agents.** This guide explains how the starter works and where to make changes. If you already have it running, jump to [Architecture](#architecture).

## Architecture

The model stores the plant design and equipment selection. A separate runtime holds operating mode, live readings and alarms. `Level2Canvas` stays mounted when the operator changes mode, keeping the selection in the same diagram.

[ScadaRuntimeContext](src/ScadaRuntimeContext.jsx) keeps `mode` and `runtimeMap` in shallow refs. The provider exposes the runtime through `provide` and `useScadaRuntime` retrieves it with `inject`.

## Project structure

- [App](src/App.jsx) composes the views and binds their inputs.
- [ScadaRuntimeContext.jsx](src/ScadaRuntimeContext.jsx) — `ScadaRuntimeProvider` provides mode, telemetry and alarm operations through `useScadaRuntime`.
- [Global styles](src/index.css) provide the entry point for the layout and theme.

## Initialisation

[main.jsx](src/main.jsx) installs `VisuallyJsPlugin` on the Vue app before mounting `App` on `root` in [index.html](index.html). [Vite](vite.config.js) compiles JSX with the Vue runtime. App receives `/dataset.json` as its URL. Serve the [sample](public/dataset.json) at the site root.

## Data model

The [sample dataset](public/dataset.json) includes these fields on its first node.

```json
{
  "id": "tank-1",
  "tag": "TK-101",
  "type": "tank",
  "label": "Water Storage Tank",
  "x": 60
}
```

The tank’s id identifies a diagram object. The equipment tag `TK-101` connects that object to runtime values. Rename a display label independently of the tag so the simulator continues to address the same tank.

## Rendering

The shared Level2Canvas stays mounted across mode changes. The engineering inspector and operator faceplate retain the selected equipment.

## User interactions

Select a tank and choose Operate. The workstation exposes the faceplate and alarm banner while retaining the canvas. Change the operating setpoint and inspect the live reading. Return to Edit to inspect the design value. The runtime change leaves the saved equipment definition intact.

## Custom functionality

[SimulatedPlantHarness](src/harness/SimulatedPlantHarness.ts) drives local telemetry and interlocks. A low tank can trip the pump.

## Extending the application

Change the storage tank label in [dataset.json](public/dataset.json), preserving `TK-101`. Reload and check the label in Edit. Switch to Operate and confirm the same tank still receives readings and opens its faceplate.

## Related documentation

See [Building a rich content app](https://visuallyjs.com/docs/apps/building-an-app?lib=vue) for component setup and [Adding interactivity](https://visuallyjs.com/docs/apps/adding-interactivity?lib=vue) for event handling.
