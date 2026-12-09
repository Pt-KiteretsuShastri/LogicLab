# LogicLab

A browser-based digital logic workbench for building gate-level circuits, tracing signals and exploring how a schematic can drive an ESP32-S3. The simulator runs entirely in the browser. Start with the half adder and toggle A or B to follow one input through an XOR gate and an AND gate.

[Open the live workbench](https://logiclab.amishra91516.workers.dev/) · [ESP32-S3 wiring and cost guide](docs/HARDWARE.md) · [MIT license](LICENSE)

![Live LogicLab half-adder schematic and truth table. A is high, B is low, Sum is high and Carry is low.](docs/half-adder.jpg)

## Try a circuit

1. Open **Half adder** under **Examples**. Toggle the small switch inside A. With B low, the Sum probe lights and Carry stays low. Toggle B as well and Carry lights instead. Dots mark branches on the same signal.
2. Open **Timing** to compare the most recent samples. **Step** advances a clock by one transition. **Run** repeats the step every 500 ms.
3. Open **K-map**, choose three variables and enter `1,3,5,7` as minterms. Their common bit is C, so the minimal sum of products is **C**. The K-map takes its own minterm list.
4. To start a design, choose **+ New**, add parts from the palette, then click an output port followed by an input port. Select a component to rename or duplicate it. **Export** saves a JSON project. **Import** reopens it. The browser also autosaves the current circuit on this origin.

| Inputs A, B | Sum (XOR) | Carry (AND) |
| --- | ---: | ---: |
| 0, 0 | 0 | 0 |
| 0, 1 | 1 | 0 |
| 1, 0 | 1 | 0 |
| 1, 1 | 0 | 1 |

## Workbench features

| Area | Implemented |
| --- | --- |
| Schematic editor | SVG gate symbols, inversion bubbles, orthogonal wires, fan-out junctions, pan, zoom, search and undo/redo |
| Simulation | Seven Boolean gates, half/full adders, 2:1 multiplexer, clock, rising-edge D flip-flop and three-valued logic (0, 1, X) |
| Analysis | Exhaustive truth tables for combinational designs with up to eight inputs, sampled traces for up to 12 signals and feedback diagnostics |
| Minimization | Gray-ordered maps for two to five variables, don't-cares, Quine–McCluskey prime implicants and a bounded minimum-cover search |
| Examples | Gate-level half adder, full-adder block and XOR built from NAND gates |
| Hardware prototype | Manual output snapshots over USB serial, plus a compiler and RAM interpreter for small standalone circuits |

## Run locally

Use Node.js 22 or 24 and npm. There are no package dependencies to install.

```sh
git clone https://github.com/Pt-KiteretsuShastri/LogicLab.git
cd LogicLab
npm start
```

Open [127.0.0.1:5173](http://127.0.0.1:5173/). On Windows, `start.cmd` is another way to launch the local server. Desktop Edge or Chrome with Web Serial is required only for the USB controls.

```sh
npm test
npm run build
```

The 21 automated tests exercise gate truth tables, unknown propagation, adders, the multiplexer, DFF edges, circuit validation, minimized covers and GPIO/netlist validation. The build copies the HTML and browser modules into `dist/`. Production only needs these files. The source server is for local development.

## Architecture and stack

| Module | Responsibility |
| --- | --- |
| [Editor](src/app.mjs) | HTML controls, SVG drawing, pointer input, project JSON, undo history and local storage |
| [Simulation](src/engine.mjs) | Validates nodes, ports and drivers, settles combinational gates, samples DFFs together on rising edges, then settles again |
| [Minimizer](src/minimize.mjs) | Combines adjacent implicants and selects a cover for the required minterms |
| [Netlist compiler](src/netlist.mjs) | Orders dependencies before consumers, checks the embedded subset and emits compact instructions |
| [USB transport](src/serial.mjs) | Frames LL1 commands over Web Serial and matches acknowledgments to request numbers |
| [ESP32-S3 firmware](firmware/LogicLabBridge/LogicLabBridge.ino) | Arduino C++ interpreter, GPIO I/O and optional SSD1306 display over I²C |
| [Checks](tests/engine.test.mjs) and [build](scripts/build.mjs) | Node's built-in test runner and filesystem APIs |

The editor, simulator, truth tables and timing traces share a circuit described by nodes and wires. The standalone compiler translates that same design into a restricted instruction set. The K-map tool solves a separate Boolean function entered by the user.

## Hardware status and limits

**Browser bridge.** Select a probe, assign an allowed GPIO, then click **Send output states**. This sends one snapshot. The firmware maps an unknown probe to a low output through the browser payload.

**Standalone.** Map the two half-adder inputs to GPIOs 6 and 7 and the probes to GPIOs 4 and 5. **Upload standalone netlist** sends the circuit to board RAM. The firmware is designed to evaluate physical inputs while powered, including after the browser disconnects. All probes need unique GPIOs. The compiler accepts up to 32 nodes built from inputs, probes and seven basic gates.

The firmware has yet to be compiled for a confirmed board variant or tested on a physical ESP32-S3. For the parts list, pin-by-pin setup, protocol and four-case bench test, see the [hardware guide](docs/HARDWARE.md).

The simulation models ideal digital behavior. Timing traces show sampled state, with no modeled gate propagation delays. Five-variable maps use a single Gray-ordered table. Browser storage is local to the device and origin. Export JSON to move a circuit between devices or between the local and hosted workbenches.

## Hosting

The public demo runs on Cloudflare Workers. To publish a prebuilt copy with an authenticated Cloudflare CLI, run `npm test`, `npm run build` and `cf deploy ./dist`. The package name selects the `logiclab` Worker. For Workers Builds, connect this repository, choose production branch `main`, use `npm test && npm run build` as the build command and `npx cf deploy ./dist` as the deployment command. [Cloudflare static directory deployment](https://developers.cloudflare.com/cf/projects/)

## Roadmap

- Compile the firmware for a documented board revision and publish measured results for all four input combinations.
- Add serial reconnection tests and physical input reporting in the browser.
- Model propagation delays and expand coverage of sequential circuits.
- Add paired four-variable planes for five-variable K-maps and more gate-level lab exercises.

Focused issues and pull requests are welcome. Include the smallest circuit that demonstrates the behavior and its expected outputs. [Development notes](PROGRESS.md)
