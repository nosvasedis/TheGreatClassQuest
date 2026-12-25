// How every familiar talks. Pure: voices as lists of 'beast' notes for throat.mjs.
//
// Each species has its own throat and its own words. A form changes the size of the animal (small and
// high as a hatchling, deep and round when it is grown), a mood changes the melody. The child's own
// familiar is then played a little faster or slower than its brothers (familiarVoice in familiarForge.mjs).

const PITCH = [1.5, 1.22, 1, 0.86, 0.74];
const SIZE = [1.42, 1.2, 1.04, 0.93, 0.85];

/** The melody of the moods every animal shares, as [place, pitch] lines on the species' own pitch. */
const TUNES = {
    curious: { d: 0.3, line: [[0, 1], [0.35, 0.92], [1, 1.62]] },
    sleepy: { d: 0.85, line: [[0, 0.8], [0.4, 0.86], [1, 0.58]], soft: 0.5 },
    wake: { d: 0.8, line: [[0, 0.8], [0.35, 1.5], [0.7, 1.35], [1, 0.7]], soft: 0.8 }
};

const FURRY = {
    emberfang: {
        hz: 235, rough: 0.5, breath: 0.16, word: 'mao', yawn: 'oaa',
        // A small roar that surprises itself, then a chirp and a puff of smoke.
        hello: (b) => [b(0, 0.4, [[0, 0.8], [0.35, 1.5], [1, 0.78]], 'mao'), b(0.48, 0.13, [[0, 1.9], [1, 2.6]], 'ei', { rough: 0.05 }), puff(0.56, 0.3)],
        happy: (b) => [b(0, 0.46, [[0, 1], [0.5, 1.5], [1, 1.3]], 'eae', { trill: [23, 0.75] }), b(0.5, 0.12, [[0, 1.9], [1, 2.6]], 'ei', { rough: 0.05 }), b(0.66, 0.14, [[0, 2.2], [1, 3]], 'ei', { rough: 0.05 })],
        tiny: (b) => [b(0, 0.16, [[0, 1.1], [0.5, 1.9], [1, 1.5]], 'ea', { rough: 0.25 })],
        grand: (b) => [b(0, 1.15, [[0, 0.68], [0.25, 1.5], [0.7, 1.35], [1, 0.6]], 'oaao', { rough: 0.7, breath: 0.24 }), puff(0.75, 0.8, 0.8), { i: 'boom', m: 34, t: 0.12, d: 0.25, v: 0.3 }]
    },
    frostpaw: {
        hz: 600, breath: 0.1, rough: 0.04, word: 'ia', yawn: 'iao',
        hello: (b) => [b(0, 0.11, [[0, 0.9], [0.45, 1.55], [1, 1.05]], 'ia'), b(0.19, 0.14, [[0, 1], [0.45, 1.75], [1, 1.1]], 'ia')],
        happy: (b) => [b(0, 0.09, [[0, 1.1], [0.5, 1.7], [1, 1.2]], 'ia'), b(0.14, 0.09, [[0, 1.1], [0.5, 1.8], [1, 1.2]], 'ia'), b(0.28, 0.36, [[0, 1.6], [0.4, 1.95], [1, 1.25]], 'ii', { pure: 0.3, sing: [9, 0.5] })],
        tiny: (b) => [b(0, 0.1, [[0, 1], [0.45, 1.7], [1, 1.15]], 'ia')],
        // "Awoooo": its first song to the northern lights.
        grand: (b) => [b(0, 1.35, [[0, 0.55], [0.22, 1.02], [0.7, 1.05], [1, 0.72]], 'aouu', { pure: 0.35, sing: [5, 0.25], release: 0.3 }), { i: 'dust', notes: [88, 91, 95, 100], t: 0.35, d: 1.1, v: 0.5, dense: 14 }]
    },
    thornback: {
        hz: 135, rough: 0.35, breath: 0.12, word: 'mo', yawn: 'moao',
        hello: (b) => [b(0, 0.26, [[0, 0.9], [1, 1.1]], 'mm', { trill: [19, 0.5] }), b(0.26, 0.4, [[0, 1.1], [0.35, 1.55], [1, 0.95]], 'moo')],
        happy: (b) => [0, 0.19, 0.38].map((t, j) => b(t, 0.13, [[0, 1.2 + j * 0.15], [1, 0.95 + j * 0.15]], 'uo', { breath: 0.3 })).concat(b(0.6, 0.45, [[0, 1.2], [1, 0.9]], 'mm', { trill: [17, 0.6] })),
        tiny: (b) => [b(0, 0.18, [[0, 1.1], [0.5, 1.5], [1, 1.2]], 'mo')],
        grand: (b) => [b(0, 1.25, [[0, 0.7], [0.3, 1.3], [0.7, 1.2], [1, 0.65]], 'moao', { rough: 0.5 }), { i: 'wind', from: 2600, to: 1500, t: 0.3, d: 1.1, v: 0.16 }],
        // The first form is still a toad: "rib-bit".
        young: {
            hz: 118, rough: 0.2, breath: 0.05,
            hello: (b) => [b(0, 0.13, [[0, 1], [1, 1.12]], 'o', { trill: [38, 0.9] }), b(0.18, 0.2, [[0, 1.3], [1, 1.75]], 'oe', { trill: [38, 0.9] })],
            happy: (b) => [0, 0.27].flatMap((t) => [b(t, 0.09, [[0, 1.1], [1, 1.2]], 'o', { trill: [40, 0.9] }), b(t + 0.12, 0.13, [[0, 1.5], [1, 1.95]], 'oe', { trill: [40, 0.9] })]),
            tiny: (b) => [b(0, 0.15, [[0, 1.2], [1, 1.7]], 'oe', { trill: [40, 0.9] })]
        }
    },
    veilshade: {
        hz: 420, breath: 0.09, rough: 0.06, word: 'mia', yawn: 'miao',
        hello: (b) => [b(0, 0.18, [[0, 0.8], [1, 0.95]], 'mm', { trill: [25, 0.75] }), b(0.18, 0.4, [[0, 0.98], [0.35, 1.6], [1, 1.02]], 'iao')],
        happy: (b) => [b(0, 0.16, [[0, 1.2], [0.4, 1.8], [1, 1.45]], 'mia'), b(0.14, 0.95, [[0, 0.24], [0.5, 0.27], [1, 0.23]], 'mom', { trill: [25, 0.85], breath: 0.4, rough: 0.4, v: 1.1 })],
        tiny: (b) => [b(0, 0.17, [[0, 1.1], [0.4, 1.7], [1, 1.3]], 'mia')],
        grand: (b) => [b(0, 1.2, [[0, 0.7], [0.35, 1.35], [0.7, 1.2], [1, 0.75]], 'maou', { sing: [5, 0.3] }), { i: 'choir', m: 61, t: 0.1, d: 1, v: 0.16 }, { i: 'choir', m: 64, t: 0.25, d: 0.9, v: 0.14, p: 0.6 }],
        // A wisp has no throat yet, only wonder.
        young: {
            hz: 400, pure: 0.8, breath: 0.16, sing: [6, 0.6], word: 'uo',
            hello: (b) => [b(0, 0.26, [[0, 0.9], [1, 1.2]], 'uo'), b(0.3, 0.42, [[0, 1.2], [0.4, 1.6], [1, 1.15]], 'oou')],
            happy: (b) => [0, 0.16, 0.32].map((t, j) => b(t, 0.18, [[0, 1 + j * 0.25], [1, 1.35 + j * 0.25]], 'uo')),
            tiny: (b) => [b(0, 0.2, [[0, 1.1], [1, 1.5]], 'uo')]
        }
    },
    sparkling: {
        hz: 1500, pure: 0.93, breath: 0.03, word: 'i', yawn: 'i',
        hello: (b) => [b(0, 0.07, [[0, 1], [1, 1.35]]), b(0.11, 0.08, [[0, 1.4], [1, 1.15]]), b(0.22, 0.3, [[0, 1.5], [1, 1.58]], 'i', { trill: [21, 0.9] })],
        happy: (b) => [0, 0.09, 0.18, 0.27].map((t, j) => b(t, 0.06, [[0, 1.1 + j * 0.14], [1, 1.4 + j * 0.14]])).concat(b(0.38, 0.32, [[0, 1.8], [0.5, 1.5], [1, 1.9]], 'i', { trill: [24, 0.85] })),
        tiny: (b) => [b(0, 0.06, [[0, 1.1], [1, 1.45]]), b(0.09, 0.08, [[0, 1.5], [1, 1.25]])],
        grand: (b) => [[0, 1], [0.13, 1.25], [0.26, 1.5], [0.39, 2]].map(([t, r]) => b(t, 0.1, [[0, r * 0.95], [1, r]])).concat(b(0.54, 0.62, [[0, 2], [0.4, 1.7], [1, 2.05]], 'i', { trill: [17, 0.75] }), { i: 'dust', notes: [86, 90, 93, 98], t: 0.5, d: 0.9, v: 0.45, dense: 16 })
    },
    tidefin: {
        hz: 760, pure: 0.35, breath: 0.07, word: 'ie', yawn: 'iae',
        hello: (b) => [0, 0.12, 0.24].map((t, j) => b(t, 0.08, [[0, 1 + j * 0.12], [0.6, 1.55 + j * 0.15], [1, 1.3 + j * 0.15]], 'ie')).concat(drop(0.38, 500, 1100, 0.3)),
        happy: (b) => [b(0, 0.42, [[0, 1.2], [0.5, 1.7], [1, 1.4]], 'iei', { trill: [15, 0.9] }), drop(0.42, 420, 900, 0.35), drop(0.52, 560, 1300, 0.3), b(0.56, 0.1, [[0, 1.6], [1, 2.2]], 'i')],
        tiny: (b) => [b(0, 0.09, [[0, 1.1], [0.6, 1.7], [1, 1.45]], 'ie')],
        grand: (b) => [b(0, 0.95, [[0, 0.7], [0.3, 1.3], [0.65, 1.15], [1, 1.5]], 'oaei', { sing: [5.5, 0.4] }), { i: 'wind', from: 500, to: 1900, t: 0, d: 1.4, v: 0.3 }, ...[0.55, 0.68, 0.8, 0.95].map((t, j) => drop(t, 420 + j * 120, 950 + j * 240, 0.28))]
    },
    stormwing: {
        hz: 330, pure: 0.72, breath: 0.14, word: 'u', yawn: 'uou',
        hello: (b) => [b(0, 0.15, [[0, 0.95], [0.4, 1.08], [1, 0.98]], 'u'), b(0.27, 0.42, [[0, 1], [0.3, 1.14], [1, 0.9]], 'uou', { sing: [6, 0.2] })],
        happy: (b) => [0, 0.14, 0.28].map((t, j) => b(t, 0.1, [[0, 1.1 + j * 0.12], [1, 1.25 + j * 0.12]], 'u')).concat(b(0.44, 0.32, [[0, 1.5], [1, 1.15]], 'ou', { trill: [13, 0.6] })),
        tiny: (b) => [b(0, 0.16, [[0, 1], [0.4, 1.2], [1, 1.05]], 'u')],
        grand: (b) => [b(0, 0.2, [[0, 0.9], [1, 1]], 'u'), b(0.3, 1, [[0, 1], [0.25, 1.35], [0.7, 1.25], [1, 0.85]], 'uoou', { sing: [6, 0.35] }), { i: 'boom', m: 31, t: 0.3, d: 0.5, v: 0.32 }, { i: 'wind', from: 180, to: 500, t: 0.25, d: 1.3, v: 0.35 }],
        young: {
            hz: 1250, pure: 0.6, breath: 0.06, word: 'i',
            hello: (b) => [b(0, 0.08, [[0, 1.3], [1, 1]], 'i'), b(0.13, 0.1, [[0, 1.45], [1, 1.05]], 'i')],
            happy: (b) => [0, 0.1, 0.2, 0.3].map((t, j) => b(t, 0.07, [[0, 1.3 + (j % 2) * 0.2], [1, 1.05]], 'i')),
            tiny: (b) => [b(0, 0.09, [[0, 1.4], [1, 1.05]], 'i')]
        }
    },
    gemshell: {
        hz: 165, rough: 0.08, breath: 0.09, word: 'mo', yawn: 'moao',
        hello: (b) => [b(0, 0.52, [[0, 0.85], [0.4, 1.22], [1, 0.95]], 'mom'), chink(0.36, 84, 0.3), chink(0.46, 88, 0.26)],
        happy: (b) => [b(0, 0.2, [[0, 1], [1, 1.25]], 'mo'), b(0.24, 0.36, [[0, 1.25], [0.5, 1.5], [1, 1.1]], 'mom'), ...[84, 88, 91].map((m, j) => chink(0.4 + j * 0.08, m, 0.3))],
        tiny: (b) => [b(0, 0.2, [[0, 1], [0.5, 1.4], [1, 1.15]], 'mo'), chink(0.12, 88, 0.2)],
        grand: (b) => [b(0, 1.3, [[0, 0.65], [0.35, 1.1], [0.7, 1], [1, 0.6]], 'mooom', { rough: 0.25 }), { i: 'boom', m: 36, t: 0.05, d: 0.4, v: 0.28 }, ...[72, 79, 84, 88, 91, 96].map((m, j) => chink(0.4 + j * 0.09, m, 0.34))]
    },
    starfoal: {
        hz: 520, breath: 0.12, rough: 0.05, word: 'ie', yawn: 'iea',
        hello: (b) => [b(0, 0.62, [[0, 1], [0.15, 1.62], [0.5, 1.35], [1, 0.8]], 'iiea', { trill: [11.5, 0.55], sing: [11.5, 1.1] }), chink(0.5, 91, 0.22), chink(0.6, 98, 0.18)],
        happy: (b) => [b(0, 0.34, [[0, 0.5], [0.5, 0.62], [1, 0.52]], 'mm', { trill: [16, 0.8], breath: 0.3 }), b(0.38, 0.3, [[0, 1.3], [0.4, 1.8], [1, 1.4]], 'ie', { trill: [12, 0.5], sing: [12, 0.9] }), chink(0.6, 94, 0.22)],
        tiny: (b) => [b(0, 0.22, [[0, 1.1], [0.4, 1.6], [1, 1.2]], 'ie', { trill: [12, 0.45] })],
        grand: (b) => [b(0, 1.2, [[0, 0.9], [0.18, 1.75], [0.6, 1.45], [1, 0.7]], 'iieaa', { trill: [10, 0.5], sing: [10, 1.2] }), { i: 'dust', notes: [87, 91, 94, 97, 103], t: 0.3, d: 1.3, v: 0.55, dense: 18 }]
    },
    cloverhop: {
        hz: 1000, pure: 0.35, breath: 0.08, word: 'mi', yawn: 'mia',
        hello: (b) => [b(0, 0.09, [[0, 0.85], [1, 1.45]], 'mi'), b(0.15, 0.1, [[0, 1], [1, 1.75]], 'mi'), drop(0.27, 210, 520, 0.4)],
        happy: (b) => [0, 0.11, 0.22].map((t, j) => b(t, 0.07, [[0, 1 + j * 0.18], [1, 1.5 + j * 0.22]], 'mi')).concat(drop(0.33, 200, 560, 0.42), drop(0.47, 250, 700, 0.35)),
        tiny: (b) => [b(0, 0.09, [[0, 1], [1, 1.6]], 'mi')],
        grand: (b) => [b(0, 0.12, [[0, 0.9], [1, 1.5]], 'mi'), drop(0.16, 190, 560, 0.5), b(0.3, 0.12, [[0, 1.1], [1, 1.9]], 'mi'), drop(0.46, 240, 700, 0.5), b(0.6, 0.42, [[0, 1.4], [0.4, 2], [1, 1.7]], 'iei', { sing: [8, 0.5] }), { i: 'dust', notes: [83, 86, 91, 95], t: 0.62, d: 0.7, v: 0.45, dense: 16 }]
    }
};

const puff = (t, d, v = 0.5) => ({ i: 'wind', from: 1500, to: 380, t, d, v, swell: 0.5 });
const drop = (t, from, to, v) => ({ i: 'bloop', from, to, t, d: 0.09, v });
const chink = (t, m, v) => ({ i: 'glass', m, t, v, p: 0.3, ring: 0.7 });

/** The notes of one call. */
export function voiceNotes(typeId, form, mood) {
    const grown = FURRY[typeId];
    const species = form === 1 && grown.young ? { ...grown, pure: 0, ...grown.young } : grown;
    const { hz, word, yawn, young, hello, happy, tiny, grand, ...texture } = species;
    // The young toad, wisp and owlet already have a small animal's pitch.
    const base = hz * (form === 1 && young ? 1.15 : PITCH[form - 1]);
    const beastNote = (t, d, line, mouth = word, more = {}) => ({
        i: 'beast', t, d, v: 1, ...texture, line: line.map(([k, r]) => [k, base * r]), mouth, size: SIZE[form - 1], ...more
    });
    if (species[mood]) return species[mood](beastNote);
    const { d, line, soft = 1 } = TUNES[mood];
    if (mood === 'sleepy') {
        // Two slow breaths and a tiny whistle on the way out.
        return [0, 1.25].flatMap((t, j) => [
            beastNote(t, d, line, 'm', { v: soft * (1 - j * 0.25), breath: 0.4, attack: 0.25, release: 0.3, trill: [9, 0.25] }),
            { i: 'wind', from: 900, to: 420, t: t + 0.1, d: 1.05, v: 0.22 }
        ]);
    }
    if (mood === 'wake') return [beastNote(0, d, line, yawn, { v: soft, breath: 0.3, attack: 0.14, release: 0.2 }), ...tiny(beastNote).map((note) => ({ ...note, t: note.t + d + 0.22 }))];
    return [beastNote(0, d, line, word)];
}
