// Runs the real operator / join-code handlers (functions/platform.js) against the Firestore
// emulator with the Admin SDK. Run: npm run test:emulator
const { test, before, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const FUNCTIONS = path.resolve(__dirname, '..', '..', 'functions');
const { initializeApp } = require(require.resolve('firebase-admin/app', { paths: [FUNCTIONS] }));
const { getFirestore, FieldValue, Timestamp } = require(require.resolve('firebase-admin/firestore', { paths: [FUNCTIONS] }));
const { createPlatformHandlers } = require(path.join(FUNCTIONS, 'platform.js'));
const { runInSchool } = require(path.join(FUNCTIONS, 'tenant.js'));

const emulated = Boolean(process.env.FIRESTORE_EMULATOR_HOST);
const platformTest = emulated ? test : (name) => test(name, { skip: 'needs the emulators: npm run test:emulator' });
const ROOT = 'artifacts/great-class-quest/public/data';

class HttpsError extends Error {
  constructor(code, message) { super(message); this.code = code; }
}

let db;
let handlers;

if (emulated) before(() => {
  initializeApp({ projectId: 'demo-gcq-platform' });
  db = getFirestore();
  // The real handlers, with simple stand-ins for the caller checks that live in index.js.
  handlers = createPlatformHandlers({
    db, FieldValue, Timestamp, HttpsError,
    requireAuthedCaller: async (request) => {
      if (!request.auth?.uid) throw new HttpsError('unauthenticated', 'Sign in first.');
      const snap = await db.collection('user_profiles').doc(request.auth.uid).get();
      if (!snap.exists) throw new HttpsError('permission-denied', 'No profile.');
      return { uid: request.auth.uid, profile: snap.data() };
    },
    isCanonicalSecretaryCaller: async (caller) => {
      const role = await db.doc(`${ROOT}/school_roles/secretary`).get();
      return caller.profile.role === 'secretary' && role.data()?.uid === caller.uid && role.data()?.status === 'active';
    },
    hashSecretarySetupToken: (value) => require('node:crypto').createHash('sha256').update(String(value)).digest('hex'),
    PROFILE_COLLECTION: 'user_profiles',
    SCHOOLS_COLLECTION: 'schools',
  });
});

if (emulated) beforeEach(async () => {
  await fetch(`http://${process.env.FIRESTORE_EMULATOR_HOST}/emulator/v1/projects/demo-gcq-platform/databases/(default)/documents`, { method: 'DELETE' });
  await Promise.all([
    db.doc('user_profiles/office').set({ role: 'secretary', status: 'active' }),
    db.doc('user_profiles/teacher').set({ role: 'teacher', status: 'active' }),
    db.doc(`${ROOT}/school_roles/secretary`).set({ uid: 'office', status: 'active' }),
  ]);
});

const as = (uid, data = {}) => ({ auth: uid ? { uid } : null, data });

platformTest('only the founding Secretary can claim the operator console, and only once', async () => {
  await assert.rejects(handlers.claimOperator(as('teacher')), { code: 'permission-denied' });
  assert.equal((await handlers.getOperatorStatus(as('office'))).canClaim, true);
  await handlers.claimOperator(as('office'));
  assert.deepEqual(await handlers.getOperatorStatus(as('office')), { uid: 'office', isOperator: true, canClaim: false });
  await assert.rejects(handlers.claimOperator(as('office')), { code: 'failed-precondition' });
  await assert.rejects(handlers.listSchools(as('teacher')), { code: 'permission-denied' });
});

platformTest('create a school, open its office, and let a teacher join with the code', async () => {
  await handlers.claimOperator(as('office'));
  const created = await handlers.createSchool(as('office', { name: 'Alpha School', schoolId: 'alpha', tier: 'elite', endsAt: '2027-06-30' }));
  assert.equal(created.schoolId, 'alpha');
  assert.match(created.joinCode, /^[A-Z2-9]{5}-[A-Z2-9]{5}$/);
  const school = (await db.doc('schools/alpha').get()).data();
  assert.equal(school.status, 'active');
  assert.equal(school.subscription.tier, 'elite');
  assert.equal(school.subscription.endsAt, '2027-06-30T23:59:59.000Z');
  assert.equal(JSON.stringify(school).includes(created.joinCode), false, 'the code itself is never stored');
  const setup = (await db.doc('artifacts/alpha/public/data/admin_bootstrap/secretary').get()).data();
  assert.equal(setup.purpose, 'founding');
  assert.equal(setup.status, 'pending');
  await assert.rejects(handlers.createSchool(as('office', { name: 'Again', schoolId: 'alpha', tier: 'pro' })), { code: 'already-exists' });

  // Before the office is activated, teachers cannot join yet.
  await assert.rejects(handlers.verifyTeacherJoinCode(as(null, { schoolId: 'alpha', joinCode: created.joinCode })), { code: 'permission-denied' });
  await db.doc('artifacts/alpha/public/data/school_roles/secretary').set({ uid: 'alpha-office', status: 'active' });

  assert.equal((await handlers.verifyTeacherJoinCode(as(null, { schoolId: 'alpha', joinCode: created.joinCode.toLowerCase() }))).schoolName, 'Alpha School');
  await assert.rejects(handlers.verifyTeacherJoinCode(as(null, { schoolId: 'alpha', joinCode: 'AAAAA-AAAAA' })), { code: 'permission-denied' });
  await assert.rejects(handlers.verifyTeacherJoinCode(as(null, { schoolId: 'great-class-quest', joinCode: created.joinCode })), { code: 'permission-denied' });

  await handlers.joinSchoolAsTeacher(as('new-teacher', { schoolId: 'alpha', joinCode: created.joinCode, displayName: 'Ms Alpha' }));
  const profile = (await db.doc('user_profiles/new-teacher').get()).data();
  assert.equal(profile.schoolId, 'alpha');
  assert.equal(profile.role, 'teacher');
  await assert.rejects(handlers.joinSchoolAsTeacher(as('new-teacher', { schoolId: 'alpha', joinCode: created.joinCode })), { code: 'already-exists' });
  // An existing account (the founding teacher) can never be moved into another school.
  await assert.rejects(handlers.joinSchoolAsTeacher(as('teacher', { schoolId: 'alpha', joinCode: created.joinCode })), { code: 'already-exists' });

  const { schools } = await handlers.listSchools(as('office'));
  assert.equal(schools.length, 1);
  assert.equal(schools[0].officeActive, true);
  assert.equal(schools[0].teacherCount, 1);
});

platformTest('plan changes, suspension, new codes and links; the founding school is untouchable', async () => {
  await handlers.claimOperator(as('office'));
  const created = await handlers.createSchool(as('office', { name: 'Beta', schoolId: 'beta', tier: 'pro' }));
  await handlers.updateSchool(as('office', { schoolId: 'beta', tier: 'starter', endsAt: '2026-12-31' }));
  let school = (await db.doc('schools/beta').get()).data();
  assert.equal(school.subscription.tier, 'starter');
  assert.equal(school.subscription.guilds, false);
  assert.equal(school.subscription.endsAt, '2026-12-31T23:59:59.000Z');
  await handlers.updateSchool(as('office', { schoolId: 'beta', status: 'suspended' }));
  assert.equal((await db.doc('schools/beta').get()).data().status, 'suspended');
  await db.doc('artifacts/beta/public/data/school_roles/secretary').set({ uid: 'beta-office', status: 'active' });
  await assert.rejects(handlers.verifyTeacherJoinCode(as(null, { schoolId: 'beta', joinCode: created.joinCode })), { code: 'permission-denied' });
  await handlers.updateSchool(as('office', { schoolId: 'beta', status: 'active' }));

  const fresh = await handlers.resetTeacherJoinCode(as('office', { schoolId: 'beta' }));
  await assert.rejects(handlers.verifyTeacherJoinCode(as(null, { schoolId: 'beta', joinCode: created.joinCode })), { code: 'permission-denied' });
  await handlers.verifyTeacherJoinCode(as(null, { schoolId: 'beta', joinCode: fresh.joinCode }));

  const recovery = await handlers.issueSecretaryLink(as('office', { schoolId: 'beta' }));
  assert.equal(recovery.purpose, 'recovery');
  assert.equal((await db.doc('artifacts/beta/public/data/admin_bootstrap/secretary').get()).data().targetUid, 'beta-office');

  for (const call of ['updateSchool', 'issueSecretaryLink', 'resetTeacherJoinCode']) {
    await assert.rejects(handlers[call](as('office', { schoolId: 'great-class-quest', tier: 'pending' })), { code: 'failed-precondition' }, call);
  }
  school = (await db.doc('schools/beta').get()).data();
  assert.equal(school.status, 'active');
});

platformTest('runInSchool keeps a joining teacher in the school they joined', async () => {
  // joinSchoolAsTeacher runs its write inside the joined school; nothing leaks into the founding root.
  await runInSchool('gamma', async () => {
    assert.equal(require(path.join(FUNCTIONS, 'tenant.js')).dataRoot(), 'artifacts/gamma/public/data');
  });
});

// ---- Stripe billing handlers (functions/billing/billing.js) with Stripe's network faked ----
const crypto = require('node:crypto');
const { createBillingHandlers } = require(path.join(FUNCTIONS, 'billing', 'billing.js'));
const BILLING_ENV = {
  STRIPE_SECRET_KEY: 'sk_test_fake', STRIPE_WEBHOOK_SECRET: 'whsec_fake',
  // Monthly prices under the first setup's bare names (still read as monthly), yearly under the new ones.
  GCQ_STRIPE_PRICE_STARTER: 'price_s', GCQ_STRIPE_PRICE_PRO: 'price_p', GCQ_STRIPE_PRICE_ELITE: 'price_e',
  GCQ_STRIPE_PRICE_STARTER_YEARLY: 'price_sy', GCQ_STRIPE_PRICE_PRO_YEARLY: 'price_py', GCQ_STRIPE_PRICE_ELITE_YEARLY: 'price_ey',
  GCQ_STRIPE_TAX_RATE: 'txr_gr24',
};

function billingHandlers(stripeCalls = []) {
  return createBillingHandlers({
    db, FieldValue, HttpsError,
    requireAuthedCaller: async (request) => {
      const snap = await db.collection('user_profiles').doc(request.auth.uid).get();
      return { uid: request.auth.uid, profile: snap.data() };
    },
    isCanonicalSecretaryCaller: async (caller) => caller.profile?.role === 'secretary',
    SCHOOLS_COLLECTION: 'schools',
    env: BILLING_ENV,
    fetchImpl: async (url, init) => {
      stripeCalls.push({ url, body: new URLSearchParams(init.body || ''), key: init.headers['Idempotency-Key'] || '' });
      if (url.endsWith('/customers')) return Response.json({ id: 'cus_new' });
      if (url.endsWith('/checkout/sessions')) return Response.json({ id: 'cs_1', url: 'https://checkout.stripe.test/cs_1' });
      if (url.endsWith('/billing_portal/sessions')) return Response.json({ url: 'https://billing.stripe.test/p' });
      if (url.includes('/subscriptions/')) return Response.json({ id: url.split('/').pop() });
      return Response.json({ error: { message: 'unexpected' } }, { status: 400 });
    },
  });
}

function webhookCall(handlers, event, secret = 'whsec_fake') {
  const body = JSON.stringify(event);
  const t = Math.floor(Date.now() / 1000);
  const v1 = crypto.createHmac('sha256', secret).update(`${t}.${body}`).digest('hex');
  const res = {
    code: 0,
    text: '',
    status(code) { this.code = code; return this; },
    send(text) { this.text = String(text || ''); return this; },
  };
  const req = { method: 'POST', rawBody: Buffer.from(body), headers: { 'stripe-signature': `t=${t},v1=${v1}` } };
  return handlers.handleWebhook(req, res).then(() => res);
}

const subEvent = (id, created, priceId, extra = {}) => ({
  id,
  created,
  type: 'customer.subscription.updated',
  data: { object: { id: 'sub_1', customer: 'cus_1', status: 'active', metadata: { gcqSchoolId: 'alpha', tier: 'pro' }, items: { data: [{ price: { id: priceId } }] }, ...extra } },
});

platformTest('Stripe webhook: applies a plan once, ignores older events, never touches the founding school', async () => {
  await db.doc('schools/alpha').set({ name: 'Alpha', status: 'active', subscription: { tier: 'pro', endsAt: '2026-11-01T00:00:00Z' } });
  const handlers = billingHandlers();
  let res = await webhookCall(handlers, subEvent('evt_1', 1000, 'price_e'));
  assert.equal(res.text, 'applied');
  let school = (await db.doc('schools/alpha').get()).data();
  assert.equal(school.subscription.tier, 'elite');
  assert.equal(school.subscription.eliteAI, true);
  assert.equal('endsAt' in school.subscription, false, 'a hand-set end date does not outlive a Stripe plan');
  assert.equal(school.billing.stripeCustomerId, 'cus_1');
  assert.equal(school.name, 'Alpha', 'nothing else on the school doc changes');

  res = await webhookCall(handlers, subEvent('evt_1', 1000, 'price_e'));
  assert.equal(res.text, 'duplicate');
  res = await webhookCall(handlers, subEvent('evt_0', 900, 'price_s'));
  assert.equal(res.text, 'stale');
  assert.equal((await db.doc('schools/alpha').get()).data().subscription.tier, 'elite', 'an older event never wins');

  res = await webhookCall(handlers, { ...subEvent('evt_2', 2000, 'price_e'), type: 'customer.subscription.deleted' });
  assert.equal(res.text, 'applied');
  assert.equal((await db.doc('schools/alpha').get()).data().subscription.tier, 'expired');

  const founding = subEvent('evt_3', 3000, 'price_s');
  founding.data.object.metadata.gcqSchoolId = 'great-class-quest';
  res = await webhookCall(handlers, founding);
  assert.equal(res.text, 'ignored');
  assert.equal((await db.doc('schools/great-class-quest').get()).exists, false);

  res = await webhookCall(handlers, subEvent('evt_4', 4000, 'price_e'), 'whsec_wrong');
  assert.equal(res.code, 400);
});

platformTest('Stripe checkout and portal: school-scoped, one customer per school, founding school refused', async () => {
  await db.doc('schools/alpha').set({ name: 'Alpha', status: 'active', subscription: { tier: 'pending' } });
  await db.doc('user_profiles/alpha-teacher').set({ role: 'teacher', status: 'active', schoolId: 'alpha' });
  await db.doc('user_profiles/alpha-office').set({ role: 'secretary', status: 'active', schoolId: 'alpha' });
  const calls = [];
  const handlers = billingHandlers(calls);

  await assert.rejects(runInSchool('alpha', () => handlers.createPortal(as('alpha-office'))), { code: 'failed-precondition' }, 'nothing to manage before paying');
  const checkout = await runInSchool('alpha', () => handlers.createCheckout(as('alpha-teacher', {
    tier: 'pro', successUrl: 'http://localhost:3000/?paid=1', cancelUrl: 'http://localhost:3000/', requestId: 'r1',
  })));
  assert.equal(checkout.url, 'https://checkout.stripe.test/cs_1');
  const session = calls.find((call) => call.url.endsWith('/checkout/sessions'));
  assert.equal(session.body.get('line_items[0][price]'), 'price_py', 'yearly is the default');
  assert.equal(session.body.get('line_items[0][tax_rates][0]'), 'txr_gr24', 'VAT added on top');
  assert.equal(session.body.get('allow_promotion_codes'), 'true', 'founding-school code box');
  assert.equal(session.body.get('billing_address_collection'), 'required');
  assert.equal(session.body.get('tax_id_collection[enabled]'), 'true', 'ΑΦΜ for the invoice');
  assert.equal(session.body.get('metadata[gcqSchoolId]'), 'alpha');
  assert.equal(session.body.get('subscription_data[metadata][gcqSchoolId]'), 'alpha');
  assert.equal(session.body.get('subscription_data[metadata][interval]'), 'year');
  const anchorOrTrial = Number(session.body.get('subscription_data[billing_cycle_anchor]') || session.body.get('subscription_data[trial_end]'));
  assert.ok(anchorOrTrial > Date.now() / 1000, 'the first full charge is on a school-calendar date');

  await runInSchool('alpha', () => handlers.createCheckout(as('alpha-teacher', { tier: 'pro', interval: 'month' })));
  const monthly = calls.filter((call) => call.url.endsWith('/checkout/sessions')).at(-1);
  assert.equal(monthly.body.get('line_items[0][price]'), 'price_p');
  assert.equal(monthly.body.get('subscription_data[metadata][interval]'), 'month');
  await assert.rejects(runInSchool('alpha', () => handlers.createCheckout(as('alpha-teacher', { tier: 'pro', interval: 'weekly' }))), { code: 'invalid-argument' });
  assert.equal((await db.doc('schools/alpha').get()).data().billing.stripeCustomerId, 'cus_new');

  await runInSchool('alpha', () => handlers.createCheckout(as('alpha-teacher', { tier: 'elite' })));
  assert.equal(calls.filter((call) => call.url.endsWith('/customers')).length, 1, 'the school keeps one Stripe customer');

  await assert.rejects(runInSchool('alpha', () => handlers.createCheckout(as('alpha-teacher', { tier: 'pro', successUrl: 'https://evil.example/' }))), { code: 'invalid-argument' });
  await assert.rejects(runInSchool('alpha', () => handlers.createCheckout(as('alpha-teacher', { tier: 'gold' }))), { code: 'invalid-argument' });
  await assert.rejects(runInSchool('alpha', () => handlers.createPortal(as('alpha-teacher'))), { code: 'permission-denied' });
  assert.equal((await runInSchool('alpha', () => handlers.createPortal(as('alpha-office')))).url, 'https://billing.stripe.test/p');
  await assert.rejects(handlers.createCheckout(as('teacher', { tier: 'pro' })), { code: 'failed-precondition' }, 'founding school never pays online');
});

platformTest('Stripe summer pause: monthly plans pause once per summer until 15 August; yearly plans and the founding school are left alone', async () => {
  await db.doc('schools/alpha').set({ name: 'Alpha', status: 'active', billing: { interval: 'month', stripeSubscriptionId: 'sub_month' } });
  await db.doc('schools/beta').set({ name: 'Beta', status: 'active', billing: { interval: 'year', stripeSubscriptionId: 'sub_year' } });
  await db.doc('schools/gamma').set({ name: 'Gamma', status: 'active', billing: { interval: 'month' } });
  const calls = [];
  const handlers = billingHandlers(calls);

  assert.equal((await handlers.pauseMonthlyPlansForSummer(Date.parse('2027-05-20T10:00:00Z'))).skipped, 'not-summer');
  assert.equal(calls.length, 0);

  const june = Date.parse('2027-06-20T10:00:00Z');
  assert.equal((await handlers.pauseMonthlyPlansForSummer(june)).paused, 1);
  assert.equal(calls.length, 1);
  assert.ok(calls[0].url.endsWith('/subscriptions/sub_month'), calls[0].url);
  assert.equal(calls[0].body.get('pause_collection[behavior]'), 'void');
  const resumesAt = Number(calls[0].body.get('pause_collection[resumes_at]'));
  assert.equal(new Date(resumesAt * 1000).toISOString(), '2027-08-14T21:00:00.000Z', '15 August, midnight in Athens');
  assert.equal((await db.doc('schools/alpha').get()).data().billing.summerPauseYear, 2027);

  assert.equal((await handlers.pauseMonthlyPlansForSummer(june + 86400000)).paused, 0, 'once per summer');
  assert.equal(calls.length, 1);
});

// ---- Operator management: details, teachers, export, delete (functions/platformAdmin.js) ----
const { createPlatformAdminHandlers } = require(path.join(FUNCTIONS, 'platformAdmin.js'));

function fakeAuth() {
  const users = new Map();
  return {
    users,
    add(uid, email) { users.set(uid, { uid, email, disabled: false, metadata: {} }); },
    async getUsers(ids) { return { users: ids.map(({ uid }) => users.get(uid)).filter(Boolean) }; },
    async getUser(uid) { return users.get(uid); },
    async updateUser(uid, patch) { Object.assign(users.get(uid), patch); },
    async revokeRefreshTokens() {},
    async generatePasswordResetLink(email) { return `https://reset.test/?email=${encodeURIComponent(email)}`; },
    async deleteUsers(ids) { ids.forEach((uid) => users.delete(uid)); return { successCount: ids.length }; },
  };
}

function fakeBucket() {
  const files = new Map();
  return {
    name: 'demo-bucket',
    files,
    file(name) { return { save: async (data) => files.set(name, data), delete: async () => files.delete(name) }; },
    async getFiles({ prefix }) {
      return [[...files.keys()].filter((name) => name.startsWith(prefix)).map((name) => ({ delete: async () => files.delete(name) }))];
    },
  };
}

function adminHandlers({ authFake, bucket, cancels }) {
  return createPlatformAdminHandlers({
    db, auth: authFake, FieldValue, HttpsError,
    getBucket: () => bucket,
    requireOperator: async (request) => {
      if (request.auth?.uid !== 'office') throw new HttpsError('permission-denied', 'Only the platform operator can do this.');
      return { uid: 'office' };
    },
    PROFILE_COLLECTION: 'user_profiles',
    SCHOOLS_COLLECTION: 'schools',
    cancelStripeSubscription: cancels ? async (id) => { cancels.push(id); return { cancelled: true }; } : null,
  });
}

async function seedFullSchool(authFake, bucket) {
  const root = 'artifacts/alpha/public/data';
  await Promise.all([
    db.doc('schools/alpha').set({ name: 'Alpha', status: 'active', subscription: { tier: 'pro' }, billing: { stripeSubscriptionId: 'sub_alpha', interval: 'year' } }),
    db.doc('user_profiles/alpha-office').set({ role: 'secretary', status: 'active', schoolId: 'alpha' }),
    db.doc('user_profiles/alpha-t1').set({ role: 'teacher', status: 'active', schoolId: 'alpha', displayName: 'Maria' }),
    db.doc('user_profiles/alpha-p1').set({ role: 'parent', status: 'active', schoolId: 'alpha', linkedStudentId: 's1' }),
    db.doc('teachers/alpha-t1').set({ displayName: 'Maria' }),
    db.doc(`${root}/school_roles/secretary`).set({ uid: 'alpha-office', status: 'active', username: 'office' }),
    db.doc(`${root}/classes/c1`).set({ name: 'Stars' }),
    db.doc(`${root}/students/s1`).set({ name: 'Anna', enrollmentStatus: 'active', classId: 'c1' }),
    db.doc(`${root}/student_scores/s1/monthly_history/2026-09`).set({ stars: 4 }),
    db.doc('billing_webhook_events/evt_alpha').set({ schoolId: 'alpha' }),
    // Another school and the founding school must not be touched.
    db.doc('schools/beta').set({ name: 'Beta', status: 'active' }),
    db.doc('user_profiles/beta-t1').set({ role: 'teacher', status: 'active', schoolId: 'beta' }),
    db.doc('artifacts/beta/public/data/students/sb').set({ name: 'Ben' }),
  ]);
  ['alpha-office', 'alpha-t1', 'alpha-p1', 'beta-t1'].forEach((uid) => authFake.add(uid, `${uid}@example.test`));
  for (const name of ['avatars/s1/avatar.webp', 'story_images/c1/1.jpg', 'adventure_logs/alpha-t1/p/1.jpg', 'avatars/sb/avatar.webp', 'avatars/student-1/avatar.webp']) bucket.files.set(name, 'x');
}

platformTest('operator management: details, teacher switch-off and reset link; founding school is view-only', async () => {
  const authFake = fakeAuth();
  const bucket = fakeBucket();
  await seedFullSchool(authFake, bucket);
  const admin = adminHandlers({ authFake, bucket });
  await assert.rejects(admin.getSchoolDetails(as('teacher', { schoolId: 'alpha' })), { code: 'permission-denied' });

  const details = await admin.getSchoolDetails(as('office', { schoolId: 'alpha' }));
  assert.equal(details.name, 'Alpha');
  assert.deepEqual(details.counts, { classes: 1, students: 1, teachers: 1, familyLogins: 1 });
  assert.equal(details.office.username, 'office');
  assert.deepEqual(details.teachers.map((t) => [t.name, t.email, t.status]), [['Maria', 'alpha-t1@example.test', 'active']]);
  assert.equal(details.billing.interval, 'year');

  await admin.setTeacherStatus(as('office', { schoolId: 'alpha', uid: 'alpha-t1', status: 'disabled' }));
  assert.equal(authFake.users.get('alpha-t1').disabled, true);
  assert.equal((await db.doc('user_profiles/alpha-t1').get()).data().status, 'disabled');
  await assert.rejects(admin.setTeacherStatus(as('office', { schoolId: 'alpha', uid: 'beta-t1', status: 'disabled' })), { code: 'not-found' }, 'only teachers of that school');
  assert.match((await admin.teacherPasswordLink(as('office', { schoolId: 'alpha', uid: 'alpha-t1' }))).link, /reset\.test/);

  const founding = await admin.getSchoolDetails(as('office', { schoolId: 'great-class-quest' }));
  assert.equal(founding.founding, true);
  await assert.rejects(admin.setTeacherStatus(as('office', { schoolId: 'great-class-quest', uid: 'teacher', status: 'disabled' })), { code: 'failed-precondition' });
  await assert.rejects(admin.deleteSchool(as('office', { schoolId: 'great-class-quest', confirm: 'great-class-quest' })), { code: 'failed-precondition' });
});

platformTest('operator export and delete: everything of one school goes, nothing of any other school', async () => {
  const authFake = fakeAuth();
  const bucket = fakeBucket();
  const cancels = [];
  await seedFullSchool(authFake, bucket);
  const admin = adminHandlers({ authFake, bucket, cancels });

  const exported = await admin.exportSchool(as('office', { schoolId: 'alpha' }));
  assert.ok(exported.documents >= 4, `exported ${exported.documents} documents`);
  assert.equal(exported.profiles, 3);
  const exportFile = [...bucket.files.keys()].find((name) => name.startsWith('exports/alpha/'));
  const parsed = JSON.parse(bucket.files.get(exportFile));
  assert.ok(parsed.documents.some((doc) => doc.path.endsWith('monthly_history/2026-09')), 'nested history is included');

  await assert.rejects(admin.deleteSchool(as('office', { schoolId: 'alpha', confirm: 'alph' })), { code: 'invalid-argument' });
  assert.equal((await db.doc('schools/alpha').get()).data().status, 'active', 'a wrong code changes nothing');

  const result = await admin.deleteSchool(as('office', { schoolId: 'alpha', confirm: 'Alpha' }));
  assert.deepEqual(cancels, ['sub_alpha'], 'billing stopped first');
  assert.equal(result.logins, 3);
  assert.equal((await db.doc('schools/alpha').get()).exists, false);
  assert.equal((await db.doc('artifacts/alpha/public/data/students/s1').get()).exists, false);
  assert.equal((await db.doc('artifacts/alpha/public/data/student_scores/s1/monthly_history/2026-09').get()).exists, false);
  for (const uid of ['alpha-office', 'alpha-t1', 'alpha-p1']) {
    assert.equal((await db.doc(`user_profiles/${uid}`).get()).exists, false, uid);
    assert.equal(authFake.users.has(uid), false, `${uid} login deleted`);
  }
  assert.equal((await db.doc('teachers/alpha-t1').get()).exists, false);
  assert.equal((await db.doc('billing_webhook_events/evt_alpha').get()).exists, false);
  assert.deepEqual([...bucket.files.keys()].sort(), ['avatars/sb/avatar.webp', 'avatars/student-1/avatar.webp'], 'only other schools\' pictures remain');
  const record = await db.collection('platform/deletions/schools').get();
  assert.equal(record.size, 1);
  assert.equal(record.docs[0].data().schoolId, 'alpha');

  // Untouched: the other school and the founding school.
  assert.equal((await db.doc('schools/beta').get()).exists, true);
  assert.equal((await db.doc('user_profiles/beta-t1').get()).exists, true);
  assert.equal(authFake.users.has('beta-t1'), true);
  assert.equal((await db.doc('artifacts/beta/public/data/students/sb').get()).exists, true);
  assert.equal((await db.doc('user_profiles/teacher').get()).exists, true);
  assert.equal((await db.doc(`${ROOT}/school_roles/secretary`).get()).exists, true);
});

platformTest('a school that pays online cannot be deleted while online payment is switched off', async () => {
  const authFake = fakeAuth();
  const bucket = fakeBucket();
  await seedFullSchool(authFake, bucket);
  const admin = adminHandlers({ authFake, bucket, cancels: null });
  await assert.rejects(admin.deleteSchool(as('office', { schoolId: 'alpha', confirm: 'alpha' })), { code: 'failed-precondition' });
  assert.equal((await db.doc('artifacts/alpha/public/data/students/s1').get()).exists, true, 'nothing deleted');
});
