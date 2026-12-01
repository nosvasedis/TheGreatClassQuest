// features/guildCrownCore.mjs — "The Guild of the Month": who won a Chapter of the Crown Race.
// Pure (no Firestore, no DOM) so it is tested in tests/guild-crown.test.mjs.
// The Ceremony of the Month and the Guild Hall both read a Chapter through buildGuildCrown():
// the sealed results when the Chapter is sealed on every guild, otherwise the same sum the
// seal makes (current members, Glory per member), so the scene never waits for the seal.

import { GUILD_IDS, GUILDS } from './guilds.js';
import {
    chapterKeyFromMonthKey,
    chapterName,
    chapterTally,
    guildChapterBook,
    isChapterOfSchoolYear,
    rankChapter,
    roundTo,
} from './guildScoringCore.js';

/** The four short instrumental anthem excerpts (the chorus, voices taken out). */
export const GUILD_ANTHEM_EXCERPTS = {
    dragon_flame: 'assets/ceremony/guild-anthems/dragon_flame.mp3',
    grizzly_might: 'assets/ceremony/guild-anthems/grizzly_might.mp3',
    owl_wisdom: 'assets/ceremony/guild-anthems/owl_wisdom.mp3',
    phoenix_rising: 'assets/ceremony/guild-anthems/phoenix_rising.mp3',
};

function membersByGuild(students = []) {
    const map = Object.fromEntries(GUILD_IDS.map((gid) => [gid, []]));
    for (const s of students) if (s && map[s.guildId]) map[s.guildId].push(s.id);
    return map;
}

/**
 * One Chapter's crowning, or null when there is nothing to crown (outside the school year,
 * before the Crown Race began, no guild docs, or no guild earned any Glory).
 *
 *   key, monthName, sealed
 *   rows      every guild, best place first: { guildId, name, place, perMember, glory,
 *             memberCount, placeCrowns, unity, crowns, crownsBefore, crownsAfter }
 *   winners   guild ids in first place (more than one when they tie)
 *   classHeroes { guildId: [{ id, name, avatar, glory }] }  the watching class's members of
 *             each winning guild, every one of them (most Chapter Glory first); none without a class
 */
export function buildGuildCrown({
    allGuildScores = {},
    students = [],
    monthKey,
    schoolYearKey,
    firstKey = null,
    classId = null,
} = {}) {
    const key = chapterKeyFromMonthKey(monthKey);
    if (!key || !isChapterOfSchoolYear(key, schoolYearKey)) return null;
    if (firstKey && key < firstKey) return null;
    const present = GUILD_IDS.filter((gid) => allGuildScores?.[gid]);
    if (!present.length) return null;

    const books = Object.fromEntries(GUILD_IDS.map((gid) => [gid, guildChapterBook(allGuildScores[gid] || {}, schoolYearKey)]));
    const sealed = present.every((gid) => books[gid].sealed[key]);
    const members = membersByGuild(students);

    let results;
    if (sealed) {
        results = Object.fromEntries(GUILD_IDS.map((gid) => {
            const rec = books[gid].sealed[key] || {};
            return [gid, {
                glory: Number(rec.glory) || 0,
                memberCount: Number(rec.memberCount) || 0,
                perMember: Number(rec.perMember) || 0,
                place: Number(rec.place) || null,
                placeCrowns: Number(rec.placeCrowns) || 0,
                unity: Boolean(rec.unity),
                crowns: Number(rec.crowns) || 0,
            }];
        }));
    } else {
        const tallies = Object.fromEntries(GUILD_IDS.map((gid) => [gid, chapterTally(books[gid].chapters[key] || {}, members[gid])]));
        results = rankChapter(tallies);
    }

    const crownsBeforeOf = (gid) => Object.entries(books[gid].sealed)
        .filter(([k]) => k < key && (!firstKey || k >= firstKey))
        .reduce((sum, [, rec]) => sum + (Number(rec?.crowns) || 0), 0);

    const rows = GUILD_IDS.map((gid) => {
        const r = results[gid] || {};
        const crownsBefore = crownsBeforeOf(gid);
        const crowns = Number(r.crowns) || 0;
        return {
            guildId: gid,
            name: GUILDS[gid]?.name || gid,
            place: r.place || null,
            perMember: roundTo(r.perMember, 1),
            glory: roundTo(r.glory, 1),
            memberCount: Number(r.memberCount) || 0,
            placeCrowns: Number(r.placeCrowns) || 0,
            unity: Boolean(r.unity),
            crowns,
            crownsBefore,
            crownsAfter: crownsBefore + crowns,
        };
    }).sort((a, b) => (a.place || 99) - (b.place || 99) || a.name.localeCompare(b.name));

    const winners = rows.filter((r) => r.place === 1).map((r) => r.guildId);
    if (!winners.length) return null;

    const chapterMembers = (gid) => books[gid].chapters[key]?.members || {};
    const classHeroes = {};
    for (const gid of winners) {
        const glory = chapterMembers(gid);
        classHeroes[gid] = students
            .filter((s) => s && classId && s.guildId === gid && s.classId === classId)
            .map((s) => ({ id: s.id, name: s.name || 'Hero', avatar: s.avatar || null, glory: roundTo(Number(glory[s.id]) || 0, 1) }))
            .sort((a, b) => b.glory - a.glory || a.name.localeCompare(b.name));
    }

    return { key, monthName: chapterName(key), sealed, rows, winners, classHeroes };
}

/**
 * True when a class has been sorted into guilds: at least half of its students wear a guild.
 * A class that never held the Sorting Quiz (or has one stray test student in a guild) skips the
 * Guild of the Month; a sorted class still shows it when a few newcomers are not sorted yet.
 */
export function classHasGuildMembers(students = [], classId) {
    const roster = students.filter((s) => s && s.classId === classId);
    if (!roster.length) return false;
    const sorted = roster.filter((s) => GUILD_IDS.includes(s.guildId)).length;
    return sorted > 0 && sorted * 2 >= roster.length;
}

/**
 * The Chapter the Guild Hall should crown now: the month before `now`, for the first two
 * weeks of a new month, unless this device already saw it (`seenKey`).
 */
export function hallCrownChapterKey(now = new Date(), seenKey = null, { days = 14 } = {}) {
    const d = new Date(now);
    if (d.getDate() > days) return null;
    const prev = new Date(d.getFullYear(), d.getMonth() - 1, 1);
    const key = `m${prev.getFullYear()}_${String(prev.getMonth() + 1).padStart(2, '0')}`;
    return seenKey === key ? null : key;
}

/** Herald words for the crowning. */
export function guildCrownLine(crown) {
    if (!crown?.winners?.length) return '';
    const names = crown.winners.map((gid) => GUILDS[gid]?.name || gid);
    if (names.length > 1) return `${names.join(' and ')} share the crown of ${crown.monthName}!`;
    return `${names[0]} wins the ${crown.monthName} Chapter!`;
}
