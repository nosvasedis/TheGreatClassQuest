import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEFAULT_ORIGIN, PRESS_FRESH_MS, modalOrigin, tabDirection } from '../ui/motionCore.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const view = { width: 1000, height: 800 };

test('a window leans in from the side that was pressed', () => {
    const left = modalOrigin({ x: 0, y: 0, at: 100 }, view, 200);
    const right = modalOrigin({ x: 1000, y: 800, at: 100 }, view, 200);
    assert.ok(left.x < 0 && left.y < 0);
    assert.deepEqual(right, { x: -left.x, y: -left.y });
    assert.deepEqual(modalOrigin({ x: 500, y: 400, at: 100 }, view, 200), { x: 0, y: 0 });
});

test('no press, an old press or odd numbers fall back to a short lift', () => {
    const press = { x: 10, y: 10, at: 0 };
    assert.deepEqual(modalOrigin(null, view, 0), DEFAULT_ORIGIN);
    assert.deepEqual(modalOrigin(press, view, PRESS_FRESH_MS + 1), DEFAULT_ORIGIN);
    assert.deepEqual(modalOrigin(press, { width: 0, height: 0 }, 10), DEFAULT_ORIGIN);
    assert.deepEqual(modalOrigin({ x: NaN, y: 1, at: 0 }, view, 10), DEFAULT_ORIGIN);
});

test('a tab arrives from its own side of the bar', () => {
    const bar = ['home', 'award', 'shop'];
    assert.equal(tabDirection(bar, 'home', 'shop'), 1);
    assert.equal(tabDirection(bar, 'shop', 'award'), -1);
    assert.equal(tabDirection(bar, 'home', 'options'), 0);
    assert.equal(tabDirection(bar, undefined, 'home'), 0);
});

function cssFiles(dir) {
    return fs.readdirSync(path.join(root, dir), { withFileTypes: true }).flatMap((entry) => {
        const rel = `${dir}/${entry.name}`;
        if (entry.isDirectory()) return cssFiles(rel);
        return entry.name.endsWith('.css') ? [rel] : [];
    });
}

// Keyframe names are global. Most sheets load with their screen, so two sheets sharing a name
// means opening one screen changes the motion of another until the page is reloaded.
test('no two stylesheets define the same animation name', () => {
    const owner = new Map();
    const clashes = [];
    for (const file of ['styles', 'features', 'mobile/styles'].flatMap(cssFiles)) {
        const css = fs.readFileSync(path.join(root, file), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
        for (const name of new Set([...css.matchAll(/@keyframes\s+([\w-]+)/g)].map((m) => m[1]))) {
            if (owner.has(name)) clashes.push(`${name}: ${owner.get(name)} and ${file}`);
            else owner.set(name, file);
        }
    }
    assert.deepEqual(clashes, []);
});
