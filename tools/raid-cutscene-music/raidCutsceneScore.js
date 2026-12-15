// tools/raid-cutscene-music/raidCutsceneScore.js — the music of the Realm Raid cutscenes.
// Rendered once, offline, with Tone.js (render.cjs runs it in headless Chromium and writes
// assets/raid/cutscene/*.mp3). Nothing here runs in the app: laptops only play the small files
// with plain Web Audio (ui/modals/raidCutscene.js). The instruments and mixing desk are the
// Grand Ceremony's (tools/ceremony-music/grandCeremonyScore.js); each season's theme is built on
// that season's Raid Hall battle tune (features/realmRaidAudio.js), so film and battle sound alike.
//
//   herald            mysterious D minor bed: a guardian is coming (loop)
//   theme-winter      heroic D minor march on the Winter battle tune (loop)
//   theme-carnival    bright F major dance on the Carnival tune (loop)
//   theme-summer      warm A major march on the Summer tune (loop)
//   farewell          gentle, proud D major bed for the ending (loop)
//   sting-appear      swell into a brass and timpani hit: the guardian arrives
//   sting-turn        drum roll and two brass chords: a new turn
//   sting-crack       low hit and falling bells: the shield cracks
//   sting-fight       brass stabs and a crash: let the raid begin
//   sting-valor       bells up and a bright chord: a class breaks its own shard
//   sting-shatter     crash, timpani and the victory fanfare
//   sting-crown       choir, brass and bells: legendary
//   sting-strike      a harp swish, a soft drum hit and a bell: one hero's strike on the strikes card

/* global Tone */
import { _desk as desk, _instruments as instruments } from '../ceremony-music/grandCeremonyScore.js';

const NOTES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const CH = {
    Dm: ['D', 'F', 'A'], Bb: ['A#', 'D', 'F'], C: ['C', 'E', 'G'], A: ['A', 'C#', 'E'], Gm: ['G', 'A#', 'D'],
    F: ['F', 'A', 'C'], D: ['D', 'F#', 'A'], G: ['G', 'B', 'D'], Bm: ['B', 'D', 'F#'], 'F#m': ['F#', 'A', 'C#'],
    E: ['E', 'G#', 'B'], Em: ['E', 'G', 'B'], Am: ['A', 'C', 'E']
};

function voice(name, octave, top = true) {
    let oct = octave;
    let last = -1;
    const out = CH[name].map((n) => {
        const pc = NOTES.indexOf(n);
        if (pc <= last) oct += 1;
        last = pc;
        return `${n}${oct}`;
    });
    if (top) out.push(`${CH[name][0]}${octave + 1}`);
    return out;
}

/** "D5 - A4 ." → [[{ note, at, len }] per bar] in eighth notes (the Raid Hall's tune format). */
function parseLead(text) {
    return String(text).split('|').map((bar) => {
        const notes = [];
        bar.trim().split(/\s+/).forEach((token, i) => {
            if (token === '-') { if (notes.length) notes[notes.length - 1].len += 1; return; }
            if (token === '.') return;
            notes.push({ note: token, at: i, len: 1 });
        });
        return notes;
    });
}

const THEMES = {
    winter: {
        bpm: 112,
        chords: ['Dm', 'Bb', 'C', 'A', 'Dm', 'Bb', 'Gm', 'A'],
        lead: 'D5 - A4 D5 F5 - E5 D5 | F5 - D5 F5 A#5 - A5 F5 | G5 - E5 C5 E5 G5 C6 - | A5 - - - G5 - E5 C#5',
        colour: 'bells'
    },
    carnival: {
        bpm: 126,
        chords: ['F', 'Dm', 'Bb', 'C', 'F', 'Dm', 'Bb', 'C'],
        lead: 'C5 F5 A5 F5 C6 - A5 . | D5 F5 A5 F5 D6 - A5 . | A#4 D5 F5 A#5 A5 G5 F5 D5 | E5 - G5 - C6 - - .',
        colour: 'tamb'
    },
    summer: {
        bpm: 108,
        chords: ['A', 'F#m', 'D', 'E', 'A', 'F#m', 'D', 'E'],
        lead: 'E5 - A5 B5 C#6 - B5 A5 | F#5 - A5 . C#6 - B5 A5 | F#5 - D5 F#5 A5 - B5 . | G#5 - B5 . E6 - D6 B5',
        colour: 'harp'
    }
};

function theme(seasonId) {
    const def = THEMES[seasonId];
    const lead = parseLead(def.lead);
    return (I, t0, beat) => {
        const bar = beat * 4;
        def.chords.forEach((ch, b) => {
            const t = t0 + b * bar;
            const second = b >= 4;
            I.strings.triggerAttackRelease(voice(ch, 3), bar * 0.98, t, second ? 0.5 : 0.4);
            const root = `${CH[ch][0]}2`;
            I.bass.triggerAttackRelease(root, beat * 0.9, t, 0.85);
            I.bass.triggerAttackRelease(root, beat * 0.45, t + beat * 1.5, 0.6);
            I.bass.triggerAttackRelease(root, beat * 0.9, t + beat * 2, 0.75);
            I.timp.triggerAttackRelease(root, beat, t, b % 2 ? 0.55 : 0.8);
            I.drum.triggerAttackRelease('A1', '16n', t + beat * 1.5, 0.55);
            I.drum.triggerAttackRelease('A1', '16n', t + beat * 3, 0.7);
            I.drum.triggerAttackRelease('A1', '16n', t + beat * 3.5, 0.5);
            const arp = voice(ch, 4);
            if (def.colour === 'harp' || second) [0, 1, 2, 3, 2, 1, 2, 3].forEach((p, i) => I.harp.triggerAttackRelease(arp[p], beat * 0.45, t + i * beat * 0.5, i % 2 ? 0.35 : 0.5));
            if (def.colour === 'tamb') for (let i = 0; i < 8; i += 1) I.tamb.triggerAttackRelease('32n', t + i * beat * 0.5, i % 2 ? 1 : 0.5);
            // The tune: horn the first time, flute and bells the second.
            (lead[b % 4] || []).forEach(({ note, at, len }) => {
                const when = t + at * beat * 0.5;
                const dur = len * beat * 0.5 * 0.92;
                if (second) {
                    I.flute.triggerAttackRelease(note, dur, when, 0.75);
                    I.flute2.triggerAttackRelease(Tone.Frequency(note).transpose(-12).toNote(), dur, when, 0.5);
                    if (def.colour === 'bells') I.bells.triggerAttackRelease(Tone.Frequency(note).transpose(12).toNote(), beat * 0.4, when, 0.3);
                } else {
                    I.horn.triggerAttackRelease(Tone.Frequency(note).transpose(-12).toNote(), dur, when, 0.8);
                }
            });
            if (b === 0 || b === 4) I.choir.triggerAttackRelease(voice(ch, 4, false), bar * 2, t, 0.16);
            if (def.colour === 'bells' && b % 2 === 0) I.bells.triggerAttackRelease(arp[3], beat * 2, t, 0.25);
        });
    };
}

function herald(I, t0, beat) {
    const bar = beat * 4;
    ['Dm', 'Dm', 'Bb', 'A', 'Dm', 'Gm', 'Bb', 'A'].forEach((ch, b) => {
        const t = t0 + b * bar;
        I.strings.triggerAttackRelease(voice(ch, 2, false), bar * 0.99, t, 0.36);
        const hi = voice(ch, 4, false);
        for (let i = 0; i < 8; i += 1) I.harp.triggerAttackRelease(hi[i % 3], beat * 0.5, t + i * beat * 0.5, 0.18 + (i === 0 ? 0.1 : 0));
        I.timp.triggerAttackRelease('D2', beat, t, 0.55);
        I.timp.triggerAttackRelease('D2', beat * 0.5, t + beat * 0.5, 0.35);
        if (b % 2 === 0) I.choir.triggerAttackRelease(voice(ch, 3, false), bar * 2, t, 0.2);
        if (b === 3 || b === 7) ['A5', 'E5', 'C#5'].forEach((n, i) => I.bells.triggerAttackRelease(n, beat, t + beat * 2 + i * beat * 0.5, 0.3));
        if (b === 1 || b === 5) I.horn.triggerAttackRelease(b === 1 ? 'A3' : 'D4', bar * 0.8, t + beat, 0.45);
    });
}

function farewell(I, t0, beat) {
    const bar = beat * 4;
    const melody = [
        [[0, 'F#5', 1.5], [1.5, 'A5', 0.5], [2, 'D6', 2]], [[0, 'C#6', 1], [1, 'B5', 1], [2, 'A5', 2]],
        [[0, 'B5', 1.5], [1.5, 'A5', 0.5], [2, 'G5', 2]], [[0, 'F#5', 1], [1, 'G5', 1], [2, 'E5', 2]],
        [[0, 'F#5', 1.5], [1.5, 'A5', 0.5], [2, 'D6', 2]], [[0, 'E6', 1], [1, 'D6', 1], [2, 'B5', 2]],
        [[0, 'G5', 1], [1, 'B5', 1], [2, 'A5', 1], [3, 'E5', 1]], [[0, 'D5', 4]]
    ];
    ['D', 'A', 'Bm', 'G', 'D', 'G', 'Em', 'A'].forEach((ch, b) => {
        const t = t0 + b * bar;
        I.strings.triggerAttackRelease(voice(ch, 3), bar * 0.99, t, 0.42);
        I.bass.triggerAttackRelease(`${CH[ch][0]}2`, bar * 0.9, t, 0.6);
        const arp = [...voice(ch, 3, false), ...voice(ch, 4, false)];
        [0, 2, 3, 4, 5, 4, 3, 2].forEach((p, i) => I.piano.triggerAttackRelease(arp[Math.min(p, arp.length - 1)], beat * 0.9, t + i * beat * 0.5, i === 0 ? 0.6 : 0.42));
        melody[b].forEach(([at, note, dur]) => I.horn.triggerAttackRelease(Tone.Frequency(note).transpose(-12).toNote(), dur * beat * 0.95, t + at * beat, 0.7));
        if (b >= 4) melody[b].forEach(([at, note, dur]) => I.flute.triggerAttackRelease(note, dur * beat * 0.9, t + at * beat, 0.4));
        if (b % 4 === 0) I.choir.triggerAttackRelease(voice(ch, 4, false), bar * 2, t, 0.18);
        if (b % 2 === 0) I.timp.triggerAttackRelease(`${CH[ch][0]}2`, beat, t, 0.35);
    });
}

// ─── Stings ──────────────────────────────────────────────────────────────────

function appear(I, t0, beat) {
    const at = (b) => t0 + b * beat;
    I.strings.triggerAttackRelease(['D3', 'A3', 'D4', 'F4'], beat * 3.2, at(0), 0.25);
    I.choir.triggerAttackRelease(['D4', 'F4', 'A4'], beat * 3, at(0), 0.3);
    for (let i = 0; i < 16; i += 1) I.timp.triggerAttackRelease('A1', beat * 0.2, at(1 + i / 8), 0.2 + i * 0.045);
    ['D5', 'F5', 'A5', 'D6', 'F6', 'A6'].forEach((n, i) => I.harp.triggerAttackRelease(n, beat * 0.4, at(2 + i * 0.16), 0.5));
    I.crash.triggerAttackRelease('1n', at(3), 1);
    I.timp.triggerAttackRelease('D2', beat * 2, at(3), 1);
    I.brass.triggerAttackRelease(voice('D', 4), beat * 2.5, at(3), 1);
    I.brass.triggerAttackRelease(['D3', 'A3'], beat * 2.5, at(3), 0.8);
    I.bass.triggerAttackRelease('D2', beat * 2.5, at(3), 1);
    ['A6', 'F#6', 'D6', 'A5', 'F#5', 'D5'].forEach((n, i) => I.bells.triggerAttackRelease(n, beat, at(3.2 + i * 0.18), 0.55));
}

function turn(I, t0, beat) {
    const at = (b) => t0 + b * beat;
    for (let i = 0; i < 12; i += 1) I.drum.triggerAttackRelease('A1', '32n', at(i / 8), 0.35 + i * 0.05);
    I.brass.triggerAttackRelease(voice('A', 3), beat * 0.6, at(1.5), 0.85);
    I.timp.triggerAttackRelease('A1', beat, at(1.5), 0.8);
    I.brass.triggerAttackRelease(voice('D', 4), beat * 1.8, at(2.25), 1);
    I.timp.triggerAttackRelease('D2', beat * 1.5, at(2.25), 1);
    I.crash.triggerAttackRelease('2n', at(2.25), 0.5);
}

function crack(I, t0, beat) {
    const at = (b) => t0 + b * beat;
    I.timp.triggerAttackRelease('D1', beat * 2, at(0), 1);
    I.drum.triggerAttackRelease('A1', '16n', at(0), 1);
    I.crash.triggerAttackRelease('2n', at(0), 0.55);
    I.strings.triggerAttackRelease(['D2', 'G#2', 'D3'], beat * 2.5, at(0), 0.5);
    ['A6', 'E6', 'C6', 'G#5', 'E5', 'C5', 'G#4'].forEach((n, i) => I.bells.triggerAttackRelease(n, beat * 0.5, at(0.25 + i * 0.12), 0.45));
    I.horn.triggerAttackRelease('D3', beat * 2, at(1), 0.6);
}

function fight(I, t0, beat) {
    const at = (b) => t0 + b * beat;
    [0, 0.33, 0.67].forEach((b) => I.brass.triggerAttackRelease(['D4', 'A4'], beat * 0.25, at(b), 0.9));
    I.timp.triggerAttackRelease('D2', beat * 0.5, at(0), 0.9);
    I.brass.triggerAttackRelease(voice('D', 4), beat * 2, at(1), 1);
    I.brass.triggerAttackRelease(['D3', 'A3'], beat * 2, at(1), 0.85);
    I.crash.triggerAttackRelease('1n', at(1), 0.9);
    I.timp.triggerAttackRelease('D2', beat * 2, at(1), 1);
    I.bass.triggerAttackRelease('D2', beat * 2, at(1), 1);
}

function valor(I, t0, beat) {
    const at = (b) => t0 + b * beat;
    ['C5', 'E5', 'G5', 'C6', 'E6', 'G6', 'C7'].forEach((n, i) => I.bells.triggerAttackRelease(n, beat * 0.6, at(i * 0.2), 0.5));
    ['C5', 'E5', 'G5', 'C6'].forEach((n, i) => I.harp.triggerAttackRelease(n, beat * 0.4, at(i * 0.2), 0.5));
    I.brass.triggerAttackRelease(voice('C', 4), beat * 2.5, at(1.4), 0.9);
    I.strings.triggerAttackRelease(voice('C', 3), beat * 2.5, at(1.4), 0.6);
    I.timp.triggerAttackRelease('C2', beat, at(1.4), 0.8);
    I.crash.triggerAttackRelease('2n', at(1.4), 0.4);
}

function shatter(I, t0, beat) {
    const at = (b) => t0 + b * beat;
    I.crash.triggerAttackRelease('1n', at(0), 1);
    I.timp.triggerAttackRelease('C2', beat * 2, at(0), 1);
    ['C7', 'G6', 'E6', 'C6', 'G5', 'E5', 'C5'].forEach((n, i) => I.bells.triggerAttackRelease(n, beat * 0.6, at(0.05 + i * 0.1), 0.6));
    const phrase = [['G4', 1, 0.4], ['C5', 1.5, 0.4], ['E5', 2, 0.4], ['G5', 2.5, 0.9], ['E5', 3.5, 0.4], ['G5', 4, 0.4], ['C6', 4.5, 2.6]];
    phrase.forEach(([n, b, len]) => I.brass.triggerAttackRelease(n, len * beat, at(b), 0.9));
    phrase.forEach(([n, b, len]) => I.flute.triggerAttackRelease(Tone.Frequency(n).transpose(12).toNote(), len * beat, at(b), 0.55));
    [1, 2.5, 4.5].forEach((b) => I.timp.triggerAttackRelease('C2', beat, at(b), 0.85));
    I.brass.triggerAttackRelease(voice('C', 4), beat * 2.8, at(4.5), 0.9);
    I.strings.triggerAttackRelease(voice('C', 3), beat * 2.8, at(4.5), 0.8);
    I.choir.triggerAttackRelease(voice('C', 4, false), beat * 2.8, at(4.5), 0.45);
    I.crash.triggerAttackRelease('1n', at(4.5), 0.8);
    I.bass.triggerAttackRelease('C2', beat * 2.8, at(4.5), 1);
}

function strike(I, t0, beat) {
    const at = (b) => t0 + b * beat;
    ['D5', 'F#5', 'A5', 'D6'].forEach((n, i) => I.harp.triggerAttackRelease(n, beat * 0.25, at(i * 0.07), 0.38 + i * 0.06));
    I.timp.triggerAttackRelease('D2', beat * 0.6, at(0.32), 0.55);
    I.drum.triggerAttackRelease('A1', '16n', at(0.32), 0.5);
    I.bells.triggerAttackRelease('A6', beat * 0.6, at(0.34), 0.5);
    I.bells.triggerAttackRelease('D7', beat * 0.6, at(0.46), 0.32);
}

function crown(I, t0, beat) {
    const at = (b) => t0 + b * beat;
    I.choir.triggerAttackRelease(voice('D', 4), beat * 6, at(0), 0.55);
    I.strings.triggerAttackRelease(voice('D', 3), beat * 6, at(0), 0.6);
    ['D5', 'F#5', 'A5', 'D6', 'F#6', 'A6', 'D7'].forEach((n, i) => I.harp.triggerAttackRelease(n, beat * 0.4, at(i * 0.15), 0.5));
    I.brass.triggerAttackRelease(voice('G', 4), beat * 0.9, at(1.5), 0.85);
    I.brass.triggerAttackRelease(voice('A', 4), beat * 0.9, at(2.5), 0.9);
    I.timp.triggerAttackRelease('A1', beat, at(2.5), 0.8);
    I.brass.triggerAttackRelease([...voice('D', 4), 'F#5'], beat * 3.4, at(3.5), 1);
    I.brass.triggerAttackRelease(['D3', 'A3'], beat * 3.4, at(3.5), 0.85);
    I.crash.triggerAttackRelease('1n', at(3.5), 1);
    I.timp.triggerAttackRelease('D2', beat * 2, at(3.5), 1);
    I.bass.triggerAttackRelease('D2', beat * 3.4, at(3.5), 1);
    ['D6', 'A5', 'F#6', 'D6', 'A6', 'F#6', 'D7'].forEach((n, i) => I.bells.triggerAttackRelease(n, beat, at(3.7 + i * 0.25), 0.6));
}

export const RAID_SCORE = {
    herald: { file: 'herald', bpm: 84, bars: 8, loop: true, play: herald, desk: { decay: 3.4, wet: 0.36 } },
    'theme-winter': { file: 'theme-winter', bpm: THEMES.winter.bpm, bars: 8, loop: true, play: theme('winter'), desk: { decay: 2.6, wet: 0.28 } },
    'theme-carnival': { file: 'theme-carnival', bpm: THEMES.carnival.bpm, bars: 8, loop: true, play: theme('carnival'), desk: { decay: 2.2, wet: 0.24 } },
    'theme-summer': { file: 'theme-summer', bpm: THEMES.summer.bpm, bars: 8, loop: true, play: theme('summer'), desk: { decay: 2.6, wet: 0.28 } },
    farewell: { file: 'farewell', bpm: 76, bars: 8, loop: true, play: farewell, desk: { decay: 3.6, wet: 0.38 } },
    'sting-appear': { file: 'sting-appear', bpm: 96, beats: 6, tail: 2.6, play: appear, desk: { decay: 3, wet: 0.32 } },
    'sting-turn': { file: 'sting-turn', bpm: 110, beats: 4, tail: 1.6, play: turn, desk: { decay: 2.4, wet: 0.26 } },
    'sting-crack': { file: 'sting-crack', bpm: 100, beats: 3, tail: 1.8, play: crack, desk: { decay: 2.8, wet: 0.3 } },
    'sting-fight': { file: 'sting-fight', bpm: 110, beats: 3, tail: 1.8, play: fight, desk: { decay: 2.4, wet: 0.26 } },
    'sting-valor': { file: 'sting-valor', bpm: 104, beats: 4, tail: 2, play: valor, desk: { decay: 2.8, wet: 0.3 } },
    'sting-shatter': { file: 'sting-shatter', bpm: 108, beats: 7.5, tail: 2.6, play: shatter, desk: { decay: 3, wet: 0.32 } },
    'sting-strike': { file: 'sting-strike', bpm: 120, beats: 1, tail: 0.9, play: strike, desk: { decay: 1.8, wet: 0.22 } },
    'sting-crown': { file: 'sting-crown', bpm: 96, beats: 7, tail: 3, play: crown, desk: { decay: 3.4, wet: 0.36 } }
};

/**
 * Renders one cue: loops twice (the second pass kept, so the reverb of the end rings under the
 * start and the seam is silent); stings once with their tail. Returns { sampleRate, channels }.
 */
export async function renderRaidCue(key, sampleRate = 44100) {
    const def = RAID_SCORE[key];
    const beat = 60 / def.bpm;
    const loopSeconds = def.loop ? def.bars * 4 * beat : def.beats * beat + def.tail;
    const total = def.loop ? loopSeconds * 2 : loopSeconds;
    const buffer = await Tone.Offline(async () => {
        const d = await desk(def.desk);
        const I = instruments(d);
        if (def.loop) [0, 1].forEach((r) => def.play(I, 0.05 + r * loopSeconds, beat));
        else def.play(I, 0.05, beat);
    }, total + 0.1, 2, sampleRate);
    const start = def.loop ? Math.round((0.05 + loopSeconds) * sampleRate) : 0;
    const length = Math.round(loopSeconds * sampleRate);
    const channels = [0, 1].map((c) => buffer.getChannelData(c).slice(start, start + length));
    return { sampleRate, channels };
}
