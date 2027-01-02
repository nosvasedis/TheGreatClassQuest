import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { AWARD_CLOUD_KEYS, buildAwardAttendanceHtml, buildAwardBoonButtonHtml, buildAwardCloudArt, buildAwardCloudCardHtml, buildAwardFinaleHtml, buildAwardHonoursHtml, buildAwardSkySummaryHtml, buildAwardVirtuesHtml, formatAwardStars, resolveAwardAttendanceMode, resolveAwardRollStatus } from '../features/awardCloudCard.mjs';
import { AWARD_CLOUD_FILES } from '../features/awardCloudFiles.mjs';
import { billowKeyframes, bringToFront, edgePulls, mergePulls, pullTransform } from '../features/awardCloudPassPlan.mjs';
import { cometKeyframes, countRecentAwards, countShowLayers, createFrameWatch, justBecameWhole, planAwardShow } from '../features/awardFxPlan.mjs';
import { arcStops, isFreshPress, leadPlan, PRESS_FRESH_MS, PRESS_KINDS } from '../features/awardPressPlan.mjs';
import { buildAwardMonthTipHtml, buildAwardTodayTipHtml, buildAwardTotalTipHtml } from '../features/awardStarTips.mjs';
import { hasWave, planWave, WAVE_MAX_CLOUDS, WAVE_START_MS } from '../features/awardWavePlan.mjs';
import { WIND_TIMES, windInDelays, windInKeyframes, windOut } from '../features/awardWindPlan.mjs';
import { powerOfMoment, readCampfireDay } from '../features/campfireDay.mjs';
import { starRibbonHtml } from '../features/questRemote/remoteStageView.mjs';
import { awardSheetHtml } from '../features/questRemote/remoteWandView.mjs';
import { AWARD_CHARMS, charmHtml } from '../ui/awardCharms.mjs';
import { takeStage, whenStageClears } from '../ui/awardStage.mjs';
import { hasGesture, VIRTUE_JOBS, VIRTUE_RING, virtueGesturePieces } from '../ui/awardVirtueFx.js';
import { isPower, POWER_ICON_BODIES, POWER_KEYS, powerIconHtml } from '../ui/powerIcons.mjs';
import { isStarTier, STAR_TIER_BODIES, starTierHtml } from '../ui/starTiers.mjs';
import { awardScore } from '../utils/awardSound/scores.mjs';
import { readFileSync } from './helpers/source.mjs';

describe('Award cloud card', () => {
const baseView = {
    id: 'stu-1', name: 'Maria K', firstName: 'Maria', gold: 55,
    today: 0, month: 21, total: 94, cloud: 'b', attendanceMode: 'absent-offer',
    boon: { eligible: true }, honours: {}
};

test('award cloud keeps every hook the listeners and live updates rely on', () => {
    const html = buildAwardCloudCardHtml(baseView);
    for (const hook of [
        'class="student-cloud-card', 'data-studentid="stu-1"', 'data-reason="teamwork"', 'data-reason="focus"',
        'data-stars="1"', 'data-stars="2"', 'data-stars="3"', 'star-selector-container',
        'id="post-award-undo-stu-1"', 'absence-controls', 'data-action="mark-absent"',
        'id="today-stars-stu-1"', 'id="monthly-stars-stu-1"', 'id="total-stars-stu-1"',
        'id="student-gold-display-stu-1"', 'enlargeable-avatar', 'data-receiver-id="stu-1"'
    ]) assert.ok(html.includes(hook), `missing ${hook}`);
});

test('a sealed cloud shows today\'s award in place of the star buttons', () => {
    const html = buildAwardCloudCardHtml({ ...baseView, locked: true, today: 2, todayReason: 'teamwork', attendanceMode: 'none' });
    assert.ok(html.includes('is-locked'));
    assert.ok(!html.includes('data-stars="1"'));
    assert.match(html, /aw-seal[\s\S]*\+2[\s\S]*for Teamwork/);
    assert.ok(!html.includes('post-award-undo-btn aw-undo hidden'));
});

test('every cloud shape is sculpted, coloured only by the card, and safe to copy', () => {
    for (const key of AWARD_CLOUD_KEYS) {
        const art = buildAwardCloudArt(key);
        for (const layer of ['shadow', 'body', 'shade', 'pearl', 'light', 'ink']) {
            assert.ok(art.includes(`aw-sculpt--${layer}`), layer);
            assert.ok(existsSync(fileURLToPath(AWARD_CLOUD_FILES[key][layer])), `${key} ${layer}`);
        }
        // The wave and the attendance turn lay a copy over the cloud: no ids to clash, no colours of its own.
        assert.doesNotMatch(art, / id=|fill=|#[0-9a-f]{3,6}/);
        assert.match(art, /aw-cloud__rim" style="left:-?[\d.]+%;top:-?[\d.]+%;width:[\d.]+%;height:[\d.]+%"/);
    }
    assert.equal(buildAwardCloudArt('nonsense'), buildAwardCloudArt('a'));
});

test('names are escaped', () => {
    const html = buildAwardCloudCardHtml({ ...baseView, name: '<b>x</b>', firstName: '"x"' });
    assert.ok(!html.includes('<b>x</b>'));
});

test('prodigy badges use the Hall of Prodigies titles', () => {
    assert.match(buildAwardHonoursHtml({ prodigy: true, prodigyMonth: 'August' }), /Prodigy of the Month/);
    assert.match(buildAwardHonoursHtml({ prodigy: true, coProdigy: true }), /Co-Prodigy/);
    assert.match(buildAwardHonoursHtml({ heroOfDay: true }), /Hero of the Day/i);
});

test('fractional stars show at most one decimal', () => {
    assert.equal(formatAwardStars(2), '2');
    assert.equal(formatAwardStars(1.5), '1.5');
    assert.equal(formatAwardStars(0.1 + 0.2), '0.3');
    assert.equal(formatAwardStars(undefined), '0');
});

test('attendance mode follows absence and lesson day', () => {
    assert.equal(resolveAwardAttendanceMode({ isVisuallyAbsent: true, isMarkedAbsentToday: true, classHasLessonToday: true }), 'away-today');
    assert.equal(resolveAwardAttendanceMode({ isVisuallyAbsent: true, isMarkedAbsentToday: false, classHasLessonToday: true }), 'returning');
    assert.equal(resolveAwardAttendanceMode({ isVisuallyAbsent: true, isMarkedAbsentToday: false, classHasLessonToday: false }), 'away-no-lesson');
    assert.equal(resolveAwardAttendanceMode({ isVisuallyAbsent: false, classHasLessonToday: true, isCardLocked: false }), 'absent-offer');
    assert.equal(resolveAwardAttendanceMode({ isVisuallyAbsent: false, classHasLessonToday: true, isCardLocked: true }), 'none');
});

test('boon button marks resting state for the listener', () => {
    assert.match(buildAwardBoonButtonHtml('s', { eligible: true }), /aw-boon--ready/);
    assert.match(buildAwardBoonButtonHtml('s', { eligible: false, dailyLimitReached: true }), /aw-boon--resting[\s\S]*Daily boon limit/);
});

test('star roll counts only the heroes in the room', () => {
    const html = buildAwardSkySummaryHtml({
        starsToday: 2,
        heroes: [
            { id: 'a', name: 'Alex', status: 'shining', stars: 2 },
            { id: 'b', name: 'Bea', status: 'waiting' },
            { id: 'c', name: 'Chris', status: 'returning' },
            { id: 'd', name: 'Dora', status: 'away' }
        ]
    });
    assert.match(html, /<b>1<\/b> of 3 shining/);
    assert.match(html, /2 waiting/);
    assert.match(html, /1 away/);
    assert.match(html, /is-away[^>]*data-tip-name="Dora" data-tip-note="Away today"/);
    assert.match(html, /data-roll-student="b"/);
    assert.match(html, /data-roll-student="c"/);
    assert.doesNotMatch(html, /data-roll-student="d"/);
});

test('star roll: everyone in the room shining, or everyone away', () => {
    const all = buildAwardSkySummaryHtml({ heroes: [{ id: 'a', name: 'A', status: 'shining', stars: 1 }, { id: 'b', name: 'B', status: 'away' }] });
    assert.match(all, /Everyone shines!/);
    assert.match(all, /aw-roll is-complete/);
    const away = buildAwardSkySummaryHtml({ heroes: [{ id: 'b', name: 'B', status: 'away' }] });
    assert.match(away, /Everyone is away today/);
});

test('star roll status: absence beats stars, returning heroes still wait', () => {
    assert.equal(resolveAwardRollStatus({ starsToday: 2, isMarkedAbsentToday: true }), 'away');
    assert.equal(resolveAwardRollStatus({ starsToday: 1 }), 'shining');
    assert.equal(resolveAwardRollStatus({ starsToday: 0, attendanceMode: 'returning' }), 'returning');
    assert.equal(resolveAwardRollStatus({ starsToday: 0, attendanceMode: 'absent-offer' }), 'waiting');
});

test('Today, Month and Total chips open their own star cards, no browser titles', () => {
    const html = buildAwardCloudCardHtml({ ...baseView, today: 2, locked: true, todayReason: 'focus' });
    for (const kind of ['today', 'month', 'total']) assert.match(html, new RegExp(`aw-tally__item--${kind}" data-tip-build="star-${kind}" data-ledger-student="stu-1"`));
    assert.doesNotMatch(html, /title="Stars (today|this month|all year)"/);
});

test('Today card: today\'s stars and last lesson\'s amount', () => {
    const html = buildAwardTodayTipHtml({
        name: 'Alex', status: 'shining', today: { stars: 2, reasons: [{ reason: 'teamwork', stars: 2 }] },
        lastLesson: { date: 'Tue 13 Oct', stars: 3.5, reasons: [{ reason: 'focus', stars: 3 }, { reason: 'peer_boon', stars: 0.5 }] }
    });
    assert.match(html, /<b>2<\/b>[\s\S]*Teamwork<b>\+2<\/b>/);
    assert.match(html, /Last lesson · Tue 13 Oct[\s\S]*<b>3\.5<\/b>[\s\S]*Focus<b>\+3<\/b>/);
    assert.match(buildAwardTodayTipHtml({ name: 'B', status: 'waiting', lastLesson: { date: 'Mon', away: true } }), /No star yet today[\s\S]*Away that day/);
    assert.match(buildAwardTodayTipHtml({ name: 'B', status: 'away' }), /Away today/);
});

test('Month card: virtues, other stars, game bonuses apart; Total card: rank and gold', () => {
    const month = buildAwardMonthTipHtml({
        name: 'Alex', month: 11, rank: { place: 2, of: 12 }, virtues: { teamwork: 5, focus: 2 },
        other: [{ reason: 'peer_boon', stars: 0.5 }], games: [{ reason: 'showdown', stars: 3 }]
    });
    assert.match(month, /<b>2nd<\/b><small>of 12 in class/);
    assert.match(month, /Game bonuses[\s\S]*Showdown Arena <b>\+3<\/b>/);
    assert.match(month, /Strongest virtue: <b>Teamwork<\/b>/);
    const total = buildAwardTotalTipHtml({ name: 'Alex', total: 86, month: 11, rank: { place: 1, of: 12 }, gold: 42, heroTitle: 'Sentinel' });
    assert.match(total, /<b>86<\/b>[\s\S]*<b>1st<\/b><small>of 12/);
    assert.match(total, /42<\/b><small>Gold/);
    assert.match(total, /Sentinel/);
});
});

describe('Award cloud pass', () => {
const box = (left, top, width = 440, height = 450) => ({ left, top, width, height, right: left + width, bottom: top + height });

/** Where the edges of a box are once its transform is applied about its middle. */
function moved(b, transform) {
    const [x, y, sx, sy] = transform.match(/-?\d+(\.\d+)?/g).map(Number);
    const cx = b.left + b.width / 2 + x;
    const cy = b.top + b.height / 2 + y;
    return { left: cx - (b.width * sx) / 2, right: cx + (b.width * sx) / 2, top: cy - (b.height * sy) / 2, bottom: cy + (b.height * sy) / 2 };
}

test('side by side, only the touching edges draw in, until there is sky between them', () => {
    const a = box(100, 60);
    const b = box(512, 75);
    const pulls = edgePulls(a, b);
    const left = moved(a, pullTransform(a, pulls.mine));
    const right = moved(b, pullTransform(b, pulls.other));
    assert.ok(left.right < right.left);
    assert.ok(Math.abs(left.left - a.left) < 0.1 && Math.abs(right.right - b.right) < 0.1, 'the far edges stay put');
});

test('one above the other part up and down; clouds that are apart are left alone', () => {
    const a = box(100, 60);
    const below = box(110, 495);
    const pulls = edgePulls(a, below);
    assert.ok(pulls.mine.bottom > 0 && pulls.other.top > 0 && pulls.mine.right === 0);
    assert.equal(edgePulls(a, box(560, 60)), null);
    assert.equal(edgePulls(a, box(520, 490)), null, 'corners that barely meet');
});

test('a cloud between two neighbours draws in both sides, and always comes to rest', () => {
    const middle = box(500, 60);
    const pull = mergePulls([edgePulls(middle, box(80, 60)).mine, edgePulls(middle, box(920, 60)).mine]);
    assert.ok(pull.left > 0 && pull.right > 0);
    [true, false].forEach((inFront) => {
        assert.equal(billowKeyframes(middle, pull, inFront).at(-1).transform.replaceAll('-0', '0'), 'translate(0px, 0px) scale(1, 1)');
    });
});

test('the chosen cloud comes to the front and nobody else changes order', () => {
    assert.deepEqual(bringToFront(['a', 'b', 'c', 'd'], 'b'), ['a', 'c', 'd', 'b']);
});

test('no hover rule lifts a cloud in one frame', () => {
    const css = readFileSync(new URL('../styles/award_stars.css', import.meta.url), 'utf8');
    assert.doesNotMatch(css, /\.award-card-mount[^{]*:hover[^{]*\{[^}]*z-index/);
});
});

describe('Award fx plan', () => {
test('one, two and three stars grow clearly, and stay a handful of layers', () => {
    const [one, two, three] = [1, 2, 3].map((stars) => planAwardShow({ stars }));
    assert.deepEqual([one, two, three].map((s) => s.comets), [1, 2, 3]);
    const layers = [one, two, three].map(countShowLayers);
    assert.ok(layers[0] < layers[1] && layers[1] < layers[2], layers.join());
    assert.ok(layers[2] <= 14, `supernova draws ${layers[2]} layers`);
});

test('fast taps shorten the show but the stars still fly', () => {
    const modes = [0, 1, 2, 3, 4, 9].map((recent) => planAwardShow({ stars: 3, recent }).mode);
    assert.deepEqual(modes, ['full', 'full', 'light', 'light', 'dash', 'dash']);
    const dash = planAwardShow({ stars: 3, recent: 6 });
    assert.equal(dash.comets, 1);
    assert.ok(dash.dust >= 1 && dash.rings >= 1 && countShowLayers(dash) <= 5);
    assert.ok(dash.pace < 1);
});

test('a weak or struggling machine keeps the composition with fewer layers', () => {
    const lite = planAwardShow({ stars: 3, lite: true });
    assert.equal(lite.comets, 3);
    assert.equal(lite.rays, true);
    assert.equal(lite.glow, false);
    assert.ok(countShowLayers(lite) < countShowLayers(planAwardShow({ stars: 3 })));
    assert.equal(planAwardShow({ stars: 3, slow: true, recent: 2 }).mode, 'dash');
});

test('reduced motion draws nothing that moves', () => {
    const still = planAwardShow({ stars: 3, reduced: true });
    assert.equal(still.mode, 'still');
    assert.equal(countShowLayers(still), 0);
});

test('odd star counts are clamped', () => {
    assert.equal(planAwardShow({ stars: 9 }).tier, 3);
    assert.equal(planAwardShow({ stars: 'x' }).tier, 1);
});

test('a flying star starts on the button and lands exactly on the counter', () => {
    const f = cometKeyframes({ dx: -120, dy: -210, spread: 30 });
    assert.deepEqual([f[0].x, f[0].y, f[0].opacity], [0, 0, 0]);
    assert.deepEqual([f.at(-1).x, f.at(-1).y], [-120, -210]);
    assert.equal(f.at(-1).offset, 1);
    assert.ok(Math.min(...f.map((p) => p.y)) < -210, 'it climbs over the counter first');
    for (let i = 1; i < f.length; i += 1) assert.ok(Math.abs(f[i].deg - f[i - 1].deg) <= 180, 'the tail never whips round');
});

test('two slow shows in a row step the machine down, one does not', () => {
    const watch = createFrameWatch();
    assert.equal(watch.record([16, 60, 70, 16]), false);
    assert.equal(watch.record([16, 17, 16, 16]), false);
    assert.equal(watch.record([90, 60, 70, 16]), false);
    assert.equal(watch.record([90, 60, 70, 16]), true);
    assert.equal(watch.record([16, 16, 16, 16]), true);
});

test('recent awards are counted inside the window only', () => {
    assert.equal(countRecentAwards([0, 900, 1500], 2000), 2);
});

test('the class is whole only when it happens live in the same class', () => {
    const a = { classId: 'c1', whole: false, here: 5 };
    assert.equal(justBecameWhole(a, { classId: 'c1', whole: true, here: 5 }), true);
    assert.equal(justBecameWhole(null, { classId: 'c1', whole: true, here: 5 }), false);
    assert.equal(justBecameWhole(a, { classId: 'c2', whole: true, here: 5 }), false);
    assert.equal(justBecameWhole({ ...a, whole: true }, { ...a, whole: true }), false);
    assert.equal(justBecameWhole({ ...a, here: 1 }, { ...a, whole: true, here: 1 }), false);
});

test('a virtue adds its own gesture, which grows with the stars and stays a handful of layers', () => {
    const shows = [1, 2, 3].map((stars) => planAwardShow({ stars, virtue: true }));
    assert.deepEqual(shows.map((s) => s.sign), [1, 2, 3]);
    assert.ok(countShowLayers(shows[2]) <= 15);
    assert.equal(planAwardShow({ stars: 3 }).sign, 0);
    // Fast taps and weak machines still show which virtue it was; reduced motion shows nothing that moves.
    const dash = planAwardShow({ stars: 3, virtue: true, recent: 6 });
    assert.equal(dash.sign, 1);
    assert.ok(countShowLayers(dash) <= 5);
    const lite = planAwardShow({ stars: 3, virtue: true, lite: true });
    assert.ok(lite.sign >= 1 && countShowLayers(lite) < countShowLayers(shows[2]));
    assert.equal(countShowLayers(planAwardShow({ stars: 3, virtue: true, reduced: true })), 0);
});

test('each virtue has a different gesture, painted ahead, moved by transform and opacity only', () => {
    const painted = new Set(VIRTUE_JOBS.map(([name]) => name));
    const seen = new Set();
    for (const virtue of ['teamwork', 'creativity', 'respect', 'focus']) {
        assert.ok(VIRTUE_RING[virtue]);
        const widest = [1, 2, 3].map((stars) => {
            const show = planAwardShow({ stars, virtue: hasGesture(virtue) });
            const pieces = virtueGesturePieces(virtue, show);
            assert.equal(pieces.length, show.sign);
            for (const piece of pieces) {
                assert.ok(painted.has(piece.sprite), piece.sprite);
                assert.ok(piece.delay + piece.duration < 2000);
                for (const frame of piece.frames) assert.ok(Object.keys(frame).every((k) => ['transform', 'opacity', 'offset'].includes(k)));
                assert.deepEqual([piece.frames[0].opacity, piece.frames.at(-1).opacity], [0, 0]);
            }
            return Math.max(...pieces.map((p) => p.size));
        });
        assert.ok(widest[0] < widest[1] && widest[1] < widest[2], `${virtue}: ${widest}`);
        seen.add(JSON.stringify(virtueGesturePieces(virtue, planAwardShow({ stars: 1, virtue: true }))[0].frames));
    }
    assert.equal(seen.size, 4);
    assert.equal(hasGesture('welcome_back'), false);
    assert.equal(hasGesture('constructor'), false);
    assert.deepEqual(virtueGesturePieces(undefined, planAwardShow({ stars: 2 })), []);
});
});

describe('Award press plan', () => {
const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8').replace(/\r\n/g, '\n');

test('a press opens its window at once for the Quest Remote, and after a blink for a hand', () => {
    assert.equal(leadPlan({ quick: true }).hold, 0);
    const hand = leadPlan({});
    assert.ok(hand.hold > 0 && hand.hold <= 200);
    assert.ok(leadPlan({ lite: true }).trail < hand.trail);
    assert.equal(leadPlan({ reduced: true }).still, true);
});

test('a flight starts and lands exactly where it is told, and rises on the way', () => {
    const stops = arcStops({ from: { x: 0, y: 0, s: 1 }, to: { x: 200, y: 40, s: 2 }, lift: 60, turn: 0, stops: 9 });
    assert.deepEqual([stops[0].x, stops[0].y], [0, 0]);
    assert.deepEqual([Math.round(stops.at(-1).x), Math.round(stops.at(-1).y)], [200, 40]);
    assert.ok(stops[4].y < 0);
});

test('only a recent press on the same hero starts the moon or the sun from its button', () => {
    const press = { id: 'a', at: 1000, x: 1, y: 1 };
    assert.equal(isFreshPress(press, 'a', 1000 + PRESS_FRESH_MS - 1), true);
    assert.equal(isFreshPress(press, 'b', 1001), false);
    assert.equal(isFreshPress(press, 'a', 1001 + PRESS_FRESH_MS), false);
    assert.equal(isFreshPress(null, 'a', 1000), false);
});

test('every kind of thing on the tab has an answer or a path of its own', () => {
    const source = read('../ui/awardPress.js');
    const elsewhere = ['welcome', 'star', 'gift']; // leadToWelcome, ui/awardFx.js
    for (const kind of PRESS_KINDS.map((entry) => entry.kind || entry[0])) {
        if (elsewhere.includes(kind)) continue;
        assert.match(source, new RegExp(`\\n    ${kind}(\\(|:)`), kind);
    }
});

test('every icon has its picture and its rule, and nothing else is in the folder unused', () => {
    const css = read('../styles/award_charms.css');
    for (const name of AWARD_CHARMS) {
        assert.ok(css.includes(`.aw-charm--${name} { background-image: url("../assets/award-charms/${name}.svg"); }`), name);
        assert.match(charmHtml(name), /aria-hidden="true"/);
    }
    const files = readdirSync(new URL('../assets/award-charms/', import.meta.url)).map((f) => f.replace('.svg', ''));
    assert.deepEqual(files.filter((f) => f !== 'dusk-hill').sort(), [...AWARD_CHARMS].sort());
    assert.throws(() => charmHtml('fa-star'));
});

test('each attendance state keeps the buttons the app listens for', () => {
    assert.match(buildAwardAttendanceHtml('absent-offer', 'Maria'), /data-action="mark-absent"/);
    const back = buildAwardAttendanceHtml('returning', 'Maria');
    for (const action of ['welcome-back', 'mark-present', 'mark-absent']) assert.ok(back.includes(`data-action="${action}"`), action);
    assert.match(buildAwardAttendanceHtml('away-today', 'Maria'), /data-action="mark-present"/);
    assert.doesNotMatch(buildAwardAttendanceHtml('away-no-lesson', 'Maria'), /<button/);
    assert.doesNotMatch(buildAwardAttendanceHtml('away-today', '<b>x</b>'), /<b>x/);
});
});

describe('Award stage', () => {
const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

test('with nobody on stage, things show at once', () => {
    let shown = 0;
    whenStageClears(() => { shown += 1; });
    assert.equal(shown, 1);
});

test('a level-up waits for the reserved stage and for the scene that follows it', async () => {
    const said = [];
    const reserved = takeStage();
    whenStageClears(() => said.push('level-up'));
    const scene = takeStage();
    reserved();
    await tick();
    assert.deepEqual(said, []);
    scene();
    scene();
    await tick();
    assert.deepEqual(said, ['level-up']);
});

test('a scene that never leaves cannot hold the others for ever', async () => {
    let shown = false;
    takeStage(5);
    whenStageClears(() => { shown = true; });
    // The guard timer does not keep Node alive by itself, so wait with one that does.
    await new Promise((resolve) => setTimeout(resolve, 40));
    assert.ok(shown);
});

test('a later scene releasing first cannot clear the stage while an earlier scene still holds it', async () => {
    const first = takeStage();
    const second = takeStage();
    let shown = 0;
    whenStageClears(() => { shown += 1; });
    second();
    await tick();
    assert.equal(shown, 0);
    first();
    await tick();
    assert.equal(shown, 1);
});

test('the Teacher Boon window hands over to its scene and holds the stage while it saves', async () => {
    const { readFileSync } = await import('node:fs');
    const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
    const submit = read('ui/modals/teacherBoon.js').match(/async function submitTeacherBoon\(\) \{[\s\S]*?\n\}/)[0];
    assert.ok(submit.indexOf('takeStage(') < submit.indexOf('await awardTeacherBoon('));
    assert.ok(submit.indexOf('await awardTeacherBoon(') < submit.indexOf('await playGift()'));
    assert.match(submit, /finally \{\s*leaveStage\(\);/);
    // The meadow and the window's own drawing can be on the page together: no shared ids.
    const { boonMeadowSvg } = await import('../ui/boonMeadow.mjs');
    const { meadowSceneSvg, balloonSvg } = await import('../ui/modals/heroBoonView.mjs');
    const ids = (svg) => [...svg.matchAll(/id="([^"]+)"/g)].map((m) => m[1]);
    const window = new Set([...ids(meadowSceneSvg()), ...ids(balloonSvg())]);
    assert.ok(ids(boonMeadowSvg()).every((id) => !window.has(id)));
});
});

describe('Award wave', () => {
const VIRTUES = ['teamwork', 'creativity', 'respect', 'focus'];
const view = { width: 1366, height: 650 };
const origin = { x: 700, y: 480 };
const clouds = [{ x: 1200, y: 100 }, { x: 760, y: 480 }, { x: 200, y: 480 }];
const plan = (virtue, more = {}) => planWave({ virtue, origin, view, clouds, ...more });
const shift = (frame) => frame.transform.match(/translate\(([-\d.]+)px, ([-\d.]+)px\)/).slice(1).map(Number);

test('only three stars with a virtue send a wave, and never in a fast run or with reduced motion', () => {
    assert.deepEqual([1, 2, 3].map((stars) => planAwardShow({ stars, virtue: true }).wave), ['', '', 'full']);
    assert.equal(planAwardShow({ stars: 3 }).wave, '');
    assert.equal(planAwardShow({ stars: 3, virtue: true, lite: true }).wave, 'light');
    assert.equal(planAwardShow({ stars: 1, virtue: true, lite: true }).wave, '');
    assert.equal(planAwardShow({ stars: 3, virtue: true, recent: 6 }).wave, '');
    assert.equal(planAwardShow({ stars: 3, virtue: true, reduced: true }).wave, '');
    assert.ok(countShowLayers(planAwardShow({ stars: 3, virtue: true })) <= 15);
    assert.equal(planWave({ virtue: 'constructor', origin, view }), null);
    assert.equal(hasWave(undefined), false);
});

test('the wave leaves with the great chord', () => {
    const chord = awardScore('award_3_focus').notes.find((n) => n.i === 'crash');
    assert.equal(chord.t * 1000, WAVE_START_MS);
});

test('near clouds move first and most, and every cloud comes straight back', () => {
    for (const virtue of VIRTUES) {
        const { radius, travel, pushes } = plan(virtue);
        assert.ok(radius >= Math.hypot(700, 480), 'it reaches the far corner');
        assert.equal(pushes[0].index, 1);
        for (let i = 1; i < pushes.length; i += 1) {
            assert.ok(pushes[i].delay > pushes[i - 1].delay && pushes[i].strength < pushes[i - 1].strength);
        }
        for (const { delay, duration, frames } of pushes) {
            assert.ok(delay + duration <= travel + 1000 && duration <= 1000);
            assert.equal(frames[0].transform, frames.at(-1).transform);
            assert.deepEqual(shift(frames[0]), [0, 0]);
            assert.ok(Math.max(...frames.map((f) => Math.hypot(...shift(f)))) <= 26, 'a small swoosh: buttons stay under the finger');
        }
    }
});

test('clouds are pushed away from the hero; focus draws them in first; no two virtues move alike', () => {
    const left = (virtue) => plan(virtue).pushes.find((p) => p.index === 2).frames.map((f) => shift(f)[0]);
    for (const virtue of ['teamwork', 'creativity', 'respect']) assert.ok(left(virtue)[1] < 0, virtue);
    assert.ok(left('focus')[1] > 0 && left('focus')[2] < 0);
    assert.equal(new Set(VIRTUES.map((v) => JSON.stringify(plan(v).pushes[0].frames))).size, 4);
});

test('a full board moves only the nearest clouds', () => {
    const many = Array.from({ length: 30 }, (_, i) => ({ x: i * 40, y: 300 }));
    assert.equal(plan('teamwork', { clouds: many }).pushes.length, WAVE_MAX_CLOUDS);
    assert.doesNotMatch(JSON.stringify(plan('teamwork', { clouds: [origin] })), /NaN|null/);
});
});

describe('Award wind plan', () => {
const grid = [0, 1, 2, 3, 4, 5].map((n) => ({ left: 40 + (n % 3) * 430, top: 150 + Math.floor(n / 3) * 470, width: 420, height: 440 }));
const read = (frame) => {
    if (frame.transform === 'none') return { x: 0, y: 0, turn: 0, scale: 1 };
    const [x, y, turn, scale] = frame.transform.match(/-?\d+(\.\d+)?/g).map(Number);
    return { x, y, turn, scale };
};

test('clouds fly in from the left, a little past their place, and land exactly on it', () => {
    grid.forEach((box, n) => {
        const frames = windInKeyframes(box, n, 1366);
        const path = frames.map(read);
        assert.ok(path[0].x < -300, 'starts well to the left');
        assert.equal(frames[0].opacity, 0, 'out of sight until the breeze has it');
        const past = Math.max(...path.map((p) => p.x));
        assert.ok(past > 4 && past < 60, `swings gently past its place (${past})`);
        assert.deepEqual(frames.at(-1), { transform: 'none', opacity: 1 });
        assert.ok(Math.abs(path.at(-2).x) < 3 && Math.abs(path.at(-2).y) < 1 && Math.abs(path.at(-2).turn) < 0.3, 'no snap at the end');
    });
});

test('the flight is one soft curve: speed never jumps from one moment to the next', () => {
    grid.forEach((box, n) => {
        const path = windInKeyframes(box, n, 1366).map(read);
        const steps = path.slice(1).map((p, i) => p.x - path[i].x);
        const span = Math.abs(path[0].x);
        steps.slice(1).forEach((s, i) => assert.ok(Math.abs(s - steps[i]) < span * 0.05, `cloud ${n}, moment ${i}`));
    });
});

test('the furthest cloud of a row sets off first and nobody waits long', () => {
    const waits = windInDelays(grid);
    assert.equal(Math.min(...waits), 0);
    assert.ok(waits[2] < waits[1] && waits[1] < waits[0]);
    const crowd = Array.from({ length: 30 }, (_, n) => ({ left: (n % 3) * 430, top: Math.floor(n / 3) * 470, width: 420, height: 440 }));
    assert.ok(Math.max(...windInDelays(crowd)) <= WIND_TIMES.longestWait);
    assert.deepEqual(windInDelays([]), []);
});

test('the breeze takes every cloud away before the new ones are drawn', () => {
    grid.forEach((box, n) => {
        const { delay, to } = windOut(box, n, 1366);
        assert.ok(delay >= 0 && delay <= WIND_TIMES.outSpread);
        assert.equal(to.opacity, 0);
        assert.ok(read(to).x > 0, 'the same way the new ones travel');
    });
    assert.ok(WIND_TIMES.out + WIND_TIMES.outSpread <= WIND_TIMES.away + 50);
});
});

describe('Star tiers', () => {
const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const css = read('styles/star_tiers.css');

test('each drawing holds exactly as many gold stars as it stands for', () => {
    for (const n of [1, 2, 3]) assert.equal(STAR_TIER_BODIES[n].match(/fill="#ffd43b"/g).length, n);
});

test('only whole awards of one, two or three have a drawing', () => {
    for (const n of [0, 0.5, 1.5, 4, null, undefined, 'toString']) {
        assert.equal(isStarTier(n), false);
        assert.equal(starTierHtml(n, '★'), '★');
    }
    assert.match(starTierHtml('2'), /^<i class="gcq-ti" data-tier="2" aria-hidden="true"><svg/);
});

test('the drawings carry no ids and every moving part has a movement of its own', () => {
    const all = Object.values(STAR_TIER_BODIES).join('');
    assert.doesNotMatch(all, /url\(|\sid="|NaN|undefined/);
    for (const [part] of all.matchAll(/gcq-st-[a-z]+/g)) assert.match(css, new RegExp(`\\.${part} \\{ animation:`), part);
    const names = [...css.matchAll(/@keyframes ([\w-]+)/g)].map((m) => m[1]);
    for (const [, used] of css.matchAll(/animation: (gcq-[\w-]+)/g)) assert.ok(names.includes(used), used);
    for (const file of readdirSync(new URL('../styles', import.meta.url)).filter((f) => f.endsWith('.css') && f !== 'star_tiers.css')) {
        for (const name of names) assert.ok(!read(`styles/${file}`).includes(`@keyframes ${name} `), `${name} also in ${file}`);
    }
    assert.match(css, /prefers-reduced-motion: reduce/);
});

test('the buttons, the seal, the Wand and the projector ribbon wear them', () => {
    const buttons = buildAwardFinaleHtml({});
    const sheet = awardSheetHtml({ id: 's', first: 'Maria', name: 'Maria' }, { reason: 'focus' });
    for (const n of [1, 2, 3]) {
        assert.ok(buttons.includes(`data-tier="${n}"`));
        assert.ok(sheet.includes(`data-tier="${n}"`));
        assert.ok(starRibbonHtml({ name: 'Maria', stars: n, reason: 'focus' }).includes(`data-tier="${n}"`));
    }
    const seal = (today) => buildAwardFinaleHtml({ id: 's', today, todayReason: 'focus', locked: true });
    assert.match(seal(3), /aw-seal__tier[^>]*><i class="gcq-ti" data-tier="3"/);
    assert.match(seal(4), /aw-seal__row/);
    assert.doesNotMatch(seal(1.5), /gcq-ti/);
});
});

describe('Power icons', () => {
const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const css = read('styles/power_icons.css');

test('each power has one drawn icon; other reasons keep their glyph', () => {
    assert.deepEqual([...POWER_KEYS].sort(), ['creativity', 'focus', 'respect', 'teamwork']);
    for (const key of POWER_KEYS) assert.match(powerIconHtml(key, 'fa-star'), new RegExp(`^<i class="gcq-pi" data-power="${key}" aria-hidden="true"><svg`));
    assert.equal(powerIconHtml('teacher_boon', 'fa-gift'), '<i class="fas fa-gift" aria-hidden="true"></i>');
    assert.equal(powerIconHtml(undefined), '');
    assert.equal(isPower('toString'), false);
});

test('icons carry no ids: the same one is on the page many times', () => {
    for (const [key, body] of Object.entries(POWER_ICON_BODIES)) assert.doesNotMatch(body, /url\(|\sid="|NaN|undefined/, key);
});

test('every moving part has a movement, and movements belong to this sheet alone', () => {
    const parts = new Set([...Object.values(POWER_ICON_BODIES).join('').matchAll(/gcq-pw-[a-z-]+/g)].map((m) => m[0]));
    for (const part of parts) assert.match(css, new RegExp(`\\.${part} \\{ animation:`), `${part} never moves`);
    const names = [...css.matchAll(/@keyframes ([\w-]+)/g)].map((m) => m[1]);
    for (const [, used] of css.matchAll(/animation: (gcq-[\w-]+)/g)) assert.ok(names.includes(used), used);
    for (const file of readdirSync(new URL('../styles', import.meta.url)).filter((f) => f.endsWith('.css') && f !== 'power_icons.css')) {
        for (const name of names) assert.ok(!read(`styles/${file}`).includes(`@keyframes ${name}`), `${name} also in ${file}`);
    }
    assert.match(css, /prefers-reduced-motion: reduce/);
});

test('Award Stars wears them on the four buttons and on the seal', () => {
    const buttons = buildAwardVirtuesHtml({});
    for (const key of POWER_KEYS) assert.ok(buttons.includes(`data-power="${key}"`), key);
    assert.match(buildAwardFinaleHtml({ id: 's', firstName: 'Maria', today: 2, todayReason: 'respect', locked: true }), /aw-seal__gem[^>]*><i class="gcq-pi" data-power="respect"/);
});

test('a campfire lamp knows which power it tells of', () => {
    const { moments } = readCampfireDay({ awards: [{ reason: 'focus', stars: 1 }] });
    assert.equal(powerOfMoment(moments[0]), 'focus');
    assert.equal(powerOfMoment({ text: 'We played a quiz' }), '');
});
});
