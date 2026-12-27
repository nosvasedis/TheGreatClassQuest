/**
 * What each milestone of the Team Quest has to tell besides who is there. The Portal's runes, its Guardian and the
 * year's record are told where they belong: the ranks where every road begins, one rune in each realm, the gate at the
 * Portal, the Keepers up in the sky. Pure. Tests: tests/quest-places.test.mjs.
 *
 * A party is one of travelMilestones.mjs with, besides, { level, portal, reach, completedAt, owned }.
 */
import { PORTAL_RUNES, QUEST_RANKS, guardianTestFor, newAtLevel, portalSpoilsGold, rankForLevel } from '../../questRanksCore.mjs';
import { formatQuestStars } from '../../teamQuestRace.mjs';
import { milestoneInfo } from '../travel/travelMilestones.mjs';
import { buildKeepers, orderThroughPortal } from '../../crystalPortalCore.mjs';

/** Which rune is kept at which milestone. */
export const RUNE_AT = Object.freeze({ silver: 'virtues', gold: 'lanterns', crystal: 'ownLight' });
export const PLACE_OF_RUNE = Object.freeze({ virtues: 'silver', lanterns: 'gold', ownLight: 'crystal', guardian: 'portal' });

/** A class as the map's items carry it (features/worldMap.js#buildMapItems) with what the places need. */
export function placeParty(p) {
    const { item } = p; const c = item?.c || p;
    return { ...p, level: item?.displayLevel ?? p.level ?? 1, portal: item ? item.portal || null : p.portal || null, reach: item ? Number(item.reach) || 0 : Number(p.reach) || 0, completedAt: c.questCompletedAt ?? p.completedAt ?? null, owned: item ? Boolean(item.model?.canFaceGuardian) : Boolean(p.owned), came: item?.model?.arrived || p.came || {} };
}
const runeOf = (party, id) => party.portal?.runes?.find((r) => r.id === id) || null;
/** The Portal is behind whoever stepped through: nothing asleep there any more. */
const litFor = (party, rune) => Boolean(rune && (rune.met || party.portal?.open));

/** Who is where. Whoever fills the goal while the Portal is shut stands at the gate, not one star before it. */
export function placeInfo(id, parties) {
    const info = milestoneInfo(id, parties); if (!info) return null; const waits = (p) => Boolean(p.sealed);
    if (id === 'portal') return { ...info, here: parties.filter(waits), coming: info.coming.filter((p) => !waits(p)) };
    if (id === 'crystal') return { ...info, here: info.here.filter((p) => !waits(p)), passed: [...info.passed, ...info.here.filter(waits)] };
    return info;
}

/** One rune in its realm: how far your class is with it, and which of the others have woken it. */
export function runeStory(place, parties) {
    const id = RUNE_AT[place]; if (!id) return null;
    const rule = PORTAL_RUNES.find((r) => r.id === id); const mine = parties.find((p) => p.mine) || null; const rune = mine && runeOf(mine, id);
    const others = parties.filter((p) => p !== mine && runeOf(p, id)).map((p) => ({ id: p.id, name: p.name, logo: p.logo, cloth: p.cloth, lit: litFor(p, runeOf(p, id)) }));
    return { id, name: rule.name, rule: rule.rule, from: rule.from, mine, rune, asked: Boolean(rune), lit: Boolean(rune) && litFor(mine, rune), heroes: mine?.portal?.heroes || 0, others };
}

/** The ranks of the road: what each asks, what it pays, and which classes wear it. */
export function rankRoad(parties) {
    const mine = parties.find((p) => p.mine); const at = mine ? Math.min(7, mine.level) : 0;
    return QUEST_RANKS.map(({ level, name }) => {
        const fresh = newAtLevel(level); const test = guardianTestFor(level);
        const asks = level === 1 ? 'Fill the goal' : level >= 7 ? 'Every rune, every month' : fresh?.kind === 'guardian' ? `The Guardian asks ${test.questions} riddles` : `New: ${fresh.rune.id === 'guardian' ? 'the Guardian’s riddles' : fresh.rune.short}`;
        return { level, name, asks, rune: fresh?.rune.id || null, gold: portalSpoilsGold(level), current: level === at, past: level < at, classes: parties.filter((p) => Math.min(7, p.level) === level).sort((a, b) => Number(b.mine) - Number(a.mine)).map(({ id, name: who, logo, mine: own }) => ({ id, name: who, logo, mine: own })) };
    });
}

const some = (n) => formatQuestStars(Math.round(n * 10) / 10);
const counted = (n, word = 'star') => `${some(n)} ${Number(n) === 1 ? word : `${word}s`}`;
/** What wakes each rune, said as something a class can do. Without a rune of its own (`rune` null) only the rule is told. */
const DEEDS = {
    virtues: { deed: 'Win stars in all four virtues', mine: (r) => `Win ${counted(r.parts[0].need)} in each virtue`, gentle: 'Shine in Teamwork, Creativity, Respect and Focus', rule: 'Teamwork, Creativity, Respect and Focus.', now: (r) => { const left = r.parts.filter((v) => !v.met); return `Still needed: ${left.map((v) => `${v.label} ${some(v.need - v.have)}`).join(', ')}`; }, share: (r) => r.parts.reduce((sum, v) => sum + Math.min(1, v.have / v.need), 0) / 4 },
    lanterns: { deed: 'Almost every hero wins stars', mine: (r) => `${counted(r.need, 'hero').replace('heros', 'heroes')} with ${counted(r.each)} each`, gentle: 'Every hero wins stars of their own', rule: 'With stars of their own. One hero in five may rest.', now: (r) => `${counted(r.have, 'hero').replace('heros', 'heroes')} so far`, share: (r) => r.have / Math.max(1, r.need) },
    ownLight: { deed: 'Win the stars yourselves', mine: (r) => `Win ${counted(r.need)} yourselves`, gentle: 'The heroes win the stars themselves', rule: 'The heroes’ own stars fill 90% of the goal. Bonus stars do not count here.', now: (r) => `${some(r.have)} so far. Bonus stars do not count here.`, share: (r) => r.have / Math.max(1, r.need) },
    guardian: { deed: 'Answer the Portal Guardian', gentle: 'Answer the Portal Guardian', rule: 'It asks its riddles at the gate, when everything else is ready.', now: () => '', share: () => 0 }
};
/**
 * Everything that opens the Portal, as a list of things to do: the full road first, then the runes this class is
 * asked for, the Guardian last. With no class in view: the rule, and from which level each is asked.
 */
export function gateSteps(mine) {
    const portal = mine?.portal || null; const step = (id, rune, more) => ({ id, deed: (rune && DEEDS[id].mine?.(rune)) || DEEDS[id].deed, gentle: DEEDS[id].gentle, rule: DEEDS[id].rule, place: id === 'guardian' ? '' : PLACE_OF_RUNE[id], now: rune ? DEEDS[id].now(rune) : '', share: rune ? Math.min(1, DEEDS[id].share(rune)) : 0, ...more });
    const last = (list) => [...list.filter((r) => r.id !== 'guardian'), ...list.filter((r) => r.id === 'guardian')];
    const road = { id: 'stars', deed: 'Fill the road with stars', gentle: 'Fill the road with stars', rule: 'The class reaches its goal for the month.', place: '' };
    if (!portal) return [{ ...road, lit: false, from: 1, now: '', share: 0 }, ...last(PORTAL_RUNES).map((r) => step(r.id, null, { lit: false, from: r.from }))];
    return [{ ...road, deed: `Fill the road with ${counted(portal.goal)}`, lit: Boolean(portal.open || portal.starsMet), now: `${some(portal.totalStars)} so far`, share: Math.min(1, portal.totalStars / Math.max(1, portal.goal)) }, ...last(portal.runes).map((r) => step(r.id, r, { lit: litFor(mine, r) }))];
}

/** The gate: what it asks of your class, its Guardian, who has stepped through and what waits behind it. */
export function gateStory(parties, monthKey) {
    const mine = parties.find((p) => p.mine) || null; const portal = mine?.portal || null; const open = Boolean(portal?.open);
    const through = orderThroughPortal(parties.map((p) => ({ ...p, progress: p.reach })), monthKey);
    const next = mine && !open ? mine.level + 1 : null;
    return {
        mine, open, steps: gateSteps(mine), through, guardian: portal?.guardian ? { ...portal.guardian, passed: portal.guardian.passed || open } : null, canFace: Boolean(portal?.guardian?.canTry && mine.owned),
        gold: portal && !open ? portal.spoils : null, next: next ? { ...rankForLevel(next), adds: newAtLevel(next) } : null
    };
}

export const keepersOf = (parties, history, monthKeys, monthKey) => buildKeepers(parties.map((p) => ({ ...p, progress: p.reach })), history, monthKeys, monthKey);

/** Where a class at the full goal stands while its Portal is shut. */
export function gateLine(party, quiet = false) {
    if (!party.sealed) return ''; if (quiet) return 'waiting at the gate';
    const left = (party.portal?.runes || []).filter((r) => !r.met && r.id !== 'guardian').length;
    return left ? `${left} ${left === 1 ? 'rune' : 'runes'} still asleep` : 'The Guardian waits';
}
/** Where the classes that are here stand on the open ground: yours in front, the others beside and behind it. */
export const FOLK_SPOTS = Object.freeze([[-0.6, 2.4], [-10.4, -0.4], [9, -0.4], [-6.2, -5], [5.4, -5]]);
export const standing = (here) => [...here].sort((a, b) => Number(Boolean(b.mine)) - Number(Boolean(a.mine))).slice(0, FOLK_SPOTS.length).map((party, i) => ({ party, x: FOLK_SPOTS[i][0], z: FOLK_SPOTS[i][1], kids: here.length > 3 ? 2 : here.length > 1 ? 3 : 5 }));
