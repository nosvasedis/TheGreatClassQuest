import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (relativePath) => fs.readFileSync(path.join(rootDir, relativePath), 'utf8');

test('guild house display keeps membership and never looks up a missing allGuilds state list', async () => {
    const { getGuildHouseDisplay } = await import('../features/guilds.js');

    const assigned = getGuildHouseDisplay('grizzly_might');
    assert.equal(assigned.assigned, true);
    assert.equal(assigned.name, 'Grizzly Might');
    assert.match(assigned.label, /Grizzly Might/);
    assert.equal(assigned.description, 'Active House Member');

    const empty = getGuildHouseDisplay(null);
    assert.equal(empty.assigned, false);
    assert.equal(empty.label, 'Unassigned');
    assert.equal(empty.description, 'No guild assigned yet');

    const modal = read('ui/modals/student.js');
    assert.doesNotMatch(modal, /allGuilds/);
});

test('passport layout keeps every element the modal code and save path read', () => {
    const template = read('templates/modals/student.js');
    const modal = read('ui/modals/student.js');
    const actions = read('db/actions/students.js');
    const editBlock = template.split('id="edit-student-modal"')[1].split('id="award-note-modal"')[0];
    const ids = new Set();
    for (const source of [modal.split('export function openEditStudentModal')[1].split('export async function openQuestAssignmentModal')[0], actions]) {
        for (const [, id] of source.matchAll(/getElementById\('((?:edit-student|lookup-nameday|hero-class-tier)[^']*)'\)/g)) ids.add(id);
    }
    assert.ok(ids.size > 30);
    for (const id of ids) {
        if (id === 'edit-student-modal') continue;
        assert.match(editBlock, new RegExp(`id="${id}"`), `missing #${id}`);
    }
    // One page, no tab strip: every section is always visible.
    assert.doesNotMatch(editBlock, /edit-student-tab-btn/);
    assert.doesNotMatch(editBlock, /edit-student-tab-panel[^"]*\bhidden\b/);
    assert.match(read('style.css'), /styles\/student_profile\.css/);
});
