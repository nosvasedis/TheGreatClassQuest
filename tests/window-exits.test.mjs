// Every window must be able to leave softly. The trap this looks for: a window opens with `animation: x 0.4s both`,
// which goes on holding opacity and transform after it has finished, so the `opacity: 0` of its leaving class does
// nothing and the window blinks out in one frame. Use `backwards` for the opening, or give the leaving its own animation.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const cssFiles = (dir) => fs.readdirSync(path.join(root, dir), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? cssFiles(`${dir}/${e.name}`) : e.name.endsWith('.css') ? [`${dir}/${e.name}`] : []));

/** Flat list of { selector, body } (rules inside @media too) and the keyframes by name. */
export function readRules(css) {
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

export function heldExits(sources) {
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
    assert.deepEqual(heldExits(files.map((f) => [f, fs.readFileSync(path.join(root, f), 'utf8')])), []);
});
