# Moozy camera node

A small solar camera that watches one enclosure at a wildlife rehab center.
When an animal moves, it wakes up, takes a photo, reads the temperature and
humidity, and sends it all to the Moozy app. The app already learns what
normal looks like for each animal; this node is the first step toward doing
that with cameras instead of manual check-ins.

## Parts

See [`BOM.csv`](../../BOM.csv) in the repo root.

## How it works

1. The XIAO ESP32S3 sleeps in deep sleep to save battery.
2. The PIR sensor sees motion and wakes it.
3. It takes a photo with the built-in camera and reads the SHT45.
4. It sends the photo and reading over Wi-Fi, or saves them to the microSD card if Wi-Fi is down.
5. It goes back to sleep. The solar panel charges the battery through the bq24074 during the day.

The Moozy app can already read Bluetooth sensors that use the standard
Environmental Sensing service and devices whose names start with `ESP`, so the
node's temperature and humidity can show up in the app straight away.

## Wiring (planned)

| From | To | Notes |
| --- | --- | --- |
| Solar panel + / − pads | bq24074 solar input + / − | Wires pass through a PG7 gland |
| LiPo battery (JST PH) | bq24074 BAT | |
| bq24074 OUT / GND | XIAO 5V / GND | Powers the board |
| SHT45 SDA / SCL | XIAO D4 (GPIO5) / D5 (GPIO6) | STEMMA QT cable, 3V3 power |
| PIR OUT | XIAO D1 (GPIO2) | Wake-up pin |
| PIR + / − | XIAO 3V3 / GND | |

D8 to D10 are used by the Sense board's microSD slot, so they stay free.

## Case

A 3D-printed PETG case with holes for the camera and the PIR lens, two cable
glands in the floor, four screw posts for the lid, a pocket on the lid for the
solar panel, and strap loops on the back for a fence post or tree. I don't
have a 3D printer, so the case gets printed at a makerspace if one is free, or
by a print service paid from the grant.

![Exploded view of the case and electronics](images/assembly-exploded.png)

The STEP assembly, source CAD and print files are in [`cad/`](cad/). The case
CAD was made with help from an AI assistant; [`cad/README.md`](cad/README.md)
says how.

## No custom PCB

Everything is off-the-shelf modules wired together, so there is no board to
route.
