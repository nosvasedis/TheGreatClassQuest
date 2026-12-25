"""Music and effects for the three ceremonies, all written round D (the garden sits in G, its neighbour).
Usage: blender -b --factory-startup -P tools/ceremony-music/scores.py -- [names…]   (or any Python 3 with numpy)
Needs ffmpeg. Loops are written with half a second of themselves on both sides; ceremonyAudio.js loops inside that."""
import os, sys, subprocess, wave
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from orchestra import *
ROOT = os.path.abspath(os.path.join(HERE, '../..'))
OUT = os.environ.get('CEREMONY_AUDIO_OUT') or os.path.join(ROOT, 'assets/ceremony')
PAD = .5
CH = {'Dm': 'D F A', 'Bb': 'Bb D F', 'C': 'C E G', 'F': 'F A C', 'A': 'A C# E', 'Gm': 'G Bb D', 'Bm': 'B D F#', 'G': 'G B D', 'D': 'D F# A', 'Em': 'E G B',
      'F#m': 'F# A C#', 'A7': 'A C# G', 'D/F#': 'D F# A', 'A/C#': 'A C# E', 'Asus': 'A D E', 'D5': 'D A D'}
BASS = {'D/F#': 'F#', 'A/C#': 'C#'}


def tones(c, lo, count):
    """Chord notes climbing from the midi note lo."""
    pcs = {midi(n + '0') % 12 for n in CH[c].split()}
    return [m for m in range(midi(lo), midi(lo) + 40) if m % 12 in pcs][:count]


def bass(c, lo='D2'):
    pc = midi((BASS.get(c) or CH[c].split()[0]) + '0') % 12; m = midi(lo)
    while m % 12 != pc: m += 1
    return m


def save(name, x, folder, kbps, mono=False, rms=-19.0, low_db=-3.0):
    x = master(x, rms, low_db=low_db) if rms else x
    if mono: x = x.mean(0, keepdims=True)
    p = os.path.join(OUT, folder); os.makedirs(p, exist_ok=True); tmp = os.path.join(p, name + '.wav')
    with wave.open(tmp, 'wb') as w:
        w.setnchannels(x.shape[0]); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(x, -1, 1) * 32767).astype('<i2').T.tobytes())
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', tmp, '-codec:a', 'libmp3lame', '-b:a', f'{kbps}k'] + (['-ar', '32000'] if mono else []) + [os.path.join(p, name + '.mp3')], check=True)
    os.remove(tmp); print('MADE', folder, name, f'{x.shape[1] / SR:.2f}s', flush=True)


def loop(name, bpm, bars, play, decay=2.6, wet=.3, rms=-19.0, low_db=-3.0):
    beat = 60 / bpm; H = Hall(bars * 4 * beat, decay, wet, 5.0, True); play(H, beat); y = H.mix(); p = int(PAD * SR)
    save(name, np.concatenate([y[:, -p:], y, y[:, :p]], 1), 'music', 96, rms=rms, low_db=low_db)


def shot(name, seconds, play, decay=2.8, wet=.34, rms=-18.0):
    H = Hall(seconds, decay, wet, 1.2); play(H); save(name, H.mix(), 'music', 96, rms=rms)


def line(H, inst, notes, beat, at=0.0, pan=0, gain=1, vel=.8, up=0, legato=.96, send=1):
    """notes: [[(beat, note, length)…] per bar]"""
    for b, bar in enumerate(notes):
        for s, n, d in bar:
            H.add(inst(midi(n) + up, d * beat * legato, vel), at + (b * 4 + s) * beat, pan, gain, send)


def pad(H, c, at, dur, vel=.5, lo='D3', count=4, inst=strings, gain=1):
    ns = tones(c, lo, count)
    for i, n in enumerate(ns):
        H.add(inst(n, dur, vel), at, -.55 + 1.1 * i / max(1, len(ns) - 1), gain * .6)
    return ns


def low(H, c, at, dur, vel=.7, lo='D2', gain=1):
    H.add(strings(bass(c, lo), dur, vel, .05, .3), at, .35, gain); H.add(strings(bass(c, lo) - 12, dur, vel, .06, .3), at, .45, gain * .7)


def roll(H, n, at, dur, v0, v1, rate=.062):
    k = int(dur / rate)
    for i in range(k): H.add(timp(n, 0, v0 + (v1 - v0) * (i / k) ** 1.5), at + i * rate + rng.uniform(0, .006), -.2, .5)


# ------------------------------------------------------------------ the arena
ARENA = ['Dm', 'Dm', 'Bb', 'C', 'Dm', 'F', 'C', 'A', 'Gm', 'Dm', 'Bb', 'F', 'Gm', 'A', 'Dm', 'Dm']
ARENA_TUNE = [[(0, 'D4', 1), (1, 'A4', 1.5), (2.5, 'G4', .5), (3, 'F4', 1)], [(0, 'E4', .5), (.5, 'F4', .5), (1, 'D4', 3)], [(0, 'F4', 1), (1, 'D5', 1.5), (2.5, 'C5', .5), (3, 'Bb4', 1)], [(0, 'A4', .5), (.5, 'Bb4', .5), (1, 'G4', 2), (3, 'C4', 1)],
              [(0, 'D4', 1), (1, 'A4', 1.5), (2.5, 'Bb4', .5), (3, 'C5', 1)], [(0, 'A4', 1.5), (1.5, 'G4', .5), (2, 'F4', 2)], [(0, 'G4', 1), (1, 'C5', 1), (2, 'E5', 1), (3, 'D5', 1)], [(0, 'C#5', 3), (3, 'A4', 1)],
              [(0, 'D5', 1.5), (1.5, 'Bb4', .5), (2, 'G4', 1), (3, 'Bb4', 1)], [(0, 'A4', 1.5), (1.5, 'F4', .5), (2, 'D4', 1), (3, 'F4', 1)], [(0, 'Bb4', 1), (1, 'D5', 1), (2, 'F5', 1.5), (3.5, 'D5', .5)], [(0, 'C5', 1), (1, 'A4', 1), (2, 'F5', 2)],
              [(0, 'G5', 1.5), (1.5, 'F5', .5), (2, 'D5', 1), (3, 'Bb4', 1)], [(0, 'E5', 1), (1, 'C#5', 1), (2, 'A5', 2)], [(0, 'F5', 1), (1, 'E5', .5), (1.5, 'D5', .5), (2, 'A4', 1), (3, 'E5', 1)], [(0, 'D5', 2.6)]]


def arena(H, beat):
    bar = 4 * beat
    for b, c in enumerate(ARENA):
        t = b * bar; big = b >= 8
        low(H, c, t, bar * .97, .62 + .14 * big); pad(H, c, t, bar * .98, .34 + .16 * big)
        r = bass(c, 'D3'); f = r + 7
        for i in range(8):
            H.add(marc([r, r, f, r, r + 12, r, f, r][i] - (12 if b % 8 < 4 and not big else 0), beat * .34, .42 + .14 * (i % 4 == 0) + .08 * big), t + i * beat / 2, -.35, .55)
        H.add(timp(bass(c, 'F2') if big else 'D2', 0, .75 if big else .5), t, -.15, .7)
        if big:
            H.add(timp(bass(c, 'F2'), 0, .45), t + 2.5 * beat, -.15, .6); H.add(timp(bass(c, 'F2'), 0, .55), t + 3 * beat, -.15, .6)
            for i in (0, 1.5, 2, 3, 3.5): H.add(snare(.3 + .1 * (i == 0)), t + i * beat, .2, .45)
        if big and b % 2 == 0: pad(H, c, t, bar * 2, .3, 'A3', 4, choir)
    line(H, horn, ARENA_TUNE[:8], beat, 0, -.3, 1.05, .78); line(H, horn, ARENA_TUNE[8:], beat, 8 * bar, -.35, .85, .85)
    line(H, trumpet, ARENA_TUNE[8:], beat, 8 * bar, .3, .82, .72); line(H, strings, ARENA_TUNE[8:], beat, 8 * bar, -.1, .8, .7, 12)
    line(H, celesta, ARENA_TUNE[4:8], beat, 4 * bar, .4, .5, .5, 12)
    H.add(cymbal(.5), 8 * bar, .2, .8); H.add(swell(2 * beat, .45), 6 * beat + 6 * bar, .2, .8); H.add(cymbal(.3), 12 * bar, .2, .7)
    roll(H, 'A2', 7 * bar + 2 * beat, 2 * beat, .15, .6)
    for i, n in enumerate(['A3', 'D4', 'F4', 'A4', 'D5', 'F5', 'A5']): H.add(harp(n, 0, .5), 15 * bar + 1.5 * beat + i * beat * .25, .5, .8)


HEROES = ['Bm', 'G', 'D', 'A', 'Em', 'G', 'Bm', 'A', 'G', 'D/F#', 'Em', 'Bm', 'G', 'A', 'Bm', 'A']
HEROES_TUNE = [[(0, 'F#5', 2), (2, 'B4', 1), (3, 'D5', 1)], [(0, 'D5', 1.5), (1.5, 'E5', .5), (2, 'B4', 2)], [(0, 'A4', 1), (1, 'D5', 1), (2, 'F#5', 1), (3, 'A5', 1)], [(0, 'E5', 3), (3, 'C#5', 1)],
               [(0, 'G5', 2), (2, 'E5', 1), (3, 'F#5', 1)], [(0, 'D5', 2), (2, 'B4', 2)], [(0, 'F#5', 1.5), (1.5, 'G5', .5), (2, 'F#5', 1), (3, 'D5', 1)], [(0, 'C#5', 2), (2, 'E5', 2)],
               [(0, 'B5', 2), (2, 'A5', 1), (3, 'G5', 1)], [(0, 'F#5', 2), (2, 'A5', 2)], [(0, 'G5', 1), (1, 'F#5', 1), (2, 'E5', 1), (3, 'G5', 1)], [(0, 'F#5', 2), (2, 'D5', 2)],
               [(0, 'D5', 1), (1, 'G5', 1), (2, 'B5', 2)], [(0, 'A5', 2), (2, 'E5', 1), (3, 'C#5', 1)], [(0, 'D5', 2), (2, 'F#5', 1), (3, 'E5', 1)], [(0, 'E5', 2), (2, 'C#5', 2)]]


def heroes(H, beat):
    bar = 4 * beat
    for b, c in enumerate(HEROES):
        t = b * bar; big = b >= 8
        low(H, c, t, bar * .98, .42 + .12 * big); pad(H, c, t, bar, .3 + .14 * big)
        a = tones(c, 'B2', 7)
        for i, k in enumerate([0, 2, 3, 4, 5, 4, 3, 2]): H.add(harp(a[k], 0, .5 + .12 * (i == 0)), t + i * beat / 2, .45, .8)
        if b % 2 == 0: pad(H, c, t, bar * 1.95, .26 + .1 * big, 'F#3', 4, choir)
        if big: H.add(timp(bass(c, 'F2'), 0, .4), t, -.15, .6); H.add(pizz(bass(c, 'D3'), 0, .5), t + 2 * beat, .3, .7)
        H.add(glock(a[-1] + 24, 0, .3), t + 3.5 * beat, .6, .6)
    line(H, flute, HEROES_TUNE[:8], beat, 0, -.2, 1.15, .75); line(H, celesta, HEROES_TUNE[:8], beat, 0, .3, .65, .5)
    line(H, horn, HEROES_TUNE[8:], beat, 8 * bar, -.3, 1.0, .7, -12); line(H, strings, HEROES_TUNE[8:], beat, 8 * bar, .1, .95, .7)
    line(H, flute, HEROES_TUNE[12:], beat, 12 * bar, -.2, .7, .6)
    H.add(swell(2 * beat, .3), 7 * bar + 2 * beat, 0, .8); H.add(cymbal(.22), 8 * bar, .2, .7)


def duel(H, beat):
    bar = 4 * beat
    for b, c in enumerate(['Dm', 'Dm', 'Bb', 'Bb', 'Gm', 'Gm', 'A', 'A7']):
        t = b * bar; g = b / 7; r = bass(c, 'D2')
        for i in range(16): H.add(marc(r + [0, 0, 12, 0, 7, 0, 12, 0][i % 8], beat * .17, .4 + .18 * (i % 4 == 0) + .16 * g), t + i * beat / 4, -.4 + .1 * (i % 2), .52)
        for n in tones(c, 'A3', 3): H.add(trem(n, bar * .99, .2 + .3 * g), t, .3, .6)
        H.add(strings(bass(c, 'D2') - 12, bar * .98, .6), t, .4, .8)
        for s, v in ((0, .85), (.45, .55), (2, .7), (2.45, .45)): H.add(timp('D2', 0, v * (.7 + .3 * g)), t + s * beat, -.1, .8)
        for i in range(4): H.add(marimba('D6', 0, .16), t + (i + .5) * beat, .5, .5)
        if b % 2 == 0: H.add(horn(tones(c, 'A3', 1)[0], bar * 1.8, .35 + .3 * g), t, -.35, .8)
    for i in range(24): H.add(snare(.1 + .35 * i / 24), 7 * bar + 2 * beat + i * beat / 12, .2, .5)
    H.add(swell(2 * beat, .4), 7 * bar + 2 * beat, .2, .8)


def victory(H):
    b = .5; hit = lambda at, c, d, v=.9: ([H.add(trumpet(n, d, v), at * b, .3, .6) for n in tones(c, 'A4', 3)], [H.add(bone(n, d, v), at * b, .1, .6) for n in tones(c, 'D3', 3)], [H.add(horn(n, d, v), at * b, -.35, .6) for n in tones(c, 'A3', 3)])
    H.add(cymbal(.8), 0, .2); H.add(drum(.8), 0); H.add(timp('D2', 0, .95), 0, -.1); hit(0, 'D', .32)
    for s in (.66, 1, 1.33): H.add(trumpet('A4', .13, .8), s * b, .3, .8); H.add(trumpet('D5', .13, .8), s * b, .4, .8)
    hit(2, 'G', .45); H.add(timp('G2', 0, .7), 2 * b); hit(3, 'A', .45); H.add(timp('A2', 0, .8), 3 * b)
    hit(4, 'D', 1.3); H.add(cymbal(.7), 4 * b, -.2); H.add(timp('D2', 0, .95), 4 * b); H.add(drum(.7), 4 * b)
    T = [(6, 'D5', 1), (7, 'E5', .5), (7.5, 'F#5', .5), (8, 'A5', 2), (10, 'G5', 1), (11, 'F#5', 1), (12, 'B5', 2), (14, 'A5', 1), (15, 'E5', 1), (16, 'F#5', .5), (16.5, 'G5', .5), (17, 'A5', 1), (18, 'B5', 1), (19, 'C#6', 1), (20, 'D6', 5)]
    for s, n, d in T: H.add(trumpet(n, d * b * .95, .8), s * b, .3, .8); H.add(horn(midi(n) - 12, d * b * .95, .85), s * b, -.35, .85); H.add(strings(n, d * b, .8), s * b, -.1, .85); H.add(glock(midi(n) + 12, 0, .4), s * b, .5, .6)
    for s, c, d in ((6, 'D', 2), (8, 'D/F#', 2), (10, 'G', 2), (12, 'G', 2), (14, 'A', 2), (16, 'Bm', 2), (18, 'G', 1), (19, 'A', 1), (20, 'D', 5)):
        low(H, c, s * b, d * b * .97, .8); pad(H, c, s * b, d * b * .98, .5); pad(H, c, s * b, d * b, .45, 'A3', 4, choir); H.add(timp(bass(c, 'F2'), 0, .7), s * b)
        [H.add(bone(n, d * b * .9, .55), s * b, .15, .5) for n in tones(c, 'D3', 2)]
    H.add(swell(1.0, .6), 18 * b, .2); roll(H, 'A2', 19 * b, b, .3, .8); H.add(cymbal(.95), 20 * b, .2); H.add(gong(.6), 20 * b); H.add(drum(.9), 20 * b); hit(20, 'D', 2.3, .9)
    for i, n in enumerate(['D5', 'F#5', 'A5', 'D6', 'F#6', 'A6', 'D7']): H.add(glock(n, 0, .5), (20.2 + i * .22) * b, .5); H.add(harp(midi(n) - 12, 0, .6), (20 + i * .16) * b, -.5)
    H.add(bell('D5', 0, .8), 20 * b, -.4)


# ------------------------------------------------------------------ the garden
GARDEN = ['G', 'Em', 'C', 'D', 'G', 'Bm', 'C', 'D', 'Em', 'C', 'G', 'D', 'C', 'D', 'G', 'G']
GARDEN_TUNE = [[(0, 'D5', 1), (1, 'G5', .5), (1.5, 'A5', .5), (2, 'B5', 1), (3, 'G5', 1)], [(0, 'E5', .5), (.5, 'G5', .5), (1, 'B5', 1), (2, 'A5', 1), (3, 'G5', 1)], [(0, 'C6', 1), (1, 'B5', .5), (1.5, 'A5', .5), (2, 'G5', 1), (3, 'E5', 1)], [(0, 'A5', 1), (1, 'F#5', 1), (2, 'D5', 2)],
               [(0, 'D5', 1), (1, 'G5', .5), (1.5, 'A5', .5), (2, 'B5', 1), (3, 'D6', 1)], [(0, 'B5', 1), (1, 'F#5', 1), (2, 'D5', 1), (3, 'F#5', 1)], [(0, 'E5', 1), (1, 'G5', 1), (2, 'C6', 1), (3, 'B5', .5), (3.5, 'A5', .5)], [(0, 'A5', 2), (2, 'D5', 1.5)],
               [(0, 'G5', 1), (1, 'E5', .5), (1.5, 'G5', .5), (2, 'B5', 2)], [(0, 'C6', 1), (1, 'G5', 1), (2, 'E5', 2)], [(0, 'D5', .5), (.5, 'G5', .5), (1, 'B5', 1), (2, 'D6', 1), (3, 'B5', 1)], [(0, 'A5', 1.5), (1.5, 'B5', .5), (2, 'A5', 2)],
               [(0, 'E5', 1), (1, 'G5', 1), (2, 'C6', 1), (3, 'E6', 1)], [(0, 'D6', 1), (1, 'C6', .5), (1.5, 'B5', .5), (2, 'A5', 1), (3, 'F#5', 1)], [(0, 'G5', 1.5), (1.5, 'A5', .5), (2, 'B5', 1), (3, 'D6', 1)], [(0, 'G5', 2.5)]]


def garden(H, beat):
    bar = 4 * beat
    for b, c in enumerate(GARDEN):
        t = b * bar; a = tones(c, 'G3', 4); warm = b >= 8
        H.add(pizz(bass(c, 'E2') , 0, .85), t, .35, .9); H.add(pizz(bass(c, 'E2') + 7, 0, .65), t + 2 * beat, .35, .9)
        for s in (1, 3): [H.add(pizz(n, 0, .42), t + s * beat, -.35 + .2 * i, .6) for i, n in enumerate(a[1:])]
        for i, k in enumerate([0, 1, 2, 3, 2, 1, 2, 3]): H.add(harp(a[k] + 12, 0, .3), t + i * beat / 2, .5, .55)
        pad(H, c, t, bar, .2 + .16 * warm, 'G3', 4)
        if b % 4 == 3: [H.add(glock(n, 0, .3), t + (2 + i * .5) * beat, .5, .6) for i, n in enumerate(tones(c, 'D6', 4))]
    line(H, celesta, GARDEN_TUNE[:8], beat, 0, .15, 1.15, .72); line(H, flute, GARDEN_TUNE[4:8], beat, 4 * bar, -.3, .7, .55)
    line(H, flute, GARDEN_TUNE[8:], beat, 8 * bar, -.25, 1.05, .72); line(H, celesta, GARDEN_TUNE[8:], beat, 8 * bar, .3, .6, .5); line(H, strings, GARDEN_TUNE[8:], beat, 8 * bar, 0, .5, .5, -12)
    line(H, oboe, [[(0, 'B4', 2), (2, 'G4', 2)], [(0, 'G4', 4)], [(0, 'B4', 2), (2, 'D5', 2)], [(0, 'F#4', 4)]], beat, 8 * bar, -.4, .7, .5)


def golden(H):
    b = .56
    for i, n in enumerate(['D4', 'F#4', 'A4', 'B4', 'D5', 'E5', 'F#5', 'A5', 'B5', 'D6', 'F#6', 'A6']): H.add(harp(n, 0, .55 + .02 * i), i * .055, -.4 + .07 * i, .9)
    H.add(swell(.7, .4), 0, .2); H.add(cymbal(.35), .75, .2)
    T = [(0, 'F#5', 2), (2, 'A5', 1), (3, 'B5', 1), (4, 'D6', 3), (7, 'B5', 1), (8, 'A5', 2), (10, 'G5', 1), (11, 'F#5', 1), (12, 'E5', 1), (13, 'F#5', 1), (14, 'A5', 2), (16, 'B5', 1.5), (17.5, 'C#6', .5), (18, 'D6', 6)]
    for s, n, d in T: H.add(strings(n, d * b, .8), .72 + s * b, -.1, .95); H.add(flute(n, d * b * .95, .65), .72 + s * b, -.3, .7); H.add(celesta(midi(n) + 12, 0, .5), .72 + s * b, .4, .7); H.add(horn(midi(n) - 12, d * b * .95, .55), .72 + s * b, -.4, .6)
    for s, c, d in ((0, 'D', 4), (4, 'G', 4), (8, 'D/F#', 2), (10, 'Em', 2), (12, 'A', 4), (16, 'G', 2), (18, 'D', 6)):
        t = .72 + s * b; low(H, c, t, d * b, .6); pad(H, c, t, d * b, .45); pad(H, c, t, d * b, .4, 'A3', 4, choir); a = tones(c, 'D3', 7)
        for i in range(int(d * 2)): H.add(harp(a[[0, 2, 3, 4, 5, 6, 5, 4][i % 8]], 0, .5), t + i * b / 2, .5, .75)
    t = .72 + 18 * b; H.add(swell(1.0, .4), t - 1.0, .2); H.add(cymbal(.5), t, .2); H.add(timp('D2', 0, .6), t); H.add(bell('D5', 0, .7), t, -.4)
    for i, n in enumerate(['D6', 'F#6', 'A6', 'D7', 'A6', 'F#6', 'A6', 'D7']): H.add(glock(n, 0, .45), t + .1 + i * .16, .5 - .1 * i)


# ------------------------------------------------------------------ the grand ceremony (the same tunes as before, played by this orchestra)
def grand_tunes():
    """Reads the chords and tunes kept in grandCeremonyScore.js, so there is one score."""
    import re, json
    src = open(os.path.join(HERE, 'grandCeremonyScore.js'), encoding='utf8').read(); out = {}
    for name in ('FEST_CHORDS', 'FEST_MELODY', 'STORY_CHORDS', 'STORY_MELODY', 'HALL_CHORDS', 'HALL_MELODY'):
        body = re.search(r'const ' + name + r' = (\[.*?\]);\n', src, re.S).group(1); out[name] = json.loads(body.replace("'", '"'))
    return out


def festival(H, beat):
    S = grand_tunes(); bar = 4 * beat; M = S['FEST_MELODY']
    for b, c in enumerate(S['FEST_CHORDS']):
        t = b * bar; big = b >= 8
        for s, k, v in ((0, 0, .85), (2, 7, .7), (3.5, 7, .4)): H.add(pizz(bass(c) + k, 0, v), t + s * beat, .35, .9)
        low(H, c, t, beat * 1.6, .55); pad(H, c, t, bar * .97, .34 + .12 * big)
        a = tones(c, 'D4', 4)
        for i, k in enumerate([0, 1, 2, 3, 2, 1, 2, 3]): H.add(harp(a[k], 0, .42), t + i * beat / 2, .5, .6)
        for s in (1, 3): [H.add(horn(n, beat * .3, .42), t + s * beat, -.4, .4) for n in tones(c, 'A3', 3)]
        H.add(timp(bass(c, 'F2'), 0, .6 + .15 * big), t, -.1, .7); H.add(timp(bass(c, 'F2'), 0, .35), t + 2 * beat, -.1, .6)
        for i in range(8): H.add(snare(.16 + .12 * (i % 4 == 2)), t + i * beat / 2, .2, .4)
        if big: [H.add(bone(n, beat * 1.7, .5), t, .2, .42) for n in tones(c, 'D3', 3)]
    line(H, flute, M[:8], beat, 0, -.25, 1.0, .72); line(H, oboe, M[:8], beat, 0, -.35, .5, .6); line(H, strings, M[4:8], beat, 4 * bar, 0, .7, .65)
    line(H, trumpet, M[8:], beat, 8 * bar, .3, .8, .72); line(H, strings, M[8:], beat, 8 * bar, -.1, .9, .75); line(H, glock, M[8:], beat, 8 * bar, .5, .55, .5, 12)
    H.add(swell(2 * beat, .4), 7 * bar + 2 * beat, .2); H.add(cymbal(.5), 8 * bar, .2); H.add(cymbal(.3), 0, .2)
    for i, n in enumerate(['D4', 'E4', 'F#4', 'G4', 'A4', 'B4', 'C#5', 'D5']): H.add(harp(n, 0, .55), 15 * bar + (2 + i * .25) * beat, .4)


def story(H, beat):
    S = grand_tunes(); bar = 4 * beat
    for b, c in enumerate(S['STORY_CHORDS']):
        t = b * bar; a = tones(c, 'D3', 7); low(H, c, t, bar, .32); pad(H, c, t, bar, .26)
        for i, k in enumerate([0, 1, 2, 3, 4, 5, 6, 5]): H.add(harp(a[k], 0, .5 + .12 * (i == 0)), t + i * beat / 2, .4, .85)
        if b % 2 == 0: pad(H, c, t, bar * 1.95, .22, 'A3', 3, choir)
    line(H, celesta, S['STORY_MELODY'], beat, 0, .2, 1.0, .65); line(H, flute, S['STORY_MELODY'][4:8], beat, 4 * bar, -.3, .6, .5, -12); line(H, strings, S['STORY_MELODY'][8:], beat, 8 * bar, 0, .6, .5, -12)


def suspense(H, beat):
    duel(H, beat); bar = 4 * beat
    for b in (0, 4): pad(H, ['Dm', 'Gm'][b // 4], b * bar, bar * 2, .4, 'D3', 3, choir)


def crowning(H):
    b = .6; victory_hits = [(0, 'D', .5), (2, 'G', .9), (3, 'A', .9), (4, 'D', 2), (7.5, 'G', 1.4), (9, 'A', 1), (10, 'D', 6)]
    for s, c, d in victory_hits:
        [H.add(trumpet(n, d * b * .95, .85), s * b, .3, .6) for n in tones(c, 'A4', 3)]; [H.add(bone(n, d * b * .95, .85), s * b, .1, .6) for n in tones(c, 'D3', 3)]; [H.add(horn(n, d * b * .95, .85), s * b, -.35, .6) for n in tones(c, 'A3', 3)]
        H.add(timp(bass(c, 'F2'), 0, .85), s * b, -.1)
        if d >= 1.4: pad(H, c, s * b, d * b, .6); pad(H, c, s * b, d * b, .5, 'A3', 4, choir); low(H, c, s * b, d * b, .8)
    for s in (.67, 1, 1.33): H.add(trumpet('D5', .16, .8), s * b, .3, .8); H.add(trumpet('A4', .16, .8), s * b, .4, .8)
    for i, n in enumerate(['F#5', 'E5', 'D5']): H.add(trumpet(n, .28, .8), (6 + i * .5) * b, .3, .9); H.add(horn(midi(n) - 12, .28, .8), (6 + i * .5) * b, -.3, .9)
    for i, n in enumerate(['A4', 'B4', 'C#5', 'D5', 'E5', 'F#5', 'G5', 'A5']): H.add(harp(n, 0, .7), (9 + i * .12) * b, -.4)
    roll(H, 'A2', 9 * b, b, .3, .85); H.add(swell(.9, .6), 10 * b - .9, .2)
    for s, v in ((0, .7), (4, .6), (10, 1)): H.add(cymbal(v), s * b, .2); H.add(drum(v * .9), s * b)
    H.add(gong(.7), 10 * b); H.add(bell('D5', 0, .9), 10 * b, -.4)
    for i, n in enumerate(['D6', 'A5', 'F#6', 'D6', 'A6', 'F#6', 'D7']): H.add(glock(n, 0, .55), (10.25 + i * .25) * b, .5)


def hall(H, beat):
    S = grand_tunes(); bar = 4 * beat; M = S['HALL_MELODY']
    for b, c in enumerate(S['HALL_CHORDS']):
        t = b * bar; big = b >= 8; a = tones(c, 'D3', 6); low(H, c, t, bar * .98, .5 + .15 * big); pad(H, c, t, bar, .36 + .14 * big)
        for i, k in enumerate([0, 2, 3, 4, 5, 4, 3, 2]): H.add(harp(a[k], 0, .5), t + i * beat / 2, .45, .8)
        if b >= 4: pad(H, c, t, bar, .3 + .1 * big, 'A3', 4, choir)
        if b % 2 == 0: H.add(timp(bass(c, 'F2'), 0, .4 + .25 * big), t, -.1, .7)
    line(H, horn, M, beat, 0, -.3, 1.05, .72); line(H, strings, M[4:], beat, 4 * bar, 0, .75, .65); line(H, trumpet, M[8:], beat, 8 * bar, .3, .5, .55); line(H, flute, M[8:], beat, 8 * bar, -.2, .5, .5, 12)
    H.add(swell(2 * beat, .35), 7 * bar + 2 * beat, .2); H.add(cymbal(.35), 8 * bar, .2); [H.add(glock(n, 0, .35), 11 * bar + (2 + i * .25) * beat, .5) for i, n in enumerate(['A5', 'D6', 'F#6', 'A6'])]


MUSIC = {'arena-theme': lambda n: loop(n, 104, 16, arena), 'heroes-theme': lambda n: loop(n, 84, 16, heroes, 3.2, .38), 'duel-tension': lambda n: loop(n, 104, 8, duel, 2.2, .24, -20, -11),
         'victory-fanfare': lambda n: shot(n, 14.5, victory), 'garden-theme': lambda n: loop(n, 104, 16, garden, 1.8, .26), 'golden-bloom': lambda n: shot(n, 15.8, golden, 3.2, .4),
         'grand-festival': lambda n: loop(n, 116, 16, festival, 2.4, .28), 'grand-story': lambda n: loop(n, 72, 12, story, 3.6, .42), 'grand-suspense': lambda n: loop(n, 96, 8, suspense, 2.8, .3, -20, -11),
         'grand-crowning': lambda n: shot(n, 11.2, crowning, 3.4, .38), 'grand-hall': lambda n: loop(n, 80, 12, hall, 3.4, .38)}


# ------------------------------------------------------------------ effects
def spark(H, notes, at=0.0, gap=.07, vel=.6, inst=glock, pan0=-.4):
    for i, n in enumerate(notes): H.add(inst(n, 0, vel), at + i * gap, pan0 + .8 * i / max(1, len(notes) - 1))


def brass(H, notes, at, dur, vel=.75, gain=.6):
    for i, n in enumerate(notes):
        m = midi(n); H.add((trumpet if m >= 62 else bone)(n, dur, vel), at, .3 - .2 * i, gain); H.add(horn(n, dur, vel), at, -.35, gain * .7)


def fx_wood(H, at=0, vel=.7):
    H.add(marimba('D3', 0, vel), at, 0, 1); H.add(drum(vel * .6, 70), at, 0, .8, .4)


FX = {
    'boom': (2.4, lambda H: (H.add(drum(1), 0), H.add(timp('D2', 0, .7), 0))),
    'drum_crash': (4.2, lambda H: (H.add(cymbal(.9), 0, .2), H.add(drum(1), 0), H.add(timp('D2', 0, .9), 0))),
    'drop': (1.6, lambda H: (H.add(drum(.8, 58), 0), H.add(marimba('D3', 0, .5), .012))),
    'whoosh': (1.4, lambda H: H.add(air(.75, 320, 2400, .55), 0, 0, 1, .7)),
    'crack': (1.3, lambda H: (H.add(band(rng.normal(0, 1, 9000), 500, 5200) * np.exp(-np.arange(9000) / 700) * .8, 0), H.add(band(rng.normal(0, 1, 9000), 700, 6000) * np.exp(-np.arange(9000) / 420) * .5, .045), H.add(drum(.45, 90), 0), H.add(pizz('D3', 0, .5), .01))),
    'reveal': (3.0, lambda H: (spark(H, ['D5', 'F#5', 'A5', 'D6'], 0, .07, .6, harp), spark(H, ['D6', 'F#6', 'A6', 'D7'], .02, .07, .6), [H.add(strings(n, .7, .5, .06, .7), .05, .2, .5) for n in ('D4', 'A4', 'F#5')])),
    'gold': (4.4, lambda H: (brass(H, ['D4', 'A4', 'D5', 'F#5'], 0, 1.3, .85), H.add(cymbal(.45), 0, .2), H.add(timp('D2', 0, .8), 0), [H.add(choir(n, 1.4, .55, .08), 0, 0, .55) for n in ('D4', 'F#4', 'A4')], spark(H, ['A5', 'D6', 'F#6', 'A6', 'D7'], .06, .065, .7))),
    'chime': (2.8, lambda H: spark(H, ['A5', 'D6'], 0, .1, .7, celesta)),
    'medal_bronze': (3.0, lambda H: (H.add(marimba('D5', 0, .4), 0), brass(H, ['D4', 'A4'], .05, .5, .55), spark(H, ['A5', 'D6', 'F#6'], .05, .08, .55))),
    'medal_silver': (3.4, lambda H: (H.add(marimba('F#5', 0, .4), 0), brass(H, ['D4', 'F#4', 'A4'], .05, .8, .65), spark(H, ['D6', 'F#6', 'A6', 'D7'], .05, .07, .6))),
    'medal_gold': (3.4, lambda H: (H.add(marimba('A5', 0, .4), 0), spark(H, ['D7', 'A6', 'F#6', 'A6', 'D7'], .03, .06, .6), H.add(bell('D5', 0, .5), .03))),
    'podium_rise': (2.9, lambda H: (H.add(air(1.15, 110, 420, 1.1, .6), 0), H.add(drum(.6, 62), .12), H.add(timp('A2', 0, .5), .12), H.add(drum(.75, 55), .32), H.add(timp('D2', 0, .6), .32), H.add(drum(1, 46), .54), H.add(timp('D2', 0, .9), .54))),
    'podium_fanfare': (5.6, lambda H: (brass(H, ['D4', 'A4'], 0, .12), brass(H, ['D4', 'A4'], .16, .12), brass(H, ['F#4', 'D5'], .32, .4), brass(H, ['G4', 'B4'], .8, .12), brass(H, ['G4', 'B4'], .96, .12), brass(H, ['A4', 'C#5', 'E5'], 1.12, .3), H.add(swell(.6, .5), .9, .2), brass(H, ['D4', 'F#4', 'A4', 'D5', 'F#5'], 1.5, 2.0, .9), H.add(cymbal(.8), 1.5, .2), H.add(gong(.6, 74, 5), 1.5), H.add(drum(.9), 1.5), H.add(timp('D2', 0, .9), 1.5), [H.add(choir(n, 2.0, .6, .06), 1.5, 0, .6) for n in ('D4', 'A4', 'F#5')], spark(H, ['D6', 'F#6', 'A6', 'D7', 'A6', 'D7'], 1.56, .08, .6))),
    'tick': (.7, lambda H: H.add(marimba('A4', 0, .7), 0, 0, 1, .5)),
    'heartbeat': (1.5, lambda H: (H.add(drum(.95, 42), 0), H.add(drum(.6, 40), .24))),
    'fanfare': (3.6, lambda H: (brass(H, ['A3', 'D4', 'A4'], 0, .16), brass(H, ['A3', 'D4', 'A4'], .22, .16), brass(H, ['D4', 'F#4', 'A4', 'D5'], .44, 1.2, .85), H.add(timp('D2', 0, .8), .44), H.add(cymbal(.4), .44, .2))),
    'seed': (1.1, lambda H: (H.add(pizz('G4', 0, .8), 0), H.add(pizz('D4', 0, .5), .07))),
    'sprout': (2.2, lambda H: (spark(H, ['D5', 'E5', 'G5', 'A5', 'B5', 'D6'], 0, .075, .5, harp), H.add(flute('D6', .3, .4), .42, -.2, .8))),
    'pop': (3.0, lambda H: (H.add(pizz('G4', 0, .9), 0), spark(H, ['G5', 'B5', 'D6', 'G6', 'B6'], .04, .055, .65, celesta), [H.add(strings(n, .5, .4, .05, .6), .04, 0, .5) for n in ('G4', 'D5', 'B5')])),
    'gong': (5.6, lambda H: (H.add(gong(1, 74, 5.5), 0), H.add(drum(.6), 0))),
    'portal_open': (3.6, lambda H: (H.add(air(1.4, 180, 1700, .8, .5), 0), H.add(drum(.7), .05), [H.add(choir(n, 1.3, .55, .35), .15, 0, .6) for n in ('D4', 'A4', 'E5')], spark(H, ['D5', 'A5', 'E6', 'A6'], .25, .09, .55, celesta))),
    'charge': (1.9, lambda H: ([H.add(trem(n, 1.1, .5) * np.linspace(.15, 1.4, int((1.1 + .35) * SR)), 0, 0, .8) for n in ('D4', 'A4', 'D5')], spark(H, ['D5', 'E5', 'F#5', 'A5', 'B5', 'D6', 'F#6', 'A6'], .2, .115, .5, harp), H.add(swell(1.1, .6), 0, .2), [H.add(timp('A2', 0, .2 + i * .05), .5 + i * .06, 0, .6) for i in range(10)])),
    'rankup': (5.0, lambda H: (H.add(drum(1), 0), H.add(cymbal(.8), 0, .2), brass(H, ['A3', 'D4', 'F#4'], 0, .14), brass(H, ['A3', 'D4', 'F#4'], .19, .14), brass(H, ['B3', 'E4', 'G4'], .38, .3), brass(H, ['D4', 'F#4', 'A4', 'D5'], .72, 1.8, .9), H.add(timp('D2', 0, .9), .72), H.add(gong(.45, 74, 4.2), .72), [H.add(choir(n, 1.9, .6, .06), .72, 0, .6) for n in ('D4', 'A4', 'F#5')], spark(H, ['A5', 'D6', 'F#6', 'A6', 'D7'], .74, .07, .65))),
    'stamp': (1.2, lambda H: (H.add(drum(.9, 66), 0), H.add(band(rng.normal(0, 1, 5000), 200, 1800) * np.exp(-np.arange(5000) / 500) * .7, 0), H.add(marimba('D3', 0, .5), .008))),
    'quest_horn': (4.0, lambda H: (H.add(horn('A3', .13, .8), 0, -.3), H.add(horn('D4', .13, .8), .15, -.3), H.add(horn('F#4', .13, .85), .3, -.3), brass(H, ['D4', 'A4', 'E5'], .45, 1.3, .7), H.add(timp('D2', 0, .7), .45), spark(H, ['A5', 'E6', 'A6'], .5, .08, .5))),
    'road': (3.0, lambda H: (H.add(bell('A4', 0, .6), 0, -.2), H.add(bell('E5', 0, .6), .18, .2), [H.add(strings(n, .9, .35, .25, .8), .1, 0, .6) for n in ('D4', 'A4')])),
    'scroll': (2.0, lambda H: (H.add(band(rng.normal(0, 1, int(.8 * SR)), 900, 5200) * np.hanning(int(.8 * SR)) * (.4 + .3 * np.sin(np.arange(int(.8 * SR)) / 900)), 0, 0, .5), spark(H, ['D4', 'F#4', 'A4', 'D5'], .1, .09, .6, harp))),
    'grand_chapter': (4.6, lambda H: (H.add(gong(.6, 74, 4.4), 0), H.add(drum(.6), 0), spark(H, ['D4', 'F#4', 'A4', 'D5', 'F#5', 'A5'], .1, .06, .65, harp), H.add(bell('D5', 0, .7), .48), [H.add(horn(n, .9, .55), .48, -.3, .5) for n in ('D4', 'A4')])),
    'grand_medal': (1.8, lambda H: (H.add(marimba('D5', 0, .35), 0), H.add(glock('A6', 0, .6), .01))),
    'grand_unfurl': (2.6, lambda H: (H.add(air(.7, 240, 1500, .8), 0), brass(H, ['D4', 'A4'], .25, .5, .7))),
    'grand_crown': (4.4, lambda H: (H.add(cymbal(.8), 0, .2), H.add(drum(.9), 0), H.add(timp('D2', 0, .9), 0), H.add(bell('D5', 0, .8), 0), brass(H, ['D4', 'F#4', 'A4', 'D5'], .04, 1.5, .85), spark(H, ['D6', 'A5', 'F#6', 'D7', 'A6'], .1, .07, .7))),
    'spotlight': (1.3, lambda H: (H.add(drum(.5, 70), 0), H.add(air(.3, 1200, 500, .4, .2), 0), H.add(timp('A2', 0, .4), 0))),
    'cheer': (3.4, None),
    'tally': (.9, lambda H: (H.add(marimba('D4', 0, .7), 0, 0, 1, .4), H.add(celesta('D5', 0, .22), 0, 0, 1, .4))),
}
for i, n in enumerate(['D6', 'E6', 'F#6', 'A6', 'B6', 'D7']):
    FX[f'pling-{i}'] = (2.4, lambda H, n=n: (H.add(glock(n, 0, .6), 0), H.add(celesta(midi(n) - 12, 0, .4), 0)))
QUIET = {'tick': -24, 'tally': -24, 'whoosh': -26, 'chime': -22, 'seed': -22, 'scroll': -25, 'grand_medal': -24, 'road': -23, 'drop': -21, 'stamp': -21, 'crack': -21, 'heartbeat': -20, 'reveal': -20, 'sprout': -23, 'spotlight': -23, 'portal_open': -21, 'charge': -20, 'cheer': -25}


def cheer(H):
    """A far, happy crowd: many blurred voices and soft clapping, no single shout."""
    m = int(3.4 * SR); t = np.arange(m) / SR; g = (1 - np.exp(-t / .22)) * np.exp(-np.maximum(0, t - 1.0) / .8)
    for k in range(26):
        f = rng.uniform(210, 520); wob = np.cumsum(f * (1 + .10 * np.sin(6.283 * rng.uniform(.6, 1.6) * t + rng.random() * 6) + .05 * np.exp(-t / .5))) / SR
        p = wob - np.floor(wob); i = (p * N).astype(int); H.add(table('choir', f)[i] * g * .09, rng.uniform(0, .12), rng.uniform(-.8, .8), 1, 1.4)
    for _ in range(420):
        s = rng.gamma(2.2, .5); k = int(.03 * SR)
        if s < 3.0: H.add(band(rng.normal(0, 1, k), 900, 3800) * np.exp(-np.arange(k) / 260) * .16 * np.exp(-s / 1.6), s, rng.uniform(-.9, .9), 1, 1.2)


FX['cheer'] = (3.4, cheer)


def drumroll():
    """Two seconds of snare and timpani roll that loop; the app opens it like a curtain."""
    H = Hall(2.0, 1.2, .2, 1.5, True)
    for i in range(44): H.add(snare(.5 + .12 * rng.random()), i * 2 / 44 + rng.uniform(0, .004), .15 * (-1) ** i, .9)
    for i in range(32): H.add(timp('D2', 0, .34 + .08 * rng.random()), i * 2 / 32 + rng.uniform(0, .005), -.1, .34)
    y = H.mix(); p = int(PAD * SR); save('drumroll', np.concatenate([y[:, -p:], y, y[:, :p]], 1), 'fx', 64, True, -20)


def effect(name):
    sec, play = FX[name]; H = Hall(sec, 1.7 if sec > 1.5 else 1.0, .24, .35); play(H); x = H.mix(); save(name, x, 'fx', 64, True, QUIET.get(name, -18))


if __name__ == '__main__':
    args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else ([] if 'blender' in sys.argv[0].lower() else sys.argv[1:])
    for n in args or [*MUSIC, 'fx']:
        if n == 'fx':
            drumroll(); [effect(k) for k in FX]
        elif n == 'drumroll': drumroll()
        elif n in MUSIC: MUSIC[n](n)
        else: effect(n)
