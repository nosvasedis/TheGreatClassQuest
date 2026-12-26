"""What holds a Market treasure on a hero: a snow globe on the ground, a locket and a round shield. Each is sculpted with an
open middle; the picture of the treasure is painted behind it (functions/livingHero/treasures.mjs has the places: measured on the finished pictures, so measure again after any change here)."""
from gear import *

def facing(r, w, m, c, depth=.05): return ring(r + w / 2, w / 2, c, (math.pi / 2, 0, 0), m, (1, 1, depth / w))
GLOBE = (Vector((-1.10, -.42, .47)), .345); LOCKET = (Vector((0, -.462, .872)), .108); SHIELD = (Vector((X + .03, Y_ - .20, H_ + .10)), .245)

def globe():
    c, r = GLOBE; x, y, z = c; wood = shiny('A', vary=.14, scale=7)
    base = turned([(.375, -.47), (.39, -.42), (.35, -.375), (.315, -.33), (.325, -.285), (.30, -.25), (.24, -.235)], wood, tuple(c), steps=6)
    bands = [ring(R, w, (x, y, z + h), m=gold()) for R, w, h in ((.385, .022, -.445), (.318, .020, -.315), (.300, .026, -.246))]
    plaque = plate(round_star(.085, .05), .02, gold(), .014, (x, y - .365, z - .375))
    return [base, *bands, plaque] + [ball(.024, (x + math.sin(a) * .365, y - math.cos(a) * .365, z - .395), gem('#ffe08a'), seg=16) for a in (-1.1, -.72, .72, 1.1)]

def locket():
    c, r = LOCKET; k = c + Vector((0, .008, 0))
    chain = [tube([(s * .21, -.16, 1.17), (s * .17, -.30, 1.10), (s * .10, -.405, 1.035), (s * .025, -.45, c.z + r + .05)], [.014, .014], gold(), steps=8, seg=10) for s in (-1, 1)]
    beads = [ball(.0135, (c.x + math.sin(a) * (r + .017), c.y - .012, c.z + math.cos(a) * (r + .017)), mat('#ffd976', rough=.2, metal=.8), seg=14) for a in np.arange(20) * math.pi / 10]
    return chain + [facing(r, .034, gold(), tuple(k), .04), *beads, ring(.024, .008, (c.x, c.y + .004, c.z + r + .045), (0, math.pi / 2, 0), gold()), ball(.026, (c.x, c.y - .02, c.z + r + .018), gem('A'), seg=20)]

def shield():
    c, r = SHIELD; k = c + Vector((0, .03, 0))
    out = [facing(r, .105, shiny('A', vary=.10, scale=6), tuple(k), .075), facing(r + .092, .036, gold(), tuple(k), .075), facing(r - .014, .026, gold(), tuple(c + Vector((0, -.012, 0))), .05)]
    return out + [ball(.024, (c.x + math.sin(a) * (r + .052), c.y - .012, c.z + math.cos(a) * (r + .052)), gold(), (1, .7, 1), seg=18) for a in np.arange(8) * math.pi / 4 + math.pi / 8]

T_ = {'treasure_globe': globe, 'treasure_locket': locket, 'treasure_shield': shield}
def place(c, r):
    """Where the open middle stands on the paper: x, y, rx, ry."""
    right = Vector((math.cos(YAW), -math.sin(YAW), 0)); up = Vector((math.sin(YAW) * math.sin(TILT), math.cos(YAW) * math.sin(TILT), math.cos(TILT)))
    d = c - Vector((0, 0, MID_Z)); return [round(v, 1) for v in (540 + d.dot(right) * PX, 540 - d.dot(up) * PX, r * PX * math.cos(YAW), r * PX * math.cos(TILT))]
if __name__ == '__main__': print({n: place(*p) for n, p in (('globe', GLOBE), ('locket', LOCKET), ('shield', SHIELD))})
