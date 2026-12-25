// The names of the Familiars' sounds and the beats their pictures share. Small on purpose: the page
// loads this, while the voices (voices.mjs), the music (scores.mjs) and the orchestra stay in the worker.
//
//   call_frostpaw_3_hello   a voice: species, form (1-5), mood
//   step_starfoal           a sound that belongs to a species
//   egg_knock               a sound every familiar shares

export const SPECIES = ['emberfang', 'frostpaw', 'thornback', 'veilshade', 'sparkling', 'tidefin', 'stormwing', 'gemshell', 'starfoal', 'cloverhop'];
export const FORMS = [1, 2, 3, 4, 5];

/** hello: it sees you. happy: petted, fed, won. curious: "coming!". sleepy: nodding off. wake: a yawn. tiny: one quick peep. grand: a new form's first call. */
export const MOODS = ['hello', 'happy', 'curious', 'sleepy', 'wake', 'tiny', 'grand'];

/** step: one footfall. munch: one bite. home: the Den opens. trick: the Quiz trick. notice: "I am ready!". hatch, grow, mythic: the build-up. born, grown, crowned: the new form. */
export const SPECIES_SOUNDS = ['step', 'munch', 'home', 'trick', 'notice', 'hatch', 'grow', 'mythic', 'born', 'grown', 'crowned'];

export const SHARED_SOUNDS = ['egg_knock', 'egg_peep', 'egg_new', 'ball_kick', 'ball_bounce', 'ball_catch', 'nest_in', 'nest_out', 'snack_back', 'snack_done', 'den_close', 'den_page', 'name_saved', 'shiny', 'parade'];

/** When each picture of the hatch and evolve moments happens, in seconds. The scene reads this too. */
export const MOMENT = { morph: 1.7, flash: 4.3, reveal: 4.75, call: 0.62 };

/** Seconds from one footfall to the next: a hop, a trot, a waddle, a slow turtle. */
export const STEP_EVERY = { emberfang: 0.3, frostpaw: 0.23, thornback: 0.42, veilshade: 0.31, sparkling: 0.28, tidefin: 0.25, stormwing: 0.42, gemshell: 0.52, starfoal: 0.31, cloverhop: 0.37 };

const KNOWN = new Set([
    ...SHARED_SOUNDS,
    ...SPECIES.flatMap((s) => [...SPECIES_SOUNDS.map((k) => `${k}_${s}`), ...FORMS.flatMap((f) => MOODS.map((m) => `call_${s}_${f}_${m}`))])
]);
export const FAMILIAR_SOUND_NAMES = [...KNOWN];
export const isFamiliarSound = (name) => KNOWN.has(name);

const formOf = (level) => Math.max(1, Math.min(5, Math.floor(Number(level)) || 1));

export const callSound = (typeId, level, mood = 'hello') => `call_${typeId}_${formOf(level)}_${MOODS.includes(mood) ? mood : 'hello'}`;

/** The build-up and the reveal of a moment: [hatch, born], [grow, grown] or [mythic, crowned]. */
export function momentSounds(typeId, from, to) {
    const [before, after] = from === 0 ? ['hatch', 'born'] : to >= 5 ? ['mythic', 'crowned'] : ['grow', 'grown'];
    return [`${before}_${typeId}`, `${after}_${typeId}`];
}

/** Everything a visit to this familiar's Den may need, the most likely first. */
export function denSounds(typeId, level) {
    if (!level) return [`home_${typeId}`, 'egg_knock', 'egg_peep', 'den_page', 'den_close'];
    return [
        `home_${typeId}`, ...['hello', 'happy', 'curious'].map((m) => callSound(typeId, level, m)), `step_${typeId}`, 'den_page',
        `munch_${typeId}`, 'ball_kick', 'ball_bounce', 'ball_catch', 'nest_in', 'nest_out',
        ...['sleepy', 'wake'].map((m) => callSound(typeId, level, m)), 'snack_done', 'snack_back', 'den_close'
    ];
}
