"""Music and effects for Hero of the Day, all round D: a night in D minor, a sunrise in D major.
Usage: blender -b --factory-startup -P tools/dawn-music/score.py -- [names...]   (or any Python 3 with numpy)
Needs ffmpeg. Writes assets/hero/dawn/*.mp3. BAR and the piece names are shared with features/heroDawn/plan.mjs.

The suspense is built from one-bar pieces that ring on past their end, so the show can put three or four
of them in a row, exactly on the beat, and still stop dead for the hush."""
import os, sys, subprocess, wave
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '../ceremony-music'))
from orchestra import *
from scores import tones, bass, pad, low, line, roll, CH
OUT = os.environ.get('DAWN_AUDIO_OUT') or os.path.abspath(os.path.join(HERE, '../../assets/hero/dawn'))
BEAT = .55; BAR = 4 * BEAT; PAD = .5
CH.update({'Dm9': 'D F A E', 'Gm6': 'G Bb D E', 'E0': 'E G Bb', 'A7b9': 'A C# G Bb', 'Dadd9': 'D F# A E', 'A/C#': 'A C# E'})


def save(name, x, rms, kbps=96, low_db=-3.0):
    x = master(x, rms, low_db=low_db); os.makedirs(OUT, exist_ok=True); tmp = os.path.join(OUT, name + '.wav')
    with wave.open(tmp, 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(x, -1, 1) * 32767).astype('<i2').T.tobytes())
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', tmp, '-codec:a', 'libmp3lame', '-b:a', f'{kbps}k', os.path.join(OUT, name + '.mp3')], check=True)
    os.remove(tmp); print('MADE', name, f'{x.shape[1] / SR:.2f}s', flush=True)


def arp(H, inst, notes, at, step, gain, vel=.6, pan=0.0, spread=.5):
    for i, n in enumerate(notes):
        if n: H.add(inst(n, step * .9, vel), at + i * step, pan + spread * (i / max(1, len(notes) - 1) - .5), gain)


# ---------------------------------------------------------------- night, rising lanterns
def night():
    """A quiet bed that can go on for as long as the crown is being drawn."""
    H = Hall(4 * BAR, 3.2, .42, 5.0, True)
    for b, c in enumerate(('Dm9', 'Bb', 'Gm6', 'A')):
        t = b * BAR; pad(H, c, t, BAR * 1.05, .3, 'D3', 4); H.add(strings(bass(c), BAR, .3, .3, .6), t, .3, .7)
        if b % 2 == 0: H.add(choir(tones(c, 'A3', 1)[0], BAR * 1.9, .22), t, -.2, .7)
        for s, k in ((.5, 2), (1.5, 0), (2.75, 3)): H.add(celesta(tones(c, 'D5', 4)[k], 0, .32), t + s * BEAT, .5 - s * .35, .6)
    y = H.mix(); p = int(PAD * SR); save('night', np.concatenate([y[:, -p:], y, y[:, :p]], 1), -28)


def rise():
    H = Hall(3.0, 2.8, .4, 1.8)
    H.add(air(2.6, 300, 2600, .16, .8), 0, 0, .7); H.add(swell(2.2, .22), .2, .2, .5)
    arp(H, harp, [midi(n) for n in 'D3 A3 D4 E4 F4 A4 D5 E5 F5 A5 D6 E6 F6 A6'.split()], .05, .13, .8, .6, 0, 1)
    pad(H, 'Dm9', .1, 2.7, .42, 'D3', 5); H.add(horn('D4', 1.1, .42), .55, -.3, .7); H.add(horn('A4', 1.4, .5), 1.65, -.3, .7)
    H.add(choir(midi('D4'), 2.2, .3), .5, .2, .8); H.add(timp('D2', 0, .4), .02, 0, .7)
    save('rise', H.mix(), -21)


# ---------------------------------------------------------------- three ways to keep a class waiting
GROW = {'1': (.0, -23.5), '1b': (.25, -22.5), '2': (.55, -20.5), '3': (1.0, -18.5)}
CHORDS = {'1': ('Dm', 'Dm'), '1b': ('Bb', 'Gm'), '2': ('Gm', 'E0'), '3': ('A7b9', 'A7')}


def floor(H, k, g):
    """What all three share: a pulse that quickens and, in the last bar, a climb to the edge."""
    c1, c2 = CHORDS[k]
    for i, c in enumerate((c1, c2)): H.add(strings(bass(c), 2 * BEAT, .36 + .3 * g, .06, .3), i * 2 * BEAT, .35, .9)
    hits = {'1': (0,), '1b': (0, 2), '2': (0, 1, 2, 3), '3': (0, .5, 1, 1.5, 2, 2.5, 3, 3.25, 3.5, 3.75)}[k]
    for i, b in enumerate(hits): H.add(timp('D2' if k != '3' else 'A2', 0, .3 + .35 * g * (i + 1) / len(hits)), b * BEAT, -.15, .75)
    if k == '3':
        for i, n in enumerate((69, 70, 73, 74, 76, 77, 79, 80)): H.add(trem(n, BEAT * .62, .34 + .05 * i), i * BEAT / 2, -.4 + .1 * i, .75); H.add(trem(n - 12, BEAT * .62, .3 + .05 * i), i * BEAT / 2, .4, .6)
        H.add(swell(BAR - .03, .55), 0, 0, .9); H.add(horn('A3', BAR * .9, .55), 0, -.3, .7); H.add(horn('Bb3', BAR * .45, .7), BAR / 2, .3, .7)


def flight(H, k, g):
    """The crown looks for a head: plucked strings on tiptoe, a cheeky oboe, a flutter of celesta."""
    c1, c2 = CHORDS[k]; tune = {'1': [(0, 'D5', .4), (.5, 'E5', .4), (1, 'F5', .8), (2.5, 'E5', .4), (3, 'C#5', .7)], '1b': [(0, 'F5', .4), (.5, 'G5', .4), (1, 'Bb5', .8), (2.5, 'A5', .4), (3, 'G5', .7)],
                               '2': [(0, 'Bb5', .4), (.5, 'A5', .4), (1, 'G5', .4), (1.5, 'E5', .4), (2, 'G5', .4), (2.5, 'Bb5', .4), (3, 'C#6', .7)], '3': []}[k]
    for s, n, d in tune: H.add(oboe(n, d * BEAT, .55), s * BEAT, .25, .75); H.add(pizz(n, 0, .5), s * BEAT, .1, .6)
    for i in range(8):
        r = bass((c1, c2)[i // 4], 'D3'); H.add(pizz([r, r + 7, r + 12, r + 7][i % 4], 0, .5 + .3 * g), i * BEAT / 2, -.35, .9)
    for i in range(16):
        ns = tones((c1, c2)[i // 8], 'D5', 4)
        if k == '3' or i % 4 != 3: H.add(celesta(ns[(i * 3) % 4] + (12 if k == '3' and i > 7 else 0), 0, .26 + .2 * g), i * BEAT / 4, .55 * math_sin(i), .5)
    floor(H, k, g)


def math_sin(i): return float(np.sin(i * 1.7))


def carousel(H, k, g):
    """The lanterns turn: a music box in a slow waltz that runs down, note by note, while the strings rise."""
    c1, c2 = CHORDS[k]; e = BAR / 6
    box = {'1': [(0, 'A5'), (1, 'D6'), (2, 'F6'), (3, 'E6'), (4, 'D6'), (5, 'C#6')], '1b': [(0, 'D6'), (1, 'F6'), (2, 'Bb5'), (3, 'D6'), (4, 'G5'), (5, 'Bb5')], '2': [(0, 'G5'), (1.1, 'Bb5'), (2.3, 'D6'), (3.7, 'E6')], '3': [(0, 'G6'), (1.9, 'E6'), (4.2, 'C#6')]}[k]
    for s, n in box: H.add(celesta(n, 0, .62), s * e, .15, .95); H.add(glock(n, 0, .28), s * e, .3, .5)
    if k in ('1', '1b'):
        for i, c in enumerate((c1, c2)):
            ns = tones(c, 'D4', 3); H.add(harp(bass(c, 'D3'), 0, .7), i * 3 * e, -.3, .9)
            for j in (1, 2): [H.add(harp(n, 0, .42), (i * 3 + j) * e, -.1, .6) for n in ns]
        H.add(flute(tones(c1, 'A4', 2)[1], 3 * e, .4), 0, -.4, .55); H.add(flute(tones(c2, 'A4', 2)[0], 3 * e, .4), 3 * e, -.4, .55)
    else: pad(H, c1, 0, BAR * .5, .3 + .2 * g, 'D4', 3); pad(H, c2, BAR * .5, BAR * .48, .34 + .25 * g, 'E4', 3)
    floor(H, k, g)


def ray(H, k, g):
    """The first ray goes from face to face: low strings, a far choir, one deep bell a bar."""
    c1, c2 = CHORDS[k]; H.add(bell('D3' if k != '3' else 'A2', 0, .7), 0, .2, .9)
    for i, c in enumerate((c1, c2)):
        t = i * BAR / 2; pad(H, c, t, BAR * .52, .34 + .22 * g, 'D4', 3, choir, .95); pad(H, c, t, BAR * .5, .3 + .2 * g, 'D3', 3)
        arp(H, harp, tones(c, 'D4', 4), t, BEAT / 2, .75, .45 + .2 * g, .3, .5)
    top = {'1': ('A4', 'D5'), '1b': ('D5', 'F5'), '2': ('G5', 'Bb5'), '3': ('A5', 'C#6')}[k]
    for i, n in enumerate(top): H.add(strings(n, BAR * .5, .42 + .2 * g, .12, .3), i * BAR / 2, -.3, .7)
    if g > .4: H.add(horn(tones(c1, 'D4', 1)[0], BAR * .45, .5), 0, -.35, .6)
    floor(H, k, g)


def cell(name):
    act, k = name.split('-'); g, rms = GROW[k]; H = Hall(BAR, 1.7, .28, 1.5); {'flight': flight, 'carousel': carousel, 'ray': ray}[act](H, k, g)
    x = H.mix(); t = np.arange(x.shape[1]) / SR
    if k == '3': x = x * np.exp(-np.maximum(0, t - BAR + .02) / .13)     # the edge: then nothing
    save(name, x, rms)


def hush():
    """Two heartbeats in the dark and one thread of light, very high."""
    H = Hall(2.0, 1.6, .3, .5)
    for t, v in ((.22, .8), (.46, .5), (1.02, .95), (1.26, .6)): H.add(drum(v, 52), t, 0, .8); H.add(timp('D2', 0, v * .3), t, 0, .4)
    H.add(strings('A6', 1.5, .2, .7, .2), .35, .2, .35); save('hush', H.mix(), -20)


def drop():
    """The crown falls: a shower of small bells that ends on the first beat of the sunrise (at 0.9 s)."""
    H = Hall(1.0, 1.4, .3, .5)
    for i in range(18): H.add(glock([98, 95, 93, 90, 88, 86, 83, 81][i % 8] - 5 * (i // 8), 0, .22 + .03 * i), .9 * (i / 18) ** .8, .6 - i * .05, .7)
    H.add(swell(.9, .5), 0, 0, .8); H.add(air(.95, 5200, 700, .3, .9), 0, 0, .7); save('drop', H.mix(), -20)


# ---------------------------------------------------------------- the sunrise
TUNE = [[(0, 'D5', 1.5), (1.5, 'E5', .5), (2, 'F#5', 2)], [(0, 'A5', 1.5), (1.5, 'G5', .5), (2, 'F#5', 1), (3, 'E5', 1)], [(0, 'B5', 1.5), (1.5, 'A5', .5), (2, 'G5', 1), (3, 'B5', 1)], [(0, 'A5', 1), (1, 'F#5', 1), (2, 'E5', 2)],
        [(0, 'D5', 1), (1, 'F#5', 1), (2, 'B5', 1), (3, 'C#6', 1)], [(0, 'D6', 2), (2, 'C#6', 1), (3, 'A5', 1)], [(0, 'D6', 3.4)]]
UNDER = [('D', 'D/F#'), ('D', 'Bm'), ('G', 'Em'), ('D/F#', 'A'), ('Bm', 'G'), ('D', 'A'), ('D', 'D')]


def crown():
    n = len(TUNE); H = Hall(n * BAR + .6, 3.0, .36, 2.8)
    H.add(cymbal(.95, 5), 0, .2, 1); H.add(gong(.5, 74, 5), 0, 0, .8); H.add(drum(1.0, 46), 0, 0, 1); H.add(drum(.8, 60), .02, 0, .7)
    for t, m in ((0, 'D2'), (0, 'A2')): H.add(timp(m, 0, .95), t, -.1, 1)
    for i, m in enumerate('D3 A3 D4 F#4 A4 D5 F#5 A5 D6 F#6 A6 D7'.split()): H.add(harp(m, 0, .7), .03 + i * .045, -.6 + i * .1, .8); H.add(glock(midi(m) + 12, 0, .3) if i > 5 else harp(m, 0, .3), .05 + i * .045, .5, .5)
    for b, (c1, c2) in enumerate(UNDER):
        big = 1.0 if b < 6 else .7
        for h, c in enumerate((c1, c2)):
            t = (b * 4 + 2 * h) * BEAT; d = 2 * BEAT * (1.9 if b == 6 else .98)
            if b == 6 and h: continue
            low(H, c, t, d, .72 * big); pad(H, c, t, d, .5 * big, 'D3', 5); pad(H, c, t, d, .42 * big, 'A3', 3, choir, .9)
            for m in tones(c, 'D3', 3): H.add(bone(m, d * .9, .5 * big), t, .4, .5)
            H.add(timp(bass(c, 'F2'), 0, .62 * big), t, -.15, .75)
            if b < 6:
                for i in range(4): H.add(harp(tones(c, 'D4', 5)[[0, 2, 3, 4][i]], 0, .5), t + i * BEAT / 2, .5, .55)
        if b < 6:
            for i in (0, 1, 1.5, 2, 3, 3.5): H.add(snare(.26 + .1 * (i == 0)), (b * 4 + i) * BEAT, .15, .4)
    line(H, trumpet, TUNE, BEAT, 0, .25, 1.0, .85); line(H, horn, TUNE, BEAT, 0, -.35, .9, .8, -12); line(H, strings, TUNE, BEAT, 0, -.15, .8, .7)
    line(H, trumpet, [[(0, 'A4', 1.5), (1.5, 'C#5', .5), (2, 'D5', 2)], [(0, 'F#5', 1.5), (1.5, 'E5', .5), (2, 'D5', 1), (3, 'B4', 1)], [(0, 'G5', 1.5), (1.5, 'F#5', .5), (2, 'E5', 1), (3, 'G5', 1)], [(0, 'F#5', 1), (1, 'D5', 1), (2, 'C#5', 2)]], BEAT, 0, .4, .6, .6)
    line(H, strings, TUNE[4:], BEAT, 4 * BAR, -.2, .6, .6, 12)
    H.add(swell(2 * BEAT, .5), 4 * BAR - 2 * BEAT, .2, .8); H.add(cymbal(.6, 4), 4 * BAR, .2, .8); H.add(swell(2 * BEAT, .55), 6 * BAR - 2 * BEAT, .2, .8); H.add(cymbal(.8, 5), 6 * BAR, .2, .9); H.add(drum(.8, 46), 6 * BAR, 0, .8)
    roll(H, 'A2', 6 * BAR - 1.5 * BEAT, 1.5 * BEAT, .25, .7)
    for i, m in enumerate('D5 F#5 A5 D6 F#6 A6'.split()): H.add(celesta(m, 0, .5), 6 * BAR + BEAT * (.5 + i * .5), .4, .7)
    x = H.mix(); t = np.arange(x.shape[1]) / SR; save('crown', x * (1 - .16 * np.clip((t - 2 * BAR) / BAR, 0, 1)), -16.5, 128)


# ---------------------------------------------------------------- small sounds
def fx(name, sec, rms, play, decay=1.5, wet=.3):
    H = Hall(sec, decay, wet, .6); play(H); save(name, H.mix(), rms, 64)


FX = {
    'light': (1.7, -25, lambda H: (H.add(glock('D5', 0, .5), 0), H.add(celesta('D5', 0, .55), 0), H.add(harp('D4', 0, .3), 0), H.add(air(.35, 900, 3800, .12, .4), 0))),
    'pass': (.7, -27, lambda H: (H.add(air(.5, 1500, 4600, .5, .45), 0), [H.add(glock(m, 0, .22), .05 + i * .05, .3 - i * .2, .6) for i, m in enumerate((86, 93, 98))])),
    'hover': (1.3, -23, lambda H: ([H.add(trem(m, .95, .45), .02, .4 - .4 * i, .8) for i, m in enumerate((69, 73, 76))], [H.add(celesta(m, 0, .5), i * .11, .2, .8) for i, m in enumerate((81, 85, 88, 93))])),
    'away': (.9, -24, lambda H: (H.add(air(.6, 3600, 600, .6, .3), 0), [H.add(pizz(m, 0, .7), i * .09, -.2, .9) for i, m in enumerate((82, 77, 73, 69))])),
    'tick': (.6, -26, lambda H: (H.add(marimba('D5', 0, .5), 0), H.add(celesta('D6', 0, .3), 0, .2, .7))),
    'ribbon': (1.4, -23, lambda H: (H.add(air(.7, 600, 3400, .5, .5), 0), arp(H, harp, [62, 66, 69, 74, 78, 81, 86], .05, .06, .8, .6))),
    'story': (2.0, -24, lambda H: [H.add(celesta(m, 0, .55), i * .16, .3 - i * .2, .9) for i, m in enumerate((78, 81, 86, 90))])
}
MUSIC = {'night': night, 'rise': rise, 'hush': hush, 'drop': drop, 'crown': crown}
CELLS = [f'{a}-{k}' for a in ('flight', 'carousel', 'ray') for k in GROW]

if __name__ == '__main__':
    args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    for n in args or [*MUSIC, *CELLS, *FX]:
        if n in MUSIC: MUSIC[n]()
        elif n in FX: fx(n, *FX[n])
        else: cell(n)
