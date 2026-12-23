// features/portalStage/portalTimeline.mjs
// The Portal story's clock: when each chapter begins (long enough to read its line from the
// back of the room) and the music written to it. Pure. Tests: tests/portal-stage.test.mjs.

/** Time between two heroes arriving, and between two stepping through: a big class moves quicker. */
export const arrivalGap = (count) => Math.round(Math.min(130, Math.max(55, 1900 / Math.max(1, count))));
export const crossingGap = (count) => Math.round(Math.min(190, Math.max(70, 2600 / Math.max(1, count))));
/** One hero's flight from the crowd into the light, and the emblem's after everyone. */
export const FLIGHT_MS = 1150;
export const RUNE_MS = 820;

/** The story's beats: { at (ms), chapter (class on the frame), line (index into story.chapters) }. */
export function portalBeats(story) {
    const count = story.heroes.shown.length;
    const runes = story.runes.length;
    const gathered = 900 + count * arrivalGap(count) + 700;
    if (story.variant === 'open') {
        const wake = Math.max(4200, gathered + 600);
        const opens = wake + Math.max(3000, 500 + runes * RUNE_MS + 1300);
        const steps = opens + 3000;
        const light = steps + 500 + count * crossingGap(count) + FLIGHT_MS + 550;
        return [
            { at: 0, chapter: 'is-ch0', line: 0 },
            { at: wake, chapter: 'is-ch1', line: 1 },
            { at: opens, chapter: 'is-ch2', line: 2 },
            { at: steps, chapter: 'is-ch3', line: 3 },
            { at: light, chapter: 'is-ch4', line: null },
            { at: light + 1000, chapter: 'is-ch5', line: 4 },
            { at: light + 5200, chapter: 'is-ch6', line: 5 },
            { at: light + 8800, chapter: 'is-end', line: null }
        ];
    }
    const gather = Math.max(3400, gathered - 400);
    const test = gather + 3000;
    const waits = test + Math.max(3600, 400 + runes * RUNE_MS + 1600);
    return [
        { at: 0, chapter: 'is-ch0', line: 0 },
        { at: gather, chapter: 'is-ch1', line: 1 },
        { at: test, chapter: 'is-ch2', line: 2 },
        { at: waits, chapter: 'is-ch3', line: 3 },
        { at: waits + 4400, chapter: 'is-ch4', line: 4 },
        { at: waits + 8200, chapter: 'is-end', line: null }
    ];
}

const CLIMB = ['D5', 'E5', 'F#5', 'A5', 'B5', 'D6', 'E6', 'F#6', 'A6', 'B6', 'D7'];

/** The music of the story, in the shape audio.js#playJourneyMusic plays: { at, voice, note, length, strength }. */
export function portalNotes(story, beats = portalBeats(story)) {
    const notes = [];
    const add = (at, voice, note, length, strength) => notes.push({ at: Math.round(at), voice, note, length, strength });
    const time = Object.fromEntries(beats.map((beat) => [beat.chapter, beat.at]));
    const count = story.heroes.shown.length;
    // A soft chord as the curtain lifts, a light bell for the heroes as they come (never more than 12).
    add(200, 'boom', 'D2', 1.2, 0.45);
    add(200, 'brass', ['D4', 'A4'], 3, 0.24);
    const bells = Math.min(12, count);
    for (let i = 0; i < bells; i += 1) add(900 + (i * count * arrivalGap(count)) / bells, 'mallet', CLIMB[i % 8], 0.5, 0.34);
    if (story.variant === 'open') {
        add(time['is-ch1'], 'brass', ['G3', 'B3', 'D4'], 3, 0.26);
        story.runes.forEach((_, i) => {
            const at = time['is-ch1'] + 450 + i * RUNE_MS;
            add(at, 'bell', CLIMB[4 + i * 2], 1.2, 0.5);
            add(at, 'boom', 'G2', 0.5, 0.4);
        });
        // The gate opens: a deep breath and a chord that climbs.
        const open = time['is-ch2'];
        add(open, 'whoosh', null, 1.8, 0.55);
        add(open + 150, 'boom', 'D1', 1.4, 0.85);
        add(open + 200, 'brass', ['D4', 'F#4', 'A4'], 2.6, 0.44);
        ['D5', 'F#5', 'A5', 'D6', 'F#6', 'A6'].forEach((note, i) => add(open + 350 + i * 170, 'bell', note, 1, 0.26 + i * 0.03));
        // Everyone steps through: a walking bass under a tune that rises with them.
        const [from, to] = [time['is-ch3'], time['is-ch4']];
        for (let at = from + 250, i = 0; at < to - 500; at += 420, i += 1) {
            add(at, 'boom', ['D2', 'A1', 'B1', 'G1'][Math.floor(i / 2) % 4], 0.35, 0.42 + Math.min(0.3, i * 0.03));
            add(at + 210, 'mallet', CLIMB[Math.min(CLIMB.length - 1, i + 1)], 0.5, 0.3);
        }
        add(to - 900, 'whoosh', null, 1.2, 0.6);
        // Out on the other side: a held breath, then the new banner.
        const crest = time['is-ch5'];
        add(to + 60, 'boom', 'D1', 1.6, 0.9);
        add(to + 60, 'cymbal', null, 2, 0.4);
        add(crest, 'horn', 'A4', 0.35, 0.55); add(crest + 380, 'horn', 'D5', 0.35, 0.6); add(crest + 760, 'horn', 'F#5', 1.7, 0.68);
        add(crest, 'brass', ['G4', 'B4', 'D5'], 0.7, 0.42); add(crest + 760, 'brass', ['D4', 'F#4', 'A4', 'D5'], 2.8, 0.6);
        add(crest + 760, 'boom', 'D2', 1.2, 0.85); add(crest + 760, 'cymbal', null, 2, 0.4);
        ['A6', 'D7', 'F#6', 'A6'].forEach((note, i) => add(crest + 1000 + i * 260, 'bell', note, 1.2, 0.4));
        ['B6', 'D7', 'A6', 'D7', 'F#6', 'A6'].forEach((note, i) => add(time['is-ch6'] + i * 150, 'bell', note, 0.7, 0.34));
        add(time['is-ch6'], 'brass', ['G4', 'B4', 'D5'], 1.4, 0.3); add(time['is-ch6'] + 1500, 'brass', ['D4', 'F#4', 'A4'], 2.6, 0.34);
        return notes.sort((a, b) => a.at - b.at);
    }
    const guardian = story.variant === 'guardian';
    add(time['is-ch1'], 'brass', ['G3', 'D4'], 2.8, 0.24);
    story.runes.forEach((rune, i) => {
        if (rune.id === 'guardian') return;
        const at = time['is-ch2'] + 450 + i * RUNE_MS;
        if (rune.met) add(at, 'bell', CLIMB[4 + i * 2], 1.2, 0.5); else add(at, 'mallet', 'A4', 0.6, 0.3);
    });
    if (guardian) {
        add(time['is-ch2'], 'boom', 'D1', 1.6, 0.8);
        add(time['is-ch2'] + 200, 'brass', ['D3', 'A3', 'D4'], 3, 0.42);
        ['D4', 'F4', 'A4'].forEach((note, i) => add(time['is-ch2'] + 500 + i * 420, 'horn', note, 0.9, 0.5));
    } else {
        // A question that stays open: nothing is lost, something is still to come.
        const at = time['is-ch2'] + 450 + story.runes.length * RUNE_MS;
        add(at, 'boom', 'G1', 1.2, 0.5);
        add(at, 'brass', ['G3', 'C4', 'D4'], 2.6, 0.32);
    }
    add(time['is-ch3'], 'brass', ['G3', 'B3', 'D4'], 2.6, 0.26);
    add(time['is-ch4'], 'brass', ['A3', 'D4', 'F#4'], 3, 0.34);
    ['D5', 'F#5', 'A5', 'D6'].forEach((note, i) => add(time['is-ch4'] + i * 260, 'bell', note, 1.1, 0.34));
    return notes.sort((a, b) => a.at - b.at);
}
