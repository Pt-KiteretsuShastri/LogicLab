# Hardware integration — ESP32-S3

## Confirm your board

Use the exact manufacturer's ESP32-S3 development-board schematic/pinout. The app's conservative allowlist is GPIO 4–7 and 10–18, subject to your board's actual connections and availability. GPIO 8 and 9 are reserved for I2C OLED; GPIO 19/20 are reserved for native USB; avoid flash/PSRAM and strapping pins. Do not connect GPIO to 5 V. Unplug USB before changing wiring.

## Wiring

OLED: VCC -> 3.3 V, GND -> GND, SDA -> GPIO 8, SCL -> GPIO 9.

Common cathode RGB LED (example; identify leads from its datasheet):
- common cathode -> GND
- red anode -> 1 kΩ resistor -> GPIO 4
- green anode -> separate 1 kΩ resistor -> GPIO 5
- blue anode -> separate 1 kΩ resistor -> GPIO 6 (optional)
Never share a single resistor across channels. Confirm the common-cathode LED configuration before powering.

For standalone physical input, map an unused allowed GPIO (e.g. GPIO 7) to an input tile. The firmware enables INPUT_PULLUP; an unconnected input reads HIGH and a jumper from that input to GND reads LOW. Never ground a pin configured as an output. Only change connections with power disconnected.

## Flash

Use Arduino IDE 2.x and the official Espressif ESP32 Arduino core. Install Adafruit SSD1306 and Adafruit GFX libraries using Library Manager. Select the exact ESP32-S3 board and correct USB port, open firmware/LogicLabBridge/LogicLabBridge.ino, and enable USB CDC on boot if using native USB on an appropriate board. Compile first; if compilation succeeds, upload. The OLED default is 128x64 at 0x3C; adjust OLED_WIDTH, OLED_HEIGHT, OLED_ADDR macros to match your model. Close the Arduino serial monitor before connecting LogicLab.

## Mode A

Open LogicLab in desktop Chrome or Edge on localhost; Connect ESP32, choose the proper serial port and check HELLO acknowledgment. Open half adder, select Sum and Carry probes; assign GPIO 4 and 5. Toggle inputs and click Send output states. Expected behavior: 00 => 00, 01/10 => 10, 11 => 01 (Sum, Carry). Unknown signals are driven LOW by this bridge. Clear outputs before changing circuits or wiring.

## Mode B

Use the gate-level half-adder example. Map A/B to unused input GPIOs, or leave them unmapped to compile their present values as constants. Map both probes to unique GPIOs. Click Upload standalone netlist. ACK NETLIST_RUNNING means the firmware accepted the circuit; changing physical inputs should update the LED outputs without the browser. The circuit is volatile and not stored in flash. This initial implementation excludes sequential circuits and multi-output blocks. Clear physical outputs to stop execution. Disconnect does not stop standalone execution.

## Protocol

115200 baud, ASCII newline framing, max 511 characters excluding newline. Request format: LL1 <sequence> <command> [payload]. Responses: ACK or ERR, sequence, and message.
Commands: HELLO, OUT gpio:value[,gpio:value], LOAD row[,row], CLEAR.
Rows: C:bit, I:gpio, P:gpio:reference, N:reference, A/O/D/R/X/E:reference:reference. References must point strictly backward; P rows cannot drive other rows. Both firmware and compiler validate IDs, types, size and GPIO assignments. The firmware commits LOAD only after validation. No arbitrary commands, shell execution, or flash writes.

## Verification

Firmware is uncompiled and unflashed in this environment. Validate the exact pinout and verify each test in the hardware smoke-test sequence before relying on this design.
