"""Moozy camera node: case and assembly (build123d).

Run:  pip install build123d && python moozy_camera_node.py
Writes the STEP assembly and the STL print files next to this script.

Units are millimetres. Origin: centre of the case footprint, z = 0 at the
outside of the floor. -Y is the front (camera side).

The electronics are simplified blocks for checking fit. Sizes marked
"approx" should be checked against the real boards before printing.
"""
from pathlib import Path
from build123d import *

OUT = Path(__file__).parent

# ---- Case dimensions -------------------------------------------------------
L, W, H = 124.0, 76.0, 36.0      # outside of the base
WALL = 2.5                        # wall and floor thickness
LID_T = 3.0                       # lid plate thickness
LIP_H, LIP_W, CLEAR = 1.5, 1.5, 0.3
PANEL = (113.0, 66.0)             # Adafruit 5368 solar panel
PANEL_POCKET = (114.0, 67.0, 1.0)
POST_D, POST_HOLE = 7.0, 2.5      # posts for M3 self-tapping screws
LID_HOLE = 3.4
GLAND_HOLE = 12.5                 # Bud NG-9511 panel hole
CAM_HOLE, PIR_HOLE = 10.0, 12.0   # PIR dome: approx, measure first

inner_l, inner_w = L - 2 * WALL, W - 2 * WALL
post_xy = [(sx * (inner_l / 2 - POST_D / 2), sy * (inner_w / 2 - POST_D / 2))
           for sx in (-1, 1) for sy in (-1, 1)]
CAM_XZ = (-25.0, 24.0)
PIR_XZ = (25.0, 24.0)

# ---- Base ------------------------------------------------------------------
with BuildPart() as base:
    Box(L, W, H, align=(Align.CENTER, Align.CENTER, Align.MIN))
    fillet(base.edges().filter_by(Axis.Z), radius=4)
    top = base.faces().sort_by(Axis.Z)[-1]
    offset(amount=-WALL, openings=top)

    # corner screw posts
    for x, y in post_xy:
        with Locations((x, y, WALL)):
            Cylinder(POST_D / 2, H - WALL, align=(Align.CENTER, Align.CENTER, Align.MIN))
    for x, y in post_xy:
        with Locations((x, y, H)):
            Hole(POST_HOLE / 2, depth=20)

    # cradles that lift the camera board and PIR up to their holes
    for x in (CAM_XZ[0], PIR_XZ[0]):
        with Locations((x, -W / 2 + WALL + 8, WALL)):
            Box(22, 16, 10.5, align=(Align.CENTER, Align.CENTER, Align.MIN))

    # front holes: camera and PIR
    with BuildSketch(Plane.XZ.offset(W / 2)) as front:
        with Locations(CAM_XZ):
            Circle(CAM_HOLE / 2)
        with Locations(PIR_XZ):
            Circle(PIR_HOLE / 2)
    extrude(amount=WALL * 2, mode=Mode.SUBTRACT, both=True)

    # cable gland holes in the floor
    with Locations((-35, 22, 0), (35, 22, 0)):
        Cylinder(GLAND_HOLE / 2, WALL * 3, mode=Mode.SUBTRACT)

    # strap loops on the back (strap runs left to right around a post)
    for x in (-40, 40):
        with Locations((x, W / 2 + 4, H / 2)):
            Box(20, 8, 32)
            Box(22, 4, 26, mode=Mode.SUBTRACT)

# ---- Lid -------------------------------------------------------------------
with BuildPart() as lid:
    with Locations((0, 0, H)):
        Box(L, W, LID_T, align=(Align.CENTER, Align.CENTER, Align.MIN))
    fillet(lid.edges().filter_by(Axis.Z), radius=4)
    # lip that sits just inside the walls
    with Locations((0, 0, H)):
        Box(inner_l - 2 * CLEAR, inner_w - 2 * CLEAR, LIP_H,
            align=(Align.CENTER, Align.CENTER, Align.MAX))
        Box(inner_l - 2 * CLEAR - 2 * LIP_W, inner_w - 2 * CLEAR - 2 * LIP_W, LIP_H,
            align=(Align.CENTER, Align.CENTER, Align.MAX), mode=Mode.SUBTRACT)
    # clear the posts
    for x, y in post_xy:
        with Locations((x, y, H - LIP_H)):
            Cylinder(POST_D / 2 + 0.5, LIP_H, align=(Align.CENTER, Align.CENTER, Align.MIN),
                     mode=Mode.SUBTRACT)
    # solar panel pocket
    with Locations((0, 0, H + LID_T)):
        Box(*PANEL_POCKET, align=(Align.CENTER, Align.CENTER, Align.MAX), mode=Mode.SUBTRACT)
    # screw holes and the hole for the panel wires
    with Locations(*[(x, y, H + LID_T) for x, y in post_xy]):
        Hole(LID_HOLE / 2, depth=LID_T * 2)
    with Locations((0, 0, H + LID_T)):
        Hole(2.5, depth=LID_T * 2)

# ---- Electronics (simplified) ---------------------------------------------
def block(size, at, color, label):
    b = Box(*size, align=(Align.CENTER, Align.CENTER, Align.MIN))
    b = b.moved(Location(at))
    b.color = Color(color)
    b.label = label
    return b

front_y = -W / 2 + WALL
parts = [
    # battery 50 x 65 x 8 (DigiKey listing), flat on the floor at the back
    block((65, 50, 8), (0, 8, WALL), "silver", "LiPo 2500mAh"),
    # XIAO ESP32S3 Sense, standing up behind the camera hole (approx 21 x 18 x 15)
    block((18, 15, 21), (CAM_XZ[0], front_y + 8, WALL + 10.5), "green", "XIAO ESP32S3 Sense"),
    # PIR board behind its hole (approx)
    block((25, 12, 25), (PIR_XZ[0], front_y + 8, WALL + 10.5), "white", "PIR RE200B"),
    # bq24074 charger on top of the battery (approx 41 x 26 x 5)
    block((41, 26, 5), (0, 8, WALL + 8), "blue", "bq24074 charger"),
    # SHT45 on the back wall area (approx 25 x 18 x 4)
    block((25, 18, 4), (35, 22, WALL + 8), "purple", "SHT45"),
    # solar panel in the lid pocket
    block((PANEL[0], PANEL[1], 2.6), (0, 0, H + LID_T - PANEL_POCKET[2]), "black", "Solar panel 5368"),
]

base_part = base.part
base_part.label, base_part.color = "Case base", Color("gray")
lid_part = lid.part
lid_part.label, lid_part.color = "Case lid", Color("lightgray")

assembly = Compound(children=[base_part, lid_part, *parts], label="Moozy camera node")
export_step(assembly, OUT / "moozy-camera-node.step")
export_stl(base_part, OUT / "case-base.stl")
# print the lid upside down (flat top on the bed)
export_stl(lid_part, OUT / "case-lid.stl")
print("base volume", round(base_part.volume), "lid volume", round(lid_part.volume))
