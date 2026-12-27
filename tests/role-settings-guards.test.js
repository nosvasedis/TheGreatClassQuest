import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

test('teacher signup and authority never depend on the retired schoolAdmin flag', () => {
  const profile = read('db/userProfiles.js');
  const roles = read('utils/roles.js');
  const state = read('state.js');
  assert.doesNotMatch(profile, /schoolAdmin/);
  assert.doesNotMatch(roles, /schoolAdmin/);
  assert.doesNotMatch(state, /schoolAdmin/);
});

test('former students are never deleted by themselves', () => {
  assert.match(read('functions/index.js'), /const AUTO_PURGE_LEFT_STUDENTS = false;/);
});
