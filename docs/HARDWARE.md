# ESP32-S3 half-adder bench guide

The browser experiment works on its own. The hardware prototype adds two observations: a browser probe can drive an LED, and a small gate-level circuit can be uploaded to RAM and evaluated from switches. This guide follows the shipped [firmware](../firmware/LogicLabBridge/LogicLabBridge.ino) and [compiler](../src/netlist.mjs). Physical results below are expected bench readings. Firmware compilation, flashing and measurements are pending.

## Parts and budget in India

Indicative December 2026 budget for one solderless build, excluding delivery. Choose a board with fitted headers and a USB data cable that matches its programming port. One four-lead common-cathode RGB LED supplies both indicators. Two discrete LEDs are an alternative.

| Component | Quantity | Budget |
| --- | ---: | ---: |
| ESP32-S3 development board, soldered headers | 1 | ₹736 |
| Solderless breadboard | 1 | ₹80 |
| Dupont jumper wires, matching board headers and breadboard | 1 pack | ₹49 |
| Four-lead common-cathode RGB LED | 1 | ₹10 |
| 1 kΩ, ¼ W through-hole resistors | 2 | ₹4 total |
| USB data cable | 1 | ₹100 |
| **Basic bridge total** | | **₹979** |
| Optional SSD1306 I²C OLED, 128×64, four pins, 3.3 V compatible | 1 | ₹167 |
| Optional normally open tactile buttons | 2 | ₹14 total |
| **With OLED and two buttons** | | **₹1,160** |

The board, jumper, display and button figures use Indian retail references. The LED, resistors and cable are small-quantity allowances. Shipping, pack sizes and board revisions change the total. A wide board can sit alongside the breadboard with female-to-male jumpers. Reusing an existing S3, cable, breadboard, LED, jumpers and resistors brings the basic demo's additional cost to **₹0**. Two removable jumpers can substitute for the buttons. [Board price](https://store.electrobot.co.in/family/esp32-s3-n16r8) · [Breadboard reference](https://www.radiomarket.in/collections/electronic-components) · [Display, buttons and jumper prices](https://geekobot.in/in/projects/pico-metronome-oled)

## Wiring

Disconnect USB before assembling or changing connections. Read GPIO numbers from the board silkscreen and check its exact pinout. Place each RGB LED lead in a separate breadboard row. Verify the common cathode and color leads against the LED datasheet. Use a separate **1 kΩ series resistor on each driven color**. [Espressif DevKitC-1 header reference](https://docs.espressif.com/projects/esp-dev-kits/en/latest/esp32s3/esp32-s3-devkitc-1/user_guide_v1.1.html)

| ESP32-S3 | Connect to | Purpose |
| --- | --- | --- |
| GND | Breadboard ground rail | Common ground |
| GPIO 4 | 1 kΩ resistor → red anode | Sum output |
| GPIO 5 | Separate 1 kΩ resistor → green anode | Carry output |
| Ground rail | RGB common cathode | Leave the blue anode open |
| GPIO 6 | A button or removable jumper to ground | Standalone input A |
| GPIO 7 | B button or removable jumper to ground | Standalone input B |
| 3V3, GND | OLED VCC, GND respectively | Optional display power |
| GPIO 8, GPIO 9 | OLED SDA, SCL respectively | Optional I²C bus |

For two discrete LEDs, connect each cathode to ground and use the same two resistor/anode paths. For buttons, choose contacts open at rest and connected only when pressed. GPIOs 6 and 7 use internal pull-ups in standalone mode. **Released/open = 1. Pressed/grounded = 0.** Only use switches on pins assigned as inputs. Keep 5 V away from all signal pins. The firmware's assignable set is 4–7 and 10–18, subject to the specific board's wiring. GPIOs 8/9 belong to the display and 19/20 serve native USB.

## Flash and connect

1. In Arduino IDE 2, install Espressif's **esp32** board package. Install **Adafruit SSD1306** and **Adafruit GFX Library** with their dependencies. The sketch includes the display libraries even when the display is omitted.
2. Open `firmware/LogicLabBridge/LogicLabBridge.ino`. Select your exact ESP32-S3 board profile and programming port. For a supported native-USB board, select the appropriate USB CDC on boot setting. The sketch defaults to a 128×64 SSD1306 at `0x3C`. Check the module label or address before changing `OLED_WIDTH`, `OLED_HEIGHT` or `OLED_ADDR`.
3. Click **Verify**, then **Upload** after a successful compile. Close the Arduino Serial Monitor to release the port.
4. In desktop Edge or Chrome, open the [HTTPS demo](https://logiclab.amishra91516.workers.dev/) or the localhost preview. Click **Connect ESP32** and choose the board's port. The handshake at **115200 baud** should display `LogicLab ESP32-S3 bridge v1`. A timeout points to the port, cable, firmware or CDC setting. [Web Serial API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Serial_API)

## Test the two modes

**Browser output.** Choose the gate-level **Half adder** example. Select the *Sum* probe and assign GPIO 4 in Properties. Assign *Carry* to GPIO 5. Toggle A and B in the browser. Click **Send output states** after each change. A high probe turns its LED channel on. An unknown probe is sent as low.

**Standalone.** Keep both probe mappings. Select the A and B component labels and assign GPIO 6 and GPIO 7. Click **Upload standalone netlist**. Look for `NETLIST_RUNNING` in the console before testing switches. Unmapped input tiles compile to the values they held at upload. Disconnecting the browser leaves the netlist executing while the board is powered. **Clear physical outputs** stops execution and releases driven outputs. Power loss erases the uploaded netlist.

| A switch | B switch | A, B | Expected red (Sum) | Expected green (Carry) |
| --- | --- | --- | ---: | ---: |
| Pressed | Pressed | 0, 0 | Off | Off |
| Pressed | Released | 0, 1 | On | Off |
| Released | Pressed | 1, 0 | On | Off |
| Released | Released | 1, 1 | Off | On |

If both channels stay dark, start with the ACK, the two probe mappings and LED polarity. A blank OLED alone does not establish whether the GPIO logic is working. If the table appears reversed, check the active-low switches and Sum/Carry color assignments.

## Wire protocol and boundaries

Requests are ASCII lines of the form `LL1 <sequence> <command> [payload]`. The board answers with `ACK` or `ERR`, the same request number and a message. The browser bridge pairs replies with requests and applies a timeout.

| Command | Meaning |
| --- | --- |
| `HELLO` | Identify the bridge |
| `OUT 4:1,5:0` | Apply one browser snapshot to mapped outputs |
| `LOAD I:6,I:7,X:0:1,A:0:1,P:4:2,P:5:3` | Stage and validate a gate-level half adder, then run it in RAM |
| `CLEAR` | Stop standalone execution and release driven pins |

Standalone accepts inputs, constants, probes and the seven basic gates. References point backward to computed signals. The compiler limits a circuit to 32 nodes and a 480-character netlist. Firmware limits each line to 511 characters before newline. Clocked logic, built-in adder blocks, the multiplexer and feedback exceed this interpreter's supported subset. Use the gate-level half-adder example for this bench test.
