import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { BONUS_ONLY_AWARD_REASONS, EMBER_OATH_AWARD_REASON, isBonusOnlyAwardLog } from '../features/awardLogReasonMeta.js';
import { CONSTELLATION_FIGURES, constellationMarkup, FIGURE_SIZE, figureCompletedBy, figureProgress } from '../features/campfireConstellation.mjs';
import { addOathCheckIn, buildOathKeepsake, checkInDay, createOathDraft, emberStory, emberTarget, evaluateOathEvidence, isTriedItMoment, oathDate, oathTemplates, suggestOaths } from '../features/emberOathCore.mjs';
import { classDay, classDayLine, classDayShort, goodNightLine, lessonForMoment, oathTime, oathTimeLabel, planOathTime } from '../features/oathCalendar.mjs';
import { detectInterests, detectNeeds, foldText, INTERESTS, oathTitle, passionOaths, spiritForKey, SPIRITS } from '../features/oathForge.mjs';
import { goldForKept, keepsakeFor, keptCountFromInventory, nextRank, oathPerkFor, PERSONAL_FIGURES, personalConstellation, personalFigureKey, rankFor, STAR_RANKS, starPathNote, starsForKept } from '../features/oathStarPath.mjs';
import { acceptOracleIdea, buildOathSuggestions, emberSigns, oraclePrompt, pickDiverseOaths, profileDigest, readOathSignals } from '../features/oathSuggestCore.mjs';
import { mergePublishedEmber, publicEmberNote } from '../functions/campfireCore.cjs';
import { addDaysIso, buildSchoolCalendar, findClosureRange, weekdayOfIso } from '../utils/schoolCalendar.mjs';

describe('Ember oath', () => {
const draft = () => ({ id: 'oath', ...createOathDraft(oathTemplates('A')[5], { studentId: 's', classId: 'c', teacherId: 't', schoolYearKey: '2026-2027', date: '2026-09-20' }) });
const award = (id, date, extra = {}) => ({ id, studentId: 's', classId: 'c', schoolYearKey: '2026-2027', date, stars: 1, reason: 'Teamwork', ...extra });
test('all five bands provide six editable goal categories', () => {
    for (const league of ['Pre-Junior','Junior B','A','C','D']) {
        const bank = oathTemplates(league); assert.equal(bank.length,6); assert.equal(new Set(bank.map(o=>o.id)).size,6);
        assert.equal(suggestOaths({ league }).length,3);
    }
});
test('legacy lesson dates normalize before comparing with oath window', () => {
    assert.equal(oathDate('27-09-2026'),'2026-09-27');
    assert.equal(oathDate('27/09/2026'),'2026-09-27');
    assert.equal(oathDate('2026-09-27T12:00:00Z'),'2026-09-27');
    assert.equal(oathDate('nonsense'),'');
});
test('evidence uses the correct student, year, class and start date, deduplicated', () => {
    const oath = draft();
    const awards = [award('a','21-09-2026'), award('a','21-09-2026'), award('b','2026-09-22'),
        award('old','2026-09-19'), award('wrong','2026-09-23',{studentId:'other'}),
        award('class','2026-09-23',{classId:'other'}), award('year','2026-09-23',{schoolYearKey:'2025-2026'}),
        award('future','2026-10-01'), award('zero','2026-09-24',{stars:0})];
    let result = evaluateOathEvidence(oath,{awards,today:'2026-09-27'});
    assert.equal(result.count,2); assert.equal(result.ready,false);
    oath.checkIns = addOathCheckIn(oath,'flame','2026-09-27');
    result = evaluateOathEvidence(oath,{awards,today:'2026-09-27'}); assert.equal(result.ready,true);
    assert.equal(evaluateOathEvidence({...oath,status:'released'},{awards,today:'2026-09-27'}).ready,false);
});
test('one daily mood, bounded history, no hidden penalty for quiet days', () => {
    let oath = draft();
    for(let i=1;i<=20;i++) oath.checkIns=addOathCheckIn(oath,'moon','2026-09-'+String(i).padStart(2,'0'));
    assert.equal(oath.checkIns.length,12);
    oath.checkIns=addOathCheckIn(oath,'flame','2026-09-20'); assert.equal(oath.checkIns.length,12);
    assert.equal(oath.checkIns.at(-1).mood,'flame'); assert.throws(()=>addOathCheckIn({...oath,status:'kept'},'flame','2026-09-21'));
});
test('keepsake is stable and collectible only; every promise is shown as written', () => {
    const oath = draft(); oath.legendLine='Kept a promise: I help someone take a turn.';
    const item=buildOathKeepsake(oath,'2026-09-27');
    assert.equal(item.id,'ember_oath'); assert.equal(item.source,'ember_oath'); assert.equal(item.description,oath.legendLine);
    assert.equal(item.gold,undefined); assert.equal(item.stars,undefined);
    assert.equal(createOathDraft(oathTemplates('A')[0],{studentId:'s',classId:'c',teacherId:'t',schoolYearKey:'2026-2027',date:'2026-09-27',private:true}).projectorText,'I share an idea in English.');
    assert.equal(createOathDraft(oathTemplates('A')[0],{studentId:'s',classId:'c',teacherId:'t',schoolYearKey:'2026-2027',date:'2026-09-27'}).private,false);
});
test('family publication whitelists content and retry replaces the same note', () => {
    const note=publicEmberNote({oathId:'oath',summary:'A small promise kept.',date:'2026-09-27',schoolYearKey:'2026-2027',evidence:['private']});
    assert.equal(note.evidence,undefined);
    const notes=mergePublishedEmber(mergePublishedEmber([],note),{...note,body:'Updated.'});
    assert.equal(notes.length,1); assert.equal(notes[0].body,'Updated.');
    assert.throws(()=>publicEmberNote({oathId:'../private',summary:'text'}));
    assert.throws(()=>publicEmberNote({oathId:'valid',summary:'x'.repeat(501)}));
});
test('the embers rule: one per lesson day the promise is kept, all lit = ready', () => {
    // A 2-week promise has 3 embers, a 1-week promise 2, whatever the suggestion carried.
    assert.equal(emberTarget(1), 2); assert.equal(emberTarget(2), 3); assert.equal(emberTarget(4), 3);
    const make = (template, date) => ({ ...createOathDraft(template, { studentId: 's', classId: 'c', teacherId: 't', schoolYearKey: '2026-2027', date }), id: 'w' });
    assert.equal(make({ ...oathTemplates('A')[2], target: { kind: 'manual', count: 7 } }, '2026-10-09').target.count, 3);
    assert.equal(make(oathTemplates('Pre-Junior')[0], '2026-10-09').target.count, 2);
    const oath = make(oathTemplates('A')[2], '2026-10-09');
    assert.equal(evaluateOathEvidence(oath, { today: '2026-10-11' }).count, 0);
    // The exact shape the Campfire stored on 9 Oct: a 🔥 check-in and no evidence. It lights that day's ember.
    oath.checkIns = addOathCheckIn(oath, 'flame', '2026-10-09');
    let r = evaluateOathEvidence(oath, { today: '2026-10-16' });
    assert.equal(r.count, 1); assert.equal(r.ready, false);
    assert.equal(r.evidence[0].label, 'Tried it'); assert.equal(isTriedItMoment(r.evidence[0]), true);
    // Rules only accept the stored kinds, so keeping (which stores the evidence) is allowed.
    assert.ok(['manual', 'virtue', 'practice', 'quiz'].includes(r.evidence[0].kind));
    // A moment the teacher saw the same day adds to that day's story, not a second ember.
    oath.evidence = [{ kind: 'manual', label: 'Spoke up in English', date: '2026-10-09', refId: '2026-10-09:Spoke up in English' }];
    r = evaluateOathEvidence(oath, { today: '2026-10-16' });
    assert.equal(r.count, 1);
    assert.deepEqual(emberStory(r.days), [{ date: '2026-10-09', icons: '🔥✍️', text: 'Tried it · Spoke up in English' }]);
    // A seen moment on another day lights its own ember; a third lesson's 🔥 fills the promise. No extra rule.
    oath.evidence.push({ kind: 'manual', label: 'Asked a question in English', date: '2026-10-14', refId: '2026-10-14:Asked' });
    oath.checkIns = addOathCheckIn(oath, 'flame', '2026-10-16');
    r = evaluateOathEvidence(oath, { today: '2026-10-16' });
    assert.equal(r.count, 3); assert.equal(r.ready, true);
    // "A little" / "Not today" never take an ember away, but changing a 🔥 does take that day's back.
    oath.checkIns = addOathCheckIn(oath, 'candle', '2026-10-16');
    r = evaluateOathEvidence(oath, { today: '2026-10-16' });
    assert.equal(r.count, 2); assert.equal(r.ready, false);
    // Stored evidence (after keeping) and the 🔥 it came from are the same ember.
    const stored = { ...oath, evidence: [...oath.evidence, { kind: 'manual', label: 'Tried it', date: '2026-10-09', refId: 'checkin:2026-10-09' }] };
    assert.equal(evaluateOathEvidence(stored, { today: '2026-10-16' }).count, 2);
    // Quiet days and check-ins outside the promise window light nothing.
    assert.equal(evaluateOathEvidence({ ...oath, evidence: [], checkIns: [{ date: '2026-10-08', mood: 'flame' }, { date: '2026-10-10', mood: 'moon' }] }, { today: '2026-10-16' }).count, 0);
});
test('a virtue promise: several stars in one lesson are one ember, so it grows over lessons', () => {
    const oath = draft(); // Teamwork, 2 weeks → 3 embers
    const sameDay = [award('x1', '2026-09-21'), award('x2', '2026-09-21'), award('x3', '2026-09-21')];
    assert.equal(evaluateOathEvidence(oath, { awards: sameDay, today: '2026-09-27' }).count, 1);
});
test('a check-in lands on the Campfire lesson day, never a future or pre-promise day', () => {
    const oath = { startDate: '2026-10-09' };
    assert.equal(checkInDay(oath, '2026-10-10', '2026-10-11'), '2026-10-10');
    assert.equal(checkInDay(oath, '2026-10-12', '2026-10-11'), '2026-10-11');
    assert.equal(checkInDay(oath, '2026-10-08', '2026-10-11'), '2026-10-11');
    assert.equal(checkInDay(oath, '', '2026-10-11'), '2026-10-11');
    assert.equal(checkInDay(oath, 'nonsense', '2026-10-11'), '2026-10-11');
});
test('the light evidence module is the same rule the Oath Board uses', async () => {
    const light = await import('../features/emberOathEvidence.mjs');
    assert.equal(light.evaluateOathEvidence, evaluateOathEvidence);
    // A virtue promise fills from stars alone (three lessons with a Teamwork star): the entry badge must see it as ready too.
    assert.equal(light.evaluateOathEvidence(draft(), { awards: [award('a1', '21-09-2026'), award('a2', '22-09-2026'), award('a3', '23-09-2026')], today: '2026-09-23' }).ready, true);
});
});

describe('Oath calendar', () => {
const { ranges } = buildSchoolCalendar([], { now: new Date(2026, 11, 1) });
/** A class on the real Greek calendar of 2026-2027. weekdays: 0 Sunday to 6 Saturday. */
function calendar(weekdays, { cancelled = [], extra = [], lastDay = '2027-06-18' } = {}) {
    const scheduled = (iso) => weekdays.includes(weekdayOfIso(iso));
    const closure = (iso) => findClosureRange(iso, ranges);
    return { perWeek: weekdays.length, scheduled, closure,
        meets: (iso) => !cancelled.includes(iso) && (extra.includes(iso) || (scheduled(iso) && !closure(iso) && iso <= lastDay)) };
}
/** A promise exactly as it is stored: its due date is still start + whole weeks. */
const oath = (startDate, weeks = 2, count = weeks === 1 ? 2 : 3) => ({ startDate, dueDate: addDaysIso(startDate, weeks * 7), target: { count }, status: 'active' });
const WED_FRI = [3, 5];

test('Christmas: a promise made on 16 December waits for January and never looks late', () => {
    const cal = calendar(WED_FRI), promise = oath('2026-12-16');
    const time = oathTime(promise, '2026-12-16', cal);
    // 18 and 23 December, then 8 and 13 January.
    assert.equal(time.until, '2027-01-13');
    assert.equal(time.left, 5, 'today and four more');
    const during = classDay('2027-01-02', cal);
    assert.equal(during.kind, 'resting');
    assert.equal(classDayLine(during), 'Resting for the Christmas holidays, back on Friday 8 January.');
    const inBreak = oathTime(promise, '2027-01-02', cal);
    assert.equal(inBreak.over, false);
    assert.equal(oathTimeLabel(inBreak, during), '2 lessons left');
    assert.equal(oathTimeLabel(oathTime(promise, '2027-01-13', cal), classDay('2027-01-13', cal)), 'Last lesson today');
    assert.equal(oathTimeLabel(oathTime(promise, '2027-01-14', cal), classDay('2027-01-14', cal)), 'Its lessons are complete');
});

test('the days around a break say so, once each', () => {
    const cal = calendar(WED_FRI);
    assert.equal(classDay('2026-12-16', cal).kind, 'lesson');
    assert.equal(classDayLine(classDay('2026-12-16', cal)), '');
    assert.equal(classDayLine(classDay('2026-12-23', cal)), 'Last lesson before the Christmas holidays. The embers wait until Friday 8 January.');
    assert.equal(classDayLine(classDay('2027-01-08', cal)), 'Welcome back from the Christmas holidays. Every ember is still warm.');
    assert.equal(classDay('2026-12-17', cal).kind, 'between');
});

test('a promise made the day before a break begins to count after it', () => {
    const cal = calendar(WED_FRI);
    const time = oathTime(oath('2026-12-23', 1), '2026-12-23', cal);
    assert.equal(time.until, '2027-01-13');
    assert.equal(time.left, 3);
});

test('Easter: two weeks of rest move the end by two weeks', () => {
    const cal = calendar([2, 4]); // Orthodox Easter is 2 May 2027: closed 26 April to 9 May
    const time = oathTime(oath('2027-04-22', 1), '2027-04-28', cal);
    assert.equal(time.until, '2027-05-13');
    assert.equal(time.left, 2);
    assert.match(classDayLine(classDay('2027-04-28', cal)), /^Resting for the Easter holidays, back on Tuesday 11 May/);
});

test('a one-day closure takes one lesson, not the promise', () => {
    const cal = calendar(WED_FRI); // 28 October 2026 is a Wednesday
    assert.equal(oathTime(oath('2026-10-23', 1), '2026-10-23', cal).until, '2026-11-04');
    assert.equal(classDayLine(classDay('2026-10-28', cal)), 'Resting for Ohi Day, back on Friday 30 October.');
});

test('a cancelled lesson does not count and its make-up does', () => {
    const cal = calendar(WED_FRI, { cancelled: ['2026-11-11'], extra: ['2026-11-14'] });
    assert.equal(oathTime(oath('2026-11-06', 1), '2026-11-06', cal).until, '2026-11-14', '13 November and the make-up on Saturday 14');
    assert.equal(classDay('2026-11-11', cal).kind, 'cancelled');
    assert.match(classDayLine(classDay('2026-11-11', cal)), /^No lesson today\. The embers wait for Friday 13 November/);
    assert.equal(classDay('2026-11-14', cal).meets, true);
});

test('a class that meets once a week always has lessons enough for its embers', () => {
    const cal = calendar([1]);
    assert.deepEqual(planOathTime({ weeks: 1, embers: 2, date: '2026-11-02' }, cal), { lessons: 2, until: '2026-11-16', short: false });
    assert.equal(planOathTime({ weeks: 2, embers: 3, date: '2026-11-02' }, cal).lessons, 3);
});

test('near the end of the year a new promise asks only for the lessons that are left', () => {
    const cal = calendar(WED_FRI);
    const plan = planOathTime({ weeks: 2, embers: 3, date: '2027-06-16' }, cal);
    assert.deepEqual(plan, { lessons: 1, until: '2027-06-18', short: true });
    const draft = (lessonsOpen) => createOathDraft({ text: 'I help a friend.', weeks: 2 }, { studentId: 's', classId: 'c', teacherId: 't', schoolYearKey: 'y', date: '2027-06-16', lessonsOpen });
    assert.equal(draft(2).target.count, 2);
    assert.equal(draft(0).target.count, 1);
    assert.equal(draft(undefined).target.count, 3);
    assert.equal(classDayLine(classDay('2027-06-18', cal)), 'The last lesson of the year. A good day to keep a promise.');
    assert.equal(classDay('2027-06-25', cal).kind, 'over');
    assert.equal(oathTimeLabel(oathTime(oath('2027-06-16'), '2027-06-17', cal), classDay('2027-06-17', cal)), 'One lesson left');
});

test('on a day without a lesson a check-in belongs to the last lesson, or waits', () => {
    const cal = calendar(WED_FRI), saturday = classDay('2026-12-19', cal);
    assert.equal(lessonForMoment(oath('2026-12-16'), saturday), '2026-12-18');
    assert.equal(lessonForMoment(oath('2026-12-19'), saturday), '', 'made today: nothing to check yet');
    assert.equal(lessonForMoment(oath('2026-12-16'), classDay('2026-12-18', cal)), '2026-12-18');
});

test('a promise with missing dates never breaks a screen', () => {
    assert.equal(oathTimeLabel(oathTime({}, '2026-12-16', calendar(WED_FRI)), null), '');
});

test('the small cards say the same thing in fewer words', () => {
    const cal = calendar(WED_FRI);
    assert.deepEqual(classDayShort(classDay('2026-12-23', cal)), { hearth: 'The last fire before the Christmas holidays', oaths: 'Next lesson Fri 8 Jan' });
    assert.deepEqual(classDayShort(classDay('2026-12-28', cal)), { hearth: '', oaths: 'Resting until Fri 8 Jan' });
    assert.deepEqual(classDayShort(classDay('2026-12-16', cal)), { hearth: '', oaths: '' });
});

test('the Campfire says good night with the next real lesson', () => {
    const cal = calendar(WED_FRI);
    assert.equal(goodNightLine(classDay('2026-12-16', cal)), 'See you on Friday 18 December.');
    assert.equal(goodNightLine(classDay('2026-12-23', cal)), 'Enjoy the Christmas holidays. Our fire waits until Friday 8 January.');
    assert.equal(goodNightLine(classDay('2027-06-18', cal)), 'This was the last fire of the year. Take its warmth with you.');
    assert.equal(goodNightLine(null), '');
});
});

describe('Oath forge', () => {
const RULE_CATEGORIES = ['speak', 'words', 'write', 'read/listen', 'habit', 'virtue'];
const LEAGUES = ['Pre-Junior', 'Junior A', 'B', 'D'];

test('passions and needs are read from Chronicle notes in English and Greek, accents or not', () => {
    assert.deepEqual(detectInterests([{ text: 'Λατρεύει το ποδόσφαιρο και τις γάτες.' }]).sort(), ['animals', 'football']);
    assert.deepEqual(detectInterests([{ text: 'Loves Minecraft and drawing comics' }]).sort(), ['art', 'gaming']);
    assert.deepEqual(detectInterests([{ text: 'ΠΑΙΖΕΙ ΣΚΑΚΙ' }]), ['chess']);
    assert.deepEqual(detectInterests([{ text: 'He was missing today.' }]), [], '“missing” is not singing');
    assert.deepEqual(detectNeeds([{ text: 'Πολύ ντροπαλή. Ξεχνάει τις εργασίες.' }]), ['shy', 'homework']);
    assert.deepEqual(detectNeeds([{ text: 'Κάνει λάθη στις λέξεις' }]), ['spelling']);
    assert.equal(foldText('Ποδόσφαιρος'), 'ποδοσφαιροσ');
});

test('every passion forges real, well-formed promises in every band', () => {
    for (const league of LEAGUES) {
        for (const x of INTERESTS) {
            const s = readOathSignals({ league, seed: 'kid' });
            const list = passionOaths(s, x.id);
            assert.ok(list.length >= 6, x.id + ' ' + league + ' has ' + list.length);
            for (const o of list) {
                assert.ok(RULE_CATEGORIES.includes(o.category), o.key);
                assert.doesNotMatch(o.text, /\{\w+\}|undefined|null/, o.text);
                assert.match(o.text, /^I /, o.text);
                assert.doesNotMatch(o.text, /\bone \w+ words\b/, 'singular after one: ' + o.text);
                assert.ok(o.text.length >= 12 && o.text.length <= 200, o.text);
            }
        }
    }
});

test('the spectrum is massive and personal: a rich child gets far more than the classic bank', () => {
    const rich = { league: 'B', seed: 'nikos', day: '2026-10-08', heroClass: 'Paladin', guildName: 'Grizzly Might', birthday: '2016-10-21',
        awards: ['teamwork', 'teamwork', 'teamwork', 'teamwork', 'creativity'].map(reason => ({ reason, stars: 1 })),
        words: ['bakery', 'market', 'baker', 'bread'], notes: [{ text: 'Λατρεύει το ποδόσφαιρο. Λίγο ντροπαλός.' }],
        previousOaths: [{ status: 'kept', category: 'speak', text: 'I share one idea in English.', templateId: 'mid_speak_up', startDate: '2026-09-20' }] };
    const all = buildOathSuggestions(rich);
    assert.ok(all.length >= 80, 'spectrum ' + all.length);
    const spirits = new Set(all.map(o => o.spirit));
    for (const spirit of ['passion', 'hero', 'ladder', 'spark', 'gift', 'quest', 'home', 'season']) assert.ok(spirits.has(spirit), spirit);
    assert.ok(all.some(o => o.key === 'season.birthday'));
    assert.ok(all.some(o => o.key.startsWith('need.shy')));
    const ladder = all.find(o => o.spirit === 'ladder');
    assert.match(ladder.why, /Kept “I share one idea in English\.” This is one rung higher\./);
    // Tapping a passion live adds a whole family of promises.
    const withAnimals = buildOathSuggestions({ ...rich, liveInterests: ['animals'] });
    assert.ok(withAnimals.filter(o => o.interest === 'animals').length >= 8);
    // Every item carries a name and a spirit the UI knows.
    for (const o of withAnimals) { assert.ok(o.title && o.title.length > 3, o.key); assert.ok(SPIRITS[o.spirit], o.key + ' ' + o.spirit); }
});

test('two children in one class rarely see the same three promises', () => {
    const kids = ['alex', 'maya', 'sam', 'robin', 'eleni', 'nikos', 'sofia', 'yannis'];
    const profiles = kids.map((seed, i) => ({ league: 'A', seed, day: '2026-10-08', heroClass: ['Guardian', 'Sage', 'Paladin', 'Artificer', 'Scholar', 'Vanguard', 'Nomad', 'Patron'][i],
        awards: [{ reason: ['teamwork', 'focus', 'respect', 'creativity'][i % 4], stars: 1 }], words: ['river', 'bridge', 'island'] }));
    const tables = new Set(profiles.map(p => suggestOaths(p).map(s => s.key).sort().join('|')));
    assert.ok(tables.size >= 6, 'distinct first tables: ' + tables.size);
    // A promise a classmate is already growing sinks.
    const p = profiles[0], top = buildOathSuggestions(p)[0];
    assert.ok(buildOathSuggestions({ ...p, classActiveKeys: [top.key] }).find(o => o.key === top.key).score < top.score);
});

test('lenses page through one kind, spirit or passion', () => {
    const p = { league: 'B', seed: 'maya', heroClass: 'Sage', words: ['river', 'bridge', 'island'], liveInterests: ['music'] };
    for (const lens of ['speak', 'spirit:hero', 'interest:music']) {
        const first = suggestOaths(p, { lens }), next = suggestOaths(p, { lens, offset: 3 });
        assert.equal(first.length, 3, lens);
        for (const o of first) assert.ok(lens === 'speak' ? o.category === 'speak' : lens === 'spirit:hero' ? o.spirit === 'hero' : o.interest === 'music', lens + ' ' + o.key);
        assert.notDeepEqual(first.map(o => o.key), next.map(o => o.key), lens);
    }
    // The best page mixes spirits, not only kinds.
    const best = suggestOaths({ ...p, notes: [{ text: 'loves football' }] });
    assert.ok(new Set(best.map(o => o.spirit)).size >= 2);
});

test('stored promises get a stable poetic name without any new stored field', () => {
    assert.equal(oathTitle({ templateId: 'mid_passion.football.talk', category: 'speak' }), 'The Captain’s Promise');
    assert.equal(oathTitle({ templateId: 'junior_hero.sage.1', category: 'words' }), 'The Sage’s Oath');
    assert.equal(oathTitle({ templateId: 'upper_season.birthday', category: 'speak' }), 'The Birthday Oath');
    assert.equal(oathTitle({ templateId: 'mid_virtue_respect', category: 'virtue', target: { reason: 'Respect' } }), 'The Kind Heart');
    const a = oathTitle({ templateId: 'mid_words', category: 'words', text: 'I use five new words.', seed: 's1' });
    assert.equal(a, oathTitle({ templateId: 'mid_words', category: 'words', text: 'I use five new words.', seed: 's1' }));
    assert.equal(spiritForKey('welcome_back'), 'bridge');
    assert.equal(spiritForKey('passion.music.talk'), 'passion');
    assert.equal(spiritForKey('need.helper.0'), 'gift');
});

test('the embers’ reading lists what the promises were built from, never a raw note', () => {
    const signs = emberSigns({ league: 'B', heroClass: 'Sage', notes: [{ text: 'Shy, loves football. Parents divorced.' }], awards: [{ reason: 'focus', stars: 1 }],
        writtenScores: [{ type: 'dictation', percent: null }, { type: 'dictation', percent: 80 }] });
    const labels = signs.map(x => x.label).join(' | ');
    assert.match(labels, /Sage/); assert.match(labels, /Football/); assert.match(labels, /Finding their voice/);
    assert.match(labels, /Dictation 80%/, 'an unscored record is not 0%');
    assert.doesNotMatch(labels, /divorced/i);
});

test('promises are graded by league: easier for the youngest, harder as they grow, never copied across bands', () => {
    const rich = { seed: 'nikos', day: '2026-10-08', heroClass: 'Sage', guildName: 'Owl Wisdom', birthday: '2016-10-21',
        awards: ['teamwork', 'teamwork', 'teamwork', 'teamwork', 'focus', 'creativity'].map(reason => ({ reason, stars: 1 })),
        writtenScores: [{ type: 'dictation', percent: 62 }, { type: 'test', percent: 80 }], words: ['bakery', 'market', 'baker', 'bread'],
        notes: [{ text: 'Λατρεύει το ποδόσφαιρο. Λίγο ντροπαλός. Ξεχνάει τις εργασίες. Helpful and kind.' }], liveInterests: ['animals', 'music'],
        previousOaths: [{ status: 'kept', category: 'speak', text: 'I share one idea in English.', templateId: 'mid_speak_up', startDate: '2026-09-20' }] };
    const bands = ['Pre-Junior', 'Junior A', 'B', 'D'].map(league => buildOathSuggestions({ ...rich, league }));
    // A huge, band-own spectrum for every age.
    for (const list of bands) assert.ok(list.length >= 95, 'spectrum ' + list.length);
    // Neighbouring bands never offer the same sentence for the same promise.
    for (let i = 0; i < 3; i++) {
        const next = new Map(bands[i + 1].map(o => [o.key, o.text]));
        const same = bands[i].filter(o => next.get(o.key) === o.text).map(o => o.text);
        assert.deepEqual(same, [], 'copied between bands ' + i + ' and ' + (i + 1));
    }
    // Pre-Junior is oral and hands-on: no sentences or paragraphs to write, no reports, no planning alone.
    for (const o of bands[0]) assert.doesNotMatch(o.text, /\b(write|writing|paragraph|essay|report|summar|glossary|planner|email)\b/i, 'too hard for Pre-Junior: ' + o.text);
    // C/D asks for real B1-style work that younger bands never see.
    const hard = /paragraph|opinion|debate|presentation|two-minute|one-minute|summar|email|plan|follow-up|linking/i;
    assert.ok(bands[3].filter(o => hard.test(o.text)).length >= 25);
    assert.equal(bands[0].filter(o => hard.test(o.text)).length, 0);
    // From Junior up, promises grow longer and ask for more (Pre-Junior lines spell out the gesture, so they are not the shortest).
    const words = list => list.reduce((n, o) => n + o.text.replace(/\p{Extended_Pictographic}/gu, '').trim().split(/\s+/).length, 0) / list.length;
    const avg = bands.map(words);
    assert.ok(avg[1] < avg[2] && avg[2] < avg[3] && avg[0] < avg[2], 'length should rise: ' + avg.map(n => n.toFixed(1)).join(' · '));
    // Junior writes sentences; Pre-Junior only traces, copies or draws.
    assert.ok(bands[1].some(o => /\bwrite\b.*sentence/.test(o.text)));
    // One simple measure everywhere: an ember per lesson kept, 2 for a 1-week promise, 3 for longer.
    for (const list of bands) for (const o of list) assert.equal(o.target.count, o.weeks <= 1 ? 2 : 3, o.key);
    assert.match(bands[0].find(o => o.key === 'passion.animals.words').text, /^I learn one animal word: \w+\.$/);
    assert.match(bands[3].find(o => o.key === 'passion.animals.words').text, /five animal words/);
    // Promises written for one age live only in that age.
    assert.ok(bands[0].some(o => o.key.startsWith('step.early.')) && !bands[3].some(o => o.key.startsWith('step.early.')));
    assert.ok(bands[3].filter(o => o.key.startsWith('step.upper.')).length >= 12);
});
});

describe('Oath star path', () => {
test('the Star Path grows with every promise kept and never shrinks', () => {
    let lastGold = 0;
    for (let n = 1; n <= 30; n++) {
        const p = oathPerkFor(n);
        assert.ok(p.stars === 0 || p.stars === 1, 'bonus stars stay rare: ' + n);
        assert.equal(p.stars, p.milestone && n > 2 || (n > 12 && n % 4 === 0) ? 1 : 0, 'a star only on a big milestone: ' + n);
        if (n <= 12) assert.ok(p.gold >= lastGold, 'gold ' + n);
        assert.ok(p.gold >= 5 && p.gold <= 30);
        assert.equal(p.goldTotal, p.gold + p.stars, 'each bonus star brings its Gold too');
        lastGold = Math.max(lastGold, p.gold);
    }
    assert.equal(starsForKept(1), 0); assert.equal(starsForKept(3), 1); assert.equal(starsForKept(9), 0); assert.equal(starsForKept(16), 1);
    assert.equal([...Array(12)].reduce((sum, _, i) => sum + starsForKept(i + 1), 0), 4, 'four bonus stars across the first twelve promises');
    assert.equal(goldForKept(1), 5); assert.equal(goldForKept(12), 30); assert.equal(goldForKept(16), 30); assert.equal(goldForKept(13), 20);
});

test('ranks, milestones and keepsakes land on the right promise', () => {
    assert.equal(rankFor(0), null);
    assert.equal(rankFor(1).id, 'first_light');
    assert.equal(rankFor(4).id, 'star_weaver');
    assert.equal(rankFor(40).id, 'keeper_of_the_sky');
    assert.equal(oathPerkFor(3).milestone.id, 'star_weaver');
    assert.equal(oathPerkFor(4).milestone, null);
    assert.deepEqual(nextRank(3), { ...STAR_RANKS[3], left: 2 });
    assert.equal(nextRank(12), null);
    for (const n of [3, 8, 12]) {
        const k = keepsakeFor(n, { studentId: 's1', date: '2026-10-15' });
        assert.ok(k && k.source === 'ember_path' && k.image.startsWith('data:image/svg+xml,'), String(n));
        assert.equal(k.id, 'starpath_' + n + '_s1', 'stable id: a retried keep never adds it twice');
    }
    assert.equal(keepsakeFor(4), null);
    assert.match(starPathNote(oathPerkFor(5), 'The Brave Voice'), /Star Path 5 · Bright Constellation/);
});

test('the count comes from the Star-Embers in the satchel, never counting this promise twice', () => {
    const inv = [{ source: 'ember_oath', oathId: 'a' }, { source: 'ember_oath', oathId: 'b' }, { source: 'market' }, { source: 'ember_path' }];
    assert.equal(keptCountFromInventory(inv), 2);
    assert.equal(keptCountFromInventory(inv, 'b'), 1);
    assert.equal(keptCountFromInventory(null), 0);
});

test('a bonus Star Path row never counts as today\'s stars', () => {
    assert.ok(BONUS_ONLY_AWARD_REASONS.includes(EMBER_OATH_AWARD_REASON));
    assert.ok(isBonusOnlyAwardLog({ reason: 'ember_oath' }));
});

test('every child has their own figure: from their Hero Path, otherwise stable by id', () => {
    assert.equal(personalFigureKey({ heroClass: 'Sage', studentId: 'x' }), 'owl');
    assert.equal(personalFigureKey({ studentId: 'abc' }), personalFigureKey({ studentId: 'abc' }));
    for (const [key, fig] of Object.entries(PERSONAL_FIGURES)) {
        assert.equal(fig.nodes.length, 12, key);
        for (const [a, b] of fig.edges) assert.ok(a < 12 && b < 12 && a !== b, key);
        // The first three stars already join: a constellation is born at three.
        const sky = personalConstellation(3, { heroClass: { kite: 'Artificer', lantern: 'Patron', owl: 'Sage', shield: 'Guardian', arrow: 'Vanguard', ship: 'Nomad' }[key] });
        assert.equal(sky.key, key);
        assert.ok(sky.edges.some(e => e.lit), key + ' joins by three');
    }
    const whole = personalConstellation(14, { studentId: 'q' });
    assert.ok(whole.whole); assert.equal(whole.extra, 2); assert.equal(whole.lit, 12);
});

test('class figures are drawn whole by seven promises of a kind', () => {
    for (const fig of Object.values(CONSTELLATION_FIGURES)) assert.equal(fig.nodes.length, FIGURE_SIZE);
    const oaths = Array.from({ length: 7 }, (_, i) => ({ id: 's' + i, status: 'kept', category: 'speak', keptAt: { seconds: i } }));
    assert.equal(figureCompletedBy(oaths.slice(0, 6), oaths[5]), null);
    const done = figureCompletedBy(oaths, oaths[6]);
    assert.equal(done.kind, 'speak'); assert.equal(done.completions, 1);
    assert.equal(figureProgress(oaths).find(f => f.kind === 'speak').whole, true);
    const svg = constellationMarkup(oaths.slice(0, 3));
    assert.match(svg, /cf-figure-guide/, 'the shape still waiting is drawn');
    assert.match(svg, /The Herald · 3\/7/);
    assert.doesNotMatch(svg, /<title>/, 'no plain browser tooltips: the sky has its own peek');
    assert.match(constellationMarkup(oaths), /cf-figure-name is-whole/);
});
});

describe('Oath suggest', () => {
const star = (reason, n) => Array.from({ length: n }, () => ({ reason, stars: 1 }));
const keys = profile => suggestOaths(profile).map(s => s.key);
const RULE_CATEGORIES = ['speak', 'words', 'write', 'read/listen', 'habit', 'virtue'];

test('suggestions follow the child: weak virtue, falling tests, missed quiz, absences, quiet or shining', () => {
    const base = { league: 'B', seed: 'child' };
    const weakRespect = suggestOaths({ ...base, awards: [...star('teamwork', 4), ...star('focus', 3), ...star('creativity', 2)] });
    assert.equal(weakRespect[0].key, 'virtue_respect');
    assert.match(weakRespect[0].why, /No Respect stars yet/);
    assert.equal(weakRespect[0].target.reason, 'Respect');
    assert.ok(keys({ ...base, absences: 3 }).includes('welcome_back'));
    assert.ok(keys({ ...base, quiz: { attemptedCount: 10, correctCount: 4 } }).includes('quiz_review'));
    assert.ok(keys({ ...base, writtenScores: [{ type: 'dictation', percent: 55 }, { type: 'dictation', percent: 60 }] }).includes('spelling'));
    assert.ok(keys({ ...base, writtenScores: [70, 72, 75, 50].map(p => ({ type: 'test', percent: p })) }).includes('test_prep'));
    assert.ok(buildOathSuggestions({ ...base, studentStars: 2, classStarMedian: 10 }).find(s => s.key === 'speak_up').score > 3);
    assert.ok(buildOathSuggestions({ ...base, studentStars: 20, classStarMedian: 10 }).some(s => s.key === 'helper'));
    const words = suggestOaths({ ...base, words: ['bakery', 'market', 'baker'] }).find(s => s.key === 'words');
    assert.match(words.text, /bakery, market/);
});

test('three suggestions of different kinds; never repeat an earlier oath; other ideas differ', () => {
    const profile = { league: 'A', seed: 'maya', awards: star('teamwork', 5), words: ['river', 'bridge'], absences: 2 };
    const first = suggestOaths(profile);
    assert.equal(first.length, 3);
    assert.equal(new Set(first.map(s => s.category)).size, 3);
    const again = suggestOaths({ ...profile, previousOaths: [{ templateId: first[0].id, category: first[0].category, status: 'kept' }] });
    assert.ok(!again.some(s => s.id === first[0].id));
    const other = suggestOaths(profile, { offset: 3 });
    assert.notDeepEqual(other.map(s => s.key), first.map(s => s.key));
});

test('Other ideas can reach every Oath Board kind', () => {
    const profile = { league: 'A', seed: 'maya', words: ['family'] };
    const seen = new Set();
    for (const offset of [0, 3]) {
        suggestOaths(profile, { offset, count: 3 }).forEach(s => seen.add(s.category));
    }
    for (const kind of RULE_CATEGORIES) assert.ok(seen.has(kind), kind);
});

test('children in the same class get varied suggestions, and everything fits the rules', () => {
    const tops = new Set(['alex', 'maya', 'sam', 'robin', 'eleni', 'nikos'].map(seed => suggestOaths({ league: 'Junior B', seed }).map(s => s.key).join('|')));
    assert.ok(tops.size >= 3);
    for (const league of ['Pre-Junior', 'Junior A', 'B', 'C', 'D']) {
        for (const s of buildOathSuggestions({ league, seed: 'x', awards: star('focus', 5), words: ['a word'], quiz: { attemptedCount: 5, correctCount: 5 }, studentStars: 30, classStarMedian: 10, absences: 2, heroClass: 'Guardian', theme: 'our town' })) {
            assert.ok(RULE_CATEGORIES.includes(s.category), s.key);
            assert.ok(s.text && s.text.length <= 240 && s.why, s.key);
            assert.ok(s.target.count >= 1 && s.target.count <= 12, s.key);
            if (s.target.reason) assert.ok(['Teamwork', 'Creativity', 'Respect', 'Focus'].includes(s.target.reason));
            assert.ok(['manual', 'virtue', 'practice', 'quiz'].includes(s.evidenceRule));
        }
    }
    assert.equal(pickDiverseOaths([], 3).length, 0);
});

// ── The richer bank, the new signals, rotation and the Oracle ────────────────
const RICH = {
    league: 'C', seed: 'maya', day: '2026-01-05', heroClass: 'Sage',
    awards: [{ reason: 'teamwork', stars: 2 }, { reason: 'focus', stars: 1 }],
    writtenScores: [{ type: 'dictation', percent: 60 }, { type: 'test', percent: 70 }],
    quiz: { attemptedCount: 10, correctCount: 5 },
    questionStats: [{ prompt: 'Choose the correct tense.', firstTryCorrect: false }],
    absences: 2, studentStars: 6, classStarMedian: 12,
    words: ['rainforest', 'waterfall', 'climate'], grammar: 'present perfect',
    storyWord: 'habitat', vaultWords: 7, guildName: 'Owl Wisdom'
};

test('the bank is deep: every promise kind offers many well-formed, real sentences', () => {
    const all = buildOathSuggestions(RICH);
    assert.ok(all.length >= 35, 'bank size ' + all.length);
    for (const kind of RULE_CATEGORIES) assert.ok(all.filter(s => s.category === kind).length >= 5, kind + ' pool');
    for (const s of all) {
        assert.ok(s.text.length >= 12 && s.text.length <= 200, s.key + ' text length');
        assert.match(s.text, /[a-z]{3}/i, s.key + ' must be a real sentence');
        assert.ok(s.why && s.why.length >= 8, s.key + ' why');
    }
});

test('real data shapes the promise: grammar pattern, story word, Vault, missed quiz', () => {
    const all = buildOathSuggestions(RICH);
    const find = key => all.find(s => s.key === key);
    assert.match(find('write_pattern').text, /present perfect/);
    assert.match(find('words_story').text, /habitat/);
    assert.ok(find('words_vault'));
    assert.match(find('words_missed_quiz').why, /missed/);
    const grammarOnly = buildOathSuggestions({ league: 'D', seed: 'x', grammar: 'reported speech' });
    assert.ok(grammarOnly.some(s => s.key === 'write_pattern'));
});

test('Other ideas keeps rotating: each page offers different promises and every kind stays reachable', () => {
    const pages = [0, 3, 6, 9].map(offset => suggestOaths(RICH, { offset }).map(s => s.key));
    pages.forEach(page => assert.equal(page.length, 3));
    assert.equal(new Set(pages.map(p => p.join('|'))).size, 4, 'pages must differ');
    const seen = new Set();
    for (const page of pages) for (const key of page) seen.add(key);
    assert.ok(seen.size >= 8, 'at least eight different promises across pages');
});

test('the Oracle sees the child and refuses to repeat what is already on screen', () => {
    const shown = suggestOaths(RICH).map(s => s.text);
    const prompt = oraclePrompt(RICH, shown);
    assert.deepEqual(prompt.data.alreadySuggested, shown);
    assert.match(prompt.data.mustDiffer, /different/i);
    const digest = prompt.data.child.join('\n');
    assert.match(digest, /present perfect/);
    assert.match(digest, /Dictation average: 60%/);
    assert.match(digest, /Quiz of the Week: 5\/10/);
    assert.match(profileDigest(RICH).join('\n'), /Absent from 2 lessons/);
    assert.equal(acceptOracleIdea({ text: shown[0], why: 'same' }, shown, 'mid'), null);
    assert.equal(acceptOracleIdea({ text: shown[0].replace('sentence', 'line'), why: 'reworded' }, shown, 'mid'), null);
    assert.equal(acceptOracleIdea({ text: 'I will try', why: 'short' }, shown, 'mid'), null);
    assert.equal(acceptOracleIdea({ text: 'I will do a thing that goes on and on and on and on and on and on and on and on and on and on', why: 'long' }, shown, 'mid'), null);
    const fresh = acceptOracleIdea({ text: 'I show my group one habitat fact I found.', why: 'Builds on our habitat word.' }, shown, 'mid');
    assert.ok(fresh && fresh.text.startsWith('I') && fresh.why && fresh.target.count >= 1);
});
test('a quoted classroom phrase never ends with a doubled full stop', () => {
    for (const league of ['Junior B', 'A', 'D']) for (let i = 0; i < 40; i++) {
        for (const s of buildOathSuggestions({ league, seed: 'kid' + i, day: '2026-10-0' + (i % 9 + 1) })) {
            assert.doesNotMatch(s.text, /[?!.…]”\./, s.text);
        }
    }
});
});
