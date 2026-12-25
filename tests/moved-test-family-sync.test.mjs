// A test moved to a make-up lesson is saved as a new homework doc. The server skips any doc already
// marked as sent (familySync 'done'), so the copy must not carry the old doc's mark.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');

test('a moved test is sent to the families again', () => {
    assert.match(read('functions/index.js'), /assignment\.familySync\?\.status === 'done'\) return \{ skipped: 'done' \}/);
    assert.match(read('db/actions/lessonChanges.js'), /const \{ id, familySync: _sentBefore, \.\.\.rest \} = test;/);
});
