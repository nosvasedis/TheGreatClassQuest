#!/usr/bin/env node

const { configFrom, createStore } = require('./school-year-repair-target.cjs');

async function cliToken() {
  const { getAccessToken, getAllAccounts } = require('../node_modules/firebase-tools/lib/auth');
  const account = getAllAccounts()[0];
  if (!account?.tokens?.refresh_token) throw Error('A signed-in Firebase CLI account is required.');
  return (await getAccessToken(account.tokens.refresh_token, [])).access_token;
}

const YEAR_COLLECTIONS = [
  'award_log',
  'attendance',
  'written_scores',
  'adventure_logs',
  'quest_events',
  'quest_assignments',
  'schedule_overrides',
  'shop_items',
  'fortune_wheel_log',
  'quest_history',
  'hero_chronicle_notes',
  'ember_oaths',
  'campfire_sessions',
  'parent_homework',
  'communication_threads',
  'communication_messages',
  'quest_bounties',
  'completed_stories',
  'quiz_of_the_week'
];

function stringValue(value) {
  return { stringValue: String(value) };
}

function boolValue(value) {
  return { booleanValue: Boolean(value) };
}

function timestampValue(value = new Date()) {
  return { timestampValue: value.toISOString() };
}

function fieldToJs(value) {
  if (!value || typeof value !== 'object') return undefined;
  if ('stringValue' in value) return value.stringValue;
  if ('booleanValue' in value) return value.booleanValue;
  if ('integerValue' in value) return Number(value.integerValue);
  if ('doubleValue' in value) return Number(value.doubleValue);
  if ('timestampValue' in value) return value.timestampValue;
  if ('nullValue' in value) return null;
  if ('mapValue' in value) {
    const fields = value.mapValue.fields || {};
    return Object.fromEntries(Object.entries(fields).map(([key, nested]) => [key, fieldToJs(nested)]));
  }
  if ('arrayValue' in value) {
    return (value.arrayValue.values || []).map(fieldToJs);
  }
  return undefined;
}

function docId(documentName) {
  return String(documentName || '').split('/').pop();
}

async function main({ env = process.env, args = process.argv.slice(2), fetchImpl = globalThis.fetch, token = cliToken, log = console.log } = {}) {
  const config = configFrom(env, args);
  const { closingYear: CLOSING_YEAR, nextYear: NEXT_YEAR, dates: [CLOSING_START_DATE, CLOSING_END_DATE, NEXT_START_DATE, NEXT_END_DATE], full } = config;
  let tokenPromise;
  const { verify, list: listCollection, patch: patchDocument, ensure: ensureDoc } = createStore(config, fetchImpl, () => (tokenPromise ??= token()));
  await verify();
  log('Target: ' + config.project + ' / ' + config.school + ' / ' + CLOSING_YEAR + '; mode: ' + (full ? 'full backfill' : 'missing scores only') + '; ' + (config.apply ? 'APPLY' : 'DRY RUN'));

  const summary = {
    dryRun: !config.apply,
    schoolYearDocs: 0,
    classesTagged: 0,
    studentsTagged: 0,
    scoresTagged: 0,
    missingScores: 0,
    appendOnlyTagged: {},
    parentLinksSynced: 0
  };

  if (full) {
    await ensureDoc('school_year_state', 'current', {
      activeYearKey: stringValue(CLOSING_YEAR),
      nextYearKey: stringValue(NEXT_YEAR),
      rolloverStatus: stringValue('preparing'),
      closeDate: stringValue(CLOSING_END_DATE),
      enforceActiveYearQueries: boolValue(true),
      updatedAt: timestampValue()
    });
    await ensureDoc('school_years', CLOSING_YEAR, {
      label: stringValue(CLOSING_YEAR),
      startsAt: stringValue(CLOSING_START_DATE),
      endsAt: stringValue(CLOSING_END_DATE),
      closeAvailableAt: stringValue(CLOSING_END_DATE),
      status: stringValue('active'),
      updatedAt: timestampValue()
    });
    await ensureDoc('school_years', NEXT_YEAR, {
      label: stringValue(NEXT_YEAR),
      startsAt: stringValue(NEXT_START_DATE),
      endsAt: stringValue(NEXT_END_DATE),
      closeAvailableAt: stringValue(NEXT_END_DATE),
      status: stringValue('planned'),
      updatedAt: timestampValue()
    });
    summary.schoolYearDocs = 3;

    log(`${config.apply ? 'Backfill' : 'Dry run'} started for ${CLOSING_YEAR}.`);

    const classes = await listCollection('classes', ['schoolYearKey', 'status']);
    for (const cls of classes) {
      const fields = cls.fields || {};
      const updates = {};
      if (!fields.schoolYearKey) updates.schoolYearKey = stringValue(CLOSING_YEAR);
      if (!fields.status) updates.status = stringValue('active');
      if (Object.keys(updates).length) {
        updates.updatedAt = timestampValue();
        await patchDocument('classes', cls.name, updates);
        summary.classesTagged += 1;
      }
    }
    log(`classes: ${summary.classesTagged} to tag`);
  }

  const students = await listCollection('students', full ? ['activeSchoolYearKey', 'enrollmentStatus', 'classId', 'createdBy'] : ['activeSchoolYearKey', 'createdBy']);
  const studentById = new Map();
  for (const student of students) {
    studentById.set(docId(student.name), student);
    if (!full) continue;
    const fields = student.fields || {};
    const updates = {};
    if (!fields.activeSchoolYearKey) updates.activeSchoolYearKey = stringValue(CLOSING_YEAR);
    if (!fields.enrollmentStatus) updates.enrollmentStatus = stringValue('active');
    if (Object.keys(updates).length) {
      updates.updatedAt = timestampValue();
      await patchDocument('students', student.name, updates);
      summary.studentsTagged += 1;
    }
  }
  log(`students: ${summary.studentsTagged} to tag`);

  const scores = await listCollection('student_scores', full ? ['activeSchoolYearKey', 'createdBy'] : ['activeSchoolYearKey']);
  const existingScoreIds = new Set(scores.map((score) => docId(score.name)));
  for (const score of full ? scores : []) {
    const fields = score.fields || {};
    const student = studentById.get(docId(score.name));
    const updates = {};
    if (!fields.activeSchoolYearKey) updates.activeSchoolYearKey = stringValue(CLOSING_YEAR);
    if (!fields.createdBy && student?.fields?.createdBy) updates.createdBy = student.fields.createdBy;
    if (Object.keys(updates).length) {
      updates.updatedAt = timestampValue();
      await patchDocument('student_scores', score.name, updates);
      summary.scoresTagged += 1;
    }
  }
  log(`student_scores: ${summary.scoresTagged} to tag`);

  const missing = [...studentById].filter(([studentId]) => !existingScoreIds.has(studentId));
  if (!full && missing.some(([, student]) => student.fields?.activeSchoolYearKey !== undefined
    && student.fields.activeSchoolYearKey?.stringValue !== CLOSING_YEAR)) {
    throw Error('A missing score belongs to a student with a different or malformed active year. Review the enrollment before repair.');
  }
  for (const [studentId, student] of missing) {
    const createdBy = student.fields?.createdBy || { mapValue: { fields: {} } };
    await ensureDoc('student_scores', studentId, {
      activeSchoolYearKey: stringValue(CLOSING_YEAR),
      totalStars: { integerValue: '0' },
      monthlyStars: { integerValue: '0' },
      gold: { integerValue: '0' },
      inventory: { arrayValue: { values: [] } },
      starsByReason: { mapValue: { fields: {} } },
      heroLevel: { integerValue: '0' },
      heroSkills: { arrayValue: { values: [] } },
      pendingSkillChoice: boolValue(false),
      createdBy,
      createdAt: timestampValue(),
      updatedAt: timestampValue()
    }, true);
    summary.missingScores += 1;
  }
  log(`missing score docs: ${summary.missingScores} to create`);

  if (full) {
    for (const collectionName of YEAR_COLLECTIONS) {
      log(`${collectionName}: scanning`);
      const docs = await listCollection(collectionName, ['schoolYearKey']);
      let tagged = 0;
      for (const document of docs) {
        if (document.fields?.schoolYearKey) continue;
        await patchDocument(collectionName, document.name, {
          schoolYearKey: stringValue(CLOSING_YEAR),
          updatedAt: timestampValue()
        });
        tagged += 1;
      }
      summary.appendOnlyTagged[collectionName] = tagged;
      log(`${collectionName}: ${tagged} to tag`);
    }

    const parentLinks = await listCollection('parent_links', ['classId']);
    for (const link of parentLinks) {
      const studentId = docId(link.name);
      const student = studentById.get(studentId);
      const classId = fieldToJs(student?.fields?.classId);
      if (!classId) continue;
      const existing = fieldToJs(link.fields?.classId);
      if (existing === classId) continue;
      await patchDocument('parent_links', link.name, {
        classId: stringValue(classId),
        updatedAt: timestampValue()
      });
      summary.parentLinksSynced += 1;
    }
  }

  log(JSON.stringify(summary, null, 2));
  if (!config.apply) log('After reviewing the preview, rerun with ' + config.confirm + (full ? ' --full-backfill' : ''));
  return summary;
}

module.exports = { main };

if (require.main === module) main().catch((error) => {
  console.error(error);
  process.exit(1);
});
