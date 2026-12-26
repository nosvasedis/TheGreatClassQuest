/**
 * The milestones of the whole journey, on the land and in the Crystal Sky, and what each has to tell: one short card
 * when it is pointed at, a page when it is pressed. Both views use the same words and the same sums. Pure.
 *
 * A party is { id, name, logo, mine, at, stars, goal }: `at` is its share of the goal, 101 and more once it is
 * through the Portal (a party whose Portal is still sealed stays at 100).
 */
import { formatQuestStars, starsToReachPercent } from '../../teamQuestRace.mjs';
import { PORTAL, REALM_PLACES } from '../worldGeometry.mjs';
import { BEYOND_FROM, BEYOND_MARKS, beyondPoint } from '../starwardWay.mjs';
import { SMALLEST_STEP } from '../raceMemory.mjs';

const TALES = {
    bronze: 'Warm chimneys beside the river. On the first day of the month every class sets off from this village.',
    silver: 'The road climbs through the forest to the castle gate in the snow.',
    gold: 'The market of the great castle. More than half of the road is behind you here.',
    crystal: 'A floating stair of light. The Portal is just above.',
    portal: 'When the goal is full and every rune is lit, the Portal opens. Behind it the Crystal Sky begins.',
    moonstep: 'A crescent moon that sails like a boat: the first landing in the Crystal Sky.',
    comet: 'A fallen star sleeps here in a bowl of crystals.',
    crown: 'Halfway through the sky. The Star Crown floats above its ring of columns.',
    aurora: 'The Way passes under a bow of northern lights.',
    palace: 'The end of the Starward Way, and the highest place a class can reach.'
};
/** Where each stands: the middle of what is pointed at, how wide and tall it is, and how near the camera comes. */
const LAND = REALM_PLACES.map((p) => ({ id: p.id, zone: p.zone, at: p.progress, label: p.label, x: p.x, y: p.y, rx: p.rx, ry: p.ry, near: p.id === 'silver' ? 3.2 : p.id === 'crystal' ? 2.5 : 2.3, look: p.id === 'crystal' ? -34 : 0 }));
const SKY_SHAPES = { moonstep: [0, -28, 104, 98, 2.7], comet: [0, 32, 112, 98, 2.7], crown: [-104, 44, 118, 116, 2.7], aurora: [0, -56, 205, 92, 2.3], palace: [0, -54, 180, 150, 2.3] };
export const MILESTONES = Object.freeze([
    ...LAND.map((m) => Object.freeze({ ...m, place: 'land', tale: TALES[m.id] })),
    Object.freeze({ id: 'portal', at: 100, label: 'The Crystal Portal', x: PORTAL.x, y: PORTAL.y, rx: 52, ry: 52, near: 3.6, place: 'land', tale: TALES.portal }),
    ...BEYOND_MARKS.map((mark) => {
        const p = beyondPoint(mark.at); const [dx, dy, rx, ry, near] = SKY_SHAPES[mark.id];
        return Object.freeze({ id: mark.id, at: mark.at, label: mark.label, x: p.x + dx, y: p.y + dy, rx, ry, near, place: 'sky', tale: TALES[mark.id] });
    })
]);

const starsTo = (party, at) => Math.max(1, starsToReachPercent(party.stars, party.goal, at));

/** Who is at a milestone, who has passed it, and who is on the way to it with the stars still to go (nearest first). */
export function milestoneInfo(id, parties) {
    const index = MILESTONES.findIndex((m) => m.id === id);
    if (index < 0) return null;
    const mark = MILESTONES[index]; const next = MILESTONES[index + 1];
    const reached = (party, m) => party.at >= m.at;
    // Whoever has stepped through the Portal (`up`) no longer stands at it.
    const gone = (p) => Boolean(next && reached(p, next)) || (id === 'portal' && Boolean(p.up));
    const here = parties.filter((p) => reached(p, mark) && !gone(p));
    const passed = parties.filter((p) => reached(p, mark) && gone(p));
    const coming = parties.filter((p) => !reached(p, mark)).map((p) => ({ ...p, starsLeft: starsTo(p, mark.at) })).sort((a, b) => b.at - a.at || a.name.localeCompare(b.name));
    return { ...mark, here, passed, coming, reached: here.length + passed.length > 0, before: MILESTONES[index - 1]?.id || null, after: next?.id || null };
}

const names = (list) => (list.length < 3 ? list.map((p) => p.name).join(' and ') : `${list.slice(0, -1).map((p) => p.name).join(', ')} and ${list.at(-1).name}`);
export const starsLine = (n) => `${formatQuestStars(n)} ${n === 1 ? 'star' : 'stars'} to go`;

/** The one line of the small card: who is here, else how far your class is, else the nearest one. */
/**
 * What has happened since the last look, for a class that was already up in the Crystal Sky: its scroll opens up there,
 * so only the climbs up there are told. The classes on the land simply stand where they are now.
 * The day it steps through the Portal itself, the whole story is told. `from` = where the Way is first stood on.
 */
export function skyNews(news, from) {
    const own = news.entries.find((e) => e.mine);
    if (news.kind !== 'since' || !own?.up || own.from <= 100) return news;
    const entries = news.entries.map((e) => {
        const start = !e.up ? e.to : e.from <= 100 ? 100 : Math.min(e.to, Math.max(from, e.from)); const moved = Boolean(e.up && (e.to - start >= SMALLEST_STEP || e.capRankChanged));
        return { ...e, from: moved ? start : e.to, moved };
    });
    return { ...news, kind: entries.some((e) => e.moved) ? 'since' : 'none', entries };
}
export function milestoneLine(info, quiet = false) {
    if (info.here.length) return `${names(info.here)} ${info.here.length === 1 ? 'is' : 'are'} ${info.id === 'portal' ? 'at the Portal' : 'here'}`;
    if (info.id === 'portal' && info.passed.length) return `${names(info.passed)} ${info.passed.length === 1 ? 'is' : 'are'} up in the Crystal Sky`;
    if (!info.coming.length) return 'Every class has passed';
    const who = info.coming.find((p) => p.mine) || info.coming[0];
    if (quiet) return `${who.name} ${info.coming.length > 1 ? 'and others are' : 'is'} on the way`;
    // The sky is reached only through the Portal: until then the way there is the first thing to say.
    if (info.place === 'sky' && who.at < BEYOND_FROM) return `Beyond the Portal · ${who.name}: ${starsLine(who.starsLeft)}`;
    return `${who.name}: ${starsLine(who.starsLeft)}`;
}

/** Where on the journey it stands. The youngest league counts nothing. */
export const milestoneWhere = (mark, quiet = false) => (mark.at === 0 ? 'Where every month begins' : mark.id === 'portal' ? 'The month’s goal' : quiet ? (mark.place === 'sky' ? 'On the Starward Way' : 'On the road to the Portal') : `${mark.at}% of the month’s goal`);

/** What the race's signs say of each milestone. The youngest league counts nothing: no shares of the road, only what is there. */
export const raceWords = (quiet = false) => ({
    bronze: { name: 'Bronze Meadows', sign: 'The start', line: 'Every class sets off from here' },
    silver: { name: 'Silver Peaks', sign: 'Milestone 1', line: quiet ? 'Over the mountain gate' : '30% of the road: over the mountain gate' },
    gold: { name: 'Golden Citadel', sign: 'Milestone 2', line: quiet ? 'Past the castle' : '60% of the road: past the castle' },
    crystal: { name: 'Crystal Realm', sign: 'Milestone 3', line: quiet ? 'Round the wood to the floating stair' : '85% of the road: round the wood to the floating stair' },
    portal: { name: 'The Crystal Portal', sign: 'The goal', line: quiet ? 'The way to the Crystal Sky!' : '100% of the road: the way to the Crystal Sky!' }
});
/** Nobody wins or loses there either: the race ends with the class in view, or with everybody. */
export function gentleStory(told, entries) {
    const mine = entries.find((e) => e.mine);
    return { ...told, hero: mine?.key || told.hero, style: 'onward', top: 'What a journey!', ending: mine ? `Well done, ${mine.name}!` : 'Well done, everyone!', sub: '', own: null };
}

/** Where the postcard hangs: over its place, else under it, else beside it; never under the header or the dock. */
export function cardPlace(spot, rx, ry, [w, h], room, head = 0, foot = 0) {
    const top = head + 12; const low = room.height - foot - h - 12; const x = Math.max(12, Math.min(room.width - w - 12, spot.x - w / 2));
    const over = spot.y - ry - h - 10; if (over >= top) return { x, y: over };
    const under = spot.y + ry + 44; if (under <= low) return { x, y: under };
    const right = spot.x + rx + 14; return { x: right + w + 12 <= room.width ? right : Math.max(12, spot.x - rx - w - 14), y: Math.max(top, Math.min(low, spot.y - h / 2)) };
}
