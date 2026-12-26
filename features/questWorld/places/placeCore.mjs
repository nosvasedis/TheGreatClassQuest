/**
 * What each milestone of the Team Quest has to tell besides who is there. The Portal's runes, its Guardian and the
 * year's record are told where they belong: the ranks where every road begins, one rune in each realm, the gate at the
 * Portal, the Keepers up in the sky. Pure. Tests: tests/quest-places.test.mjs.
 *
 * A party is one of travelMilestones.mjs with, besides, { level, portal, reach, completedAt, owned }.
 */
import { PORTAL_RUNES, QUEST_RANKS, guardianTestFor, newAtLevel, portalSpoilsGold, rankForLevel } from '../../questRanksCore.mjs';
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

/** The gate: what it asks of your class, its Guardian, who has stepped through and what waits behind it. */
export function gateStory(parties, monthKey) {
    const mine = parties.find((p) => p.mine) || null; const portal = mine?.portal || null; const open = Boolean(portal?.open);
    const stones = portal ? [{ id: 'stars', name: 'Stars', lit: open || portal.starsMet, place: '' }, ...portal.runes.map((r) => ({ id: r.id, name: r.id === 'guardian' ? 'Guardian' : r.short, lit: litFor(mine, r), place: r.id === 'guardian' ? '' : PLACE_OF_RUNE[r.id] }))] : [];
    const through = orderThroughPortal(parties.map((p) => ({ ...p, progress: p.reach })), monthKey);
    const next = mine && !open ? mine.level + 1 : null;
    return {
        mine, open, stones, through, guardian: portal?.guardian ? { ...portal.guardian, passed: portal.guardian.passed || open } : null, canFace: Boolean(portal?.guardian?.canTry && mine.owned),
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
