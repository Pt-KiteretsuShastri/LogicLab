# LogicLab

**Design, simulate, and explore digital circuits — from Boolean expressions to embedded execution.**

LogicLab is an open-source digital electronics workbench for ECE students and hardware/software enthusiasts. Build gate-level circuits in a schematic editor, inspect their logic states, generate truth tables, minimize Boolean functions, and explore an experimental bridge to an ESP32-S3.

## Why LogicLab?

Digital electronics is often taught through static truth tables and separate hardware labs. LogicLab brings Boolean algebra, graphical simulation and microcontroller experimentation into the same workspace. It is an educational behavioral simulator, not an analog or transistor-level SPICE tool.

## Features

| Area | What works in v0.1 |
| --- | --- |
| Schematic editor | Drag, wire, rename and duplicate components; undo/redo; project import/export and local autosave |
| Digital engine | Seven basic gates, unknown states, fan-out, half/full adder, 2:1 multiplexer, clock and rising-edge D flip-flop |
| Analysis | Truth tables (up to 8 inputs), sampled timing traces, feedback validation |
| Boolean algebra | 2–5 variable Gray-order K-map, don't-cares, Quine–McCluskey minimum SOP |
| Examples | Gate-level half adder, full-adder block, XOR built using NAND gates |
| Hardware | Experimental USB serial bridge and standalone netlist interpreter for ESP32-S3 (firmware source provided, physical validation pending) |

## Try it locally

Node.js 20+; no npm dependencies or backend required.

```sh
git clone https://github.com/Pt-KiteretsuShastri/LogicLab.git
cd LogicLab
node server.mjs
```

Open http://127.0.0.1:5173. The browser software simulator works without an ESP32. For hardware connections, use a desktop Chromium browser that supports Web Serial in a secure context.

Run the tests:

```sh
node --test tests/engine.test.mjs
```

Build a static deployment bundle:

```sh
node scripts/build.mjs
```

The `dist/` directory contains only browser assets. It can be deployed to a static host using build command `node scripts/build.mjs` and output directory `dist`.

## Engineering example: half adder

Select **Half adder** in Examples. Two binary input switches feed XOR and AND gates. Green wires indicate logic HIGH; gray indicates LOW; amber dashed wires indicate unknown values. The probes read Sum and Carry.

| A | B | Sum (XOR) | Carry (AND) |
|---|---|---|---|
| 0 | 0 | 0 | 0 |
| 0 | 1 | 1 | 0 |
| 1 | 0 | 1 | 0 |
| 1 | 1 | 0 | 1 |

Toggle either input and watch the circuit update. Select a component to inspect its properties; open Timing or K-map to explore the analysis tools.

## Architecture

```mermaid
flowchart TD
    UI[Schematic editor] --> E[Digital logic engine]
    E --> T[Truth tables and timing]
    UI --> B[Boolean minimizer]
    E --> C[Netlist compiler]
    C --> S[USB serial]
    S --> F[ESP32-S3 firmware]
    F --> G[LEDs and OLED]
```

- `src/app.mjs` — SVG editor, project state and analysis UI.
- `src/engine.mjs` — independently testable digital simulation and validation.
- `src/minimize.mjs` — Boolean minimization algorithm.
- `src/netlist.mjs` — validated standalone netlist compiler.
- `src/serial.mjs` — LL1 serial transport with request/response correlation.
- `firmware/LogicLabBridge/` — Arduino C++ firmware for ESP32-S3.
- `tests/` — 21 automated tests for gate behavior, DFF, validation, minimization and netlists.

## Hardware demonstration

A half-adder demo needs an ESP32-S3 development board, USB data cable, breadboard, jumper wires, and two LEDs (or a common-cathode RGB LED), each with its own 1 kΩ current-limiting resistor. An SSD1306 I2C OLED and two input switches are optional.

Read the [hardware guide](docs/HARDWARE.md) before wiring or flashing. Confirm your exact board pinout; do not ground an output or apply 5 V to GPIO.

**Mode A:** browser simulation sends selected probe output states to LED GPIOs.

**Mode B:** upload a small validated combinational netlist to the board; the firmware is designed to execute it in RAM independently of the browser with physical GPIO inputs.

Physical hardware has not been tested or firmware compiled for this release. A complete CPU, event-driven propagation delays, additional sequential circuits, and physical input reporting back to the browser remain roadmap items. The five-variable K-map is represented as a flattened Gray-order map.

## Roadmap

- [ ] Verify firmware build and perform hardware smoke tests.
- [ ] Add timing delays and improved sequential logic modeling.
- [ ] Expand combinational and sequential component library.
- [ ] Add educational challenges and a small CPU/assembler.
- [ ] Improve hardware integration, accessibility and end-to-end tests.

See [development notes](PROGRESS.md) for verified milestones and limitations.

## Contributing

Issues and focused pull requests are welcome. Add tests for each engine or protocol change; keep firmware-side validation independent of the browser, and identify hardware changes as unverified until tested on a board.

## License

[MIT](LICENSE)
