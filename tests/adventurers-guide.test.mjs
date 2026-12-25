import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
    CLASS_DAY, GUIDE_AUDIENCES, GUIDE_CHAPTERS, HEADER_KEYS, LESSON_ROUTE, NAMES_APART, PLAN_TIERS, THREE_RACES
} from '../config/guide/adventurersGuide.js';
import { GUIDE_ART_NAMES, guideArtSrc } from '../ui/modals/guideArt.mjs';
import { foldWord, indexGuide, markWords, searchGuide, withinSlips } from '../ui/modals/guideSearch.mjs';
import { guideMoments, screenEntry } from '../ui/modals/guideMoments.mjs';
import {
    buildGuideChapterHtml, buildGuideEntryHtml, buildGuideIndexHtml, buildGuidePlanHtml, buildGuideSearchHtml,
    findGuideChapter, findGuideEntry, guideAccess, guideChapters, indexGuideChapters
} from '../ui/modals/adventurersGuideView.js';
import { escapeHtml } from '../utils/html.mjs';

const read = (rel) => fs.readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8');
const entriesOf = (audience) => GUIDE_CHAPTERS[audience].flatMap((chapter) => chapter.entries || []);
const everything = () => true;
const teacher = guideChapters('teacher');
const teacherIndex = indexGuideChapters(teacher);
const find = (query, index = teacherIndex) => searchGuide(index, query).map((page) => page.id);

test('every entry is complete, has its own id and its own drawn picture', () => {
    for (const audience of GUIDE_AUDIENCES) {
        const ids = entriesOf(audience).map((entry) => entry.id);
        assert.equal(new Set(ids).size, ids.length, `${audience}: repeated id`);
        for (const entry of entriesOf(audience)) {
            assert.ok(entry.name && entry.line && entry.how.length >= 1 && entry.how.length <= 5, entry.id);
            assert.ok(['starter', 'pro', 'elite'].includes(entry.tier), entry.id);
            assert.ok(entry.tier === 'starter' || entry.feature, `${entry.id}: a plan entry names the flag that opens it`);
            assert.ok(entry.line.length <= 80, `${entry.id}: the line must be sayable in one breath`);
        }
    }
    const pictures = [
        ...GUIDE_AUDIENCES.flatMap((audience) => [...GUIDE_CHAPTERS[audience], ...entriesOf(audience)]),
        ...LESSON_ROUTE, ...THREE_RACES, ...HEADER_KEYS, ...CLASS_DAY, ...PLAN_TIERS
    ].map((item) => item.art);
    for (const art of pictures) assert.ok(GUIDE_ART_NAMES.includes(art) && guideArtSrc(art), `no picture "${art}"`);
});

test('every link between pages leads somewhere', () => {
    for (const audience of GUIDE_AUDIENCES) {
        const ids = new Set(entriesOf(audience).map((entry) => entry.id));
        for (const entry of entriesOf(audience)) {
            for (const id of entry.see || []) assert.ok(ids.has(id) && id !== entry.id, `${entry.id} -> ${id}`);
        }
    }
    const teacherIds = new Set(entriesOf('teacher').map((entry) => entry.id));
    const links = [
        ...[...LESSON_ROUTE, ...THREE_RACES, ...HEADER_KEYS].map((item) => item.entry).filter(Boolean),
        ...NAMES_APART.flatMap((pair) => [pair.aEntry, pair.bEntry]), ...PLAN_TIERS.flatMap((plan) => plan.entries)
    ];
    for (const id of links) assert.ok(teacherIds.has(id), id);
    const classIds = new Set(entriesOf('class').map((entry) => entry.id));
    for (const stop of CLASS_DAY) assert.ok(classIds.has(stop.entry), stop.entry);
    for (const plan of PLAN_TIERS) {
        for (const id of plan.entries) assert.equal(findGuideEntry(teacher, id).entry.tier, plan.tier, `${id} is listed under ${plan.name}`);
    }
});

test('"Take me there" names real tabs, settings sheets and plan flags', () => {
    const tabs = read('ui/navIcons.mjs');
    const settings = read('ui/tabs/navigation.js') + read('templates/app/tabs/options.js');
    const flags = read('config/tiers/features.js');
    for (const entry of [...entriesOf('teacher'), ...entriesOf('class')]) {
        if (entry.feature) assert.match(flags, new RegExp(`^    ${entry.feature}: \\{`, 'm'), entry.id);
        if (!entry.go) continue;
        const [kind, value] = entry.go.split(':');
        assert.ok((kind === 'tab' ? tabs : settings).includes(`'${value}'`) || settings.includes(`"${value}"`), entry.go);
    }
});

test('the guide speaks its own picture language: no Font Awesome, no emoji', () => {
    const files = ['config/guide/adventurersGuide.js', 'ui/modals/adventurersGuideView.js', 'ui/modals/adventurersGuide.js', 'ui/modals/guideArt.mjs', 'ui/modals/guideMoments.mjs'];
    for (const file of files) {
        assert.doesNotMatch(read(file), /\bfa[srb]?[ -][a-z]/, file);
        assert.doesNotMatch(read(file), /\p{Extended_Pictographic}/u, file);
    }
    const shell = read('templates/modals/ai.js').split('app-info-modal')[1].split('story-reveal-modal')[0];
    assert.doesNotMatch(shell, /class="fa/);
    for (const [, art] of shell.matchAll(/data-ag-art="(\w+)"/g)) assert.ok(GUIDE_ART_NAMES.includes(art), art);
});

test('search does not mind capitals, accents, apostrophes or a small slip', () => {
    assert.equal(foldWord('Hero’s'), 'heros');
    assert.equal(foldWord('Μαθητής'), foldWord('μαθητησ'));
    for (const query of ["hero's boon", 'heros boon', 'HERO’S BOON']) assert.equal(find(query)[0], 'heros-boon', query);
    assert.equal(find('homework')[0], 'quest-assignment');
    assert.equal(find('εργασια')[0], 'quest-assignment');
    assert.equal(find('attendence')[0], 'attendance');
    assert.equal(find('calender')[0], 'calendar');
    assert.equal(find('team quest')[0], 'team-quest');
    assert.ok(find('upgrade').includes('plans'));
    assert.ok(!find('ear').includes('grand-ceremony'), 'the middle of a word is not a match');
    assert.deepEqual(find('zzzzqx'), []);
    assert.deepEqual(find('   ...'), []);
    assert.ok(withinSlips('dargon', 'dragon', 1));
    assert.ok(!withinSlips('dragon', 'wagons', 1));
});

test('marking what was found never breaks the text', () => {
    assert.equal(markWords("Hero's <Boon> & more", 'heros', escapeHtml), '<mark>Hero&#39;s</mark> &lt;Boon&gt; &amp; more');
    for (const query of ['amp', '39', 'quot', 'lt', '<b>']) {
        const html = buildGuideSearchHtml(searchGuide(teacherIndex, query), query, everything);
        assert.doesNotMatch(html, /&<mark>|&#<mark>|<mark>[^<]*<(?!\/mark)/, query);
    }
    const nasty = indexGuide([{ id: 'x', name: '<img src=x>', line: 'a "quoted" & odd line' }]);
    assert.equal(searchGuide(nasty, 'img').length, 1);
    assert.equal(markWords('<img src=x>', 'img', escapeHtml), '&lt;<mark>img</mark> src=x&gt;');
});

test('what is open follows the real plan flags, not the plan name', () => {
    const isOpen = guideAccess((flag) => flag === 'guilds', 'pro');
    assert.equal(isOpen(findGuideEntry(teacher, 'guild-hall').entry), true);
    assert.equal(isOpen(findGuideEntry(teacher, 'calendar').entry), false);
    assert.equal(isOpen(findGuideEntry(teacher, 'award-stars').entry), true);
    const locked = buildGuideEntryHtml('calendar', { chapters: teacher, isOpen });
    assert.match(locked, /Opens with Pro/);
    assert.doesNotMatch(locked, /data-ag-go/);
    const open = buildGuideEntryHtml('guild-hall', { chapters: teacher, isOpen, tabId: 'guilds-tab' });
    assert.match(open, /data-ag-go="tab:guilds-tab"/);
    assert.match(open, /Back to this screen/);
});

test('children only read about what their school has', () => {
    const starter = guideChapters('class', guideAccess(() => false, 'starter'));
    assert.ok(!starter.some((chapter) => chapter.id === 'hero'), 'an empty chapter is left out');
    assert.equal(findGuideEntry(starter, 'guilds'), null);
    const html = starter.map((chapter) => buildGuideChapterHtml(chapter, { chapters: starter, isOpen: () => false, moments: [] })).join('');
    assert.doesNotMatch(html, /data-ag-entry="(guilds|quiz|familiar)"/);
    const market = buildGuideEntryHtml('virtues', { chapters: starter, isOpen: everything });
    assert.doesNotMatch(market, /undefined|null/);
});

test('every page can be drawn on every plan', () => {
    for (const audience of GUIDE_AUDIENCES) {
        for (const isOpen of [everything, guideAccess(() => false, 'starter')]) {
            const chapters = guideChapters(audience, isOpen);
            const context = { chapters, isOpen, planTier: 'starter', moments: [], tabId: '' };
            let html = buildGuideIndexHtml(chapters) + buildGuidePlanHtml('starter');
            for (const chapter of chapters) {
                html += buildGuideChapterHtml(chapter, context);
                for (const entry of chapter.entries || []) html += buildGuideEntryHtml(entry.id, context);
            }
            assert.doesNotMatch(html, /undefined|\[object|NaN/);
        }
    }
    assert.equal(findGuideChapter(teacher, 'gone').id, 'start');
    assert.equal(findGuideEntry(teacher, 'gone'), null);
});

test('the start page puts the moment first, three things at most', () => {
    assert.deepEqual(guideMoments(), []);
    assert.deepEqual(guideMoments({ tabId: 'shop-tab' }).map((m) => m.entry), ['market']);
    const busy = guideMoments({
        tabId: 'about-tab', raid: { phase: 'active', countdown: 'last day!' }, ceremonyMonth: 'November', boonOpen: true, wheelToday: true
    });
    assert.deepEqual(busy.map((m) => m.entry), ['realm-raid', 'ceremony', 'home']);
    assert.ok(!guideMoments({ wheelToday: true }, (id) => id !== 'fortunes-wheel').length, 'nothing the plan does not open');
    assert.deepEqual(guideMoments({ raid: { phase: 'aftermath', countdown: 'the raid is over' } }), []);
    for (const tab of ['about-tab', 'shop-tab', 'options-tab', 'calendar-tab', 'reward-ideas-tab']) assert.ok(findGuideEntry(teacher, screenEntry(tab)), tab);
});
