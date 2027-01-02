'use strict';

const { FOUNDING_SCHOOL_ID, normalizeSchoolId } = require('../functions/tenant');

function configFrom(env, args) {
  const project = env.GCQ_FIREBASE_PROJECT;
  const school = env.GCQ_SCHOOL_ID;
  if (!project || !/^[a-z][a-z0-9-]{4,28}[a-z0-9]$/.test(project)) throw Error('Set GCQ_FIREBASE_PROJECT to the exact Firebase project ID.');
  if (!school || school !== normalizeSchoolId(school)) throw Error('Set GCQ_SCHOOL_ID to the exact lowercase school ID (no default).');
  const closingYear = env.GCQ_CLOSING_YEAR;
  const yearOK = (s) => /^\d{4}-\d{4}$/.test(s) && Number(s.slice(5)) === Number(s.slice(0, 4)) + 1;
  if (!yearOK(closingYear)) throw Error('GCQ_CLOSING_YEAR must identify two consecutive years.');
  const full = args.includes('--full-backfill');
  const confirm = '--apply=' + [project, school, closingYear, full ? 'full' : 'scores'].join('/');
  const apply = args.includes(confirm);
  if (new Set(args).size !== args.length || args.some((a) => !['--dry-run', '--full-backfill', confirm].includes(a)) || (apply && args.includes('--dry-run'))) {
    throw Error('Invalid or conflicting arguments. Use --dry-run or the exact --apply=PROJECT/SCHOOL/YEAR/MODE confirmation.');
  }
  const nextYear = env.GCQ_NEXT_YEAR;
  const dates = ['GCQ_CLOSING_START_DATE', 'GCQ_CLOSING_END_DATE', 'GCQ_NEXT_START_DATE', 'GCQ_NEXT_END_DATE'].map((key) => env[key]);
  if (full) {
    const realDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s)) && new Date(s).toISOString().slice(0, 10) === s;
    if (!yearOK(nextYear) || closingYear.slice(5) !== nextYear.slice(0, 4)) throw Error('Full backfill needs adjacent school years.');
    const calendarYears = [...closingYear.split('-'), ...nextYear.split('-')];
    if (dates.some((s, i) => !realDate(s) || s.slice(0, 4) !== calendarYears[i] || (i > 0 && s <= dates[i - 1]))) {
      throw Error('Full backfill needs four real, increasing boundary dates in the selected years.');
    }
  }
  return { project, school, closingYear, nextYear, dates, full, apply, confirm };
}

// Both list responses and generated write targets use Firestore resource names, not URLs.
// Encode each id exactly once when making a URL; never send a token to a caller-supplied host.
function createStore(config, fetchImpl, getToken) {
  const { project, school, apply } = config;
  const database = 'projects/' + project + '/databases/(default)/documents/';
  const root = 'artifacts/' + school + '/public/data';
  const base = 'https://firestore.googleapis.com/v1/' + database;
  let verified = false;
  function segment(s) {
    if (typeof s !== 'string' || !s || s === '.' || s === '..' || s.includes('/')) throw Error('Invalid Firestore path segment.');
    return encodeURIComponent(s);
  }
  function relative(name, expectedCollection) {
    if (typeof name !== 'string' || !name.startsWith(database + root + '/')) throw Error('Document outside the selected school/project.');
    const parts = name.slice((database + root + '/').length).split('/');
    if (parts.length !== 2 || parts[0] !== expectedCollection) throw Error('Unexpected collection or nested document.');
    return root + '/' + parts.map(segment).join('/');
  }
  async function request(encodedPath, params, options = {}) {
    const response = await fetchImpl(base + encodedPath + '?' + params, {
      ...options, redirect: 'error', headers: { Authorization: 'Bearer ' + await getToken(), 'Content-Type': 'application/json' }
    });
    if (!response.ok) {
      // Do not dump response bodies (which can include school data) in support logs.
      const error = Error('Firestore request failed (HTTP ' + response.status + ').');
      error.status = response.status;
      throw error;
    }
    return response.json();
  }
  async function verify() {
    const registry = 'schools/' + school;
    try {
      const entry = await request(registry, new URLSearchParams({ 'mask.fieldPaths': 'status' }));
      if (entry?.name !== database + registry || entry.fields?.status?.stringValue !== 'active') throw Error('School registry target is not the selected active school.');
    } catch (e) {
      if (e.status !== 404 || school !== FOUNDING_SCHOOL_ID) throw e;
      // The founding school predates the registry. Confirm an existing class inside *this*
      // project and root instead of treating a missing registry row as proof of identity.
      const sample = await request(root + '/classes', new URLSearchParams({ pageSize: '1', 'mask.fieldPaths': 'schoolYearKey' }));
      if (!sample.documents?.length) throw Error('No existing founding-school class; cannot verify this legacy project.', { cause: e });
      for (const doc of sample.documents) relative(doc.name, 'classes');
    }
    if (!config.full) {
      // The close preflight already configured an active year. Never initialize or
      // switch it on the narrow support path, including for a legacy school.
      const current = root + '/school_year_state/current';
      const state = await request(current, new URLSearchParams({ 'mask.fieldPaths': 'activeYearKey' }));
      if (state?.name !== database + current || state.fields?.activeYearKey?.stringValue !== config.closingYear) {
        throw Error('The selected closing year does not match the school’s configured active year. No repair performed.');
      }
    }
    verified = true;
  }
  async function list(collection, mask = []) {
    if (!verified) throw Error('Unverified school.');
    const docs = [];
    let token;
    do {
      const params = new URLSearchParams({ pageSize: '300' });
      if (token) params.set('pageToken', token);
      mask.forEach((f) => params.append('mask.fieldPaths', f));
      const result = await request(root + '/' + segment(collection), params);
      for (const doc of result.documents || []) {
        relative(doc.name, collection);
        docs.push(doc);
      }
      token = result.nextPageToken;
    } while (token);
    return docs;
  }
  async function patch(collection, name, fields, createOnly = false) {
    if (!verified) throw Error('Unverified school.');
    const path = relative(name, collection);
    const keys = Object.keys(fields);
    if (!apply || !keys.length) return;
    const params = new URLSearchParams();
    keys.forEach((f) => params.append('updateMask.fieldPaths', f));
    if (createOnly) params.set('currentDocument.exists', 'false');
    await request(path, params, { method: 'PATCH', body: JSON.stringify({ fields }) });
  }
  const ensure = (collection, id, fields, createOnly) => patch(collection, database + root + '/' + collection + '/' + id, fields, createOnly);
  return { verify, list, patch, ensure };
}

module.exports = { configFrom, createStore };
