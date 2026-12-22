import test from 'node:test';
import assert from 'node:assert/strict';
import { HERO_ARTS, STAR_ART, artForReason, heroArt, classArt, strikeArts, leagueRank, wordTier, strikeLine, bossLine, turnLine, battleMessages, battleTitle } from '../features/realmRaidBattle.mjs';

test('every hero class has its own art, sprite and colour, tied to the stars it earns', () => {
    const arts = Object.values(HERO_ARTS);
    assert.equal(new Set(arts.map((a) => a.art)).size, arts.length);
    assert.equal(new Set(arts.map((a) => a.sprite)).size, arts.length);
    assert.equal(artForReason('respect'), HERO_ARTS.Guardian);
    assert.equal(artForReason('torn_map'), HERO_ARTS.Vanguard);
    assert.equal(artForReason('mystery'), STAR_ART);
    assert.equal(heroArt('Weaver'), HERO_ARTS.Vanguard);
    assert.equal(heroArt(''), STAR_ART);
    assert.equal(wordTier('Pre-Junior'), 'young');
    assert.equal(wordTier('B'), 'mid');
    assert.equal(wordTier('D'), 'senior');
    assert.ok(leagueRank('Junior A') < leagueRank('C'));
    assert.equal(leagueRank('Mystery'), 99);
});

test('a class fights as its students\' main hero class, then as its biggest stars', () => {
    assert.equal(classArt({ heroMix: { Sage: 3, Guardian: 5 }, reasons: { focus: 20 } }), HERO_ARTS.Guardian);
    assert.equal(classArt({ heroMix: {}, reasons: { focus: 20, respect: 2 } }), HERO_ARTS.Artificer);
    assert.equal(classArt({}), STAR_ART);
    const arts = strikeArts({ respect: 2, teamwork: 5, story_weaver: 1, torn_map: 1, bogus: 0 });
    assert.deepEqual(arts.map((a) => [a.art.heroClass, a.stars]), [['Paladin', 5], ['Guardian', 2], ['Vanguard', 2]]);
});

test('strike lines use the striking class\'s art and the watching class\'s words', () => {
    const owls = { name: 'Little Owls', league: 'Pre-Junior', heroMix: { Sage: 2 } };
    assert.equal(strikeLine(owls, 3, 'young'), 'Little Owls: 🔮 Creative Spark! −3 ⭐');
    assert.match(strikeLine(owls, 12, 'young'), /WOW!/);
    assert.equal(strikeLine({ name: 'Hawks', league: 'B', heroMix: { Paladin: 1 } }, 4.5, 'mid'), 'Hawks use Battle Bond! The shield loses 4.5.');
    assert.match(strikeLine({ name: 'Mages', league: 'C' }, 11, 'senior'), /critical/);
});

test('nothing in the words hurts anyone', () => {
    const all = [
        ...['young', 'mid', 'senior'].flatMap((tier) => [
            strikeLine({ name: 'X', league: 'D' }, 20, tier),
            ...['proud', 'brace', 'strain'].map((mood) => bossLine({ mood, tier })),
            bossLine({ phase: 'herald', tier }), bossLine({ broken: true, tier }), bossLine({ broken: true, phase: 'over', tier }),
            bossLine({ legendary: true, broken: true, tier }), bossLine({ phase: 'over', tier }),
            turnLine(1, 5, tier), turnLine(3, 5, tier), turnLine(5, 5, tier)
        ])
    ].join(' ').toLowerCase();
    for (const word of ['kill', 'die', 'dead', 'blood', 'hurt', 'destroy', 'hate', 'stupid', 'lose!', 'loser']) {
        assert.ok(!all.includes(word), `"${word}" must not appear`);
    }
});

test('the message window tells the fight turn by turn, newest last', () => {
    const raid = { phase: 'active', season: { guardian: 'Eldhorn' }, daysToStart: 0 };
    const turns = [
        { n: 1, key: 'd1', when: 'past', lessons: true },
        { n: 2, key: 'd2', when: 'now', lessons: true },
        { n: 3, key: 'd3', when: 'next', lessons: true }
    ];
    const rows = [{ classId: 'a', name: 'Owls', league: 'Pre-Junior' }, { classId: 'b', name: 'Hawks', league: 'B', heroMix: { Scholar: 4 } }];
    const lines = battleMessages({ raid, status: { broken: false }, turns, byDayClass: { d1: { a: 2 }, d2: { a: 1, b: 5 } }, rows, mood: 'brace', tier: 'mid', limit: 10 });
    assert.deepEqual(lines.map((l) => l.kind), ['turn', 'hit', 'turn', 'hit', 'hit', 'boss']);
    // Smaller hits first, the biggest right before Eldhorn speaks.
    assert.match(lines[4].text, /^Hawks use Academic Edge/);
    assert.equal(battleMessages({ raid, turns, rows, limit: 2 }).length, 2);
    const herald = battleMessages({ raid: { ...raid, phase: 'herald', daysToStart: 3 }, tier: 'young' });
    assert.match(herald[0].text, /3 days/);
});

test('titles', () => {
    assert.equal(battleTitle({ raid: { phase: 'active' }, status: {} }), 'BOSS BATTLE');
    assert.equal(battleTitle({ raid: { phase: 'over' }, status: { broken: true } }), 'VICTORY!');
    assert.equal(battleTitle({ raid: { phase: 'over' }, status: { broken: true, legendary: true } }), 'LEGENDARY VICTORY!');
    assert.equal(battleTitle({ raid: { phase: 'herald' }, status: {}, tier: 'young' }), 'A boss is coming!');
});

test('captions are short and fit the class', async () => {
    const { caption } = await import('../features/realmRaidBattle.mjs');
    assert.equal(caption('round', 'young', { n: 2 }), 'Round 2!');
    assert.equal(caption('round', 'senior', { n: 4 }), 'Round 4');
    assert.equal(caption('big', 'young'), 'WOW!');
});

test('every season has its own place, drawn the same each time', async () => {
    const { sceneHtml, placeLayers } = await import('../features/realmRaidScene.mjs');
    const skies = new Set();
    for (const season of ['winter', 'carnival', 'summer']) {
        const layers = placeLayers(season);
        for (const [name, url] of Object.entries(layers)) assert.ok(url.startsWith('data:image/svg+xml') && !/NaN|undefined/.test(decodeURIComponent(url)), `${season} ${name}`);
        skies.add(layers.sky);
        assert.equal(sceneHtml(season), sceneHtml(season));
    }
    assert.equal(skies.size, 3);
    assert.doesNotMatch(sceneHtml('winter', { lite: true }), /eld-weather/);
});
