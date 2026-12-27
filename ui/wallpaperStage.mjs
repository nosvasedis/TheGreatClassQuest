/**
 * Projector Mode (The Director): the little stage at the top of every Sky Card. Pure.
 *
 * A card opens like a pop-up book: a painted place, sculpted things that stand up in it, and on the
 * cards about children the heroes themselves. The places and the things are the ones the living diary
 * pages use (features/livingPage/things.mjs, pictures in assets/pages/).
 *
 *   stageFor(card)      which place, which things, which heroes: from the card's own subject first
 *                       (a card about an octopus shows one, in the sea), then from the table below
 *   layStage(stage)     where each of them stands, in % of the stage
 *   sculptText(html)    the emoji in a card's words become the same sculpted things
 *
 * The browser half, which turns names into pictures and wakes the heroes: ui/wallpaperScenes.js.
 */
import { THINGS, homeOf, isThing, shapeOf, thingsIn } from '../features/livingPage/things.mjs';

export { shapeOf };

// ─── Every card's own scene ─────────────────────────────────────────────────
// 'place: the great thing, then the smaller ones'. '?' = look first for things in the card's words.

const STAGES = `
stu_spotlight=stage:star notes
stu_funfact=stage:bulb star
recent_award=castle:trophy star
top_student_monthly=castle:crown banner
top_student_daily=meadow:sun flower
bday=candy:cake gift bunting balloon
name=rainbow:balloon gift bunting
reigning_hero_spotlight=castle:crown banner
lang_growth_star=library:books star
school_top_student=castle:crown trophy
absent_heroes=meadow:letters heart bird
teacher_shoutout=classroom:apple flower heart
class_stars_today=night:starjar star star
class_star_of_week=castle:trophy star
class_next_birthday=candy:gift balloon
hero_first_light=dawn:sun bird
hero_rising_star=space:rocket star
hero_milestone_near=meadow:signpost flag star
hero_virtue_champions=castle:shield medal
hero_steady_flame=camp:lantern campfire
hero_kindness_spotted=meadow:heart flower
hero_birthdays_month=candy:cake gift balloon
hero_name_acrostic=library:quill books
quiz_champion_week=stage:trophy star
hero_seals_week=castle:seal shield
hero_duels_today=stadium:shield medal
starfall_waiting=night:starjar telescope star star
hero_paths_class=forest:signpost map
hero_hello=stage:notes star
hero_shadow=stage:magnifier
hero_describe=studio:easel paints
hero_line_up=stage:star star
hero_power=stage:bolt star
class_quest=meadow:castle tent
treasury_class=crystal:chest crown
streak=camp:campfire star
class_bounty=forest:scroll chest key
quest_map_position=forest:map signpost
class_rank_vs_school=stadium:podium flag
class_gold_ranking=crystal:chest crown
class_gold_top_trio=crystal:chest crown
class_familiar_parade=meadow:drum bunting
class_familiar_hatch_watch=forest:egg leaf
class_special_quest=castle:scroll star
attendance_summary=classroom:bag books
class_season_snapshot=night:starjar star
lesson_milestone=meadow:tree flower
log=?library:book quill
class_star_trail=night:star starjar star
class_best_day=castle:trophy calendar
class_virtue_wheel=market:wheel
class_constellation=night:telescope star
class_every_hero=night:star starjar star
class_guild_colours=castle:shield banner
class_month_so_far=town:calendar star
tg_knots_week=castle:shield puzzle
tg_last_win=castle:trophy flag
realm_journal_month=forest:map signpost
class_teams_today=stadium:flag football
quest_rank_portal=castle:door key
timekeeper=library:hourglass clock
next_lesson=town:clock bag
holiday=beach:palm balloon umbrella
pre_holiday_hype=beach:bag plane
upcoming_test_countdown=library:pencil ruler books
class_test_luck=classroom:pencil star
school_upcoming_event=market:calendar bunting
context_morning=dawn:sun bird
context_afternoon=meadow:sun butterfly tree
context_night=night:moon owl
context_monday=space:rocket star
context_friday=market:bunting gift balloon
post_holiday_welcome=classroom:bag star
giant_clock=town:clock
school_year_journey=forest:signpost map flag
timer_end=stage:clock star
market_festival=market:shop bunting lantern
special_day=market:bunting balloon star
time_week_path=forest:signpost calendar
time_month_calendar=town:calendar
time_weekend_countdown=beach:balloon palm
time_world_clocks=space:earth clock
lang_learned_today=?classroom:board books
lang_quiz_rewind=classroom:board clock
lang_word_scramble=studio:blocks pencil
lang_training_recall=library:book bulb
lang_sentence_starter=library:quill bubble
lang_think_pair_share=classroom:bubble bulb
lang_grammar_nugget=crystal:key book
lang_minimal_pair=stage:bubble notes
lang_classroom_english=classroom:board bubble
lang_next_quest=forest:signpost bag
ai_word=?library:book bulb
ai_idiom=?stage:bubble mask
ai_tongue_twister=?stage:bubble notes
fun_english_phrase=?stage:bubble mask
word_of_the_day=?library:book bulb
language_origin=?library:scroll globe
book_recommendation=?library:books lamp
spell_it_right=classroom:pencil board
word_opposites=meadow:sun moon
word_rhyme_time=?stage:notes guitar drum
word_compound=?studio:puzzle blocks
word_plurals=?classroom:blocks pencil
word_idiom_picture=?stage:mask bubble
word_emoji_sentence=studio:phone bubble
word_hidden_words=studio:magnifier blocks
ai_riddle=crystal:key lantern
ai_brain_teaser=crystal:puzzle bulb
ai_joke=stage:mask bubble
emoji_riddle=studio:magnifier phone
math_challenge=classroom:blocks ruler
puzzle_of_the_day=crystal:puzzle key
math_magic=stage:hat star
daily_challenge=stadium:flag medal
true_or_false=?classroom:magnifier bulb
odd_one_out=?meadow:magnifier puzzle
letter_hunt=forest:magnifier blocks
quick_draw=?studio:easel paints
puzzle_what_next=studio:blocks puzzle
puzzle_count_stars=night:magnifier
puzzle_code_breaker=crystal:chest key
puzzle_who_am_i=?forest:magnifier signpost
puzzle_simon_says=stadium:flag drum
ai_fact_science=?studio:microscope potion
ai_fact_history=?desert:pyramid scroll
ai_fact_nature=?forest:tree butterfly
ai_fact_geography=?town:globe map
ai_fact_math=?classroom:ruler blocks
ai_did_you_know=?library:bulb books
this_day_history=?castle:scroll calendar
world_record=?stadium:trophy medal
thought_experiment=?space:bulb planet
mythology_moment=?castle:scroll shield
historical_figure_spotlight=?library:scroll globe
science_demo=?studio:potion microscope
on_this_day_science=?space:telescope rocket
greek_nameday_today=rainbow:balloon gift bunting
orthodox_calendar=dawn:lantern flower
wonder_animal=?jungle:magnifier butterfly
wonder_country=?town:globe plane
wonder_space=space:telescope planet
wonder_invention=?studio:bulb tools
mindfulness=dawn:flower butterfly
healthy_habit=?kitchen:apple juice
eco_hero_tip=?forest:recycle tree
class_mood_check=?rainbow:mask heart
study_tip=?library:lamp books
motivation_poster=dawn:mountain bird
creative_prompt=?studio:paints easel
would_you_rather=?forest:signpost bubble
heart_breathe=sea:turtle fish
heart_gratitude=meadow:heart flower
heart_kindness_quest=meadow:heart gift
heart_stretch=meadow:sun tree
oaths_kept_month=camp:campfire scroll
quiet_dragon_week=night:dragon moon
weather=meadow:sun cloud
season_visual=meadow:tree leaf
sky_moon_phase=night:telescope
sky_daylight=meadow:bird
sky_constellation=night:telescope owl
sky_season_turn=meadow:tree leaf
sky_planet=space:telescope
school_pulse=night:starjar star star
treasury_school=crystal:chest crown
school_leader_top3=stadium:podium trophy
school_active_bounties=forest:scroll chest
school_adventure_count=library:books quill
school_gold_leader=crystal:chest crown
school_avg_attendance=town:school bag
guild_leaderboard=castle:crown banner
league_race=stadium:flag medal
realm_stars_today=town:school star star
realm_class_league=stadium:trophy flag
realm_in_numbers=town:school castle
realm_guild_banners=castle:banner shield
great_rescue=camp:lantern
guild_chapter_chronicle=castle:scroll quill`;

const parse = (line) => {
    const [type, rest] = line.split('=');
    const look = rest.startsWith('?');
    const [place, things] = rest.replace('?', '').split(':');
    return [type, Object.freeze({ place, look, things: Object.freeze(things.split(' ')) })];
};
export const CARD_STAGES = Object.freeze(Object.fromEntries(STAGES.trim().split('\n').map(parse)));

const FAMILY_STAGES = {
    heroes: 'castle:star medal', quest: 'forest:map signpost', time: 'town:clock calendar', words: 'library:books quill', puzzles: 'crystal:puzzle key',
    wonders: 'space:telescope planet', heart: 'meadow:heart flower', sky: 'meadow:sun cloud', realm: 'town:castle banner'
};
/** The thing each family is known by: on the cards' tags and on the cabinet's drawers. */
export const FAMILY_THING = Object.freeze({ heroes: 'medal', quest: 'signpost', time: 'hourglass', words: 'books', puzzles: 'puzzle', wonders: 'telescope', heart: 'heart', sky: 'sun', realm: 'castle' });

// ─── Emoji → sculpted things ────────────────────────────────────────────────

const GLYPHS = `⭐ 🌟 💫=star;✨=star;☀️ 🌞 🌤️=sun;🌙 🌜 🌛=moon;💡=bulb;🔥=campfire;🏆=trophy;👑=crown;🌧️ ☂️ ☔ 🌂=umbrella;🐱 🐈=cat;🐶 🐕=dog;🎁=gift;🛡️=shield;🗺️=map;🚀=rocket;🎭=mask;📚=books;🍎=apple;🌳=tree;📖 📕 📗 📘=book;📜=scroll;💬 🗣️=bubble;☁️ ⛅=cloud;🦋=butterfly;🌍 🌎 🌏=earth;🌐=globe;🎉 🎊=bunting;🍌=banana;🏅 🥇 🎖️=medal;🏰=castle;🎒=bag;❄️ 🌨️=snowflake;🐟 🐠=fish;⛄ ☃️=snowman;⚽=football;📝 ✏️=pencil;🍃 🍂 🍁=leaf;🐝=bee;🛏️ 😴=bed;🏖️ 🌴=palm;✈️ 🛫=plane;🧪 ⚗️=potion;🐙=octopus;🦒=giraffe;🌈=rainbow;🐢=turtle;🪐=planet;✒️ 🪶=quill;🕯️ 🏮=lantern;💖 ❤️ 💗 💝 💕 💞=heart;🎡=wheel;⚡=bolt;🎈=balloon;🚩 🏁=flag;🎵 🎶=notes;🔢 🔤=blocks;🕵️ 🔎 🔍=magnifier;🧩=puzzle;🐉 🐲=dragon;🧭=map;⛈️ 🌩️=bolt;🏫=school;🌻=sunflower;🌼 🌸 🌷 🌺=flower;🖌️ 🎨=paints;🏠 🏡=house;🍓=strawberry;🐭 🐁=mouse;🐑=sheep;🪿 🦆=duck;🌵=cactus;🐂 🐄 🐮=cow;🍰 🎂 🧁=cake;🤒 💉=medkit;⏰ 🕰️ ⌚=clock;🚗=car;🏔️ ⛰️=mountain;🍕=pizza;🔬=microscope;📱 📞 ☎️=phone;🎸=guitar;🎹=piano;🪑=chair;🐧=penguin;🦉=owl;🐘=elephant;🐬=dolphin;🚲=bicycle;📺 💻 🖥️=computer;🚪=door;🗓️ 📅 📆=calendar;🗝️ 🔑=key;⚙️ 🔧 🧰=tools;💌 ✉️=letters;🥚=egg;🎩=hat;⏳ ⌛=hourglass;🔭=telescope;🐣 🐤 🐥=chick;🎄 🌲=pine;🍦 🍨=icecream;🍔=burger;🍪=cookie;🍫=chocolate;🧀=cheese;🍞 🥖=bread;🍇=grapes;🥕=carrot;🍊=orange;🍉=watermelon;🍅=tomato;🥛=milk;🧃 🥤=juice;🍲 🥣=soup;🍄=mushroom;🌋=volcano;🐻=bear;🦁=lion;🐯 🐅=tiger;🦊=fox;🐰 🐇=rabbit;🐷 🐖=pig;🐵 🐒=monkey;🐸=frog;🐔=hen;🐴 🐎=horse;🐍=snake;🕷️=spider;🐳 🐋=whale;🦀=crab;🦜=parrot;🐦 🐤 🕊️=bird;🦖 🦕=dinosaur;🧸=teddy;🤖=robot;🚌=bus;🚂 🚆=train;🚁=helicopter;⛵ 🚢=boat;🚒 🚚=truck;⛺=tent;🥁=drum;🏀=basketball;📷=camera;👕=tshirt;👟 👞=shoes;🪁=kite;🫖=teapot;♻️=recycle;⛲=fountain;🧲=tools;🎪=tent;🏛️=castle`;
const BY_GLYPH = new Map();
for (const row of GLYPHS.split(';')) { const [glyphs, thing] = row.split('='); for (const g of glyphs.split(' ')) BY_GLYPH.set(g.replaceAll('\uFE0F', ''), thing); }

/** The sculpted thing an emoji stands for, or ''. */
export const thingOfGlyph = (glyph) => BY_GLYPH.get(String(glyph || '').trim().replaceAll('\uFE0F', '')) || '';

// eslint-disable-next-line no-misleading-character-class -- an emoji's joined parts are matched one by one
const GLYPH = /\p{RI}\p{RI}|\p{Extended_Pictographic}[\uFE0F\u20E3\u{1F3FB}-\u{1F3FF}]*(?:\u200D\p{Extended_Pictographic}[\uFE0F\u{1F3FB}-\u{1F3FF}]*)*/gu;
/**
 * Emoji between the tags of `html`, each handed to `draw(glyph, thing)`; what it returns takes its place
 * ('' or null leaves the glyph). Tags and their attributes are never touched.
 */
export function sculptText(html, draw) {
    return String(html || '').split(/(<[^>]*>)/).map((part) => (part.startsWith('<') ? part : part.replace(GLYPH, (glyph) => draw(glyph, thingOfGlyph(glyph)) || glyph))).join('');
}

// ─── Choosing the stage ─────────────────────────────────────────────────────

const ANSWER = /<div class="wallpaper-card-answer-blur[\s\S]*$/;
/** What the class can read before the answer comes out, as plain words. */
export const openWords = (html) => String(html || '').replace(ANSWER, ' ').replace(/<[^>]*>/g, ' ').replace(/&[a-z#0-9]+;/gi, ' ').replace(/\s+/g, ' ').trim();

export function hashText(text) {
    let h = 2166136261;
    for (const ch of String(text)) h = Math.imul(h ^ ch.codePointAt(0), 16777619) >>> 0;
    return h >>> 0;
}

/** What the hero in front does when the class first sees them. */
const ACTS = { bday: 'dance', name: 'cheer', hero_shadow: '', recent_award: 'cheer', reigning_hero_spotlight: 'proud', top_student_monthly: 'proud', school_top_student: 'proud', class_star_of_week: 'cheer', quiz_champion_week: 'cheer', tg_last_win: 'cheer', teacher_shoutout: 'wave', hero_power: 'power', stu_funfact: 'wow' };
const actFor = (type, many) => ACTS[type] ?? (many > 1 ? 'cheer' : 'wave');

/** Outdoor places in the month they are seen in. */
const SEASONAL = { 11: 'snow', 0: 'snow', 1: 'snow', 8: 'autumn', 9: 'autumn', 10: 'autumn' };
const OUTDOORS = new Set(['meadow', 'forest']);
/** Rooms and woods look good from nearer too; open country keeps its horizon and its sky. */
const NEARER = new Set(['castle', 'classroom', 'library', 'crystal', 'kitchen', 'studio', 'camp', 'forest']);

/**
 * card: { id, family, html, title, sigil, star, place, cast, art, with, road }. A builder may name the
 * great thing (`star`), the place, more things (`with`), a drawing for the air (`art`), how far along a
 * road the class is (`road`: 0-100, `logo`), or who is on stage (`cast`: [{ id, prop, rank }]).
 */
export function stageFor(card, { month = new Date().getMonth(), night = false } = {}) {
    const type = String(card.id || '').split(':')[0];
    const own = CARD_STAGES[type] || parse(`x=${FAMILY_STAGES[card.family] || FAMILY_STAGES.realm}`)[1];
    const cast = (card.cast || []).filter((c) => c?.id).slice(0, 8);
    const read = own.look ? thingsIn(`${openWords(card.html)}`, { learned: true }).map((f) => f.thing).filter((t) => t !== 'seal') : [];
    const glyph = own.look || card.star ? thingOfGlyph(card.star || card.sigil) : '';
    const named = [card.star && isThing(card.star) ? card.star : '', glyph, ...read].filter(Boolean);
    const things = [...new Set([...named.slice(0, 2), ...(card.with || []), ...own.things])].filter(isThing);
    // Two stars in the table are two stars on the stage.
    for (const t of own.things) if (own.things.filter((x) => x === t).length > things.filter((x) => x === t).length) things.push(t);
    let place = card.place || (named.length && homeOf(named)) || own.place;
    if (!card.place && !named.length && OUTDOORS.has(place)) place = night && place === 'meadow' && !things.includes('sun') ? 'night' : SEASONAL[month] || place;
    const view = NEARER.has(place) && !card.art && hashText(card.id) % 2 ? '-c' : '';
    return { place, view, things: things.slice(0, cast.length ? 2 : 4), cast, act: actFor(type, cast.length), art: card.art || '', logo: card.logo || '', road: Number.isFinite(card.road) ? Math.max(0, Math.min(100, card.road)) : null, seed: hashText(`${card.id}|${things[0] || ''}`) };
}

// ─── Laying it out ──────────────────────────────────────────────────────────

/** Width / height of the stage; everything is placed in % of it. */
export const STAGE_SHAPE = 2.2;
// A hero's paper is square and the figure fills this much of its height.
const HERO_FILL = 0.72;
const HERO_FEET = 0.937;
const r1 = (n) => Math.round(n * 10) / 10;
const fit = (thing, h, most) => { const w = (h * shapeOf(thing)) / STAGE_SHAPE; return w > most ? { h: (most * STAGE_SHAPE) / shapeOf(thing), w: most } : { h, w }; };

/** Heroes by how many there are: [centre x, feet y, height of the figure], front ones last. */
const ROWS = {
    1: [[50, 95, 88]],
    2: [[64, 95, 78], [36, 95, 78]],
    3: [[76, 93, 68], [24, 93, 68], [50, 96, 80]],
    4: [[17, 93, 66], [39, 95, 70], [61, 95, 70], [83, 93, 66]],
    5: [[28, 84, 58], [72, 84, 58], [15, 97, 64], [50, 97, 68], [85, 97, 64]],
    6: [[27, 82, 56], [50, 80, 56], [73, 82, 56], [15, 97, 62], [50, 98, 64], [85, 97, 62]],
    7: [[21, 82, 54], [50, 80, 54], [79, 82, 54], [11, 97, 60], [37, 98, 62], [63, 98, 62], [89, 97, 60]],
    8: [[20, 82, 54], [41, 80, 54], [61, 80, 54], [82, 82, 54], [11, 97, 58], [37, 98, 60], [64, 98, 60], [89, 97, 58]]
};

/**
 * Where everything stands: [{ kind:'thing'|'hero', t|id, left, top, width, height, air, moves, z, order }]
 * in % of the stage. The great thing is in the middle, or at the side when heroes have it.
 */
export function layStage(stage) {
    const items = [];
    const flip = stage.seed % 2 === 1;
    const side = (x) => (flip ? 100 - x : x);
    const put = (t, x, feet, h, most, z, more = {}) => {
        const air = THINGS[t].where === 'sky' || t === 'bunting';
        const size = fit(t, h, most);
        items.push({ kind: 'thing', t, air, moves: THINGS[t].moves, left: r1(x - size.w / 2), top: r1(air ? feet - size.h / 2 : feet - size.h), width: r1(size.w), height: r1(size.h), z, ...more });
    };
    const heroes = stage.cast.length;
    const road = stage.road !== null;
    // A drawing in the air (tonight's moon) is the great thing itself; the others stand beside it.
    const [great, ...rest] = stage.art ? ['', ...stage.things] : stage.things;
    if (road) {
        put('tent', 9, 92, 40, 16, 1);
        put('castle', 87, 88, 74, 30, 1);
    } else if (great) {
        const airy = THINGS[great].where === 'sky';
        if (heroes) {
            if (heroes <= 3) put(great, side(heroes === 1 ? 81 : 50), heroes === 1 ? (airy ? 40 : 93) : (airy ? 16 : 74), heroes === 1 ? 54 : 40, heroes === 1 ? 26 : 22, 0, { back: heroes > 1 });
        } else if (great === 'bunting') put(great, 50, 13, 46, 74, 4);
        else put(great, 50, airy ? 46 : 95, airy ? 66 : THINGS[great].size > 0.9 ? 90 : 78, 58, 3);
        const spots = heroes ? [[side(18), 92, 42, 22, 26]] : [[side(17), 91, 46, 25, 25], [side(83), 93, 42, 24, 22], [side(31), 88, 30, 16, 14]];
        rest.slice(0, spots.length).forEach((t, i) => {
            const [x, feet, h, most, sky] = spots[stage.art ? (i + 1) % spots.length : i];
            if (heroes > 3) return;
            if (t === 'bunting') { put(t, 50, 12, 42, 70, 0); return; }
            const up = THINGS[t].where === 'sky';
            put(t, x, up ? sky + i * 6 : feet, up ? h * 0.82 : Math.max(h, Math.min(h * 1.5, THINGS[t].size * 52)), most, 1 + i);
        });
    }
    ROWS[heroes]?.forEach(([x, feet, h], i) => {
        const paper = h / HERO_FILL;
        const w = paper / STAGE_SHAPE;
        // The first hero named stands in the front and in the middle.
        const who = stage.cast[heroes - 1 - i];
        items.push({ kind: 'hero', id: who.id, rank: who.rank || 0, prop: who.prop || '', lead: i === heroes - 1, figure: h, x, feet, left: r1(x - w / 2), top: r1(feet - paper * HERO_FEET), width: r1(w), height: r1(paper), z: 10 + i, moves: 'breathe', air: false });
    });
    return items.sort((a, b) => a.z - b.z).map((item, order) => ({ ...item, order }));
}

/** The road across the stage: where the class is, 0-100, as [x, y] in %. */
export function roadPoint(pct) {
    const t = Math.max(0, Math.min(1, pct / 100));
    const [a, b, c, d] = [[17, 90], [36, 62], [54, 104], [79, 82]];
    const at = (k) => ((1 - t) ** 3) * a[k] + 3 * ((1 - t) ** 2) * t * b[k] + 3 * (1 - t) * t * t * c[k] + (t ** 3) * d[k];
    return [r1(at(0)), r1(at(1))];
}

const BEARING = { sway: 'sway', breathe: 'breathe', float: 'float', swim: 'float', flit: 'flit' };

/**
 * The stage as markup. `src(name)` gives a picture's address ('cat', 'at-forest-c'); `seat(id, item)` what
 * stands in a hero's place until, and unless, their Living Hero steps in (ui/wallpaperScenes.js).
 */
export function stageHtml(stage, { src, seat = () => '' }) {
    const place = src(`at-${stage.place}${stage.view}`) || src(`at-${stage.place}`);
    const items = layStage(stage).map((item) => {
        const box = `left:${item.left}%;top:${item.top}%;width:${item.width}%;height:${item.height}%;--o:${item.order}`;
        if (item.kind === 'hero') return `<div class="sc-on sc-on--hero sc-on--breathe${item.lead ? ' sc-on--lead' : ''}" data-cast="${item.id.replace(/["<>&]/g, '')}" style="${box}"><i class="sc-on__in">${seat(item.id, item)}</i></div>`;
        return `<div class="sc-on sc-on--${BEARING[item.moves] || 'sway'}${item.air ? ' sc-on--air' : ''}${item.back ? ' sc-on--back' : ''}" data-thing="${item.t}" style="${box}"><i class="sc-on__in"><img src="${src(item.t)}" alt="" draggable="false"></i></div>`;
    }).join('');
    const [hx, hy] = stage.road === null ? [0, 0] : roadPoint(stage.road);
    const road = stage.road === null ? '' : `<svg class="sc-road" viewBox="0 0 100 100" preserveAspectRatio="none" focusable="false"><path class="sc-road__edge" d="M17 90C36 62 54 104 79 82"/><path class="sc-road__way" d="M17 90C36 62 54 104 79 82"/><path class="sc-road__done" d="M17 90C36 62 54 104 79 82" pathLength="100" style="--p:${stage.road}"/></svg><div class="sc-road__us" style="left:${hx}%;top:${hy}%">${stage.logo || ''}</div>`;
    return `<div class="sc-stage" aria-hidden="true"><div class="sc-place"><img src="${place}" alt="" draggable="false"></div><div class="sc-set">${road}${stage.art ? `<div class="sc-art">${stage.art}</div>` : ''}${items}</div></div>`;
}
