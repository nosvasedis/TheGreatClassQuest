"""The Greek letters that Fredoka does not have, drawn to match it.

Letters both alphabets share are Fredoka's own shapes; the others are round-ended strokes of the
same thickness, on the same lines. Output: assets/fonts/gcq-round-greek-<weight>.woff2, used after
'Fredoka' in --gcq-font-round (styles/tokens.css). Fredoka is under the SIL Open Font License 1.1,
and so is this font (assets/fonts/OFL.txt).

    pip install fonttools brotli skia-pathops
    python tools/greek-font/build.py <Fredoka-VariableFont.ttf> [output folder]
"""
import sys
from pathlib import Path

import pathops
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.cu2quPen import Cu2QuPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

SOURCE = Path(sys.argv[1])
OUT = Path(sys.argv[2] if len(sys.argv) > 2 else 'assets/fonts')
WEIGHTS = (400, 500, 600, 700)
BASE, XH, CAP, ASC, DESC = -10, 476, 688, 698, -211
K = 0.56  # how round a quarter turn is


def quarter(p, x0, y0, x1, y1, flat_first):
    """A quarter turn from (x0, y0) to (x1, y1); flat_first leaves along x."""
    if flat_first:
        p.curveTo((x0 + (x1 - x0) * K, y0), (x1, y1 - (y1 - y0) * K), (x1, y1))
    else:
        p.curveTo((x0, y0 + (y1 - y0) * K), (x1 - (x1 - x0) * K, y1), (x1, y1))


def oval(p, l, b, r, t):
    cx, cy = (l + r) / 2, (b + t) / 2
    p.moveTo((cx, t))
    quarter(p, cx, t, r, cy, True)
    quarter(p, r, cy, cx, b, False)
    quarter(p, cx, b, l, cy, True)
    quarter(p, l, cy, cx, t, False)
    p.closePath()


def line(p, *points):
    p.moveTo(points[0])
    for point in points[1:]:
        p.lineTo(point)
    p.endPath()


def drawings(s, c):
    """name: (character, ink width, left space, right space, stroke, draw(pen)).

    s and c are the stroke of small and capital letters; every coordinate is a stroke's middle.
    """
    h = s / 2
    B, T, D, A = BASE + h, XH - h, DESC + h, ASC - h
    M = (B + T) / 2
    H = T - B
    g = c / 2
    CB, CT = BASE + g, CAP - g
    CM = (CB + CT) / 2
    out = {}

    def small(char, w, lsb, rsb):
        def add(fn):
            out[char] = (w, lsb, rsb, s, lambda p: fn(p, h, w - h, w))
        return add

    def capital(char, w, lsb, rsb):
        def add(fn):
            out[char] = (w, lsb, rsb, c, lambda p: fn(p, g, w - g, w))
        return add

    @small('β', 440, 56, 34)
    def _(p, l, r, w):
        p.moveTo((l, D)); p.lineTo((l, A - 150))
        quarter(p, l, A - 150, w * .46, A, False)
        quarter(p, w * .46, A, r - 26, A - 125, True)
        quarter(p, r - 26, A - 125, w * .50, T - 62, False)
        p.endPath()
        p.moveTo((w * .44, T - 62)); p.lineTo((w * .50, T - 62))
        quarter(p, w * .50, T - 62, r, (T - 62 + B) / 2, True)
        quarter(p, r, (T - 62 + B) / 2, w * .5, B, False)
        quarter(p, w * .5, B, l, B + 110, True)
        p.endPath()

    @small('γ', 478, 26, 26)
    def _(p, l, r, w):
        x, y = w / 2, B - 6
        line(p, (l, T), (x, y), (r, T))
        line(p, (x, y), (x, D))

    @small('δ', 492, 34, 34)
    def _(p, l, r, w):
        oval(p, l, B, r, T - 8)
        p.moveTo((w * .80, A))
        p.lineTo((w * .52, A))
        p.curveTo((w * .16, A), (w * .16, A - 118), (w * .44, A - 172))
        p.curveTo((w * .80, A - 245), (r, M + 150), (r, M))
        p.endPath()

    @small('ε', 408, 36, 30)
    def _(p, l, r, w):
        t = l + 16
        p.moveTo((r - 6, T - H * .13))
        p.curveTo((w * .74, T - 2), (w * .60, T), (w * .52, T))
        quarter(p, w * .52, T, t, T - H * .25, True)
        quarter(p, t, T - H * .25, w * .50, M + H * .02, False)
        p.lineTo((w * .64, M + H * .02))
        p.endPath()
        p.moveTo((w * .50, M + H * .02))
        quarter(p, w * .50, M + H * .02, l, B + H * .26, True)
        quarter(p, l, B + H * .26, w * .50, B, False)
        p.curveTo((w * .64, B), (w * .78, B + 4), (r, B + H * .15))
        p.endPath()

    def tail(p, x, y, r, w):
        """The little tail under zeta, xi and final sigma."""
        p.curveTo((x + (r - x) * .62, y), (r, y - 6), (r, y - 88))
        p.curveTo((r, y - 142), (r - 40, D + 12), (r - 92, D + 4))

    @small('ζ', 416, 34, 26)
    def _(p, l, r, w):
        p.moveTo((l + 26, A)); p.lineTo((r - 26, A))
        p.curveTo((w * .50, A - 130), (l, M + 130), (l, M - 40))
        quarter(p, l, M - 40, w * .52, B, False)
        tail(p, w * .52, B, r, w)
        p.endPath()

    @small('ξ', 420, 34, 26)
    def _(p, l, r, w):
        y1 = A - (A - B) * .43
        p.moveTo((r - 14, A)); p.lineTo((w * .52, A))
        quarter(p, w * .52, A, l + 28, (A + y1) / 2, True)
        quarter(p, l + 28, (A + y1) / 2, w * .54, y1, False)
        p.lineTo((r - 44, y1))
        p.endPath()
        p.moveTo((w * .54, y1))
        quarter(p, w * .54, y1, l, (y1 + B) / 2, True)
        quarter(p, l, (y1 + B) / 2, w * .52, B, False)
        tail(p, w * .52, B, r, w)
        p.endPath()

    @small('ς', 416, 34, 26)
    def _(p, l, r, w):
        p.moveTo((r - 8, T - H * .14))
        p.curveTo((w * .76, T - 3), (w * .62, T), (w * .54, T))
        quarter(p, w * .54, T, l, M, True)
        quarter(p, l, M, w * .52, B, False)
        tail(p, w * .52, B, r, w)
        p.endPath()

    @small('θ', 474, 36, 36)
    def _(p, l, r, w):
        oval(p, l, B, r, A)
        line(p, (l, (A + B) / 2), (r, (A + B) / 2))

    @small('κ', 408, 62, 26)
    def _(p, l, r, w):
        line(p, (l, B), (l, T))
        line(p, (r - 12, T), (l + 30, M - 4))
        line(p, (l + (r - l) * .42, M + H * .12), (r, B))

    @small('λ', 484, 26, 26)
    def _(p, l, r, w):
        p.moveTo((l + 28, A))
        p.curveTo((w * .30, A), (w * .33, A - 50), (w * .38, A - 150))
        p.lineTo((r, B))
        p.endPath()
        line(p, (w * .475, A - 262 + (A - 648) * .3), (l, B))

    @small('π', 540, 28, 28)
    def _(p, l, r, w):
        line(p, (l, T), (r, T))
        line(p, (w * .255, T), (w * .255, B))
        line(p, (w * .745, T), (w * .745, B))

    @small('ρ', 480, 58, 34)
    def _(p, l, r, w):
        oval(p, l, B, r, T)
        line(p, (l, M), (l, D))

    @small('σ', 560, 34, 22)
    def _(p, l, r, w):
        oval(p, l, B, 480 - h, T)
        line(p, (w * .43, T), (r, T))

    @small('τ', 424, 22, 22)
    def _(p, l, r, w):
        x = w * .47
        line(p, (l, T), (r, T))
        p.moveTo((x, T)); p.lineTo((x, B + 92))
        p.curveTo((x, B + 22), (x + 30, B), (x + 104, B))
        p.endPath()

    def cup(p, l, r, top, low, w):
        turn = low + (r - l) * .52
        p.moveTo((l, top)); p.lineTo((l, turn))
        quarter(p, l, turn, w / 2, low, False)
        quarter(p, w / 2, low, r, turn, True)
        p.lineTo((r, top))
        p.endPath()

    @small('υ', 462, 54, 54)
    def _(p, l, r, w):
        cup(p, l, r, T, B, w)

    @small('φ', 620, 36, 36)
    def _(p, l, r, w):
        x = w / 2
        p.moveTo((w * .27, T))
        p.curveTo((l + 10, T - 36), (l, M + 40), (l, M))
        quarter(p, l, M, x, B, False)
        quarter(p, x, B, r, M + 26, True)
        quarter(p, r, M + 26, w * .69, T, False)
        quarter(p, w * .69, T, x, T - 118, True)
        p.lineTo((x, D))
        p.endPath()

    @small('χ', 474, 26, 26)
    def _(p, l, r, w):
        line(p, (l, T), (r, D))
        line(p, (r, T), (l, D))

    @small('ψ', 612, 52, 52)
    def _(p, l, r, w):
        cup(p, l, r, T, B, w)
        line(p, (w / 2, T + 60), (w / 2, D))

    @small('ω', 690, 36, 36)
    def _(p, l, r, w):
        x = w / 2
        for side in (1, -1):
            e = l if side == 1 else r
            q = x - side * (x - l) * .48
            p.moveTo((x - side * w * .25, T))
            p.curveTo((e + side * 8, T - 44), (e, M + 30), (e, M - 24))
            quarter(p, e, M - 24, q, B, False)
            quarter(p, q, B, x, B + 118, True)
            p.lineTo((x, M + 34))
            p.endPath()

    @capital('Γ', 470, 66, 18)
    def _(p, l, r, w):
        line(p, (l, CB), (l, CT), (r, CT))

    @capital('Δ', 690, 18, 18)
    def _(p, l, r, w):
        p.moveTo((l, CB)); p.lineTo((w / 2, CT)); p.lineTo((r, CB)); p.closePath()

    @capital('Θ', 684, 26, 26)
    def _(p, l, r, w):
        oval(p, l, CB - 3, r, CT + 3)
        line(p, (w * .345, CM), (w * .655, CM))

    @capital('Λ', 664, 15, 15)
    def _(p, l, r, w):
        line(p, (l, CB), (w / 2, CT), (r, CB))

    @capital('Ξ', 500, 50, 50)
    def _(p, l, r, w):
        line(p, (l, CT), (r, CT))
        line(p, (l + 36, CM), (r - 36, CM))
        line(p, (l, CB), (r, CB))

    @capital('Π', 546, 70, 70)
    def _(p, l, r, w):
        line(p, (l, CB), (l, CT), (r, CT), (r, CB))

    @capital('Σ', 520, 44, 34)
    def _(p, l, r, w):
        line(p, (r - 8, CT), (l + 8, CT), (w * .56, CM), (l, CB), (r, CB))

    @capital('Φ', 730, 26, 26)
    def _(p, l, r, w):
        oval(p, l, CB + 88, r, CT - 88)
        line(p, (w / 2, CT), (w / 2, CB))

    @capital('Ψ', 680, 56, 56)
    def _(p, l, r, w):
        cup(p, l, r, CT, CM - 110, w)
        line(p, (w / 2, CT), (w / 2, CB))

    @capital('Ω', 700, 26, 26)
    def _(p, l, r, w):
        x, y = w / 2, CM + 40
        for side in (1, -1):
            e = l + 14 if side == 1 else r - 14
            p.moveTo((l if side == 1 else r, CB)); p.lineTo((x - side * w * .15, CB))
            p.curveTo((x - side * w * .19, CB + 90), (e, y - 150), (e, y))
            quarter(p, e, y, x, CT, False)
            p.endPath()
    return out


LATIN = {'α': 'a', 'ι': 'ı', 'μ': 'µ', 'ν': 'v', 'ο': 'o', 'Α': 'A', 'Β': 'B', 'Ε': 'E', 'Ζ': 'Z', 'Η': 'H', 'Ι': 'I',
         'Κ': 'K', 'Μ': 'M', 'Ν': 'N', 'Ο': 'O', 'Ρ': 'P', 'Τ': 'T', 'Υ': 'Y', 'Χ': 'X', '\u037e': ';', '\u0387': '·'}


def build(weight):
    latin = TTFont(SOURCE)
    latin = instantiateVariableFont(latin, {a.axisTag: weight if a.axisTag == 'wght' else 100 for a in latin['fvar'].axes})
    cmap, shapes = latin.getBestCmap(), latin.getGlyphSet()

    def width_of(char):
        path = pathops.Path()
        shapes[cmap[ord(char)]].draw(path.getPen(glyphSet=shapes))
        return path

    s = width_of('ı').bounds[2] - width_of('ı').bounds[0]
    c = width_of('I').bounds[2] - width_of('I').bounds[0]
    marks = min(s, 118) * 0.88
    made = {}  # char: (path, advance)

    for char, source in LATIN.items():
        made[char] = (width_of(source), shapes[cmap[ord(source)]].width)

    def stroked(draw, width):
        path = pathops.Path()
        draw(path.getPen())
        path.stroke(width, pathops.LineCap.ROUND_CAP, pathops.LineJoin.ROUND_JOIN, 4)
        path.convertConicsToQuads()
        path.simplify(fix_winding=True, keep_starting_points=False)
        return path

    # The heaviest letters need a little more room for their thicker strokes.
    grow = (s - 90) * 0.32
    for char, (w, lsb, rsb, width, draw) in drawings(s, c).items():
        # Letters with two storeys keep their openings when the strokes get heavy.
        width -= max(0, s - 100) * {'ε': .42, 'θ': .3, 'β': .3, 'ξ': .32, 'ζ': .2, 'ς': .2, 'δ': .2, 'φ': .28, 'ω': .28, 'ψ': .25,
                                    'Θ': .3, 'Ξ': .22, 'Σ': .22, 'Φ': .22, 'Ω': .12}.get(char, 0.06)
        path = stroked(draw, width)
        out = pathops.Path()
        shift = lsb - grow * 0.18 - path.bounds[0]
        path.draw(TransformPen(out.getPen(), (1, 0, 0, 1, shift, 0)))
        made[char] = (out, round(w + lsb + rsb - grow * 0.36))

    # Eta is Fredoka's n with a longer right leg.
    n = width_of('n')
    leg = n.bounds[2] - s / 2
    long_leg = stroked(lambda p: line(p, (leg, 200), (leg, DESC + s / 2)), s)
    n.simplify(fix_winding=True)
    eta = pathops.op(n, long_leg, pathops.PathOp.UNION, fix_winding=True)
    made['η'] = (eta, shapes[cmap[ord('n')]].width)

    def join(*paths):
        out = pathops.Path()
        for path, dx in paths:
            path.draw(TransformPen(out.getPen(), (1, 0, 0, 1, dx, 0)))
        return out

    low, high = XH + 62 + marks / 2, 712 - marks / 2
    accent = stroked(lambda p: line(p, (-20, low), (26, high)), marks)
    dot = lambda x: stroked(lambda p: line(p, (x, low + 14), (x + 0.5, low + 14)), marks * 1.12)
    dots = join((dot(-92), 0), (dot(92), 0))
    both = join((dot(-118), 0), (dot(118), 0), (accent, 0))
    middle = lambda char: (made[char][0].bounds[0] + made[char][0].bounds[2]) / 2
    for char, base, mark in [('ά', 'α', accent), ('έ', 'ε', accent), ('ή', 'η', accent), ('ί', 'ι', accent), ('ό', 'ο', accent),
                             ('ύ', 'υ', accent), ('ώ', 'ω', accent), ('ϊ', 'ι', dots), ('ϋ', 'υ', dots), ('ΐ', 'ι', both), ('ΰ', 'υ', both)]:
        path, advance = made[base]
        pad = max(0, 10 - (middle(base) + mark.bounds[0])) if base == 'ι' and mark is not accent else 0
        made[char] = (join((path, pad), (mark, middle(base) + pad)), round(advance + pad * 2))
    cap_accent = stroked(lambda p: line(p, (0, CAP - 130), (40, CAP - marks / 2)), marks)
    for char, base, tuck in [('Ά', 'Α', 60), ('Έ', 'Ε', 0), ('Ή', 'Η', 0), ('Ί', 'Ι', 0), ('Ό', 'Ο', 34), ('Ύ', 'Υ', 0), ('Ώ', 'Ω', 34)]:
        path, advance = made[base]
        room = round(cap_accent.bounds[2] - cap_accent.bounds[0] + 34 - tuck)
        made[char] = (join((path, room), (cap_accent, 18 - cap_accent.bounds[0])), advance + room)
    cap_dots = join((dots, 0))
    lift = CAP + 40 - cap_dots.bounds[1]
    for char, base in [('Ϊ', 'Ι'), ('Ϋ', 'Υ')]:
        path, advance = made[base]
        raised = pathops.Path()
        cap_dots.draw(TransformPen(raised.getPen(), (1, 0, 0, 1, middle(base), lift)))
        pad = max(0, 10 - raised.bounds[0])
        made[char] = (join((path, pad), (raised, pad)), round(advance + pad * 2))

    names, glyphs, metrics = ['.notdef', 'space'], {}, {}
    glyphs['.notdef'] = glyphs['space'] = TTGlyphPen(None).glyph()
    metrics['.notdef'] = metrics['space'] = (300, 0)
    table = {}
    for char, (path, advance) in sorted(made.items()):
        name = f'uni{ord(char):04X}'
        pen = TTGlyphPen(None)
        path.draw(Cu2QuPen(pen, 0.6, reverse_direction=False))
        glyph = pen.glyph()
        names.append(name)
        glyphs[name] = glyph
        table[ord(char)] = name
        metrics[name] = (round(advance), 0)
    font = FontBuilder(1000, isTTF=True)
    font.setupGlyphOrder(names)
    font.setupCharacterMap(table)
    font.setupGlyf(glyphs)
    font.setupHorizontalMetrics({k: (v[0], getattr(glyphs[k], 'xMin', 0)) for k, v in metrics.items()})
    font.setupHorizontalHeader(ascent=974, descent=-236)
    font.setupNameTable({'familyName': 'GCQ Round Greek', 'styleName': str(weight), 'psName': f'GCQRoundGreek-{weight}',
                         'copyright': 'Greek letters made to match Fredoka. Contains shapes from Fredoka, Copyright 2016 The Fredoka Project Authors.',
                         'licenseDescription': 'SIL Open Font License, Version 1.1', 'licenseInfoURL': 'https://scripts.sil.org/OFL'})
    font.setupOS2(sTypoAscender=974, sTypoDescender=-236, usWinAscent=974, usWinDescent=236, sxHeight=XH, sCapHeight=CAP, usWeightClass=weight)
    font.setupPost()
    OUT.mkdir(parents=True, exist_ok=True)
    font.font.flavor = 'woff2'
    target = OUT / f'gcq-round-greek-{weight}.woff2'
    font.save(target)
    print(target, target.stat().st_size, 'stroke', round(s), round(c))


for value in WEIGHTS:
    build(value)
