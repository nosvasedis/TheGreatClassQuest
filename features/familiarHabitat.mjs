// features/familiarHabitat.mjs — the place where a familiar lives: which picture of it to show, and what drifts in it.
//
// Every species has its own home realm (a volcano hollow, a frozen vale, a mossy wood, moonlit
// ruins, sunlit meadows, a sea cove, a storm crag, a crystal canyon, a starlit isle, clover
// hills). The home grows with the familiar: each form adds a new landmark. The pictures are
// sculpted ahead of time (tools/familiar-art/place.mjs), one for each form by day and by night;
// dawn, dusk, the season and today's weather are light and drifting things on top. Every child's
// home is dressed with three treasures of its own, picked by its seed.
//
// Pure module: no DOM, no Firebase. Places are counted in units: the picture shows x 60 to 1960
// and y 0 to 900, and the familiar stands at (x, GROUND_Y).

export const VIEW_X = 60;
export const VIEW_W = 1900;
export const HABITAT_H = 900;
export const GROUND_Y = 812;
/** The middle of the home, where everything to play with lies around. */
export const MIDDLE_X = 800;
export const TREAT_SPOT = [640, 836];
export const TOY_SPOT = [975, 842];
/** The door of the familiar's home (its first-form landmark), and its bed. */
export const HOME_SPOT = [1070, 772];
export const NEST_SPOT = [460, 846];

export const HABITAT_TIMES = ['dawn', 'day', 'dusk', 'night'];
export const HABITAT_SEASONS = ['spring', 'summer', 'autumn', 'winter'];

const SEASON_WEATHERS = {
    spring: ['clear', 'petals', 'drizzle', 'breeze', 'clear'],
    summer: ['clear', 'sunbeams', 'fireflies', 'breeze', 'clear'],
    autumn: ['leaves', 'drizzle', 'fog', 'clear', 'leaves'],
    winter: ['snow', 'clear', 'fog', 'snow', 'clear']
};

/** The weathers a season can have (the habitat chip cycles through these). */
export function habitatWeathers(season) {
    return [...new Set(SEASON_WEATHERS[season] || SEASON_WEATHERS.spring)];
}

// ─── Small maths ──────────────────────────────────────────────────────────────

export function hashString(str) {
    let h = 2166136261 >>> 0;
    const s = String(str || '');
    for (let i = 0; i < s.length; i++) {
        h ^= s.charCodeAt(i);
        h = Math.imul(h, 16777619) >>> 0;
    }
    return h >>> 0;
}

function seededRandom(seed) {
    let a = (Number(seed) >>> 0) || 1;
    return () => {
        a = (a + 0x6D2B79F5) >>> 0;
        let t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

const r1 = (n) => Math.round(n * 10) / 10;

// ─── When and where ───────────────────────────────────────────────────────────

/** The time of day for a clock hour. */
export function habitatTimeOfDay(date = new Date()) {
    const h = date.getHours() + date.getMinutes() / 60;
    if (h >= 5.5 && h < 8.5) return 'dawn';
    if (h >= 8.5 && h < 17.5) return 'day';
    if (h >= 17.5 && h < 20.5) return 'dusk';
    return 'night';
}

/** The season for a date (Northern hemisphere, by month). */
export function habitatSeason(date = new Date()) {
    const m = date.getMonth();
    if (m >= 2 && m <= 4) return 'spring';
    if (m >= 5 && m <= 7) return 'summer';
    if (m >= 8 && m <= 10) return 'autumn';
    return 'winter';
}

/** Today's weather for this habitat: the same all day, different from day to day. */
export function habitatWeather(season, seed, date = new Date()) {
    const list = SEASON_WEATHERS[season] || SEASON_WEATHERS.spring;
    const day = `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
    return list[hashString(`${seed}|${day}`) % list.length];
}

// ─── The ten homes ────────────────────────────────────────────────────────────

const HOMES = {
    emberfang: {
        home: 'Cinder Hollow',
        places: ['Warm Ember Nest', 'Ember Hollow', 'Obsidian Ridge', 'Lava Falls', 'Magma Forge', 'Sunfire Peak'],
        blurb: 'A warm volcanic hollow where the rocks glow and the air smells of toast.',
        drifting: 'ember'
    },
    frostpaw: {
        home: 'Glimmerfrost Vale',
        places: ['Snow Burrow', 'Pine Hollow', 'Frozen Lake', 'Ice Shrine', 'Aurora Grove', 'Starfrost Palace'],
        blurb: 'A quiet vale of pines and ice where the snow sparkles like sugar.',
        drifting: 'snow'
    },
    thornback: {
        home: 'Mossdeep Wood',
        places: ['Mossy Puddle', 'Bark Den', 'Old Oak Glade', 'Treant Ring', "Warden's Grove", 'World-Tree'],
        blurb: 'A deep green wood of old oaks, soft moss and friendly mushrooms.',
        drifting: 'leaf'
    },
    veilshade: {
        home: 'Moonveil Ruins',
        places: ['Shadow Hollow', 'Lantern Alley', 'Moonlit Ruins', 'Eclipse Arch', 'Lynx Temple', 'Sphinx Sanctum'],
        blurb: 'Old ruins under a great moon, where lanterns float and the shadows are friendly.',
        drifting: 'wisp'
    },
    sparkling: {
        home: 'Sunbloom Meadows',
        places: ['Petal Nest', 'Fairy Ring', 'Sunflower Glade', 'Phoenix Perch', 'Radiant Garden', 'Sunbird Spire'],
        blurb: 'Golden meadows where flowers turn to follow their bright little friend.',
        drifting: 'mote'
    },
    tidefin: {
        home: 'Tidewhistle Cove',
        places: ['Bubble Pool', 'Driftwood Den', 'Otter Cove', 'Coral Shallows', 'Selkie Grotto', "Tidecaller's Lighthouse"],
        blurb: 'A sunny cove where the waves whistle and the shells are full of secrets.',
        drifting: 'bubble'
    },
    stormwing: {
        home: 'Thunderhead Crag',
        places: ['Cliff Nest', 'Windy Ledge', 'Storm Perch', 'Thunder Spire', 'Tempest Eyrie', 'Thunderbird Throne'],
        blurb: 'High crags under rolling thunderclouds, where the wind sings all day long.',
        drifting: 'spark'
    },
    gemshell: {
        home: 'Geode Canyon',
        places: ['Pebble Nook', 'Crystal Pool', 'Geode Garden', 'Prism Cavern', 'Gem Citadel', 'Diamond Throne'],
        blurb: 'A canyon of glowing crystals where every stone hums a tiny song.',
        drifting: 'glint'
    },
    starfoal: {
        home: 'Starlit Isles',
        places: ['Stardust Nest', 'Comet Meadow', 'Moonbeam Isles', 'Rainbow Bridge', 'Star Observatory', 'Galaxy Gate'],
        blurb: 'Floating isles in a sky full of planets, where the grass glows like starlight.',
        drifting: 'glint'
    },
    cloverhop: {
        home: 'Clover Hills',
        places: ['Clover Patch', 'Burrow Door', 'Lucky Meadow', 'Wishing Well', "Rainbow's End", 'Golden Horseshoe Hill'],
        blurb: 'Rolling green hills full of four-leaf clovers, little doors and lucky surprises.',
        drifting: 'leaf'
    }
};

/** Treasures a home can be dressed with (pictures `own_<name>`), and the spots they stand on: [x, y, size]. */
export const TREASURES = ['lamp', 'mushrooms', 'windmill', 'flag', 'telescope', 'drum', 'books', 'pot', 'chest', 'globe', 'kite', 'cushion'];
/** Painted and woven things come in any colour; wood, gold and mushrooms stay near their own. */
const PAINTED = new Set(['windmill', 'flag', 'drum', 'books', 'kite', 'cushion']);
const TREASURE_SPOTS = [[285, 812, 170], [800, 728, 118], [1250, 850, 150]];

/** Three different treasures, each on its own spot, a little to the side and in its own shade. */
export function homeTreasures(seed) {
    const rand = seededRandom(hashString(`${seed}|treasures`));
    const left = [...TREASURES];
    return TREASURE_SPOTS.map(([x, y, size]) => {
        const [name] = left.splice(Math.floor(rand() * left.length), 1);
        return { name, x: Math.round(x + (rand() - 0.5) * 50), y: Math.round(y + (rand() - 0.5) * 12), size: Math.round(size * (0.9 + rand() * 0.22)), hue: PAINTED.has(name) ? Math.round(rand() * 24) * 15 : Math.round((rand() - 0.5) * 8) * 6, flip: rand() < 0.5 };
    });
}

// ─── Drifting things ──────────────────────────────────────────────────────────

const RISING = new Set(['ember', 'bubble', 'mote', 'firefly', 'wisp', 'glint', 'spark']);

function drifting({ kind, weather, season, night, lite, rand }) {
    const kinds = [[kind, lite ? 4 : 8]];
    if (weather === 'snow') kinds.push(['snow', lite ? 8 : 18]);
    if (weather === 'drizzle') kinds.push(['rain', lite ? 10 : 20]);
    if (weather === 'petals') kinds.push(['petal', lite ? 6 : 14]);
    if (weather === 'leaves') kinds.push(['fall-leaf', lite ? 6 : 14]);
    if (weather === 'breeze') kinds.push(['seed', lite ? 5 : 10]);
    if (weather === 'fireflies' || (night && season === 'summer')) kinds.push(['firefly', lite ? 5 : 12]);
    const span = (a, b) => a + rand() * (b - a);
    return kinds.flatMap(([name, n]) => Array.from({ length: n }, () => ({
        kind: name,
        left: r1(span(0, 100)),
        top: r1(RISING.has(name) ? span(35, 95) : span(-10, 40)),
        dur: r1(name === 'rain' ? span(0.7, 1.1) : span(5, 11)),
        delay: r1(-span(0, 10)),
        size: r1(span(0.7, 1.4)),
        drift: Math.round(span(-40, 40))
    })));
}

// ─── Public ─────────────────────────────────────────────────────────────────────

export const HABITAT_SPECIES = Object.keys(HOMES);
const homeOf = (typeId) => HOMES[typeId] || HOMES.cloverhop;

/** Every place name a species' home can grow through (egg nest + five forms). */
export function habitatPlaces(typeId) {
    return [...homeOf(typeId).places];
}

/**
 * Describe a familiar's home as it is right now.
 * @param {object} opts
 * @param {string} opts.typeId   species
 * @param {number} opts.stage    0 = egg, 1-5 = form
 * @param {string} [opts.time]   dawn|day|dusk|night (defaults to the clock)
 * @param {string} [opts.season] spring|summer|autumn|winter (defaults to the date)
 * @param {string} [opts.weather] one of the season's weathers (defaults to today's)
 * @param {string|number} [opts.seed] dresses this student's own home
 * @param {boolean} [opts.lite]  fewer moving things for weak machines
 * @param {Date} [opts.now]
 */
export function describeHabitat({ typeId, stage = 1, time = null, season = null, weather = null, seed = '', lite = false, now = new Date() } = {}) {
    const species = HOMES[typeId] ? typeId : 'cloverhop';
    const home = homeOf(species);
    const st = Math.max(0, Math.min(5, Math.floor(Number(stage) || 0)));
    const t = HABITAT_TIMES.includes(time) ? time : habitatTimeOfDay(now);
    const se = HABITAT_SEASONS.includes(season) ? season : habitatSeason(now);
    const w = habitatWeathers(se).includes(weather) ? weather : habitatWeather(se, `${seed}|${typeId}`, now);
    const night = t === 'night';
    return {
        picture: `${species}-${st}-${night ? 'night' : 'day'}`,
        treasures: homeTreasures(seed),
        particles: drifting({ kind: home.drifting, weather: w, season: se, night, lite, rand: seededRandom(hashString(`${seed}|${species}|particles`)) }),
        time: t,
        season: se,
        weather: w,
        stage: st,
        home: home.home,
        place: home.places[st],
        nextPlace: st < 5 ? home.places[st + 1] : '',
        blurb: home.blurb
    };
}
