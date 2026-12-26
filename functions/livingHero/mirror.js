'use strict';

// functions/livingHero/mirror.js: the Mirror of Many Faces. A child changes their own hero once at home, in the
// Family Portal. The browser sends only choices; the server checks them, paints the portrait and, in one
// transaction, publishes the hero and takes exactly one Mirror out of the satchel.
const crypto = require('node:crypto');

const MIRROR_ID = 'leg_mirror';
const isMirror = (item) => item?.id === MIRROR_ID;
const countMirrors = (inventory) => (Array.isArray(inventory) ? inventory.filter(isMirror).length : 0);
const REMEMBER = 12;

function createMirrorHandlers({ db, FieldValue, HttpsError, dataRoot, requireLinkedParent, requireFeatureEnabled, allInOrder, familySatchel, paintPortrait, savePortrait, dropPortrait }) {
  const refs = (studentId) => ({
    student: db.doc(`${dataRoot()}/students/${studentId}`),
    score: db.doc(`${dataRoot()}/student_scores/${studentId}`),
    snapshot: db.doc(`${dataRoot()}/parent_snapshots/${studentId}`)
  });
  /** Only the child this family login belongs to. A request that names another child is refused. */
  async function enter(request) {
    const [{ studentId }] = await allInOrder([requireLinkedParent(request), requireFeatureEnabled('parentAccess'), requireFeatureEnabled('eliteAI')]);
    const asked = String(request.data?.studentId || '').trim();
    if (asked && asked !== studentId) throw new HttpsError('permission-denied', 'This Mirror belongs to another child.');
    return studentId;
  }
  const refuse = (reason, message, more = {}) => new HttpsError('failed-precondition', message, { reason, ...more });
  const face = (student) => ({ avatar: student.avatar || null, hero: student.livingHero && student.avatar === student.livingPortrait ? student.livingHero : null });
  const used = (score, op) => (Array.isArray(score.mirrorSaves) ? score.mirrorSaves : []).includes(op);

  /** What the hero may show: the child's class, level and guild, the legendary treasures in the satchel, the clothes and treasures bought in the Market, and the stars of this year. */
  const records = (student, score, treasuresOf) => ({
    standing: { heroClass: student.heroClass || '', heroLevel: Number(score.heroLevel) || 0, guildId: student.guildId || '' },
    owned: [...new Set((Array.isArray(score.inventory) ? score.inventory : []).map((item) => String(item?.id || '')).filter((id) => id.startsWith('leg_')))],
    wardrobe: Array.isArray(student.heroWardrobe) ? student.heroWardrobe.map(String) : [],
    treasures: treasuresOf(score.inventory),
    stars: Number(score.totalStars) || 0
  });

  /** Opening the Mirror costs nothing. `done` answers a phone that lost the reply to its last save. */
  async function openFamilyMirror(request) {
    const studentId = await enter(request);
    const at = refs(studentId);
    const [student, score] = await Promise.all([at.student.get(), at.score.get()]);
    if (!student.exists) throw new HttpsError('not-found', 'That student could not be found.');
    const s = score.exists ? score.data() : {};
    const { treasuresOf } = await import('./treasures.mjs');
    const op = String(request.data?.op || '');
    return { ...face(student.data()), ...records(student.data(), s, treasuresOf), mirrors: countMirrors(s.inventory), done: Boolean(op && used(s, op)) };
  }

  async function saveFamilyMirror(request) {
    const studentId = await enter(request);
    const op = String(request.data?.op || '');
    if (!/^[a-z0-9-]{16,64}$/i.test(op)) throw new HttpsError('invalid-argument', 'This save has no number.');
    if (!request.data?.hero || typeof request.data.hero !== 'object' || Array.isArray(request.data.hero)) throw new HttpsError('invalid-argument', 'There is no hero to save.');
    const seen = String(request.data?.seen || '');
    const at = refs(studentId);

    /** The answer when nothing may be written: already saved, no Mirror, or a hero the teacher changed meanwhile. */
    const check = (student, score) => {
      if (!student.exists || !score.exists) throw new HttpsError('not-found', 'That student could not be found.');
      const now = student.data(); const s = score.data();
      if (used(s, op)) return { ...face(now), mirrors: countMirrors(s.inventory), done: true };
      if (!countMirrors(s.inventory)) throw refuse('no-mirror', 'There is no Mirror left in the satchel.');
      if ((now.avatar || '') !== seen) throw refuse('changed', 'The hero was changed at school meanwhile.', face(now));
      return null;
    };
    const first = await Promise.all([at.student.get(), at.score.get()]);
    const before = check(...first);
    if (before) return before;
    // Class clothes, guild things and treasures come from the school's records, never from the phone.
    const { settleHero, heroKey } = await import('./recipe.mjs');
    const hero = settleHero(request.data.hero, ...first.map((snap) => snap.data()));
    const paintedKey = heroKey(hero);

    let picture;
    try {
      picture = await savePortrait(studentId, await paintPortrait(hero), `living-${crypto.randomUUID()}`);
    } catch (error) {
      console.error('Mirror portrait failed:', error?.message || error);
      throw new HttpsError('unavailable', 'The hero could not be painted. The Mirror is still yours.');
    }
    let mine = false;
    try {
      const answer = await db.runTransaction(async (transaction) => {
        mine = false;
        const [student, score] = await Promise.all([transaction.get(at.student), transaction.get(at.score)]);
        const already = check(student, score);
        if (already) return already;
        const now = student.data(); const s = score.data();
        // The student's portrait URL can stay the same while class, rank or privately owned gear changes.
        if (heroKey(settleHero(request.data.hero, now, s)) !== paintedKey) {
          throw refuse('changed', 'The hero was changed at school meanwhile.', face(now));
        }
        const inventory = [...s.inventory]; inventory.splice(inventory.findIndex(isMirror), 1);
        const avatar = picture.avatar; const mirrors = countMirrors(inventory);
        transaction.update(at.student, {
          avatar, livingHero: hero, livingPortrait: avatar,
          portraitBefore: now.avatar && now.avatar !== now.livingPortrait ? now.avatar : now.portraitBefore || null,
          updatedAt: FieldValue.serverTimestamp()
        });
        transaction.update(at.score, { inventory, mirrorSaves: [...(s.mirrorSaves || []), op].slice(-REMEMBER) });
        transaction.set(at.snapshot, { avatar, livingHero: hero, mirrors, satchel: familySatchel(inventory), updatedAt: FieldValue.serverTimestamp() }, { merge: true });
        mine = true;
        return { avatar, hero, mirrors, done: true };
      });
      return answer;
    } finally {
      // Another tab won, or nothing was saved: this picture belongs to nobody.
      if (!mine) await dropPortrait(picture.path).catch(() => {});
    }
  }

  return { openFamilyMirror, saveFamilyMirror };
}

module.exports = { createMirrorHandlers, countMirrors, MIRROR_ID };
