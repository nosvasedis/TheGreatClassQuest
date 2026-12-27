import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (relativePath) => fs.readFileSync(path.join(rootDir, relativePath), 'utf8');

test('createClass assigns the chosen teacher instead of always using the signed-in user', () => {
    const classes = read('db/actions/classes.js');
    assert.match(classes, /normalizeCreatedBy/);
    assert.match(classes, /createdBy:\s*owner/);
    assert.match(classes, /showClassCreationLimitIfNeeded\(teacherUid\)/);
    assert.match(classes, /deleteEmptyClass/);
    assert.doesNotMatch(classes, /createdBy: \{ uid: state\.get\('currentUserId'\), name: state\.get\('currentTeacherName'\) \}/);
});

test('createStudent stamps the class teacher, not the signed-in secretary', () => {
    const students = read('db/actions/students.js');
    assert.match(students, /export async function createStudent/);
    assert.match(students, /createdBy:\s*owner/);
    assert.match(students, /withActiveStudentYear/);
    assert.match(students, /withActiveScoreYear/);
    assert.match(students, /SCORE_DEFAULTS/);
    assert.match(students, /await createStudent\(\{/);
    assert.match(students, /uid: state\.get\('currentUserId'\)/);
});

test('the teacher list for the class desk is school-scoped on the server', () => {
    const functions = read('functions/index.js');
    assert.match(functions, /exports\.listSchoolTeachers = callable/);
    assert.match(functions, /requireCanonicalSecretaryCaller\(await requireAuthedCaller\(request\)\)/);
    assert.match(functions, /resolveProfileSchoolId\(profileDoc\.data\(\)\) === schoolId/);
});
