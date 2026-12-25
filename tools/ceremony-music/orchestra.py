"""A small offline orchestra in numpy: bowed strings, horns, trumpets, choir, flute, harp, celesta, bells,
timpani and cymbals in one warm hall. It runs only on the maker's machine; the app plays the small mp3s."""
import numpy as np
SR = 44100
rng = np.random.default_rng(11)
NAMES = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}


def midi(n):
    if not isinstance(n, str):
        return n
    p = NAMES[n[0]]; i = 1
    while n[i] in '#b':
        p += 1 if n[i] == '#' else -1; i += 1
    return p + 12 * (int(n[i:]) + 1)


def hz(n):
    return 440 * 2 ** ((midi(n) - 69) / 12)


def env(n, a, d, s, r_from, r, curve=1.0):
    """attack, decay to s, release from r_from seconds."""
    t = np.arange(n) / SR
    e = np.minimum(1, t / max(a, 1e-4)) ** curve
    e = e * (s + (1 - s) * np.exp(-np.maximum(0, t - a) / max(d, 1e-3)))
    k = np.maximum(0, t - r_from)
    return e * np.exp(-k / max(r / 3.5, 1e-3))


def band(x, lo, hi, soft=.35):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR) + 1e-6
    g = 1 / (1 + (lo / f) ** (2 / soft)) if lo else 1
    g = g / (1 + (f / hi) ** (2 / soft)) if hi else g
    return np.fft.irfft(X * g, len(x))


N = 2048
_tab = {}


def table(kind, f0):
    """One cycle, band-limited for f0, shaped by the instrument's body."""
    key = (kind, round(12 * np.log2(f0 / 27.5) / 2))
    if key in _tab:
        return _tab[key]
    n = np.arange(1, max(2, int(min(64, 15000 / f0))))
    f = n * f0
    pk = lambda c, w, g: g * np.exp(-(np.log2(f / c) / w) ** 2)
    if kind == 'strings':
        a = n ** -1.18 * (.55 + pk(280, .35, .7) + pk(480, .3, .55) + pk(1100, .5, .4) + pk(2600, .5, .32)) / (1 + (f / 4200) ** 3)
    elif kind == 'brass_soft':
        a = n ** -.6 * np.exp(-(f / 900) ** 1.1) + n ** -1.0 * .02
    elif kind == 'brass_loud':
        a = n ** -.28 * (.7 + pk(1300, .55, .8) + pk(2400, .5, .3)) * np.exp(-(f / 3000) ** 1.25)
    elif kind == 'horn_soft':
        a = n ** -.8 * np.exp(-(f / 520) ** 1.15)
    elif kind == 'horn_loud':
        a = n ** -.5 * (.8 + pk(420, .5, .7)) * np.exp(-(f / 1350) ** 1.3)
    elif kind == 'choir':
        a = n ** -1.0 * (.12 + pk(700, .22, 1.3) + pk(1150, .2, .75) + pk(2800, .22, .22) + pk(300, .5, .35)) / (1 + (f / 4500) ** 4)
    elif kind == 'reed':
        a = n ** -.9 * (.3 + pk(1100, .4, 1.1) + pk(2600, .4, .35)) / (1 + (f / 5000) ** 4)
    else:
        a = n ** -2.0
    ph = np.random.default_rng(3).random(len(n)) * 6.283 if kind in ('strings', 'choir') else np.zeros(len(n))
    x = np.arange(N) / N * 2 * np.pi
    w = (a[:, None] * np.sin(n[:, None] * x[None] + ph[:, None])).sum(0)
    w /= np.sqrt((w ** 2).mean()) * 3
    _tab[key] = np.append(w, w[0])
    return _tab[key]


def osc(tab, f):
    """Read a table with a moving frequency."""
    p = np.cumsum(f) / SR
    p = (p - np.floor(p)) * N
    i = p.astype(int); return tab[i] + (tab[i + 1] - tab[i]) * (p - i)


def section(kind, f0, dur, voices, cents, vib, a, r, loud=None, vel=.8, scoop=0, noise=0, vibin=.35):
    n = int((dur + r) * SR); t = np.arange(n) / SR; out = np.zeros(n)
    for v in range(voices):
        det = 2 ** ((rng.normal(0, cents)) / 1200)
        vr = vib[0] * rng.uniform(.92, 1.08); vd = vib[1] * rng.uniform(.7, 1.2)
        drift = np.interp(t, np.arange(0, dur + r + 1, .4), rng.normal(0, cents * .25, len(np.arange(0, dur + r + 1, .4))))
        f = f0 * det * 2 ** ((drift + vd * 100 * np.sin(6.283 * vr * t + rng.random() * 6) * np.minimum(1, t / vibin) - scoop * 100 * np.exp(-t / .035)) / 1200 * 1)
        s = osc(table(kind, f0), f)
        if loud:
            b = env(n, a * 1.4, .35, .55, dur, r) * vel ** 1.2
            s = s * (1 - b) + osc(table(loud, f0), f) * b
        shift = int(rng.uniform(0, .014) * SR) if voices > 1 else 0
        out += np.concatenate([np.zeros(shift), s[:n - shift]])
    out /= voices ** .62
    if noise:
        out += band(rng.normal(0, 1, n), 1500, 6000) * noise
    return out


def strings(n, dur, vel=.7, a=.16, r=.5):
    x = section('strings', hz(n), dur, 6, 5, (5.4, .16), a, r)
    return x * env(int((dur + r) * SR), a, 1.5, .86, dur, r, 1.3) * vel * .5


def marc(n, dur, vel=.8):
    return strings(n, dur, vel * 1.15, .018, .16) * (1 + .5 * np.exp(-np.arange(int((dur + .16) * SR)) / SR / .07))


def trem(n, dur, vel=.6):
    x = strings(n, dur, vel, .12, .35); t = np.arange(len(x)) / SR
    return x * (.62 + .38 * np.sin(6.283 * 12.5 * t + .6 * np.sin(5 * t)))


def horn(n, dur, vel=.8):
    return section('horn_soft', hz(n), dur, 3, 4, (4.8, .05), .06, .35, 'horn_loud', vel, .35) * env(int((dur + .35) * SR), .06, .5, .82, dur, .35) * vel * .62


def trumpet(n, dur, vel=.8):
    return section('brass_soft', hz(n), dur, 3, 4, (5.2, .07), .028, .22, 'brass_loud', vel, .3) * env(int((dur + .22) * SR), .028, .3, .8, dur, .22) * vel * .46


def bone(n, dur, vel=.8):
    return section('brass_soft', hz(n), dur, 3, 5, (4.5, .03), .045, .28, 'brass_loud', vel * .8, .3) * env(int((dur + .28) * SR), .045, .35, .8, dur, .28) * vel * .5


def choir(n, dur, vel=.6, a=.4, r=.9):
    return section('choir', hz(n), dur, 8, 9, (5.1, .22), a, r, vibin=.7) * env(int((dur + r) * SR), a, 2, .9, dur, r, 1.4) * vel * .5


def flute(n, dur, vel=.7):
    f0 = hz(n); r = .18; m = int((dur + r) * SR); t = np.arange(m) / SR
    f = f0 * 2 ** (.17 * np.sin(6.283 * 5.1 * t) * np.minimum(1, t / .3) / 12) * (1 - .012 * np.exp(-t / .03))
    p = 6.283 * np.cumsum(f) / SR
    x = np.sin(p) + .32 * np.sin(2 * p + .4) + .1 * np.sin(3 * p) + .03 * np.sin(4 * p)
    air = band(rng.normal(0, 1, m), f0 * .8, f0 * 3.2) * .09 * (1 + 2 * np.exp(-t / .04))
    return (x * (1 + .09 * np.sin(6.283 * 5.1 * t)) * .5 + air) * env(m, .045, .6, .85, dur, r) * vel * .42


def oboe(n, dur, vel=.7):
    return section('reed', hz(n), dur, 1, 1, (5.3, .13), .04, .15, scoop=.15) * env(int((dur + .15) * SR), .04, .5, .85, dur, .15) * vel * .36


def modal(f0, ratios, amps, decays, length, vel, thump=0, thump_band=(200, 3000), at=.002):
    m = int(length * SR); t = np.arange(m) / SR; x = np.zeros(m)
    for r, a, d in zip(ratios, amps, decays):
        if f0 * r < 17000:
            x += a * np.sin(6.283 * f0 * r * t + rng.random() * .3) * np.exp(-t / d)
    if thump:
        k = min(m, int(.12 * SR)); x[:k] += band(rng.normal(0, 1, k), *thump_band) * np.exp(-t[:k] / .012) * thump
    x *= np.minimum(1, t / at); e = min(m, int(.05 * SR)); x[-e:] *= np.linspace(1, 0, e)
    return x * vel


def harp(n, dur=0, vel=.7):
    f = hz(n); k = np.arange(1, 11); d = 1.9 * (220 / f) ** .42
    return modal(f, k * (1 + .0002 * k * k), np.abs(np.sin(k * np.pi * .23)) / k ** (1.35 + .5 * (1 - vel)), d / k ** .72, min(4, d * 3.2), vel * .62, .1, (300, 2600), .0025)


def pizz(n, dur=0, vel=.7):
    f = hz(n); k = np.arange(1, 9)
    return modal(f, k, np.abs(np.sin(k * np.pi * .3)) / k ** 1.3, .26 * (220 / f) ** .3 / k ** .5, .9, vel * .8, .16, (150, 1400), .003)


def celesta(n, dur=0, vel=.7):
    f = hz(n); return modal(f, [1, 2.0, 3.01, 4.02, 6.8], [1, .24, .12, .22, .05], [1.35, .8, .5, .3, .1], 3.4, vel * .4, .025, (1500, 6000))


def glock(n, dur=0, vel=.7):
    f = hz(n); return modal(f, [1, 2.756, 5.404], [1, .22, .07], [1.7, .5, .16], 3.6, vel * .3, .018, (3000, 9000))


def marimba(n, dur=0, vel=.7):
    f = hz(n); return modal(f, [1, 3.98, 9.2], [1, .26, .05], [.34, .1, .04], 1.1, vel * .75, .1, (300, 2500))


def bell(n, dur=0, vel=.7):
    f = hz(n); return modal(f, [.5, 1, 1.19, 1.5, 2, 2.51, 3.01, 4.1], [.3, .8, .32, .28, .6, .2, .16, .08], [4.5, 3.6, 2.4, 2.1, 1.8, 1.0, .8, .45], 7, vel * .26, .03, (900, 5000))


def timp(n, dur=0, vel=.8):
    f = hz(n); x = modal(f, [1, 1.504, 1.742, 2.0, 2.245, 2.494, 2.98], [1, .62, .2, .42, .12, .2, .1], [.95, .75, .3, .55, .25, .4, .25], 2.4, vel * .8, .5, (60, 700), .003)
    return x


def drum(vel=.8, f=48):
    m = int(1.6 * SR); t = np.arange(m) / SR
    return (np.sin(6.283 * (f * t + 1.9 * (1 - np.exp(-t / .045)))) * np.exp(-t / .42) + band(rng.normal(0, 1, m), 40, 420) * np.exp(-t / .05) * .8) * vel * np.minimum(1, t / .003)


def snare(vel=.6):
    m = int(.24 * SR); t = np.arange(m) / SR
    return (band(rng.normal(0, 1, m), 900, 6500) * np.exp(-t / .05) * .55 + np.sin(6.283 * 186 * t) * np.exp(-t / .03) * .5) * vel * np.minimum(1, t / .0012) * .5


def cymbal(vel=.6, length=4.5, a=.002, bright=1.0):
    m = int(length * SR); t = np.arange(m) / SR
    r = np.random.default_rng(6); x = np.zeros(m)
    for lo, hi, g, d in ((300, 1200, .3, 1.5), (1200, 4000, .7, 1.25), (4000, 9000, .75 * bright, .85), (9000, 15000, .3 * bright, .4)):
        x += band(rng.normal(0, 1, m), lo, hi) * g * np.exp(-t / (d * length / 4.5))
    k = 6.283 * r.uniform(420, 6200, 46)[:, None]
    for i in range(0, 46, 6):
        x += (np.sin(k[i:i + 6] * t[None] + r.random(len(k[i:i + 6]))[:, None] * 6)).sum(0) * .035 * np.exp(-t / 1.3)
    x *= np.minimum(1, t / a) ** 1.6; e = int(.3 * SR); x[-e:] *= np.linspace(1, 0, e)
    return x * vel * .38


def swell(length, vel=.5):
    """A cymbal that grows into the next downbeat."""
    x = cymbal(vel, length + .6, .002, .8); t = np.arange(len(x)) / SR
    y = band(rng.normal(0, 1, len(x)), 1500, 9000) * .3
    g = np.where(t < length, (t / length) ** 2.6, np.exp(-(t - length) / .16))
    return y * g * vel


def gong(vel=.7, f=74, length=7.0):
    m = int(length * SR); t = np.arange(m) / SR; r = np.random.default_rng(2); x = np.zeros(m)
    for i in range(34):
        k = 1 + i * .43 + r.random() * .3; bloom = min(.5, .03 * i)
        x += np.sin(6.283 * f * k * t + r.random() * 6) * np.exp(-t / (3.0 / (1 + i * .1))) * (1 - np.exp(-t / (bloom + .004))) / (1 + i * .16)
    e = int(.4 * SR); x[-e:] *= np.linspace(1, 0, e)
    return x * vel * .16


def air(length, f0, f1, vel=.5, peak=.55, width=.7):
    """Moving air: noise whose colour slides from f0 to f1."""
    m = int(length * SR); t = np.arange(m) / m; x = rng.normal(0, 1, m); out = np.zeros(m)
    K = 9; cs = f0 * (f1 / f0) ** (np.arange(K) / (K - 1))
    for i, c in enumerate(cs):
        w = np.exp(-((t - i / (K - 1)) / (1.1 / K)) ** 2)
        out += band(x, c * 2 ** -width, c * 2 ** width) * w
    g = np.where(t < peak, (t / peak) ** 1.7, ((1 - t) / (1 - peak)) ** 1.5)
    return out * g * vel


class Hall:
    """Dry seats and one shared room. `loop` wraps the room's tail round to the start, so loops never show a seam."""

    def __init__(self, seconds, decay=2.4, wet=.3, tail=3.0, loop=False):
        self.loop = loop; self.n = int(round(seconds * SR)); self.total = self.n + int(tail * SR)
        self.dry = np.zeros((2, self.total)); self.send = np.zeros((2, self.total)); self.decay = decay; self.wet = wet

    def add(self, x, at, pan=0.0, gain=1.0, send=1.0):
        i = int(round(at * SR)); 
        if i < 0: x = x[-i:]; i = 0
        k = min(len(x), self.total - i)
        if k <= 0: return
        l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
        for c, g in ((0, l), (1, r)):
            self.dry[c, i:i + k] += x[:k] * gain * g
            self.send[c, i:i + k] += x[:k] * gain * send * (.6 * g + .28)

    def mix(self):
        m = int((self.decay * 1.5) * SR); t = np.arange(m) / SR; r = np.random.default_rng(21); out = np.zeros((2, self.total))
        L = self.total + m; Ln = 1 << int(np.ceil(np.log2(L)))
        for c in (0, 1):
            ir = np.zeros(m)
            for lo, hi, d, g in ((90, 400, 1.0, .8), (400, 1800, .95, 1), (1800, 5000, .62, .75), (5000, 10000, .3, .35)):
                ir += band(r.normal(0, 1, m), lo, hi) * np.exp(-6.9 * t / (self.decay * d)) * g
            pre = int(.022 * SR); ir = np.concatenate([np.zeros(pre), ir[:-pre]]); ir *= np.minimum(1, (t - .02).clip(0) / .03)
            for k in range(7):
                ir[int(r.uniform(.011, .07) * SR)] += r.uniform(3, 6) * (-1) ** k * .55
            ir /= np.sqrt((ir ** 2).sum())
            wetsig = np.fft.irfft(np.fft.rfft(self.send[c], Ln) * np.fft.rfft(ir, Ln), Ln)[:self.total]
            out[c] = self.dry[c] + wetsig * self.wet * 1.6
        if self.loop:
            y = out[:, :self.n].copy(); rest = out[:, self.n:]; y[:, :rest.shape[1]] += rest[:, :self.n]; return y
        e = int(.25 * SR); out[:, -e:] *= np.linspace(1, 0, e); return out


def master(x, rms_db=-19.0, peak_db=-1.6, warm=True, low_db=-3.0, high_db=6.0):
    """Gentle glue: soft-knee limiting and one loudness for every file."""
    x = x - x.mean(1, keepdims=True)
    if warm:
        X = np.fft.rfft(x, axis=1); f = np.fft.rfftfreq(x.shape[1], 1 / SR) + 1e-6
        x = np.fft.irfft(X / (1 + (28 / f) ** 4) / np.sqrt(1 + (f / 11500) ** 4) * (1 + .16 * np.exp(-(np.log2(f / 210) / 1.1) ** 2)), x.shape[1], axis=1)
        # small classroom speakers: less rumble, more presence
        tilt = 10 ** ((low_db / (1 + (f / 115) ** 4) + high_db / (1 + (1700 / f) ** 2)) / 20)
        x = np.fft.irfft(np.fft.rfft(x, axis=1) * tilt, x.shape[1], axis=1)
    a = np.abs(x).max(0); loud = np.sqrt((x ** 2).mean(0)); act = loud > loud.max() * .04
    g = 10 ** (rms_db / 20) / np.sqrt((x[:, act] ** 2).mean())
    x = x * g; p = 10 ** (peak_db / 20); k = p * .62
    m = np.abs(x); y = np.where(m > k, np.sign(x) * (k + (p - k) * np.tanh((m - k) / (p - k))), x)
    return y
