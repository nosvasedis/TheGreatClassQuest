import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { createFirePool, governFire, stepParticle } from '../features/campfire/fireParticlesCore.mjs';
import { BY_LEAGUE, BY_MOMENT } from '../features/campfire/questionBank.mjs';
import { CONSTELLATION_FIGURES, constellationKinds, constellationLayout, constellationLinks, constellationMarkup, constellationPeek, oathStarCategory, STAR_KINDS, STAR_MARK } from '../features/campfireConstellation.mjs';
import { campfireWords, readCampfireDay } from '../features/campfireDay.mjs';
import { clampSkyZoom, SKY_ZOOM_LOOK, SKY_ZOOM_MAX, SKY_ZOOM_MIN, SKY_ZOOM_REST, zoomSky } from '../features/campfireSkyCamera.mjs';
import { CATEGORY_META, OATH_CATEGORIES, oathTemplates } from '../features/emberOathCore.mjs';
import { buildCampfireScript, buildTomorrowSpark, campfireSessionId, campfireWordHint, kindlingSparkCount, mergeSessionProgress, oppositeOf, pickReflectionQuestion, questionKey, RECENT_QUESTION_MEMORY, rememberQuestion, sanitizeCampfireScript, shouldKindleCampfire, stripUndefined } from '../features/heroCampfireCore.mjs';
import { buildOathSuggestions } from '../features/oathSuggestCore.mjs';
import { getDevicePerformance } from '../utils/devicePerformance.mjs';
import { pickFairRotation } from '../utils/fairRotation.mjs';

describe('Campfire constellation', () => {
test('every Oath Board kind has a matching sky glyph and label', () => {
    assert.deepEqual(STAR_KINDS, OATH_CATEGORIES);
    const fills = new Set();
    const silhouettes = new Set();
    for (const kind of OATH_CATEGORIES) {
        const mark = STAR_MARK[kind];
        assert.ok(mark, kind);
        assert.ok(CATEGORY_META[kind]?.label, kind);
        assert.equal(oathTemplates('A').find(t => t.category === kind).category, kind);
        assert.ok(mark.points >= 4 && mark.points <= 8, kind);
        fills.add(mark.fill);
        silhouettes.add(mark.points + ':' + (mark.rotate || 0));
    }
    assert.equal(fills.size, 6);
    assert.equal(silhouettes.size, 6);
    assert.equal(oathTemplates('A')[4].category, 'habit');
});

test('the suggestion pool always includes every board category', () => {
    const cats = new Set(buildOathSuggestions({ league: 'A', words: ['family'], theme: 'families' }).map(s => s.category));
    for (const kind of OATH_CATEGORIES) assert.ok(cats.has(kind), kind);
});

test('every promise shines in its own kind; unknown kinds fall back safely', () => {
    assert.equal(oathStarCategory({ category: 'habit', private: true }), 'habit', 'old secret promises now shine as their kind');
    assert.equal(oathStarCategory({ category: 'speak' }), 'speak');
    assert.equal(oathStarCategory({ category: 'not-a-kind' }), 'virtue');
    assert.equal(oathStarCategory(null), 'virtue');
});

test('constellation lines never join two different kinds of promise', () => {
    const oaths = [
        { id: 's1', status: 'kept', category: 'speak', studentId: 'a', keptAt: { seconds: 1 } },
        { id: 'v1', status: 'kept', category: 'virtue', studentId: 'a', keptAt: { seconds: 2 } },
        { id: 's2', status: 'kept', category: 'speak', studentId: 'b', keptAt: { seconds: 3 } },
        { id: 'w1', status: 'kept', category: 'write', studentId: 'c', keptAt: { seconds: 4 } },
        { id: 'r1', status: 'kept', category: 'read/listen', studentId: 'd', keptAt: { seconds: 5 } }
    ];
    const links = constellationLinks(oaths);
    assert.equal(links.filter(l => l.kind === 'speak').length, 1);
    assert.equal(links.filter(l => l.kind === 'virtue').length, 0, 'a lone star joins nothing');
    assert.ok(!links.some(l => l.kind === 'read/listen'));
    for (const link of links) {
        const from = oaths.find(o => o.id === link.fromId);
        const to = oaths.find(o => o.id === link.toId);
        assert.equal(oathStarCategory(from), link.kind);
        assert.equal(oathStarCategory(to), link.kind);
    }
    assert.deepEqual([links.find(l => l.kind === 'speak').fromId, links.find(l => l.kind === 'speak').toId].sort(), ['s1', 's2']);
    assert.equal(oathStarCategory(oaths[4]), 'read/listen');
    const { points } = constellationLayout(oaths);
    assert.notEqual(points.get('s1').x, points.get('v1').x);
    assert.deepEqual(constellationKinds(oaths), ['speak', 'write', 'read/listen', 'virtue']);
});

test('two stars of every board kind form six same-kind lines, never a mixed pair', () => {
    const oaths = STAR_KINDS.flatMap((kind, k) => [
        { id: kind + '-a', status: 'kept', category: kind, studentId: 'a', keptAt: { seconds: k * 2 } },
        { id: kind + '-b', status: 'kept', category: kind, studentId: 'b', keptAt: { seconds: k * 2 + 1 } }
    ]);
    const links = constellationLinks(oaths);
    assert.equal(links.length, 6);
    for (const kind of STAR_KINDS) {
        const mine = links.filter(l => l.kind === kind);
        assert.equal(mine.length, 1, kind);
        assert.equal(mine[0].fromId, kind + '-a');
        assert.equal(mine[0].toId, kind + '-b');
    }
});

test('each kind has its own figure and way of joining, and a new star does not shuffle the others', () => {
    const joins = new Set(STAR_KINDS.map(k => CONSTELLATION_FIGURES[k].join));
    assert.ok(joins.size >= 3);
    const origins = STAR_KINDS.map(k => CONSTELLATION_FIGURES[k].origin.join(','));
    assert.equal(new Set(origins).size, 6);
    const two = (kind, id) => ({ id, status: 'kept', category: kind, studentId: 'a', keptAt: { seconds: 1 } });
    const speak = constellationLayout([two('speak', 's1'), two('speak', 's2')]).points;
    const words = constellationLayout([two('words', 'w1'), two('words', 'w2')]).points;
    const dSpeak = { dx: speak.get('s2').x - speak.get('s1').x, dy: speak.get('s2').y - speak.get('s1').y };
    const dWords = { dx: words.get('w2').x - words.get('w1').x, dy: words.get('w2').y - words.get('w1').y };
    assert.ok(dSpeak.dx !== dWords.dx || dSpeak.dy !== dWords.dy);
    const threeSpeak = [
        { id: 'a', status: 'kept', category: 'speak', keptAt: { seconds: 1 } },
        { id: 'b', status: 'kept', category: 'speak', keptAt: { seconds: 2 } },
        { id: 'c', status: 'kept', category: 'speak', keptAt: { seconds: 3 } }
    ];
    const first = constellationLayout(threeSpeak.slice(0, 2)).points;
    const next = constellationLayout(threeSpeak).points;
    assert.equal(first.get('a').x, next.get('a').x);
    assert.equal(first.get('b').x, next.get('b').x);
    const peek = constellationPeek({ category: 'habit', legendLine: 'Kept a promise: I tidy up.' }, { name: 'Maya' });
    assert.equal(peek.line, 'Kept a promise: I tidy up.');
    assert.equal(peek.kind, 'habit');
    assert.equal(peek.name, 'Maya');
});

test('kinds sit in different patches of sky and join with organic curves', () => {
    const curves = new Set(STAR_KINDS.map(k => CONSTELLATION_FIGURES[k].join + ':' + Math.sign(CONSTELLATION_FIGURES[k].curve || 0)));
    assert.ok(curves.size >= 4);
    const oaths = STAR_KINDS.flatMap((kind, k) => [0, 1, 2].map(i => ({
        id: kind + '-' + i, status: 'kept', category: kind, keptAt: { seconds: k * 10 + i }
    })));
    const { points, byKind } = constellationLayout(oaths);
    const centres = STAR_KINDS.map(kind => {
        const pts = byKind.get(kind).map(o => points.get(o.id));
        return {
            kind,
            x: pts.reduce((s, p) => s + p.x, 0) / pts.length,
            y: pts.reduce((s, p) => s + p.y, 0) / pts.length
        };
    });
    for (let i = 0; i < centres.length; i++) {
        for (let j = i + 1; j < centres.length; j++) {
            const dx = centres[i].x - centres[j].x, dy = centres[i].y - centres[j].y;
            assert.ok(dx * dx + dy * dy > 70 * 70, centres[i].kind + ' vs ' + centres[j].kind);
        }
    }
    const svg = constellationMarkup(oaths);
    assert.match(svg, / d="M[\d.,-]+Q/);
    assert.ok(STAR_KINDS.some(k => CONSTELLATION_FIGURES[k].curve > 0));
    assert.ok(STAR_KINDS.some(k => CONSTELLATION_FIGURES[k].curve < 0));
});
});

describe('Campfire day', () => {
test('the day is told from what the app saw, with no child named and no lesson claimed', () => {
    const day = readCampfireDay({
        awards: [{ reason: 'teamwork', stars: 1, studentId: 's1' }, { reason: 'teamwork', stars: 1 }, { reason: 'correction', stars: -1 }],
        learned: { items: [{ source: 'trial', label: 'Dictation: Animals' }, { source: 'homework', label: 'Student book p.40' }] },
        storyWord: 'lantern', quizPlayed: true, bounties: 1
    });
    const text = day.moments.map((m) => m.text).join('\n');
    assert.match(text, /dictation/); assert.match(text, /lantern/); assert.match(text, /Quiz of the Week/); assert.match(text, /bounty/);
    assert.doesNotMatch(text, /p\.40|homework|s1/i);
    assert.equal(day.kinds[0], 'trial', 'the strongest moment leads the question');
    assert.ok(day.kinds.includes('words'));
});

test('an evening with nothing recorded still works', () => {
    assert.deepEqual(readCampfireDay().moments, []);
    assert.deepEqual(readCampfireDay().kinds, ['words']);
});

test('the words say honestly where they come from', () => {
    const w = (list, date) => list.map((x) => ({ w: x, date }));
    assert.equal(campfireWords({ met: w(['a', 'b', 'c'], '2026-12-16'), league: 'A', date: '2026-12-16' }).from, 'today');
    assert.equal(campfireWords({ met: w(['a', 'b', 'c'], '2026-12-10'), league: 'A', date: '2026-12-16', since: '2026-12-02' }).from, 'met');
    const bank = campfireWords({ met: w(['a'], '2026-10-01'), league: 'A', date: '2026-12-16', since: '2026-12-02' });
    assert.equal(bank.from, 'league'); assert.ok(bank.topic && bank.words.length >= 6);
    assert.notEqual(bank.topic, campfireWords({ league: 'A', date: '2026-12-17' }).topic, 'another topic the next evening');
});
});

describe('Campfire performance rotation', () => {
test('single hero rotation preserves protagonist override and avoids last hero after cycle reset',()=>{
    const result=pickFairRotation({presentIds:['a','b','c'],cycleIds:['a','b','c','absent'],lastIds:['a'],random:()=>0});
    assert.deepEqual(result.selectedIds,['b']);assert.deepEqual(result.cycleIds,['b']);
    const forced=pickFairRotation({presentIds:['a','b'],cycleIds:['a'],priorityIds:['a'],random:()=>0});
    assert.deepEqual(forced.selectedIds,['a']);assert.deepEqual(forced.cycleIds,['a']);
    const circle=pickFairRotation({presentIds:['a','b','c','d','e'],count:4,random:()=>0});
    assert.equal(new Set(circle.selectedIds).size,4);
    assert.deepEqual(pickFairRotation({presentIds:[],count:4}).selectedIds,[]);
});
test('constrained laptops and reduced motion choose low cost; high needs evidence',()=>{
    for(const hint of [{cores:2},{memory:4},{reducedMotion:true},{userAgent:'Android'},{coarsePointer:true,narrowViewport:true}]) assert.equal(getDevicePerformance(hint).tier,'low');
    assert.equal(getDevicePerformance({cores:8,memory:8}).particles,140);
    assert.equal(getDevicePerformance({}).particles,90);
});
test('particle pool keeps object identity and finite geometry over many frames',()=>{
    const pool=createFirePool(50,()=>.4), identities=[...pool];
    for(let frame=0;frame<400;frame++) for(const p of pool){const s=stepParticle(p,1/30,1,()=>.4);assert.ok(Number.isFinite(s.x+s.y+s.size));assert.ok(s.alpha>=0&&s.alpha<=1);}
    pool.forEach((p,i)=>assert.equal(p,identities[i]));
});
test('governor sheds load after two slow seconds and recovers only after ten fast seconds',()=>{
    let s={limit:140}; for(let i=0;i<61;i++) s=governFire(s,34,1/30,140); assert.equal(s.limit,98);
    for(let i=0;i<100;i++)s=governFire(s,16,1/60,140);assert.equal(s.limit,98);
    for(let i=0;i<601;i++)s=governFire(s,16,1/60,140);assert.equal(s.limit,108);
    for(let i=0;i<1000;i++)s=governFire(s,50,.05,140);assert.equal(s.limit,30);
});
});

describe('Campfire sky camera', () => {
test('looking up stays between the nearest and the furthest view', () => {
    assert.equal(SKY_ZOOM_REST, 1);
    assert.ok(SKY_ZOOM_LOOK >= SKY_ZOOM_REST);
    assert.ok(SKY_ZOOM_LOOK <= SKY_ZOOM_MAX);
    assert.equal(clampSkyZoom(SKY_ZOOM_REST), 1);
    assert.equal(zoomSky(SKY_ZOOM_LOOK, 0), SKY_ZOOM_LOOK);
    assert.equal(zoomSky(SKY_ZOOM_MIN, -1), SKY_ZOOM_MIN);
    assert.equal(zoomSky(SKY_ZOOM_MAX, 1), SKY_ZOOM_MAX);
});
});

describe('Hero campfire', () => {
test('kindling only happens in a visible, enabled active lesson near its end', () => {
    const base = { remainingMinutes: 14, elapsedMinutes: 46, lessonMinutes: 60 };
    assert.equal(shouldKindleCampfire(base), true);
    for (const extra of [{ visible: false }, { enabled: false }, { existing: true }, { remainingMinutes: -1 }, { remainingMinutes: NaN }]) assert.equal(shouldKindleCampfire({ ...base, ...extra }), false);
    assert.equal(shouldKindleCampfire({ remainingMinutes: 25, elapsedMinutes: 35, lessonMinutes: 60, stars: 1 }), true);
    assert.equal(shouldKindleCampfire({ remainingMinutes: 25, elapsedMinutes: 35, lessonMinutes: 60, stars: 0 }), false);
});
test('each band has a complete offline script; early years have no public names', () => {
    for (const league of ['Pre-Junior', 'Junior A', 'A', 'C', 'D']) {
        const script = buildCampfireScript({ league, date: '2026-09-27', presentIds: ['a','b','c','d','e'], random: () => 0,
            words: ['cat','cat', ...Array.from({ length: 20 }, (_, i) => 'word' + String.fromCharCode(97 + i))] });
        assert.equal(script.words.length, { 'Pre-Junior': 4, 'Junior A': 5 }[league] || 6);
        assert.equal(new Set(script.words.map(w => w.toLowerCase())).size, script.words.length);
        assert.ok(script.question && script.closingLine && script.fireTale && script.tomorrowSpark);
        assert.equal(script.circle.length, league === 'Pre-Junior' ? 0 : 4);
        assert.equal(new Set(script.circle).size, script.circle.length);
    }
});
test('partial AI JSON never overwrites verified words or roster; bad fields fall back', () => {
    const base = buildCampfireScript({ league: 'A', words: ['practice'], presentIds: ['one'] });
    const got = sanitizeCampfireScript({ question: '<b>What helped today?</b>', followUp: 5, words: ['invented'], circle: ['other'], starters: [null, 'I noticed…'] }, base);
    assert.equal(got.question, 'What helped today?'); assert.equal(got.followUp, base.followUp);
    assert.deepEqual(got.words, ['practice']); assert.deepEqual(got.circle, ['one']);
    assert.deepEqual(got.starters, ['I noticed…']);
    assert.deepEqual(sanitizeCampfireScript(null, base), base);
});
test('relight and racing retries preserve completion and union receipts', () => {
    const current = { status: 'completed', checkedInIds: ['a'], keptOathIds: ['o'] };
    const result = mergeSessionProgress(current, { status: 'lit', checkedInIds: ['a','b'], keptOathIds: ['o'] });
    assert.equal(result.status, 'completed'); assert.deepEqual(result.checkedInIds, ['a','b']); assert.deepEqual(result.keptOathIds, ['o']);
    assert.equal(campfireSessionId('abc', '2026-09-27'), 'abc_2026-09-27');
    assert.throws(() => campfireSessionId('abc', '27-09-2026'));
});

test('Firestore payloads never contain undefined, and the kindling spark count is bounded', () => {
    const cleaned = stripUndefined({ a: 1, b: undefined, c: { d: undefined, e: [1, undefined, { f: undefined }] } });
    assert.deepEqual(cleaned, { a: 1, c: { e: [1, {}] } });
    assert.equal(kindlingSparkCount(0), 6); assert.equal(kindlingSparkCount(12), 12); assert.equal(kindlingSparkCount(500), 30);
});
test('campfire words are real vocabulary in priority order, and AI can only choose among them', async () => {
    const { curateCampfireWords, keepOnlyKnownWords } = await import('../features/heroCampfireCore.mjs');
    const words = curateCampfireWords([['bakery', 'Market', 'p.42', 'unit 4'], ['market', 'read the text carefully please', 'the', 'baker'], ['x']], 'mid');
    assert.deepEqual(words, ['bakery', 'Market', 'baker']);
    assert.deepEqual(keepOnlyKnownWords(['baker', 'dragon', 'BAKERY', 'market'], words), ['baker', 'bakery', 'Market']);
    assert.deepEqual(keepOnlyKnownWords(['dragon'], words), words);
});

test('Opposite? is only offered for words with a classroom antonym; AI never invents one', () => {
    assert.equal(oppositeOf('hot'), 'cold');
    assert.equal(oppositeOf('Cold'), 'hot');
    assert.equal(oppositeOf('discover'), '');
    assert.equal(oppositeOf('together'), '');
    assert.equal(oppositeOf('courage'), '');
    assert.deepEqual(campfireWordHint('discover', 'mid', 3), ['💬', 'Sentence']);
    assert.deepEqual(campfireWordHint('hot', 'mid', 0), ['🔁', 'Opposite?']);
    assert.deepEqual(campfireWordHint('hot', 'early', 0), ['🗣️', 'Say it']);
    assert.deepEqual(campfireWordHint('curious', 'junior', 1), ['🎭', 'Act it']);
});

test('word pictures and examples stay on the verified list and concrete nouns', async () => {
    const { isDepictableCampfireWord, buildWordEmbellishments, mergeWordEmbellishments, sanitizeCampfireScript, buildCampfireScript } = await import('../features/heroCampfireCore.mjs');
    assert.equal(isDepictableCampfireWord('lion'), true);
    assert.equal(isDepictableCampfireWord('family', 'n'), true);
    assert.equal(isDepictableCampfireWord('discover'), false);
    assert.equal(isDepictableCampfireWord('together'), false);
    assert.equal(isDepictableCampfireWord('oracy', 'n'), false);
    assert.equal(isDepictableCampfireWord('happy', 'adj'), false);
    const atlas = buildWordEmbellishments(['family', 'discover'], [{ w: 'family', pos: 'n', example: 'We are five people in my family.' }, { w: 'discover', pos: 'v', example: 'I discover a cave.' }]);
    assert.equal(atlas.find(e => e.word === 'family').example, 'We are five people in my family.');
    assert.equal(atlas.find(e => e.word === 'family').depict, true);
    assert.ok(!atlas.find(e => e.word === 'discover')?.depict);
    const merged = mergeWordEmbellishments(atlas, [{ word: 'dragon', example: 'A dragon flies.' }, { word: 'family', example: 'Invented.' }, { word: 'lion', example: 'A lion sleeps in the sun.' }], ['family', 'lion']);
    assert.ok(!merged.some(e => e.word === 'dragon'));
    assert.equal(merged.find(e => e.word === 'family').example, 'We are five people in my family.');
    assert.equal(merged.find(e => e.word === 'lion').example, 'A lion sleeps in the sun.');
    const base = buildCampfireScript({ league: 'A', words: [{ w: 'lion', pos: 'n', example: 'A lion lives in the wild.' }] });
    const polished = sanitizeCampfireScript({ question: 'Which word will you keep: lion?', words: ['lion', 'dragon'], embellishments: [{ word: 'lion', example: 'Look at the lion.' }] }, base);
    assert.deepEqual(polished.words, ['lion']);
    assert.equal(polished.embellishments.find(e => e.word === 'lion').example, 'A lion lives in the wild.');
});

test('the question comes from what the class really did, then from its league', () => {
    const trial = pickReflectionQuestion({ league: 'A', kinds: ['trial', 'words'], words: ['wolf'], seed: 'x' });
    assert.equal(trial.kind, 'trial');
    const words = pickReflectionQuestion({ league: 'A', kinds: ['words'], words: ['aunt', 'brother'], seed: 'x' });
    assert.equal(words.kind, 'words');
    assert.equal(pickReflectionQuestion({ league: 'A', kinds: ['words'], words: [], seed: 'x' }).kind, 'league', 'no words: no question about words');
    assert.equal(pickReflectionQuestion({ league: 'D', seed: 'x' }).kind, 'league', 'an evening with nothing recorded still has a question');
});
test('a question heard lately waits until the others have had a turn', () => {
    let recent = [];
    const seen = new Set();
    for (let lesson = 0; lesson < 8; lesson++) {
        const q = pickReflectionQuestion({ league: 'B', recentKeys: recent, seed: 'day' });
        assert.ok(!seen.has(q.key), 'repeated too early: ' + q.question);
        seen.add(q.key); recent = rememberQuestion(recent, q.key);
    }
    assert.equal(rememberQuestion(Array.from({ length: 20 }, (_, i) => 'k' + i), 'new').length, RECENT_QUESTION_MEMORY);
    assert.equal(questionKey(' What  helped? '), questionKey('What helped?'));
});
test('every question in the banks fills its slots, fits the saved shape and never mentions a book or a page', () => {
    const leagues = { early: 'Pre-Junior', junior: 'Junior A', mid: 'A', upper: 'D' };
    for (const [league, entries] of Object.entries(BY_LEAGUE)) assert.ok(entries.length >= 8, league);
    for (const kind of Object.keys(BY_MOMENT)) for (const [band, league] of Object.entries(leagues)) {
        const size = (BY_MOMENT[kind][band] || []).length;
        // Pre-Junior writes no trials and plays no quiz: those evenings use its own league's questions.
        assert.ok(size > 0 || band === 'early', `${kind} ${band}`);
        for (let n = 0; n < size * 3; n++) {
            const q = pickReflectionQuestion({ league, kinds: [kind], words: ['wave', 'shell'], seed: 's' + n });
            const all = [q.question, q.followUp, ...q.starters].join(' ');
            assert.ok(q.question.length > 5 && q.question.length <= 220 && !/[{}]/.test(all), all);
            assert.ok(q.starters.length <= 3 && !/\b(unit|page|coursebook|homework)\b/i.test(all), all);
        }
    }
    for (const band of Object.keys(leagues)) assert.ok(buildTomorrowSpark({ band, seed: 'x' }).length > 10);
});
});
