// Pure rules for copying a saved homework (quest_assignments doc) to the families' homework.
// The Cloud Function trigger `syncQuestAssignmentOnCreate` runs on the server for every new
// homework doc, so families get it even when the teacher's browser lost the network, closed the
// tab or the old browser call failed. Tests: tests/homework-family-sync.test.mjs.

function athensDayDmy(date) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Athens', day: '2-digit', month: '2-digit', year: 'numeric'
  }).formatToParts(date);
  const pick = (type) => parts.find((p) => p.type === type)?.value || '';
  return `${pick('day')}-${pick('month')}-${pick('year')}`;
}

function toDate(value) {
  if (!value) return null;
  if (value instanceof Date) return value;
  if (typeof value.toDate === 'function') return value.toDate();
  if (typeof value.seconds === 'number') return new Date(value.seconds * 1000);
  if (typeof value._seconds === 'number') return new Date(value._seconds * 1000);
  return null;
}

/**
 * What to send families for one homework doc, or { skip: reason }.
 * Same fields the Quest Board used to send from the browser: the test's date (or the day the
 * homework was set, in Greek time) and the test's title (or "<Class> Homework").
 */
function planAssignmentSync(assignment, { className = '', now = new Date() } = {}) {
  if (!assignment || typeof assignment !== 'object') return { skip: 'missing' };
  const classId = String(assignment.classId || '').trim();
  const text = String(assignment.text || '').trim();
  if (!classId || !text) return { skip: 'empty' };
  const created = toDate(assignment.createdAt) || now;
  const testData = assignment.testData && typeof assignment.testData === 'object' ? assignment.testData : null;
  const lessonDate = String(testData?.date || '').trim() || athensDayDmy(created);
  const title = String(testData?.title || '').trim() || (String(className).trim() ? `${String(className).trim()} Homework` : 'Quest Assignment');
  return {
    classId,
    text,
    testData,
    lessonDate,
    title,
    photocopies: assignment.photocopies || null,
    publisherUid: String(assignment.createdBy?.uid || '').trim()
  };
}

module.exports = { planAssignmentSync, athensDayDmy };
