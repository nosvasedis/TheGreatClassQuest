// features/heroArt/momentsCore.mjs: where a Living Hero comes alive in the app, and what it feels there. Pure.
// Lists, clouds and tables keep the saved portrait; only the hero a moment is about moves. A feeling is one act or a
// little scene of acts ('wow>cheer'). Every feeling is drawn by lot from a few that fit, and never the same twice running.

/** The feelings by name. Small, warm, great: 1, 2 and 3 stars must never look alike. */
export const FEELINGS = {
    spark: ['smile', 'wink', 'nod>smile', 'shy>smile'],
    shine: ['hop>smile', 'proud', 'giggle>hop', 'hop>wink'],
    supernova: ['wow>cheer', 'wow>power', 'spin>cheer', 'wow>dance', 'cheer>proud'],
    crowned: ['wow>cheer', 'cheer>proud', 'shy>cheer', 'power'], given: ['wow>cheer', 'shy>hop', 'wow>smile', 'cheer'], giving: ['wave>smile', 'nod>wink', 'proud>smile', 'wave'],
    welcome: ['wave>cheer', 'wave>hop', 'shy>wave'], party: ['dance', 'cheer>dance', 'spin>dance'], chosen: ['wow>smile', 'look>nod', 'wow>nod', 'shy>smile', 'look>vow'],
    onstage: ['look', 'shy>nod', 'nod', 'vow'], right: ['cheer', 'hop>proud', 'spin>smile', 'wow>cheer'], rescue: ['proud', 'wow>proud', 'hop>wink'], wrong: ['sigh>nod', 'sigh>smile', 'shy>nod'],
    proud: ['proud', 'proud>smile', 'nod>proud', 'proud>wink'], hello: ['wave', 'smile', 'wave>wink', 'nod>smile', 'look>smile'], point: ['hop', 'smile', 'hop>wink', 'giggle'], rival: ['huff', 'huff>vow', 'stare', 'vow'], teasing: ['tease', 'tease>wink'],
    here: ['wave', 'wave>smile', 'hop>wave'], away: ['shy', 'sigh']
};
/** What a hero does for one, two or three stars. The virtue adds its own colour to the small and the middle one. */
const VIRTUE = { teamwork: ['wave>smile', 'wave>hop'], creativity: ['look>smile', 'wow>giggle'], respect: ['shy>nod', 'nod>proud'], focus: ['stare>smile', 'stare>hop'] };
export function thanksFor(stars, virtue) { const own = VIRTUE[virtue]; return stars >= 3 ? FEELINGS.supernova : stars >= 2 ? [...FEELINGS.shine, ...(own ? [own[1]] : [])] : [...FEELINGS.spark, ...(own ? [own[0]] : [])]; }
/** Dressed for the feast: while a hero is crowned the sun stands behind them. Only for the moment, never saved. */
export const festive = (hero, feeling) => (feeling === 'crowned' && hero && (hero.aura || 'none') === 'none' ? { ...hero, aura: 'sun' } : hero);
/** One of a feeling's scenes by lot, not the last one again. `feeling`: a name, a list or one scene. */
export function draw(feeling, last = '', random = Math.random) { const all = Array.isArray(feeling) ? feeling : FEELINGS[feeling] || [feeling]; const fresh = all.filter((x) => x !== last); const from = fresh.length ? fresh : all; return from[Math.floor(random() * from.length) % from.length]; }

/** [where the portrait is, the feeling there]. The first ones win when a screen shows many. */
export const MOMENTS = [
    ['.hdd-medal__face img', 'crowned'],                                  // Hero of the Day
    ['.amx-medal--receiver .amx-medal__face img', 'given'], ['.amx-medal--giver .amx-medal__face img', 'giving'], // Hero's Boon
    ['.wb-medal img', 'welcome'], ['.amx-medal__face img', 'given'],       // Welcome Back; Teacher Boon and bonus stars
    ['.occ-wreath__face img', 'party'],                                   // name day
    ['.hd-victor__face img', 'crowned'],                                  // Hero Duels: the crowned one
    ['.fpk-spot img.ct-face--xl, .fpk-shell img.ct-face--xl, .fpk-shell .ct-face--xl img', 'chosen'], // Fair Picker
    ['.qs-podium__avatar img', 'onstage'], ['.qs-hero__avatar img', 'proud'], // Quiz of the Week: whose turn, who shone
    ['.fwx-hero__avatar img, img.fwx-hero__avatar', 'chosen'],            // Fortune's Wheel stages
    ['.cer-rise__face', 'given'], ['.cer-medallion__face', 'crowned'],    // Ceremony of the Month
    ['.grd-hero--top .grd-hero__face', 'crowned'], ['.grd-crowned__face', 'proud'], ['.grd-champion__face', 'crowned'], // Grand Guild Ceremony
    ['.sq-hero__img', 'chosen'],                                          // Sorting Ceremony
    ['.hcp-big .hcp-face img', 'crowned'], ['.hcp-head .hcp-face img', 'hello'], ['.skt-face img', 'proud'], // Hero Class, Skill Tree
    ['.cf-promise-pic img', 'proud'],                                     // Campfire promise
    ['.pgy-stand__face img', 'proud'],                                    // Hall of Prodigies
    ['.tb-medal__face', 'smile'],                                         // boon windows
    ['.cw-hero__face img', 'hello'], ['.hx-portrait img', 'hello'],        // School Schedule hero, Hero Stats
    ['.sc-portrait img.sc-avatar', 'hello']                               // Projector Mode
];
export const WHERE = MOMENTS.map(([where]) => where).join(',');
/** The feeling that belongs to a portrait: the first moment that knows it. */
export const feelingOf = (img) => MOMENTS.find(([where]) => img.matches(where))?.[1] || 'hello';

/**
 * The podium of the Hero's Challenge: now and then the three have a word with each other, without words. The first
 * looks down with a wink, the second is a little cross and then makes up their mind, the third dreams. All in good
 * humour, and only sometimes. A scene is [[place, toPlace (0 = us), acts, ms from the start]].
 */
export const PODIUM = [
    { needs: [1], beats: [[1, 2, 'tease>wink', 0], [2, 1, 'huff>vow', 1900]] },
    { needs: [1], beats: [[1, 3, 'tease', 0], [3, 1, 'huff>wink', 1700]] },
    { needs: [2], beats: [[2, 1, 'huff>vow', 0], [1, 2, 'giggle>wink', 2300]] },
    { needs: [2], beats: [[2, 1, 'stare', 0], [1, 2, 'look>smile', 700]] },
    { needs: [3], beats: [[3, 1, 'sigh>vow', 0], [1, 3, 'nod>smile', 2600]] },
    { needs: [3], beats: [[3, 2, 'tease', 0], [2, 3, 'glare', 1100], [3, 2, 'giggle', 2700]] },
    { needs: [2, 3], beats: [[2, 1, 'tease', 0], [3, 1, 'tease', 260], [1, 0, 'proud>wink', 1700]] },
    { needs: [1], beats: [[1, 0, 'cheer>proud', 0], [2, 1, 'nod>smile', 1300], [3, 1, 'smile', 1700]] },
    { needs: [2], beats: [[2, 0, 'vow>wink', 0]] }, { needs: [3], beats: [[3, 0, 'wave>vow', 0]] }, { needs: [1], beats: [[1, 0, 'wave>wink', 0]] }
];
/** A scene for the heroes who stand there, or none. `most`: how many may live at once. The youngest never tease: they only greet. */
export function podiumScene(places, { most = 3, kind = false, last = -1, random = Math.random } = {}) {
    if (kind) { const at = [...places][Math.floor(random() * places.length)]; return at ? { id: -1, beats: [[at, 0, draw('hello', '', random), 0]] } : null; }
    const fit = PODIUM.map((s, id) => ({ id, beats: s.beats.filter(([p]) => places.includes(p)), needs: s.needs })).filter((s) => s.id !== last && s.needs.every((p) => places.includes(p)) && new Set(s.beats.map(([p]) => p)).size <= most);
    return fit.length ? fit[Math.floor(random() * fit.length) % fit.length] : null;
}
/** Not always: does the podium play when the tab opens, and how long until it may again. */
export const podiumPlays = (random = Math.random) => random() < 0.6;
export const podiumWait = (random = Math.random) => 24000 + random() * 52000;

/** Smaller than this a face is a stamp, not a hero. In a moment it must be large; a reaction may be smaller. */
export const LARGE = 68; export const SMALL = 40;
/** How many heroes may live at once, and whether they stay after their act. */
export const roomFor = (tier) => ({ high: { most: 3, stay: true }, mid: { most: 2, stay: true } }[tier] || { most: 1, stay: false });
