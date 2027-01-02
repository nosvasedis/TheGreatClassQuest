import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { rankStudentResults } from '../features/ceremonyDomain.js';
import { assignHeroRanks, buildHeroTieStats, compareHeroes, currentMonthStarsFromScore, pickProdigyWinners, rankHeroes } from '../features/heroRanking.js';
import { CHALLENGE_ICON_NAMES, challengeIcon, challengeIconSrc } from '../ui/challengeIcons.mjs';
import { heroRankBadgeHtml, RANK_BADGE_CLASSES, rankTier, rankWords } from '../ui/heroRankBadge.mjs';
import * as board from '../ui/tabs/heroStandings.js';
import { classHalls, earlierStandings, keepShownOrder, orderClasses, renderStandingsSectionHtml, withReadyPortraits } from '../ui/tabs/heroStandings.js';
import { readFileSync } from './helpers/source.mjs';

describe('Hero board order', () => {
const classes = [
    { id: 'z', name: 'Zebras' }, { id: 'b1', name: 'Bears' }, { id: 'a', name: 'Ants' }, { id: 'b2', name: 'Cubs' }
];
const mineIds = new Set(['b1', 'b2']);
const ids = (list) => list.map((c) => c.id).join();

test('the class picked in the header stands on top, whichever of two own classes it is', () => {
    assert.equal(ids(orderClasses(classes, { pickedId: 'b1', mineIds })), 'b1,b2,a,z');
    assert.equal(ids(orderClasses(classes, { pickedId: 'b2', mineIds })), 'b2,b1,a,z');
});

test('the class in its lesson comes second, or first when none is picked', () => {
    assert.equal(ids(orderClasses(classes, { pickedId: 'b1', liveId: 'b2', mineIds })), 'b1,b2,a,z');
    assert.equal(ids(orderClasses(classes, { liveId: 'b2', mineIds })), 'b2,b1,a,z');
    assert.equal(ids(orderClasses(classes, { pickedId: 'elsewhere', mineIds })), 'b1,b2,a,z');
});

test('live news keeps the order on screen; a new class joins at the end', () => {
    assert.equal(ids(keepShownOrder(orderClasses(classes, { mineIds }), ['z', 'a', 'b1'])), 'z,a,b1,b2');
});

test('the halls follow the header class and its league', () => {
    const pickedClass = { id: 'b1', name: 'Bears', questLevel: 'B' };
    assert.equal(classHalls({ pickedClass, league: 'B' }).open, true);
    assert.equal(classHalls({ pickedClass: null, league: 'B' }).open, false);
    const away = classHalls({ pickedClass, league: 'A' });
    assert.equal(away.open, false);
    assert.match(away.why, /A League.*Bears/);
});

test('faces do not load late, and nothing enters on scroll', () => {
    assert.equal(withReadyPortraits('<img src="x" loading="lazy" decoding="async">'), '<img src="x" decoding="sync">');
    const motion = readFileSync(new URL('../ui/tabs/heroStandingsMotion.js', import.meta.url), 'utf8');
    assert.doesNotMatch(motion, /IntersectionObserver/);
});
});

describe('Hero ranking', () => {
const hero = (id, stars, stats = {}) => ({
    id,
    name: id,
    stars,
    stats: { count3: 0, count2: 0, uniqueReasons: 0, academicAvg: 0, ...stats }
});

test('more stars always ranks higher', () => {
    const ranked = rankHeroes([hero('a', 5, { count3: 9 }), hero('b', 6)]);
    assert.deepEqual(ranked.map((h) => [h.id, h.rank]), [['b', 1], ['a', 2]]);
});

test('tie-breakers apply in order: 3-star, 2-star, reasons, academic', () => {
    const ranked = rankHeroes([
        hero('acad', 10, { count3: 1, count2: 1, uniqueReasons: 2, academicAvg: 90 }),
        hero('reasons', 10, { count3: 1, count2: 1, uniqueReasons: 3 }),
        hero('two', 10, { count3: 1, count2: 2 }),
        hero('three', 10, { count3: 2 }),
        hero('low', 10, { count3: 1, count2: 1, uniqueReasons: 2, academicAvg: 50 })
    ]);
    assert.deepEqual(ranked.map((h) => h.id), ['three', 'two', 'reasons', 'acad', 'low']);
    assert.deepEqual(ranked.map((h) => h.rank), [1, 2, 3, 4, 5]);
});

test('podium places are shared on a behaviour tie, whatever the academic average', () => {
    const ranked = rankHeroes([
        hero('a', 10, { count3: 2, academicAvg: 95 }),
        hero('b', 10, { count3: 2, academicAvg: 40 }),
        hero('c', 8)
    ]);
    assert.deepEqual(ranked.map((h) => h.rank), [1, 1, 3]);
    assert.deepEqual(pickProdigyWinners(ranked).map((h) => h.id), ['a', 'b']);
});

test('below the top three the academic average must match too', () => {
    const base = [hero('p1', 20), hero('p2', 15), hero('p3', 12)];
    const ranked = rankHeroes([
        ...base,
        hero('x', 5, { count3: 1, academicAvg: 80 }),
        hero('y', 5, { count3: 1, academicAvg: 70 }),
        hero('z', 5, { count3: 1, academicAvg: 70.05 })
    ]);
    assert.deepEqual(ranked.map((h) => [h.id, h.rank]), [
        ['p1', 1], ['p2', 2], ['p3', 3], ['x', 4], ['z', 5], ['y', 5]
    ]);
});

test('a tie that starts on the podium keeps sharing 3rd', () => {
    const ranked = rankHeroes([hero('a', 9), hero('b', 8), hero('c', 7, { academicAvg: 90 }), hero('d', 7, { academicAvg: 10 })]);
    assert.deepEqual(ranked.map((h) => h.rank), [1, 2, 3, 3]);
});

test('ranks agree with the Ceremony ranking', () => {
    const heroes = [
        hero('a', 10, { count3: 2, academicAvg: 95 }),
        hero('b', 10, { count3: 2, academicAvg: 40 }),
        hero('c', 8, { count2: 1 }),
        hero('d', 8),
        hero('e', 3, { academicAvg: 70 }),
        hero('f', 3, { academicAvg: 70 }),
        hero('g', 3, { academicAvg: 60 })
    ];
    const ours = Object.fromEntries(rankHeroes(heroes).map((h) => [h.id, h.rank]));
    const ceremony = Object.fromEntries(rankStudentResults(heroes.map((h) => ({ id: h.id, score: h.stars, stats: h.stats }))).map((r) => [r.id, r.rank]));
    assert.deepEqual(ours, ceremony);
});

test('nobody with zero stars is Prodigy', () => {
    assert.deepEqual(pickProdigyWinners(rankHeroes([hero('a', 0), hero('b', 0)])), []);
});

test('all-time board shares places on equal stars alone', () => {
    const ranked = rankHeroes([hero('b', 40, { count3: 5 }), hero('a', 40), hero('c', 12)], { starsOnly: true });
    assert.deepEqual(ranked.map((h) => [h.id, h.rank]), [['a', 1], ['b', 1], ['c', 3]]);
});

test('tie stats skip class-wide Special Quest awards and average every score', () => {
    const stats = buildHeroTieStats([
        { studentId: 's', stars: 3, reason: 'teamwork' },
        { studentId: 's', stars: 2, reason: 'focus' },
        { studentId: 's', stars: 1, appliedStarCredit: 3, reason: 'focus' },
        { studentId: 's', stars: 5, reason: 'special_quest' }
    ], [{ p: 100 }, { p: 0 }, { p: null }], (score) => score.p);
    assert.equal(stats.count3, 2);
    assert.equal(stats.count2, 1);
    assert.equal(stats.uniqueReasons, 2);
    assert.equal(stats.academicAvg, 100 / 3);
});

test('compareHeroes falls back to name so equal heroes never jump around', () => {
    assert.ok(compareHeroes(hero('Anna', 1), hero('Zoe', 1)) < 0);
    assert.deepEqual(assignHeroRanks([]), []);
});

test("last month's stars read as zero until the monthly reset", () => {
    assert.equal(currentMonthStarsFromScore({ monthlyStars: 42, lastMonthlyResetDate: '2026-09-01' }, '2026-10-01'), 0);
    assert.equal(currentMonthStarsFromScore({ monthlyStars: 7, lastMonthlyResetDate: '2026-10-01' }, '2026-10-01'), 7);
    assert.equal(currentMonthStarsFromScore({ monthlyStars: 7 }, '2026-10-01'), 7);
    assert.equal(currentMonthStarsFromScore(null, '2026-10-01'), 0);
});

/** What a reader sees: the markup without its tags. */
const wordsOf = (html) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

const podiumIds = (html) => [...html.split('hcs-ranks')[0].matchAll(/class="hcs-figure[^"]*" data-hcs-mover data-hcs-id="([^"]+)"/g)].map((m) => m[1]);

const entry = (id, rank, score) => ({ id, name: id.toUpperCase(), rank, score, gold: 0, slot: 0, fromSlot: 0 });

test('the podium shows shared places on one shared pedestal with both crowned', () => {
    const html = renderStandingsSectionHtml({ id: 's', title: 'Class', entries: [entry('a', 1, 10), entry('b', 1, 10), entry('c', 3, 6)] });
    assert.equal((html.match(/hcs-spot--gold hcs-spot--shared/g) || []).length, 1);
    assert.deepEqual(podiumIds(html), ['a', 'b', 'c']);
    assert.equal((html.match(/hcs-figure__crown/g) || []).length, 2);
    assert.match(html, /Tied for 1st/);
    assert.match(html, /Two heroes share the crown/);
    assert.doesNotMatch(html, /Leads by/);
});

test('everyone tied for 1st stands on the podium, however many', () => {
    const entries = ['a', 'b', 'c', 'd', 'e'].map((id) => entry(id, 1, 9)).concat([entry('f', 6, 4), entry('g', 7, 2)]);
    const html = renderStandingsSectionHtml({ id: 's', title: 'Class', entries }, { metric: 'monthly' });
    assert.deepEqual(podiumIds(html).sort(), ['a', 'b', 'c', 'd', 'e']);
    assert.match(html, /hcs-podium--tiers/);
    assert.match(html, /5 heroes share the crown/);
    assert.match(html, /Co-Prodigies/);
    assert.match(wordsOf(html), /5 to the podium/);
});

test('a sole leader brings every tied 2nd; ties in 3rd all join too', () => {
    const second = renderStandingsSectionHtml({ id: 's', title: 'C', entries: [entry('a', 1, 9), entry('b', 2, 7), entry('c', 2, 7), entry('d', 2, 7), entry('e', 5, 3)] });
    assert.deepEqual(podiumIds(second).sort(), ['a', 'b', 'c', 'd']);
    assert.match(second, /Tied for 2nd/);
    assert.doesNotMatch(second, /share the crown/);
    const third = renderStandingsSectionHtml({ id: 's', title: 'C', entries: [entry('a', 1, 9), entry('b', 2, 8), entry('c', 3, 6), entry('d', 3, 6), entry('e', 5, 3)] });
    assert.deepEqual(podiumIds(third).sort(), ['a', 'b', 'c', 'd']);
    assert.match(third, /hcs-podium--wide/);
    const plain = renderStandingsSectionHtml({ id: 's', title: 'C', entries: [entry('a', 1, 9), entry('b', 2, 8), entry('c', 3, 6), entry('d', 4, 3)] });
    assert.deepEqual(podiumIds(plain), ['b', 'a', 'c']);
    assert.match(plain, /hcs-podium--classic/);
});

test('heroes without stars never stand on the podium', () => {
    const html = renderStandingsSectionHtml({ id: 's', title: 'C', entries: [entry('a', 1, 3), entry('b', 2, 0), entry('c', 2, 0)] });
    assert.deepEqual(podiumIds(html), ['a']);
});

test('a leader level on stars wins the tie-break, and rows say why', () => {
    const html = renderStandingsSectionHtml({
        id: 's',
        title: 'Class',
        entries: [entry('a', 1, 10), entry('b', 2, 10), entry('c', 3, 6), entry('d', 3, 6), entry('e', 5, 6), entry('f', 6, 2)]
    });
    assert.match(html, /Wins the tie-break/);
    assert.match(html, /Tied for 3rd/);
    assert.match(html, /Behind on tie-break/);
    assert.match(wordsOf(html), /4 to catch E/);
});

test('hero rows explain their road to 1st and mark where the podium starts', () => {
    const html = renderStandingsSectionHtml({ id: 's', title: 'C', entries: [entry('a', 1, 10), entry('b', 2, 8), entry('c', 3, 6), entry('d', 4, 3), entry('e', 5, 0)] });
    assert.match(html, /30% of the way to 1st/);
    assert.match(html, /No stars yet/);
    assert.match(html, /hcs-road__flag" style="--at:0\.600"/);
    assert.match(html, /hcs-row hcs-row--next/);
});

test('trait chips and role badges share one look', async () => {
    const { renderHeroTraitsHtml, renderHeroRoleBadgesHtml } = await import('../ui/tabs/heroStandings.js');
    const traits = renderHeroTraitsHtml({ prodigy: true, weekStars: 3, streak: 1, skill: { key: 'focus', name: 'Focus' }, egg: { kind: 'soon', remaining: 2 } });
    assert.match(traits, /hcs-trait--crown/);
    assert.match(wordsOf(traits), /\+3 this week/);
    assert.doesNotMatch(traits, /perfect/);
    assert.match(traits, /hcs-trait--amber[^>]*>.*Focus/);
    assert.match(wordsOf(traits), /2 to hatch/);
    assert.equal(renderHeroTraitsHtml(), '');
    assert.match(renderHeroRoleBadgesHtml({ champion: true, color: '#f00' }), /--badge:#f00/);
});

test('the hero class emblem explains rank, level, perk and next rank', async () => {
    const { heroEmblemHtml } = await import('../ui/tabs/heroStandings.js');
    const html = heroEmblemHtml({ cls: 'Sage', aura: '#9333ea', title: 'Scholar', level: 2, maxLevel: 5, perk: '+10 Gold for Creativity', next: 'Mystic' });
    assert.match(html, /Sage · Rank 2 of 5/);
    assert.match(html, /\+10 Gold for Creativity/);
    assert.match(html, /Next rank: <b>Mystic<\/b>/);
    assert.match(html, /tabindex="0"/);
    assert.equal(heroEmblemHtml(null), '');
});

test('podium heroes carry their longest word so long names shrink instead of splitting', () => {
    const e = (id, rank, score, name) => ({ ...entry(id, rank, score), name });
    const html = renderStandingsSectionHtml({ id: 's', title: 'C', entries: [e('a', 1, 3, 'Abd Ulla'), e('b', 1, 3, 'Alexandros Kougioumtzoglou')] });
    assert.match(html, /data-hcs-id="b"[^>]*--lw:15/);
    assert.match(html, /data-hcs-id="a"[^>]*--lw:4/);
});

test('half stars show and rank exactly on the Hero\'s Challenge board', async () => {
    const { formatStandingsStars } = await import('../ui/tabs/heroStandings.js');
    assert.equal(formatStandingsStars(19.5), '19.5');
    assert.equal(formatStandingsStars(20), '20');
    assert.equal(formatStandingsStars(0.1 + 0.2), '0.3');

    const ranked = rankHeroes([hero('a', 19.5), hero('b', 20)]);
    assert.deepEqual(ranked.map((h) => [h.id, h.rank]), [['b', 1], ['a', 2]]);

    const entries = ranked.map((h, i) => ({
        id: h.id, name: h.id, rank: h.rank, score: h.stars, gold: 0, slot: i, fromSlot: i,
        fromScore: h.stars, gain: 0, climb: 0, avatarHtml: '', avatarLargeHtml: '', showClass: false
    }));
    const html = renderStandingsSectionHtml({ id: 'c1', title: 'Owls', entries }, { monthName: 'October' });
    assert.match(html, /data-to="19\.5">19\.5</);
    assert.match(html, /data-to="20">20</);
    assert.match(wordsOf(html), /Leads by 0\.5/);
});

test('the board opens as it was last seen: old places and stars, no marks, newcomers left out', () => {
    const entry = (id, slot, fromSlot, score, fromScore) => ({
        id, slot, fromSlot, rank: slot + 1, fromRank: fromSlot + 1, score, fromScore, gain: score - fromScore, climb: fromSlot - slot
    });
    const entries = [entry('c', 0, 2, 9, 3), entry('new', 1, -1, 8, 0), entry('a', 2, 0, 5, 5), entry('b', 3, 1, 4, 4)];
    const sealed = { seal: 'sealed', entries };
    const [open, shut] = earlierStandings([{ entries, factsFor: (list) => ({ heroes: list.length }) }, sealed]);
    assert.deepEqual(open.entries.map((e) => [e.id, e.rank, e.score, e.gain, e.climb]), [['a', 1, 5, 0, 0], ['b', 2, 4, 0, 0], ['c', 3, 3, 0, 0]]);
    assert.deepEqual(open.facts, { heroes: 3 });
    assert.equal(shut, sealed);
    assert.equal(entries[0].rank, 1, 'the new standings are left untouched');
});

test('the news scroll tells what moved with faces that lead to the hero', async () => {
    const { renderStandingsHeraldHtml } = await import('../ui/tabs/heroStandings.js');
    const moved = (id, rank, gain, climb) => ({ ...entry(id, rank, 10 - rank), gain, climb });
    const section = { id: 'c1', title: 'Owls', entries: [moved('a', 1, 4, 2), moved('b', 2, 0, -1), moved('c', 3, 2.5, 3), moved('d', 4, 0, 0)] };
    const html = renderStandingsHeraldHtml([section]);
    assert.match(wordsOf(html), /\+6\.5 for 2 heroes/);
    assert.match(wordsOf(html), /A took the crown/);
    assert.match(wordsOf(html), /C climbed 3 places/);
    assert.match(html, /data-hcs-go="a" data-hcs-in="c1"/);
    assert.doesNotMatch(html, /in Owls/, 'one class on the board needs no name');
    assert.match(wordsOf(renderStandingsHeraldHtml([section, { id: 'c2', title: 'Foxes', entries: [] }])), /took the crown in Owls/);
    assert.equal(renderStandingsHeraldHtml([{ ...section, seal: 'sealed' }]), '', 'a sealed class gives nothing away');
    assert.equal(renderStandingsHeraldHtml([{ id: 'c1', title: 'Owls', entries: [moved('a', 1, 0, 0)] }]), '');
});

test('the news scroll says when the last look was', async () => {
    const { lastLookWords } = await import('../ui/tabs/heroStandings.js');
    const now = new Date(2026, 11, 14, 12, 0).getTime();
    assert.equal(lastLookWords(new Date(2026, 11, 14, 10, 20).getTime(), now), 'at 10:20');
    assert.equal(lastLookWords(new Date(2026, 11, 13, 23, 0).getTime(), now), 'yesterday');
    assert.equal(lastLookWords(new Date(2026, 11, 11, 18, 0).getTime(), now), 'on Friday');
    assert.equal(lastLookWords(new Date(2026, 11, 3).getTime(), now), 'on 3 December');
    assert.equal(lastLookWords(0, now), '');
});

test('names on the tokens and the scroll are escaped', async () => {
    const { renderStandingsHeraldHtml } = await import('../ui/tabs/heroStandings.js');
    const bad = '<img/onerror=x>';
    const rows = [entry('a', 1, 9), entry('b', 2, 8), entry('c', 3, 7), entry('d', 4, 5), entry('e', 5, 2)].map((e) => ({ ...e, name: bad, gain: 1, climb: 1 }));
    assert.ok(!renderStandingsSectionHtml({ id: 's', title: 'C', entries: rows }).includes(bad));
    assert.ok(!renderStandingsHeraldHtml([{ id: 's', title: 'C', entries: rows }]).includes(bad));
});

test('a mark has one tooltip: the app-wide card shows data-tip, so no stylesheet may draw it a second time', async () => {
    const { readdirSync, readFileSync } = await import('node:fs'); const dir = new URL('../styles/', import.meta.url);
    for (const file of readdirSync(dir, { recursive: true }).filter((f) => f.endsWith('.css'))) assert.doesNotMatch(readFileSync(new URL(file.replaceAll('\\', '/'), dir), 'utf8'), /attr\(data-tip\)/, file);
});
});

describe('Hero rank badge', () => {
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('a five-rank path climbs one setting per rank, a three-rank path the same stairs in bigger steps', () => {
    assert.deepEqual([0, 1, 2, 3, 4, 5].map((l) => rankTier(l, 5)), [0, 1, 2, 3, 4, 5]);
    assert.deepEqual([0, 1, 2, 3].map((l) => rankTier(l, 3)), [0, 1, 3, 5]);
    assert.equal(rankTier(5, 5, true), 6);
    assert.equal(rankTier(9, 5), 5);
    assert.equal(rankTier(undefined, 5), 0);
});

test('every class has its badge strip and style, and the badge never writes the rank as a number', () => {
    const css = read('styles/hero_ranks.css');
    for (const cls of RANK_BADGE_CLASSES) {
        const slug = cls.toLowerCase();
        assert.ok(existsSync(new URL(`../assets/hero-ranks/${slug}.avif`, import.meta.url)), slug);
        assert.match(css, new RegExp(`\\.hrb--${slug} \\{`));
        assert.equal(heroRankBadgeHtml({ cls, level: 3, maxLevel: 5 }).replace(/<[^>]*>/g, ''), '');
    }
    assert.equal(heroRankBadgeHtml({ cls: 'Hero' }), '');
    assert.equal(heroRankBadgeHtml({ cls: 'constructor' }), '');
});

test('the rank is said in words for whoever cannot see the badge', () => {
    assert.equal(rankWords({ cls: 'Guardian', title: 'Protector', level: 3, maxLevel: 5 }), 'Protector, Guardian rank 3 of 5');
    assert.equal(rankWords({ cls: 'Sage', title: 'Sage', level: 0, maxLevel: 5 }), 'Sage, no rank yet');
    assert.match(board.heroEmblemHtml({ cls: 'Guardian', title: 'Protector', level: 3, maxLevel: 5 }), /aria-label="Protector, Guardian rank 3 of 5"/);
});

test('every icon of the tab is drawn, and an unknown one falls back to the star', () => {
    for (const name of CHALLENGE_ICON_NAMES) assert.match(challengeIconSrc(name), /^data:image\/svg/, name);
    assert.match(challengeIcon('climb'), /class="hci hci--climb"/);
    assert.match(challengeIcon('fa-nothing'), /hci--star/);
});

test('no stock icon or emoji is left on the board', () => {
    const src = read('ui/tabs/heroStandings.js') + read('ui/tabs/heroStandingsMotion.js');
    assert.doesNotMatch(src, /\bfa[srb]? fa-|'fa-|fa-solid/);
    assert.doesNotMatch(src.replace(/\/\/.*|\/\*[\s\S]*?\*\//g, ''), /\p{Extended_Pictographic}/u);
    const used = [...src.matchAll(/challengeIcon\('(\w+)'/g)].map((m) => m[1]);
    assert.ok(used.length > 15);
    for (const name of used) assert.ok(challengeIconSrc(name), name);
});

test('a page with nobody on it still shows the bare stage', () => {
    const html = board.emptyStageHtml('No heroes <here>', 'Add students.');
    assert.match(html, /hcs-open-race__crown/);
    assert.match(html, /No heroes &lt;here&gt;/);
});
});
