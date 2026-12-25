import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { checkYearJourneyLinks } from '../docs/product/guidebook/year-journey-view.mjs';
import { EL_CHAPTERS } from '../docs/product/guidebook/el-chapters.mjs';

const at = (path) => new URL(`../docs/product/${path}`, import.meta.url);

test('every "Your Year of Quest" link of the handbook points at a heading that exists', () => {
    // The online handbook refuses to build when a heading is renamed and its link is not.
    const build = fs.readFileSync(at('guidebook/build.mjs'), 'utf8');
    const list = build.slice(build.indexOf('const CHAPTERS = ['), build.indexOf('];', build.indexOf('const CHAPTERS = [')));
    const chapters = [...list.matchAll(/id: '([^']+)'[^}]*?file: '([^']+)'/g)].map(([, id, file]) => ({
        id, en: fs.readFileSync(at(file), 'utf8'), el: EL_CHAPTERS[file] || '',
    }));
    assert.ok(chapters.length > 10);
    assert.deepEqual(checkYearJourneyLinks(chapters), []);
});
