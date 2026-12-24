// The update gift's two small sounds, made on the spot with Web Audio. The badge lives in the first
// script the page loads, long before the app's own sounds (audio.js, Tone.js), so it brings its own.
// Quiet by design: it can arrive in the middle of a lesson.

/** Browsers allow sound only after the page has been touched; before that the gift arrives silently. */
function openStage() {
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context || navigator.userActivation?.hasBeenActive === false) return null;
    const ctx = new Context();
    const out = ctx.createGain();
    out.gain.value = 0.16;
    out.connect(ctx.destination);
    return { ctx, out, t0: ctx.currentTime + 0.02 };
}

/** A bell: a sine with a soft overtone, struck and left to ring. */
function bell({ ctx, out, t0 }, freq, at, level = 0.5, ring = 0.7) {
    [[1, level], [2.76, level * 0.22]].forEach(([ratio, loud]) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.frequency.value = freq * ratio;
        gain.gain.setValueAtTime(0.0001, t0 + at);
        gain.gain.exponentialRampToValueAtTime(loud, t0 + at + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.0001, t0 + at + ring / ratio);
        osc.connect(gain).connect(out);
        osc.start(t0 + at);
        osc.stop(t0 + at + ring);
    });
}

/** A soft wooden bump: the gift lands, or its lid pops. */
function bump({ ctx, out, t0 }, from, to, at, level = 0.8) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.setValueAtTime(from, t0 + at);
    osc.frequency.exponentialRampToValueAtTime(to, t0 + at + 0.09);
    gain.gain.setValueAtTime(0.0001, t0 + at);
    gain.gain.exponentialRampToValueAtTime(level, t0 + at + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + at + 0.16);
    osc.connect(gain).connect(out);
    osc.start(t0 + at);
    osc.stop(t0 + at + 0.18);
}

/** Air: the falling star passing by, or stardust flying out. */
function air({ ctx, out, t0 }, from, to, at, length, level) {
    const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * length), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
    const noise = ctx.createBufferSource();
    const band = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    noise.buffer = buffer;
    band.type = 'bandpass';
    band.Q.value = 2.5;
    band.frequency.setValueAtTime(from, t0 + at);
    band.frequency.exponentialRampToValueAtTime(to, t0 + at + length);
    gain.gain.setValueAtTime(0.0001, t0 + at);
    gain.gain.exponentialRampToValueAtTime(level, t0 + at + length * 0.7);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + at + length);
    noise.connect(band).connect(gain).connect(out);
    noise.start(t0 + at);
}

const SCENES = {
    // Times follow styles/update_badge.css: the star falls at 0.4 s, lands at 0.9 s, the lid peeks at 1.5 s.
    arrive: (s) => {
        air(s, 4200, 900, 0.4, 0.5, 0.3);
        bump(s, 240, 130, 0.9);
        [[783.99, 0.98], [987.77, 1.1], [1174.66, 1.22]].forEach(([f, at]) => bell(s, f, at, 0.32));
        bell(s, 1567.98, 1.52, 0.28, 1);
        return 2.8;
    },
    open: (s) => {
        bump(s, 170, 420, 0.1, 0.9);
        air(s, 900, 5200, 0.14, 0.55, 0.28);
        [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((f, i) => bell(s, f, 0.16 + i * 0.07, 0.36, 0.9));
        bell(s, 1567.98, 0.56, 0.34, 1.2);
        return 2.2;
    }
};

export function playUpdateSound(name) {
    try {
        const stage = openStage();
        if (!stage) return;
        const seconds = SCENES[name](stage);
        if (stage.ctx.state === 'suspended') stage.ctx.resume().catch(() => {});
        window.setTimeout(() => stage.ctx.close().catch(() => {}), seconds * 1000);
    } catch (_) { /* a sound never stands in the way of an update */ }
}
