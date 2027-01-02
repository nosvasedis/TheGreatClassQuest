import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import fs, { readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { joinGaps } from '../utils/gapLine.mjs';
import { readFileSync, ROOT } from './helpers/source.mjs';

// Every window must be able to leave softly. The trap this looks for: a window opens with `animation: x 0.4s both`,
// which goes on holding opacity and transform after it has finished, so the `opacity: 0` of its leaving class does
// nothing and the window blinks out in one frame. Use `backwards` for the opening, or give the leaving its own animation.
describe('Window exits', () => {
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const cssFiles = (dir) => fs.readdirSync(path.join(root, dir), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? cssFiles(`${dir}/${e.name}`) : e.name.endsWith('.css') ? [`${dir}/${e.name}`] : []));

/** Flat list of { selector, body } (rules inside @media too) and the keyframes by name. */
function readRules(css) {
    const rules = []; const frames = new Map(); const open = []; let from = 0;
    const text = css.replace(/\/\*[\s\S]*?\*\//g, '');
    for (let i = 0; i < text.length; i += 1) {
        const ch = text[i];
        if (ch === ';' && !open.some((o) => !o.at)) from = i + 1;
        else if (ch === '{') { const head = text.slice(from, i).trim(); open.push({ head, start: i + 1, at: head.startsWith('@') }); from = i + 1; }
        else if (ch === '}') {
            const block = open.pop(); if (!block) continue;
            const body = text.slice(block.start, i);
            const inside = open.find((o) => o.head.startsWith('@keyframes'));
            if (block.head.startsWith('@keyframes')) frames.set(block.head.split(/\s+/)[1], body);
            else if (!block.at && !inside) rules.push({ selector: block.head, body, media: open.map((o) => o.head).join(' ') });
            from = i + 1;
        }
    }
    return { rules, frames };
}

const LEAVING = /\.(?:is-leaving|is-closing|is-exiting|is-gone|is-out|is-parting|is-lifting|[\w-]+--(?:closing|leaving|exit))(?![\w-])/g;
const parts = (text, at) => { const out = []; let depth = 0; let now = ''; for (const ch of text) { if (ch === '(') depth += 1; if (ch === ')') depth -= 1; if (!depth && at.test(ch)) { out.push(now); now = ''; } else now += ch; } return [...out, now].map((s) => s.trim()).filter(Boolean); };
const subject = (selector) => parts(selector, /[\s>+~]/).at(-1) || '';
// ::before and ::after are boxes of their own.
const pseudo = (compound) => compound.match(/::[\w-]+/)?.[0] || '';
const names = (compound) => (compound.replace(/:not\([^)]*\)/g, '').match(/[.#][\w-]+/g) || []);
const moves = (body) => new Set([...body.matchAll(/(?:^|[;{\s])(opacity|transform)\s*:/g)].map((m) => m[1]));

function heldExits(sources) {
    const read = sources.map(([file, css]) => ({ file, ...readRules(css) }));
    const frames = new Map(read.flatMap((r) => [...r.frames]));
    const all = read.flatMap((r) => r.rules.flatMap((rule) => parts(rule.selector, /,/).map((selector) => ({ ...rule, file: r.file, selector }))));
    const held = all.flatMap((r) => {
        const value = r.body.match(/(?:^|[;\s])animation\s*:([^;]+)/)?.[1] || '';
        // An `.is-entering` opening is taken off before the leaving starts.
        if (r.selector.match(LEAVING) || /\.is-entering\b/.test(r.selector) || /reduced-motion/.test(r.media)) return [];
        const kept = new Set(parts(value, /,/).filter((one) => /\b(?:both|forwards)\b/.test(one)).flatMap((one) => one.split(/\s+/)).flatMap((word) => [...moves(frames.get(word) || '')]));
        const own = names(subject(r.selector));
        return kept.size && own.length ? [{ ...r, kept, own, box: pseudo(subject(r.selector)) }] : [];
    });
    const faults = [];
    for (const r of all) {
        if (!r.selector.match(LEAVING) || /reduced-motion/.test(r.media)) continue;
        const wants = moves(r.body); if (!wants.size) continue;
        const bare = r.selector.replace(LEAVING, '');
        const mine = names(subject(bare)); const box = pseudo(subject(bare));
        // A leaving animation of its own takes over. `animation: none` does not: the transition still never starts.
        if (all.some((o) => o.selector === r.selector && /(?:^|[;\s])animation(?:-name)?\s*:(?!\s*none)/.test(o.body))) continue;
        const by = held.find((h) => h.box === box && h.own.every((n) => mine.includes(n)) && [...wants].some((w) => h.kept.has(w)));
        if (by) faults.push(`${r.file}: "${r.selector}" is held by "${by.selector}" (${by.file})`);
    }
    return faults;
}

test('the check itself sees a held window and leaves a good one alone', () => {
    const frames = '@keyframes in-a { from { opacity: 0; } }';
    assert.equal(heldExits([['a.css', `${frames} .box { animation: in-a 0.3s ease both; } .box.is-leaving { opacity: 0; transition: opacity 0.3s; }`]]).length, 1);
    assert.equal(heldExits([['a.css', `${frames} .box { animation: in-a 0.3s ease backwards; } .box.is-leaving { opacity: 0; }`]]).length, 0);
    assert.equal(heldExits([['a.css', `${frames} .box { animation: in-a 0.3s both; } .box.is-leaving { animation: out 0.3s both; opacity: 0; }`]]).length, 0);
    assert.equal(heldExits([['a.css', `${frames} .box { animation: in-a 0.3s both; } .box.is-leaving { animation: none; opacity: 0; transition: opacity 0.3s; }`]]).length, 1);
});

test('no opening animation holds a window while it tries to leave', () => {
    const files = ['styles', 'features', 'mobile/styles'].flatMap(cssFiles);
    assert.ok(files.length > 150);
    assert.deepEqual(heldExits(files.map((f) => [f, readFileSync(path.join(root, f), 'utf8')])), []);
});
});

describe('Design tokens', () => {
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => readFileSync(path.join(root, rel), 'utf8').replace(/\r\n/g, '\n');

function cssFiles(dir) {
    const out = [];
    for (const entry of fs.readdirSync(path.join(root, dir), { withFileTypes: true })) {
        const rel = `${dir}/${entry.name}`;
        if (entry.isDirectory()) out.push(...cssFiles(rel));
        else if (entry.name.endsWith('.css')) out.push(rel);
    }
    return out;
}

const TOKENS = {
    "'Fredoka One','Fredoka',sans-serif": '--gcq-font-title',
    "'Fredoka',sans-serif": '--gcq-font-display',
    "'Open Sans',sans-serif": '--gcq-font-body',
    "'Lora',Georgia,serif": '--gcq-font-serif',
    "'Cinzel',serif": '--gcq-font-rune',
    "'Caveat',cursive": '--gcq-font-hand',
};
const norm = (value) => value.replace(/"/g, "'").replace(/\s*,\s*/g, ',').replace(/\s*!important\s*$/, '').trim();

test('style.css loads the shared tokens before every other sheet', () => {
    const style = read('style.css');
    const imports = [...style.matchAll(/@import url\('([^']+)'\)/g)].map((m) => m[1]);
    const local = imports.filter((p) => p.startsWith('./styles/') && !p.endsWith('tailwind.css'));
    assert.equal(local[0], './styles/tokens.css');
});

test('tokens.css defines every shared font token', () => {
    const tokens = read('styles/tokens.css');
    for (const [stack, name] of Object.entries(TOKENS)) {
        const m = tokens.match(new RegExp(`${name}:\\s*([^;]+);`));
        assert.ok(m, `${name} is defined`);
        // 'GCQ Line' only holds the underscore, so the gap in a sentence is one unbroken line in every face.
        assert.equal(norm(m[1]), `'GCQ Line',${stack}`, `${name} keeps its stack`);
    }
});

test('sheets use the font tokens instead of repeating the stacks', () => {
    const offenders = [];
    const files = [...cssFiles('styles'), ...cssFiles('mobile/styles'), ...cssFiles('features')]
        .filter((f) => !/styles\/(tokens|tailwind)\.css$/.test(f));
    for (const file of files) {
        const css = read(file).replace(/\/\*[\s\S]*?\*\//g, '');
        for (const m of css.matchAll(/font-family\s*:\s*([^;{}]+)/g)) {
            const token = TOKENS[norm(m[1])];
            if (token) offenders.push(`${file}: use var(${token})`);
        }
    }
    assert.deepEqual(offenders, []);
});
});

describe('Gap line', () => {
test('a gap written with spaces between the underscores becomes one run', () => {
    assert.equal(joinGaps('She _ _ _ _ to school.'), 'She ____ to school.');
    assert.equal(joinGaps('She ___ to school.'), 'She ___ to school.');
    assert.equal(joinGaps('We _ _ home and _ _ _ tea.'), 'We ___ home and ___ tea.');
    assert.equal(joinGaps('snake_case stays'), 'snake_case stays');
    assert.equal(joinGaps(null), '');
});

test('every shared typeface starts with the face that draws underscores joined', () => {
    const css = readFileSync(new URL('../styles/tokens.css', import.meta.url), 'utf8');
    assert.match(css, /font-family: 'GCQ Line';\s+src: url\(data:font\/woff;base64,[^)]+\) format\('woff'\);\s+unicode-range: U\+5F;/);
    const fonts = [...css.matchAll(/--(?:gcq-font-\w+|font-sans|font-serif|default-font-family):\s*([^;]+);/g)];
    assert.ok(fonts.length >= 12);
    fonts.forEach((m) => assert.ok(m[1].startsWith("'GCQ Line'"), m[0]));
});
});

describe('Light motion', () => {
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
});

describe('Award tap safety', () => {
const read = (file) => readFileSync(path.join(ROOT, file), 'utf8').replace(/\r\n/g, '\n');

test('page-wide :has() rules name the full path, so one new element never means searching the whole page', () => {
  for (const file of ['styles/notifications.css', 'styles/family_portal.css', 'styles/team_quest_cards.css', 'styles/award_stars.css', 'styles/award_board.css', 'styles/home_village.css']) {
    const css = read(file).replace(/\/\*[\s\S]*?\*\//g, '');
    assert.doesNotMatch(css, /(^|[\s,])(html|body|main|#app-screen):has\((?!>)/m, file);
  }
});
});

describe('Bottom nav night', () => {
const root = path.resolve(ROOT);
const read = (file) => readFileSync(path.join(root, file), 'utf8');

test('every teacher nav tab gets its own cloud shape', () => {
  const css = read('styles/nav.css');
  const nav = read('templates/app/nav.js');
  const tabs = [...nav.matchAll(/\{ tab: '([a-z-]+)'/g)].map((m) => m[1]);
  assert.equal(tabs.length, 10);
  assert.match(nav, /class="nav-button nav-color-\$\{t\.color\}[^"]*" data-tab="\$\{t\.tab\}"/);
  assert.match(nav, /<span class="nav-cloud" aria-hidden="true"><\/span>/, 'every cloud button renders its cloud body');

  const shapes = new Set();
  for (const tab of tabs) {
    const rule = css.match(
      new RegExp(`#bottom-nav-bar \\.nav-button\\[data-tab="${tab}"\\]\\s*\\{\\s*--cloud-shape:\\s*(url\\("[^"]+"\\))`),
    );
    assert.ok(rule, `${tab} needs a --cloud-shape`);
    shapes.add(rule[1]);
  }
  assert.equal(shapes.size, tabs.length, 'cloud shapes must all differ');
});
});
