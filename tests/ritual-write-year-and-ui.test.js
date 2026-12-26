import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (relativePath) => fs.readFileSync(path.join(rootDir, relativePath), 'utf8');

function welcomeBackBlock() {
  const listeners = read('ui/core/listeners.js');
  assert.ok(listeners.includes("dataset.action === 'welcome-back'"), 'welcome-back handler is missing');
  assert.match(listeners, /import\('\.\.\/\.\.\/features\/welcomeBackAward\.js'\)/);
  const src = read('features/welcomeBackAward.js');
  const block = src.split('export async function giveWelcomeBack')[1];
  assert.ok(block, 'giveWelcomeBack is missing');
  return block;
}

function teacherBoonAwardFn() {
  const src = read('features/boons.js');
  const fn = src.split('export async function awardTeacherBoon')[1];
  assert.ok(fn, 'awardTeacherBoon is missing');
  return fn.split('\nexport ')[0];
}

function lockInSentenceFn() {
  const src = read('features/storyWeaver.js');
  const fn = src.split('export async function handleLockInSentence')[1];
  assert.ok(fn, 'handleLockInSentence is missing');
  return fn.split('\nexport ')[0];
}

test('Welcome Back tags award_log and today_stars with the active school year', () => {
  const block = welcomeBackBlock();
  assert.match(block, /transaction\.set\(\s*logRef\s*,\s*withSchoolYear\(/);
  assert.match(block, /transaction\.set\(\s*todayStarsRef\s*,\s*withSchoolYear\(/);
  assert.match(read('features/welcomeBackAward.js'), /withSchoolYear/);
});

test('Teacher Boon tags its award_log with the active school year', () => {
  const fn = teacherBoonAwardFn();
  assert.match(fn, /transaction\.set\(\s*logRef\s*,\s*withSchoolYear\(/);
});

test('ceremony.js imports getDoc from the Firebase adapter', () => {
  const ceremony = read('features/ceremony.js');
  assert.match(
    ceremony,
    /import \{[^}]*\bgetDoc\b[^}]*\} from '\.\.\/firebase\.js'/
  );
});

test('Story Weaver first commits an owned class parent, then the chapter and active-year bonus', async () => {
  const { commitStoryPage } = await import('../features/trainingGrounds/storyCommit.mjs');
  const fn = lockInSentenceFn();
  assert.match(fn, /storyRef: storyDocRef, pageRef: newHistoryDoc, classRef, classId, mayNeedParent: !storyDocExists/);
  assert.match(fn, /yearKey: state.getActiveSchoolYearKey\(\)/);
  const c = { id: 'class' }, story = { id: 'class' }, page = { id: 'page' };
  const teacher = { uid: 'teacher', name: 'Teacher' }, year = '2026-2027';
  const docs = new Map([[c, { trainingGrounds: { story: { rounds: 1, lastCountedDate: '01-10-2026' } } }]]);
  const commits = [];
  const run = async (fn) => {
    const changes = new Map();
    const out = await fn({
      get: async (ref) => ({ exists: () => docs.has(ref), data: () => docs.get(ref) }),
      set(ref, value) {
        if (ref === page) assert.deepEqual(docs.get(story), { createdBy: teacher }, 'the parent must already be committed');
        changes.set(ref, value);
      },
      update: (ref, fields) => changes.set(ref, { ...docs.get(ref), ...fields })
    });
    for (const [ref, value] of changes) docs.set(ref, value);
    commits.push([...changes.keys()]);
    return out;
  };
  await commitStoryPage({ run, storyRef: story, pageRef: page, classRef: c, classId: c.id, teacher, mayNeedParent: true,
    expectedPage: '', expectedSentence: '', sentence: 'Our new story', word: 'story', today: '02-10-2026', now: 1,
    students: [{ id: 'hero', classId: c.id }], attendance: [], yearKey: year });
  assert.deepEqual(commits[0], [story]);
  assert.deepEqual(new Set(commits[1]), new Set([story, page, c]));
  assert.equal(docs.get(c)['trainingPending.story.r2'].yearKey, year);
  assert.equal(docs.get(story).currentPageId, page.id);
});

test('saving an avatar refreshes Award Stars, Students, and Home', () => {
  const avatar = read('features/avatar.js');
  const saveFn = avatar.split('export async function handleSaveAvatar')[1]?.split('export async function handleDeleteAvatar')[0];
  assert.ok(saveFn, 'handleSaveAvatar is missing');
  assert.match(avatar, /renderAwardStarsStudentList/);
  assert.match(avatar, /renderManageStudentsTab/);
  assert.match(avatar, /renderHomeTab/);
  assert.match(saveFn, /refreshVisibleStudentPortraits\(/);
});
