import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';

// School computers are weak: a loop that repaints or re-lays the page makes everything stutter, while transform and
// opacity cost almost nothing. Every sheet keeps to those, new ones included. These older sheets do not yet; take a
// name off when its animations are made light, and do not add one.
const HEAVIER = new Set(`anthem_video avatar award_stars base buttons ceremony_arena ceremony_cards ceremony_guild_crown
class_tools diary_book diary_log enlarged_avatar fortunes_wheel fortunes_wheel_fates fortunes_wheel_stage guild_hall
guild_spotlight header_flourish hero_board hero_logs hero_stage hero_stats hero_tokens home home_chronicle_pages
home_quest_road home_roster home_village loading2 misc_end misc_wallpaper nav nav_icons nightfall notifications
occasion_celebration quest_camp quest_map quest_remote roles schedule_rest shop sky_weather sorting_ceremony starfall
student_profile team_quest_phone transitions update_badge wallpaper mobile/chrome mobile/home mobile/motion`.split(/\s+/));
const LIGHT = ['transform', 'opacity', 'translate', 'scale', 'rotate', 'animation-timing-function'];

const sheets = [['styles', ''], ['mobile/styles', 'mobile/']].flatMap(([dir, prefix]) => readdirSync(new URL(`../${dir}/`, import.meta.url))
    .filter((file) => file.endsWith('.css'))
    .map((file) => ({ name: prefix + file.slice(0, -4), css: readFileSync(new URL(`../${dir}/${file}`, import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '') })));

const heavyIn = (css) => [...css.matchAll(/@keyframes\s+([\w-]+)\s*\{((?:[^{}]*\{[^{}]*\})*)/g)].flatMap(([, name, body]) =>
    [...body.matchAll(/[{;]\s*([\w-]+)\s*:/g)].map((m) => m[1]).filter((prop) => !LIGHT.includes(prop)).map((prop) => `${name} moves ${prop}`));

test('animations move by transform and opacity alone', () => {
    assert.deepEqual(heavyIn('@keyframes a { from { left: 0; opacity: 0 } to { transform: none } }'), ['a moves left'], 'the check itself sees a heavy one');
    for (const { name, css } of sheets) if (!HEAVIER.has(name)) assert.deepEqual(heavyIn(css), [], `${name}.css`);
});

test('the list of heavier sheets only names sheets that still need it', () => {
    const heavy = new Set(sheets.filter(({ css }) => heavyIn(css).length).map(({ name }) => name));
    assert.deepEqual([...HEAVIER].filter((name) => !heavy.has(name)), []);
});
