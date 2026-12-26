// features/rescue/rescue.js — The Great Rescue, live: which week is near, every class's part, the ending, the Gold.
// Shared record `world_boss/great_rescue_<rescueId>`: { parts: { <classId>: { steps: { <by>_<day>: { by, name, on, kind, spoke } }, readyAt } },
// tries: { <by>_<day>: { on } }, outcome: 'won' | 'lost' (locked once, after the week's last lesson), outcomeAt }.
// Each teacher's app pays its own classes, once, with a receipt on the class: `rescues.<rescueId>` { season, outcome, partAt, winAt, gold }.
// Rules: rescueCore.mjs, dates: rescueDates.mjs. The stage: ui/modals/rescueStage.js. Nothing here ever opens it by itself.
import { quietly } from '../../utils/runtimeMetrics.js';
import * as state from '../../state.js';
import * as utils from '../../utils.js';
import { db, doc, getDoc, setDoc, onSnapshot, runTransaction, serverTimestamp } from '../../firebase.js';
import { getAwardLogMonthlyStarCredit } from '../awardLogReasonMeta.js';
import { getLiveYearGold, getLiveYearGoldContextFromState } from '../../utils/yearGold.js';
import { dataPath } from '../../utils/tenant.mjs';
import { RESCUE_NAME, FIRST_RESCUE, findRescue, rescueById, rescueOn, rescuesOfYear, addDays, dayKey, startOfDay } from './rescueDates.mjs';
import { planParts, rescueStatus, endingAt, outcomeOf, owedGold, stepKey, daysWords, keepsakesOf } from './rescueCore.mjs';

const SETTLE_MS = 6000;
const DEBOUNCE_MS = 1200;
/** A Rescue that ended this many days ago or less is still checked for Gold that was not paid. */
const CATCH_UP_DAYS = 75;

let started = false;
let startedAt = 0;
let timer = null;
let view = null;
let recordUnsub = null;
let recordFor = '';
const listeners = new Set();
const records = new Map(); // rescueId → record data (missing = not read yet)
const busy = new Set();
const locks = new Map();
const paying = new Map();
const checkedPast = new Map();

const recordRef = (rescueId) => doc(db, dataPath('world_boss'), `great_rescue_${rescueId}`);
const uid = () => state.get('currentUserId') || '';
const scope = () => JSON.stringify([dataPath(), uid(), state.getActiveSchoolYearKey?.()]);
let session = { key: scope() };
function currentSession() {
    const key = scope();
    if (session.key !== key) {
        recordUnsub?.(); recordUnsub = null; recordFor = '';
        records.clear(); checkedPast.clear(); view = null;
        session = { key };
    }
    return session;
}
function assertSession(owner) {
    if (currentSession() !== owner) throw new Error('The Great Rescue: account changed.');
}

export function rescueOptions() {
    return { holidays: state.get('schoolHolidayRanges') || [], closeDate: state.get('schoolYearState')?.closeDate || null, from: FIRST_RESCUE };
}

function schoolClasses() { return (state.get('allSchoolClasses') || []).filter((c) => c?.id && c.status !== 'archived'); }
const isMine = (c) => Boolean(uid() && c?.createdBy?.uid === uid());

function heroCounts() {
    const counts = {};
    (state.get('allStudents') || []).forEach((s) => { if (s?.classId) counts[s.classId] = (counts[s.classId] || 0) + 1; });
    return counts;
}

/** A week nobody played has no ending: the school is never told it lost something it did not try. */
const wasPlayed = (record) => Boolean(Object.keys(record?.parts || {}).length || Object.keys(record?.tries || {}).length);

// ─── The view ────────────────────────────────────────────────────────────────

/** Everything the stage, Home, the projector and the Calendar show, for one Rescue seen from `now`. */
export function buildRescueView(rescue, now = new Date(), record) {
    const owner = currentSession();
    if (!rescue) return null;
    record ??= records.get(rescue.rescueId) || {};
    const classes = schoolClasses();
    const overrides = state.get('allScheduleOverrides') || [];
    const endDates = state.get('teacherSettings')?.schoolYearSettings?.classEndDates || {};
    const days = new Map(); // Five dates shared by every class; resolve each lesson and its own times only once.
    const lessonsOn = (date) => {
        const key = dayKey(date);
        if (!days.has(key)) days.set(key, new Map(utils.getClassesOnDay(utils.getDDMMYYYY(date), classes, overrides, endDates).map((c) => [c.id, c])));
        return days.get(key);
    };
    const plan = planParts({ rescue, classes, heroCounts: heroCounts(), meets: (id, date) => lessonsOn(date).has(id) });
    const status = rescueStatus({ plan, record });
    const endsAt = endingAt(rescue, plan, (id, key) => days.get(key)?.get(id)?.timeEnd);
    const byId = new Map(classes.map((c) => [c.id, c]));
    const row = (id) => { const c = byId.get(id) || {}; return { classId: id, name: c.name || 'A class', logo: c.logo || '', league: c.questLevel || '', own: isMine(c), receipt: c.rescues?.[rescue.rescueId] || null }; };
    const before = keepsakesOf({ rescues: rescuesOfYear(rescue.start, rescueOptions()).filter((r) => r.end < rescue.start), classes, now: rescue.start, forever: true }).at(-1);
    return { rescue, record, owner, before: before?.outcome === 'lost' ? before.season : '', loaded: records.has(rescue.rescueId), status, endsAt, over: now >= endsAt, outcome: record.outcome || (wasPlayed(record) ? outcomeOf(status, { now, endsAt }) : null), rows: status.parts.map((p) => ({ ...p, ...row(p.classId) })), others: classes.filter(isMine).map((c) => row(c.id)) };
}

export function getRescueView() { currentSession(); return view; }

/** Any Rescue of the year seen from today (opened from the Calendar). */
export async function rescueViewById(rescueId, now = new Date()) {
    const owner = currentSession();
    const window = rescueById(rescueId, rescueOptions());
    if (!window) return null;
    const rescue = rescueOn(window, now);
    if (rescue.phase !== 'news') await readRecord(rescueId);
    return currentSession() === owner ? buildRescueView(rescue, now) : null;
}

async function readRecord(rescueId) {
    const owner = currentSession();
    if (records.has(rescueId)) return;
    try {
        const snap = await getDoc(recordRef(rescueId));
        if (currentSession() === owner) records.set(rescueId, snap.exists() ? snap.data() : {});
    } catch (error) { console.warn('The Great Rescue: record unavailable.', error?.code || error?.message); }
}

function watchRecord(rescue) {
    const owner = currentSession();
    const id = rescue?.rescueId || '';
    if (id === recordFor) return;
    recordUnsub?.(); recordUnsub = null; recordFor = id;
    if (!id) return;
    recordUnsub = onSnapshot(recordRef(id), (snap) => { if (currentSession() === owner && recordFor === id) { records.set(id, snap.exists() ? snap.data() : {}); schedule(30); } },
        (error) => console.warn('The Great Rescue: record unavailable.', error?.code || error?.message));
}

/** Today's stars of a class and who is here: { stars, byHero, present: [studentId] }. The lantern is lit with them. */
export function todayInClass(classId) {
    const today = utils.getTodayDateString();
    const away = new Set((state.get('allAttendanceRecords') || []).filter((r) => r.classId === classId && r.date === today).map((r) => r.studentId));
    const heroes = (state.get('allStudents') || []).filter((s) => s.classId === classId && !away.has(s.id));
    const byHero = {};
    (state.get('allAwardLogs') || []).forEach((log) => {
        if (log.classId !== classId || log.date !== today) return;
        const stars = Number(getAwardLogMonthlyStarCredit(log)) || 0;
        if (stars > 0) byHero[log.studentId] = (byHero[log.studentId] || 0) + stars;
    });
    const guilds = heroes.map((s) => s.guildId).filter(Boolean);
    const guild = guilds.sort((a, b) => guilds.filter((g) => g === b).length - guilds.filter((g) => g === a).length)[0] || '';
    return { guild, heroes: heroes.map((s) => ({ id: s.id, name: String(s.name || 'Hero'), avatar: s.avatar || '' })), byHero, stars: Object.values(byHero).reduce((a, b) => a + b, 0) };
}

/** Words and quizzes this class met in the app (its own Quiz of the Week first). */
export async function loadWords(classId) {
    const { loadClassMet } = await import('../classWordsSource.js');
    return loadClassMet(classId);
}

// ─── Saving a mission ────────────────────────────────────────────────────────

/** Puts a finished mission on a part. Returns { saved, ready, late }: `late` = the week's ending was already decided. */
export async function saveMission({ rescueId, targetId, classId, className, kind, spoke = [], now = new Date() }) {
    const owner = currentSession();
    const window = rescueById(rescueId, rescueOptions());
    const plan = window ? buildRescueView(window, now).status.parts : [];
    const conflict = (ready = false) => ({ saved: false, ready, late: false, conflict: true });
    const ref = recordRef(rescueId);
    const result = await runTransaction(db, async (transaction) => {
        const snap = await transaction.get(ref);
        assertSession(owner);
        const data = snap.exists() ? snap.data() : {};
        if (data.outcome) return { saved: false, ready: false, late: true };
        const key = stepKey(classId, now);
        const status = rescueStatus({ plan, record: data });
        const target = status.parts.find((p) => p.classId === targetId);
        if (!target || !schoolClasses().some((c) => c.id === classId && isMine(c))) return conflict();
        // An identical retry is a success without replacing who spoke or counting another step.
        if (data.parts?.[targetId]?.steps?.[key]) return { saved: true, ready: target.ready, late: false };
        if (target.ready || data.tries?.[key]) return conflict(target.ready);
        if (classId !== targetId) {
            const mine = status.parts.find((p) => p.classId === classId);
            // An own step and one help are allowed on the same day. One help on B AND C is not.
            if ((mine && !mine.ready) || Object.entries(data.parts || {}).some(([id, p]) => id !== classId && p?.steps?.[key])) return conflict();
        }
        const step = { by: classId, name: className, on: dayKey(now), kind, spoke: spoke.slice(0, 30) };
        const ready = target.done + 1 >= target.missions;
        const year = state.getActiveSchoolYearKey?.() || null;
        transaction.set(ref, {
            rescueId, ...(year ? { schoolYearKey: year } : {}), updatedAt: serverTimestamp(),
            parts: { [targetId]: { steps: { [key]: step }, ...(ready && !data.parts?.[targetId]?.readyAt ? { readyAt: serverTimestamp() } : {}) } }
        }, { merge: true });
        return { saved: true, ready, late: false };
    });
    schedule(30);
    return result;
}

/** The lantern went out: the class rests until its next lesson. */
export async function saveTry({ rescueId, classId, now = new Date() }) {
    const year = state.getActiveSchoolYearKey?.() || null;
    await setDoc(recordRef(rescueId), { rescueId, ...(year ? { schoolYearKey: year } : {}), updatedAt: serverTimestamp(), tries: { [stepKey(classId, now)]: { on: dayKey(now) } } }, { merge: true });
}

// ─── The ending and the Gold ─────────────────────────────────────────────────

/** Decides the week once, for everybody. The record is read again inside, so a part finished a second ago counts. */
function lockOutcome(v) {
    const owner = currentSession();
    assertSession(v.owner || owner);
    const id = v.rescue.rescueId;
    const ref = recordRef(id);
    const key = `${scope()}|${id}`;
    if (locks.has(key)) return locks.get(key);
    // Return the record of the *committed* transaction, not the view that initiated the lock.
    const year = state.getActiveSchoolYearKey?.() || null;
    const pending = runTransaction(db, async (transaction) => {
        const snap = await transaction.get(ref);
        assertSession(owner);
        const data = snap.exists() ? snap.data() : {};
        if (data.outcome || !wasPlayed(data) || !v.status.total) return data;
        const s = rescueStatus({ plan: v.status.parts, record: data });
        const ending = { rescueId: id, ...(year ? { schoolYearKey: year } : {}), outcome: s.enough ? 'won' : 'lost', ready: s.ready, total: s.total, needed: s.needed };
        transaction.set(ref, { ...ending, outcomeAt: serverTimestamp() }, { merge: true });
        return { ...data, ...ending };
    }).finally(() => locks.delete(key));
    locks.set(key, pending);
    return pending;
}

function needsSettlement(v, classId, receipt = {}) {
    const owed = owedGold({ status: v.status, outcome: v.outcome, classId, receipt });
    const due = owedGold({ status: v.status, outcome: v.outcome, classId }).gold;
    return owed.gold > 0 || due > (Number(receipt?.gold) || 0) || Boolean(v.outcome && receipt?.outcome !== v.outcome);
}

/**
 * Pays one class. Every child has one small transaction of their own (the security rules allow too few look-ups to
 * pay a big class at once) and remembers what this Rescue already gave them, so nobody is ever paid twice.
 * The class's receipt comes last: a payment that was cut off simply goes on the next time the app is open.
 */
export async function payClass(v, classId) {
    const owner = currentSession();
    assertSession(v.owner || owner);
    const teacher = uid();
    const id = v.rescue.rescueId;
    const classRef = doc(db, dataPath('classes'), classId);
    const root = dataPath('student_scores');
    const rosterRoot = dataPath('students');
    const goldContext = getLiveYearGoldContextFromState(state);
    const students = (state.get('allStudents') || []).filter((s) => s.classId === classId);
    const snap = await getDoc(classRef);
    assertSession(owner);
    if (!snap.exists()) return null;
    if (snap.data()?.createdBy?.uid !== teacher) throw new Error('Permission denied: class ownership changed.');
    const receipt = snap.data()?.rescues?.[id] || {};
    if (!needsSettlement(v, classId, receipt)) return null;
    const due = owedGold({ status: v.status, outcome: v.outcome, classId }).gold;
    if (due) {
        if (!students.length) throw new Error('Class roster is not ready.');
        for (const student of students) {
            assertSession(owner);
            await runTransaction(db, async (transaction) => {
                const ref = doc(db, root, student.id);
                const pupil = await transaction.get(doc(db, rosterRoot, student.id));
                assertSession(owner);
                if (!pupil.exists() || pupil.data().classId !== classId || pupil.data().createdBy?.uid !== teacher) return;
                const score = await transaction.get(ref);
                assertSession(owner);
                if (!score.exists()) throw new Error('Student score is not ready.');
                const paid = Number(score.data().rescueGold?.[id]) || 0;
                if (paid >= due) return;
                transaction.update(ref, { gold: getLiveYearGold(score.data(), goldContext) + due - paid, [`rescueGold.${id}`]: due });
            });
        }
    }
    const base = `rescues.${id}`;
    // A slower, part-only tab must never downgrade a settled win, nor announce an already claimed reward.
    assertSession(owner);
    return runTransaction(db, async (transaction) => {
        const cls = (await transaction.get(classRef)).data();
        assertSession(owner);
        if (cls?.createdBy?.uid !== teacher) throw new Error('Permission denied: class ownership changed.');
        const latest = cls.rescues?.[id] || {};
        if (!needsSettlement(v, classId, latest)) return null;
        const owed = owedGold({ status: v.status, outcome: v.outcome, classId, receipt: latest });
        transaction.update(classRef, {
            [`${base}.season`]: v.rescue.season.id, [`${base}.gold`]: Math.max(Number(latest.gold) || 0, due),
            ...(v.outcome ? { [`${base}.outcome`]: v.outcome } : {}), ...(owed.part ? { [`${base}.partAt`]: serverTimestamp() } : {}), ...(owed.win ? { [`${base}.winAt`]: serverTimestamp() } : {})
        });
        return owed.gold ? owed : null;
    });
}

function announce(v, name, paid) {
    const owner = currentSession();
    if (!paid || (v.owner && v.owner !== owner)) return;
    const why = paid.part && paid.win ? 'our part is ready and the school won' : paid.win ? 'the school won together' : 'our part is ready';
    import('../../ui/effects.js').then(({ notify }) => { if (currentSession() === owner) notify({ type: 'praise', title: RESCUE_NAME, duration: 7000, message: `${name}: ${why}. +${paid.gold} Gold for every hero.` }); }).catch(quietly('features/rescue/rescue.js'));
}

async function settle(v) {
    const payments = [];
    if (state.get('currentUserRole') !== 'teacher' || !v?.loaded || v.owner !== currentSession()) return;
    for (const row of v.rows) {
        if (!row.own) continue;
        const owed = owedGold({ status: v.status, outcome: v.outcome, classId: row.classId, receipt: row.receipt || {} });
        if (!needsSettlement(v, row.classId, row.receipt || {})) continue;
        const key = `pay|${scope()}|${v.rescue.rescueId}|${row.classId}|${owed.part}|${owed.win}|${v.outcome}`;
        if (!paying.has(key)) paying.set(key, payClass(v, row.classId).then((paid) => announce(v, row.name, paid)).finally(() => paying.delete(key)));
        payments.push(paying.get(key));
    }
    await Promise.all(payments);
}

/** A Rescue whose days of glory are over but whose Gold somebody's app never paid. */
async function catchUp(now) {
    if (state.get('currentUserRole') !== 'teacher') return;
    const today = startOfDay(now);
    const seen = new Set();
    for (const window of [...rescuesOfYear(addDays(today, -CATCH_UP_DAYS), rescueOptions()), ...rescuesOfYear(today, rescueOptions())]) {
        const id = window.rescueId;
        if (seen.has(id) || window.afterUntil >= today || addDays(window.end, CATCH_UP_DAYS) < today) continue;
        seen.add(id);
        const owner = currentSession();
        const key = `catch|${owner.key}|${id}`;
        const mine = schoolClasses().filter(isMine);
        if (!mine.length || busy.has(key)) continue;
        const signature = JSON.stringify(mine.map((c) => [c.id, c.rescues?.[id] || null]));
        const checked = checkedPast.get(key);
        if (checked?.signature === signature && Date.now() < checked.until) continue;
        busy.add(key);
        try {
            const rescue = { ...window, phase: 'over' };
            const initial = buildRescueView(rescue, now);
            if (!initial.status.total) continue;
            const record = await lockOutcome(initial);
            if (currentSession() !== owner || (!record.outcome && wasPlayed(record))) return;
            records.set(id, record);
            if (record.outcome) await settle(buildRescueView(rescue, now, record));
            checkedPast.set(key, { signature, until: record.outcome ? Infinity : Date.now() + 3600000 });
        } finally { busy.delete(key); }
    }
}

// ─── Home ────────────────────────────────────────────────────────────────────

const SEEN_KEY = 'gcq.rescue.seen';
function seenMap() { try { return JSON.parse(localStorage.getItem(SEEN_KEY) || '{}') || {}; } catch { return {}; } }
/** Has this class watched the opening ('open') or the ending ('end') on this computer? */
export function hasSeen(rescueId, classId, what) { return Boolean(seenMap()[`${rescueId}|${classId || 'all'}|${what}`]); }
export function markSeen(rescueId, classId, what) {
    try { localStorage.setItem(SEEN_KEY, JSON.stringify({ ...Object.fromEntries(Object.entries(seenMap()).slice(-150)), [`${rescueId}|${classId || 'all'}|${what}`]: 1 })); } catch { /* private window: it simply plays again */ }
    emit();
}

/** Which story waits for this class: 'open', 'end' or ''. */
export function waitingStory(v = view, classId = state.get('globalSelectedClassId') || '') {
    if (!v || v.rescue.phase === 'news') return '';
    if (v.outcome) return hasSeen(v.rescue.rescueId, classId, 'end') ? '' : 'end';
    return hasSeen(v.rescue.rescueId, classId, 'open') ? '' : 'open';
}

/** The note on Home: { title, line, story, tone } or null. */
export function rescueNote(v = view) {
    if (!v) return null;
    const { rescue, status, outcome } = v;
    if (rescue.phase === 'news') return { title: rescue.season.news, line: `${RESCUE_NAME} starts ${daysWords(rescue.daysToStart)}`, story: false, tone: 'news' };
    if (outcome) return { title: rescue.season[outcome], line: waitingStory(v) ? 'Watch how it ended' : RESCUE_NAME, story: Boolean(waitingStory(v)), tone: outcome };
    if (!status.total || rescue.phase !== 'active') return null;
    return { title: `${status.ready} of ${status.total} parts are ready`, line: status.missing ? `${RESCUE_NAME} · we need ${status.needed}` : `${RESCUE_NAME} · enough to win!`, story: Boolean(waitingStory(v)), tone: 'live' };
}

let chip = { uid: '', closed: '', ready: false };
function readChip() {
    if (view?.rescue.phase !== 'after' || !uid() || chip.uid === uid()) return;
    const mine = chip = { uid: uid(), closed: '', ready: false };
    getDoc(doc(db, 'teacher_metadata', mine.uid)).then((snap) => { mine.closed = mine.closed || snap.data()?.raidChipClosed || ''; })
        .catch((error) => console.warn('The Great Rescue: note choice unavailable.', error?.code || error?.message))
        .finally(() => { mine.ready = true; if (chip === mine) emit(); });
}
/** Once the week is over its note has a ✕; the choice follows the teacher to every computer. */
export function canCloseNote() { return view?.rescue.phase === 'after'; }
export function isNoteClosed() { return canCloseNote() && (chip.uid !== uid() || !chip.ready || chip.closed === view.rescue.rescueId); }
export function closeNote() {
    if (!uid() || !canCloseNote()) return;
    chip = { uid: uid(), closed: view.rescue.rescueId, ready: true };
    setDoc(doc(db, 'teacher_metadata', chip.uid), { raidChipClosed: chip.closed }, { merge: true }).catch((error) => console.warn('The Great Rescue: note choice not saved.', error?.code || error?.message));
    emit();
}

/** Opens the stage. Always from a press. */
export async function openRescue({ rescueId = '' } = {}) {
    currentSession();
    const v = rescueId && rescueId !== view?.rescue.rescueId ? await rescueViewById(rescueId) : view;
    if (!v) return;
    const { openRescueStage } = await import('../../ui/modals/rescueStage.js');
    if (v.owner === currentSession()) openRescueStage(v);
}

// ─── The loop ────────────────────────────────────────────────────────────────

export function subscribeRescue(callback) { listeners.add(callback); return () => listeners.delete(callback); }
function emit() { currentSession(); listeners.forEach((cb) => { try { cb(view); } catch (error) { console.warn('The Great Rescue: listener failed.', error); } }); }

function evaluate() {
    timer = null;
    const now = new Date();
    currentSession();
    if (!uid() || !(state.get('allSchoolClasses') || []).length) { emit(); return; }
    const rescue = findRescue(now, rescueOptions());
    watchRecord(rescue);
    view = rescue ? buildRescueView(rescue, now) : null;
    readChip();
    emit();
    if (Date.now() - startedAt < SETTLE_MS) { schedule(SETTLE_MS); return; }
    if (view?.loaded && view.rescue.phase !== 'news' && (state.get('allStudents') || []).length) {
        if (view.over && !view.record.outcome && view.outcome && view.status.total && state.get('currentUserRole') === 'teacher') lockOutcome(view).catch((error) => console.warn('The Great Rescue: the ending could not be saved.', error));
        // Gold for the ending waits for the locked word, so two apps can never disagree.
        settle({ ...view, outcome: view.record.outcome || null }).catch((error) => console.warn('The Great Rescue: Gold not paid.', error));
    }
    if ((state.get('allStudents') || []).length) catchUp(now).catch((error) => console.warn('The Great Rescue: catch-up failed.', error));
}

function schedule(ms = DEBOUNCE_MS) { clearTimeout(timer); timer = setTimeout(evaluate, ms); }

/** Starts watching (once per page). Safe to call before sign-in. */
export function startRescue() {
    if (started) return;
    started = true; startedAt = Date.now();
    state.subscribe(['allSchoolClasses', 'allStudents', 'schoolHolidayRanges', 'allScheduleOverrides', 'schoolYearState', 'currentUserId'], () => { currentSession(); schedule(); });
    state.subscribe(['globalSelectedClassId'], emit);
    // The news, the week and its ending change with the clock; a projector left on all week stays honest.
    setInterval(() => schedule(10), 5 * 60 * 1000);
    schedule();
}
