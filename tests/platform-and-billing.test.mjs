import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { BILLED_MONTHS_PER_YEAR, formatEuro, normalizeBillingInterval, PLAN_PRICES, planPriceCopy, yearlyPerSchoolMonth, yearlySaving } from '../config/tiers/pricing.mjs';
import { filterSchools, schoolYearlyIncome, stripeCustomerUrl, suggestSchoolCode, summarizeSchools } from '../features/operatorConsoleCore.mjs';
import { detailPageHtml, listPageHtml } from '../features/operatorConsoleView.mjs';
import core from '../functions/billing/stripeCore.cjs';
import core2 from '../functions/platformCore.cjs';
import presets from '../functions/tierPresets.js';
import { parseSchoolCodeFromLocation } from '../utils/deviceSchool.mjs';
import * as tenant from '../utils/tenant.mjs';
import { readFileSync } from './helpers/source.mjs';

describe('Billing', () => {

function signed(payload, secret, timestamp = Math.floor(Date.now() / 1000)) {
    const body = JSON.stringify(payload);
    const v1 = crypto.createHmac('sha256', secret).update(`${timestamp}.${body}`).digest('hex');
    return { body, header: `t=${timestamp},v1=${v1}` };
}

test('Stripe form encoding handles nested metadata and line items', () => {
    const form = core.encodeStripeForm({
        mode: 'subscription',
        line_items: [{ price: 'price_1', quantity: 1 }],
        metadata: { gcqSchoolId: 'alpha', tier: 'pro' },
        skip: undefined
    });
    const params = new URLSearchParams(form);
    assert.equal(params.get('mode'), 'subscription');
    assert.equal(params.get('line_items[0][price]'), 'price_1');
    assert.equal(params.get('line_items[0][quantity]'), '1');
    assert.equal(params.get('metadata[gcqSchoolId]'), 'alpha');
    assert.equal(params.has('skip'), false);
});

test('webhook signatures: genuine passes; tampered, foreign, old or missing fail', () => {
    const { body, header } = signed({ id: 'evt_1' }, 'whsec_test');
    assert.equal(core.verifyStripeSignature(body, header, 'whsec_test').id, 'evt_1');
    assert.equal(core.verifyStripeSignature(Buffer.from(body), header, 'whsec_test').id, 'evt_1');
    assert.throws(() => core.verifyStripeSignature(body.replace('evt_1', 'evt_2'), header, 'whsec_test'), /does not match/);
    assert.throws(() => core.verifyStripeSignature(body, header, 'whsec_other'), /does not match/);
    const old = signed({ id: 'evt_1' }, 'whsec_test', Math.floor(Date.now() / 1000) - 3600);
    assert.throws(() => core.verifyStripeSignature(old.body, old.header, 'whsec_test'), /too old/);
    assert.throws(() => core.verifyStripeSignature(body, '', 'whsec_test'), /Missing/);
    assert.throws(() => core.verifyStripeSignature(body, header, ''), /not configured/);
});

test('events map to one school plan change', () => {
    const priceIds = { starter: { month: 'price_s' }, pro: { month: 'price_p', year: 'price_py' }, elite: { month: 'price_e', year: 'price_ey' } };
    assert.deepEqual(core.planChangeFromEvent({
        type: 'checkout.session.completed',
        data: { object: { metadata: { gcqSchoolId: 'alpha', tier: 'pro' }, customer: 'cus_1', subscription: 'sub_1' } }
    }, priceIds), { schoolId: 'alpha', tier: 'pro', interval: null, customerId: 'cus_1', subscriptionId: 'sub_1', status: 'active' });

    const sub = (extra) => ({ type: 'customer.subscription.updated', data: { object: { id: 'sub_1', customer: 'cus_1', status: 'active', metadata: { gcqSchoolId: 'alpha', tier: 'pro' }, items: { data: [{ price: { id: 'price_e' } }] }, ...extra } } });
    assert.equal(core.planChangeFromEvent(sub({}), priceIds).tier, 'elite', 'the price decides, not old metadata');
    assert.equal(core.planChangeFromEvent(sub({}), priceIds).interval, 'month');
    const yearly = core.planChangeFromEvent(sub({ items: { data: [{ price: { id: 'price_py' } }] } }), priceIds);
    assert.deepEqual([yearly.tier, yearly.interval], ['pro', 'year'], 'a switch to yearly in the portal is seen');
    assert.equal(core.planChangeFromEvent(sub({ status: 'past_due' }), priceIds).tier, 'elite', 'Stripe is still retrying');
    assert.equal(core.planChangeFromEvent(sub({ status: 'canceled' }), priceIds).tier, 'expired');
    assert.equal(core.planChangeFromEvent({ ...sub({}), type: 'customer.subscription.deleted' }, priceIds).tier, 'expired');
    assert.equal(core.planChangeFromEvent(sub({ items: { data: [{ price: 'price_unknown' }] } }), priceIds).tier, 'pro', 'falls back to metadata');
    assert.equal(core.planChangeFromEvent({ type: 'invoice.paid', data: { object: {} } }, priceIds), null);
    assert.equal(core.planChangeFromEvent({ type: 'checkout.session.completed', data: { object: { metadata: { tier: 'gold' } } } }, priceIds).tier, null);
});

test('price ids come from the environment; return links only to our sites', () => {
    assert.deepEqual(core.readPriceIds({ GCQ_STRIPE_PRICE_PRO: ' price_p ', GCQ_STRIPE_PRICE_ELITE: '' }), { pro: { month: 'price_p' } }, 'a bare price id is the monthly one');
    assert.deepEqual(core.readPriceIds({
        GCQ_STRIPE_PRICE_PRO_MONTHLY: 'price_pm', GCQ_STRIPE_PRICE_PRO_YEARLY: 'price_py', GCQ_STRIPE_PRICE_PRO: 'old',
        GCQ_STRIPE_PRICE_ELITE_YEARLY: 'price_ey'
    }), { pro: { month: 'price_pm', year: 'price_py' }, elite: { year: 'price_ey' } });
    assert.deepEqual(core.tierForPrice('price_py', { pro: { month: 'price_pm', year: 'price_py' } }), { tier: 'pro', interval: 'year' });
    assert.equal(core.tierForPrice('nope', { pro: { month: 'price_pm' } }), null);
    const origins = core.readAllowedOrigins({ GCQ_BILLING_RETURN_ORIGINS: 'https://app.example.gr' });
    assert.equal(core.allowedReturnUrl('https://app.example.gr/x?y=1', origins, 'f'), 'https://app.example.gr/x?y=1');
    assert.equal(core.allowedReturnUrl('https://greatclassquest.gr/?a=1', origins, 'f'), 'https://greatclassquest.gr/?a=1');
    assert.throws(() => core.allowedReturnUrl('https://greatclassquest.gr.evil.example/', origins, 'f'), /not allowed/);
    assert.equal(core.allowedReturnUrl('', origins, 'fallback'), 'fallback');
    assert.throws(() => core.allowedReturnUrl('https://evil.example/', origins, 'f'), /not allowed/);
    assert.throws(() => core.allowedReturnUrl('javascript:alert(1)', origins, 'f'), /not allowed|not valid/);
});

const at = (iso) => Date.parse(iso);
const athensDate = (seconds) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Athens', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(seconds * 1000));

test('billing dates: monthly on the 1st, yearly on 1 September, Athens midnight in summer and winter time', () => {
    assert.equal(athensDate(core.athensMidnight(2026, 9, 1)), '2026-09-01, 00:00');
    assert.equal(athensDate(core.athensMidnight(2027, 1, 1)), '2027-01-01, 00:00');
    assert.equal(athensDate(core.athensMidnight(2026, 13, 1)), '2027-01-01, 00:00', 'month 13 rolls into January');

    const october = at('2026-10-06T10:00:00Z');
    assert.equal(athensDate(core.checkoutSchedule('month', october).billing_cycle_anchor), '2026-11-01, 00:00');
    assert.equal(athensDate(core.checkoutSchedule('year', october).billing_cycle_anchor), '2027-09-01, 00:00');
    const may = at('2027-05-10T10:00:00Z');
    assert.equal(athensDate(core.checkoutSchedule('year', may).billing_cycle_anchor), '2027-09-01, 00:00', 'joining in May pays only to 31 August');
});

test('joining in July or August costs nothing until 1 September', () => {
    for (const interval of ['month', 'year']) {
        const schedule = core.checkoutSchedule(interval, at('2027-07-10T10:00:00Z'));
        assert.equal(athensDate(schedule.trial_end), '2027-09-01, 00:00');
        assert.equal('billing_cycle_anchor' in schedule, false);
    }
    // Too close to 1 September for a Stripe trial (it needs 48 hours): bill from 1 September.
    const late = core.checkoutSchedule('month', at('2027-08-30T12:00:00Z'));
    assert.equal(athensDate(late.billing_cycle_anchor), '2027-09-01, 00:00');
    assert.equal('trial_end' in late, false);
});

test('anchors are always comfortably in the future', () => {
    const lastMinute = at('2026-10-31T21:30:00Z'); // 31 Oct, 23:30 in Athens
    const schedule = core.checkoutSchedule('month', lastMinute);
    assert.ok(schedule.billing_cycle_anchor - lastMinute / 1000 >= 3600);
    assert.equal(athensDate(schedule.billing_cycle_anchor), '2026-12-01, 00:00');
});

test('the summer pause covers the 1 July and 1 August payments with margin on both sides', () => {
    assert.equal(core.summerPauseWindow(at('2027-06-14T10:00:00Z')).active, false);
    assert.equal(core.summerPauseWindow(at('2027-06-15T10:00:00Z')).active, true);
    assert.equal(core.summerPauseWindow(at('2027-08-14T10:00:00Z')).active, true);
    assert.equal(core.summerPauseWindow(at('2027-08-15T10:00:00Z')).active, false);
    const window = core.summerPauseWindow(at('2027-06-20T10:00:00Z'));
    assert.equal(window.year, 2027);
    assert.equal(athensDate(window.resumesAt), '2027-08-15, 00:00');
    assert.ok(window.resumesAt > core.athensMidnight(2027, 8, 1) && window.resumesAt < core.athensMidnight(2027, 9, 1));
});
});

describe('Pricing', () => {
test('the agreed prices: monthly Sept–June, yearly about 20% less than 10 months', () => {
    assert.deepEqual(PLAN_PRICES, { starter: { month: 19, year: 150 }, pro: { month: 35, year: 280 }, elite: { month: 49, year: 390 } });
    assert.equal(BILLED_MONTHS_PER_YEAR, 10);
    for (const tier of Object.keys(PLAN_PRICES)) {
        const tenMonths = PLAN_PRICES[tier].month * 10;
        const discount = 1 - PLAN_PRICES[tier].year / tenMonths;
        assert.ok(discount >= 0.19 && discount <= 0.22, `${tier} yearly discount ${discount}`);
        assert.equal(yearlySaving(tier), tenMonths - PLAN_PRICES[tier].year);
    }
    assert.equal(yearlySaving('pro'), 70);
    assert.equal(yearlyPerSchoolMonth('pro'), 28);
});

test('display copy for each plan and billing choice', () => {
    assert.deepEqual(planPriceCopy('pro', 'year'), { amount: '€280', unit: '/school year', note: 'Save €70 · about €28 a month', vat: '+ VAT' });
    assert.deepEqual(planPriceCopy('elite', 'month'), { amount: '€49', unit: '/month', note: 'Sept–June only · summer free', vat: '+ VAT' });
    assert.equal(planPriceCopy('starter', 'weekly').unit, '/school year', 'unknown choices fall back to yearly');
    assert.equal(planPriceCopy('platinum', 'year'), null);
    assert.equal(normalizeBillingInterval('month'), 'month');
    assert.equal(normalizeBillingInterval(undefined), 'year');
    assert.equal(formatEuro(19.5), '€19.50');
});
});

describe('Stripe setup', () => {
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const fakeStripe = pathToFileURL(path.join(root, 'tests', 'helpers', 'fakeStripe.mjs')).href;

function runSetup(dir, key, extraArgs = []) {
    return spawnSync(process.execPath, ['--import', fakeStripe, path.join(root, 'scripts', 'stripe-setup.mjs'), '--dry-run', ...extraArgs], {
        cwd: root,
        encoding: 'utf8',
        env: {
            ...process.env,
            STRIPE_SECRET_KEY_INPUT: key,
            FAKE_STRIPE_STATE: path.join(dir, 'stripe.json'),
            GCQ_STRIPE_SETUP_ENV_FILE: path.join(dir, '.env'),
        },
    });
}

test('stripe setup creates everything once, reuses it on a second run, and never prints the key', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gcq-stripe-'));
    const key = 'sk_test_secret_do_not_print_123';
    const first = runSetup(dir, key);
    assert.equal(first.status, 0, first.stdout + first.stderr);
    assert.equal(`${first.stdout}${first.stderr}`.includes(key), false, 'the secret key is never printed');
    assert.match(first.stdout, /Starter\s+€19\/month, €150\/year\s+created/);

    const state = JSON.parse(readFileSync(path.join(dir, 'stripe.json'), 'utf8'));
    const prices = state.objects.prices;
    const byKey = Object.fromEntries(prices.map((price) => [price.lookup_key, price]));
    assert.equal(byKey.gcq_pro_monthly.unit_amount, 3500);
    assert.equal(byKey.gcq_pro_monthly.recurring.interval, 'month');
    assert.equal(byKey.gcq_pro_yearly.unit_amount, 28000);
    assert.equal(byKey.gcq_elite_yearly.unit_amount, 39000);
    assert.equal(byKey.gcq_starter_monthly.tax_behavior, 'exclusive');
    assert.equal(byKey.gcq_starter_monthly.currency, 'eur');
    const tax = state.objects.tax_rates[0];
    assert.deepEqual([tax.percentage, tax.inclusive, tax.country], ['24', 'false', 'GR']);
    const coupon = state.objects.coupons[0];
    assert.deepEqual([coupon.id, coupon.percent_off, coupon.duration, coupon.duration_in_months], ['gcq-founding-20', '20', 'repeating', '12']);
    const promo = state.objects.promotion_codes[0];
    assert.deepEqual([promo.code, promo.max_redemptions, promo.restrictions.first_time_transaction], ['FOUNDING20', '5', 'true']);
    const webhook = state.objects.webhook_endpoints[0];
    assert.equal(webhook.url, 'https://europe-west1-the-great-class-quest.cloudfunctions.net/stripeWebhook');
    assert.deepEqual(webhook.enabled_events, ['checkout.session.completed', 'customer.subscription.updated', 'customer.subscription.deleted']);
    assert.equal(webhook.api_version, '2024-06-20');
    const portal = state.objects['billing_portal/configurations'][0];
    assert.equal(portal.features.subscription_cancel.mode, 'at_period_end');
    assert.equal(portal.features.subscription_update.products.length, 3);

    const env = readFileSync(path.join(dir, '.env'), 'utf8');
    assert.match(env, /^GCQ_ENABLE_STRIPE=true$/m);
    assert.match(env, new RegExp(`^GCQ_STRIPE_PRICE_PRO_YEARLY=${byKey.gcq_pro_yearly.id}$`, 'm'));
    assert.match(env, new RegExp(`^GCQ_STRIPE_TAX_RATE=${tax.id}$`, 'm'));
    assert.equal(env.includes(key), false, 'the key never goes into .env');
    assert.equal(env.includes('whsec_'), false, 'nor the webhook secret');

    const createdBefore = state.calls.filter((call) => call.startsWith('POST') && !/\/(prices|webhook_endpoints|billing_portal\/configurations)\//.test(call)).length;
    const second = runSetup(dir, key);
    assert.equal(second.status, 0, second.stdout + second.stderr);
    assert.match(second.stdout, /Starter\s+€19\/month, €150\/year\s+already there/);
    assert.match(second.stdout, /already existed, so its signing secret is unchanged/);
    const after = JSON.parse(readFileSync(path.join(dir, 'stripe.json'), 'utf8'));
    assert.equal(after.objects.prices.length, 6, 'no duplicate prices');
    assert.equal(after.objects.products.length, 3);
    assert.equal(after.objects.tax_rates.length, 1);
    assert.equal(after.objects.promotion_codes.length, 1);
    assert.equal(after.objects.webhook_endpoints.length, 1);
    const createsOnSecondRun = after.calls.slice(state.calls.length).filter((call) => /^POST \/(tax_rates|products|prices|coupons|promotion_codes|webhook_endpoints|billing_portal\/configurations)$/.test(call));
    assert.deepEqual(createsOnSecondRun, [], 'nothing new is created');
    assert.ok(createdBefore > 0);
});

test('stripe setup refuses a live key without --live, and anything that is not a key', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gcq-stripe-'));
    const live = runSetup(dir, 'sk_live_abc');
    assert.notEqual(live.status, 0);
    assert.match(live.stdout, /LIVE key/);
    const junk = runSetup(dir, 'hello');
    assert.notEqual(junk.status, 0);
    assert.match(junk.stdout, /does not look like a Stripe secret key/);
    assert.equal(fs.existsSync(path.join(dir, '.env')), false, 'nothing written');
});
});

describe('Platform', () => {

test('the Functions copy of the plan presets matches config/tiers exactly', () => {
    for (const tier of ['pending', 'starter', 'pro', 'elite', 'expired']) {
        const source = JSON.parse(readFileSync(new URL(`../config/tiers/${tier}.json`, import.meta.url), 'utf8'));
        assert.deepEqual(presets[tier], source, tier);
    }
});

test('a new school needs a name, a free code and a known plan', () => {
    assert.deepEqual(core2.validateNewSchool({ name: '  Alpha   School ', schoolId: 'Alpha-Patras', tier: 'PRO' }),
        { name: 'Alpha School', schoolId: 'alpha-patras', tier: 'pro', endsAt: null });
    assert.throws(() => core2.validateNewSchool({ name: 'A', schoolId: 'alpha', tier: 'pro' }), /name/);
    assert.throws(() => core2.validateNewSchool({ name: 'Alpha', schoolId: 'great-class-quest', tier: 'pro' }), /reserved/);
    assert.throws(() => core2.validateNewSchool({ name: 'Alpha', schoolId: 'ab', tier: 'pro' }), /3 to 63/);
    assert.throws(() => core2.validateNewSchool({ name: 'Alpha', schoolId: 'a/b', tier: 'pro' }), /3 to 63/);
    assert.throws(() => core2.validateNewSchool({ name: 'Alpha', schoolId: 'alpha', tier: 'gold' }), /plan/);
    assert.equal(core2.validateNewSchool({ name: 'Alpha', schoolId: 'alpha', tier: 'elite', endsAt: '2027-06-30' }).endsAt, '2027-06-30T23:59:59.000Z');
    assert.throws(() => core2.parsePlanEnd('30/06/2027'), /2027-06-30/);
});

test('a school plan is the tier preset plus its end date', () => {
    const plan = core2.buildSchoolPlan('elite', '2027-06-30T23:59:59.000Z', presets);
    assert.equal(plan.tier, 'elite');
    assert.equal(plan.eliteAI, true);
    assert.equal(plan.endsAt, '2027-06-30T23:59:59.000Z');
    assert.equal('endsAt' in core2.buildSchoolPlan('pro', null, presets), false);
});

test('teacher codes are readable, hashed per school and checked in constant time', () => {
    const code = core2.generateJoinCode();
    assert.match(code, /^[A-HJ-NP-Z2-9]{5}-[A-HJ-NP-Z2-9]{5}$/);
    const hash = core2.hashJoinCode('alpha', code);
    assert.notEqual(hash, core2.hashJoinCode('beta', code));
    assert.equal(core2.joinCodeMatches('alpha', code.toLowerCase().replace('-', ' '), hash), true);
    assert.equal(core2.joinCodeMatches('beta', code, hash), false);
    assert.equal(core2.joinCodeMatches('alpha', 'WRONG-CODE1', hash), false);
    assert.equal(core2.joinCodeMatches('alpha', code, undefined), false);
});

test('the console suggests a Latin school code from a Greek or English name', () => {
    assert.equal(suggestSchoolCode('Φροντιστήριο Άλφα Πάτρας'), 'frontistirio-alfa-patras');
    assert.equal(suggestSchoolCode('Prodigies Language School!'), 'prodigies-language-school');
    assert.equal(suggestSchoolCode('  '), '');
});

test('a school link picks the device school from ?school= or the #fragment', () => {
    assert.equal(parseSchoolCodeFromLocation('?school=Alpha-Patras', ''), 'alpha-patras');
    assert.equal(parseSchoolCodeFromLocation('', '#secretary-setup=tok&school=beta'), 'beta');
    assert.equal(parseSchoolCodeFromLocation('?school=../evil', ''), null);
    assert.equal(parseSchoolCodeFromLocation('', '#secretary-setup=tok'), null);
});

test('the family sign-in link keeps another school on its own gate', async () => {
    const { getParentLoginUrl } = await import('../features/familyAccessKit.js');
    assert.equal(getParentLoginUrl('https://x.io/app/index.html?school=a#z', 'great-class-quest'), 'https://x.io/app/?login=parent');
    assert.equal(getParentLoginUrl('https://x.io/app/', 'alpha-patras'), 'https://x.io/app/?school=alpha-patras&login=parent');
});
});

describe('Operator console', () => {
const schools = [
    { schoolId: 'alfa', name: 'Φροντιστήριο Άλφα', status: 'active', tier: 'pro', billing: { paysOnline: true, interval: 'year' } },
    { schoolId: 'beta', name: 'Beta English', status: 'active', tier: 'elite', billing: { paysOnline: true, interval: 'month' } },
    { schoolId: 'gamma', name: 'Gamma', status: 'active', tier: 'starter', billing: { paysOnline: false } },
    { schoolId: 'delta', name: 'Delta', status: 'suspended', tier: 'pro', billing: { paysOnline: true, interval: 'year' } },
    { schoolId: 'epsilon', name: 'Epsilon', status: 'active', tier: 'pending', billing: {} }
];

test('yearly income counts card payments by their choice and invoiced schools at the yearly price', () => {
    assert.deepEqual(schoolYearlyIncome(schools[0]), { amount: 280, kind: 'online' });
    assert.deepEqual(schoolYearlyIncome(schools[1]), { amount: 490, kind: 'online' }, 'monthly = 10 payments');
    assert.deepEqual(schoolYearlyIncome(schools[2]), { amount: 150, kind: 'manual' });
    assert.equal(schoolYearlyIncome(schools[3]).amount, 0, 'suspended schools bring nothing');
    assert.equal(schoolYearlyIncome(schools[4]).amount, 0, 'pending schools bring nothing');
    assert.equal(schoolYearlyIncome({ founding: true, status: 'active', tier: 'elite' }).amount, 0, 'your own school is not income');
});

test('the overview counts schools, plans and income, never the founding school', () => {
    const summary = summarizeSchools([...schools, { founding: true, schoolId: 'great-class-quest', status: 'active', tier: 'elite' }]);
    assert.equal(summary.total, 5);
    assert.equal(summary.active, 4);
    assert.equal(summary.suspended, 1);
    assert.deepEqual(summary.plans, { pending: 1, starter: 1, pro: 2, elite: 1, expired: 0 });
    assert.equal(summary.paysOnline, 3);
    assert.deepEqual(summary.income, { online: 770, manual: 150, total: 920 });
});

test('search ignores case and Greek accents; Stripe links open the right mode', () => {
    assert.deepEqual(filterSchools(schools, 'αλφα').map((s) => s.schoolId), ['alfa']);
    assert.deepEqual(filterSchools(schools, 'BETA').map((s) => s.schoolId), ['beta']);
    assert.equal(filterSchools(schools, '').length, 5);
    assert.equal(stripeCustomerUrl({ stripeCustomerId: 'cus_123', livemode: false }), 'https://dashboard.stripe.com/test/customers/cus_123');
    assert.equal(stripeCustomerUrl({ stripeCustomerId: 'cus_123', livemode: true }), 'https://dashboard.stripe.com/customers/cus_123');
    assert.equal(stripeCustomerUrl({ stripeCustomerId: 'javascript:alert(1)' }), '');
});

const details = {
    schoolId: 'alfa', name: 'Alfa <b>', status: 'active', createdAt: '2026-10-01T10:00:00Z', founding: false,
    plan: { tier: 'pro', endsAt: null },
    billing: { interval: 'year', stripeStatus: 'active', stripeCustomerId: 'cus_9', stripeSubscriptionId: 'sub_9', livemode: false },
    office: { active: true, username: 'office', uid: 'u1' },
    counts: { classes: 4, students: 50, teachers: 1, familyLogins: 20 },
    teachers: [{ uid: 't1', name: 'Maria', email: 'maria@example.test', status: 'active', lastSignIn: null }]
};

test('the school page escapes names, keeps delete locked until the code is typed, and shows the founding school read-only', () => {
    const locked = detailPageHtml(details);
    assert.ok(locked.includes('Alfa &lt;b&gt;'));
    assert.match(locked, /data-action="delete" disabled/);
    assert.match(locked, /test\/customers\/cus_9/);
    assert.match(locked, /data-action="teacher-status" data-uid="t1" data-status="disabled"/);
    assert.doesNotMatch(detailPageHtml(details, { deleteCode: 'ALFA ' }), /data-action="delete" disabled/);
    const founding = detailPageHtml({ ...details, founding: true });
    assert.doesNotMatch(founding, /data-action="delete"/);
    assert.doesNotMatch(founding, /data-action="save-plan"/);
});

test('the list shows your school first and filters by the search', () => {
    const html = listPageHtml({ schools, founding: { founding: true, schoolId: 'great-class-quest', name: 'Prodigies', status: 'active', tier: 'elite' }, query: '' });
    assert.ok(html.indexOf('Prodigies') < html.indexOf('Beta English'));
    assert.match(html, /Your school/);
    assert.doesNotMatch(listPageHtml({ schools, query: 'gamma' }), /Beta English/);
});
});

describe('Tenant', () => {
test('defaults to the founding school so existing data stays where it is', () => {
    tenant.resetSchoolId();
    assert.equal(tenant.getSchoolId(), 'great-class-quest');
    assert.equal(tenant.PUBLIC_DATA_PATH, 'artifacts/great-class-quest/public/data');
    assert.equal(tenant.dataPath('students'), 'artifacts/great-class-quest/public/data/students');
    assert.equal(tenant.dataPath(), 'artifacts/great-class-quest/public/data');
});

test('PUBLIC_DATA_PATH is a live binding that follows setSchoolId', () => {
    tenant.setSchoolId('alpha-patras');
    assert.equal(tenant.PUBLIC_DATA_PATH, 'artifacts/alpha-patras/public/data');
    assert.equal(tenant.dataPath('/classes/c1'), 'artifacts/alpha-patras/public/data/classes/c1');
    tenant.resetSchoolId();
    assert.equal(tenant.PUBLIC_DATA_PATH, 'artifacts/great-class-quest/public/data');
});

test('rejects ids that could escape the school root', () => {
    for (const bad of ['', '../x', 'a/b', 'A B', '-x', 'x-', 'a'.repeat(64), null, undefined]) {
        assert.equal(tenant.normalizeSchoolId(bad), null, String(bad));
        assert.throws(() => tenant.setSchoolId(bad));
    }
    assert.equal(tenant.getSchoolId(), 'great-class-quest');
    assert.equal(tenant.normalizeSchoolId('  Alpha-1 '), 'alpha-1');
});

test('profiles without a schoolId belong to the founding school', () => {
    assert.equal(tenant.resolveProfileSchoolId({}), 'great-class-quest');
    assert.equal(tenant.resolveProfileSchoolId(null), 'great-class-quest');
    assert.equal(tenant.resolveProfileSchoolId({ schoolId: 'beta' }), 'beta');
    assert.equal(tenant.resolveProfileSchoolId({ schoolId: '../evil' }), null);
});

const serverTenant = createRequire(import.meta.url)('../functions/tenant.js');

test('functions: outside a call the founding school is used, exactly as before', () => {
    assert.equal(serverTenant.currentSchoolId(), 'great-class-quest');
    assert.equal(serverTenant.dataRoot(), 'artifacts/great-class-quest/public/data');
    assert.equal(serverTenant.isFoundingSchool(), true);
});

test('functions: work awaited inside runInSchool keeps its school, and calls never mix', async () => {
    const seen = [];
    const visit = (id, delay) => serverTenant.runInSchool(id, async () => {
        await new Promise((resolve) => setTimeout(resolve, delay));
        seen.push([id, serverTenant.dataRoot()]);
    });
    await Promise.all([visit('school-a', 15), visit('school-b', 1), visit('great-class-quest', 5)]);
    assert.deepEqual(seen.sort(), [
        ['great-class-quest', 'artifacts/great-class-quest/public/data'],
        ['school-a', 'artifacts/school-a/public/data'],
        ['school-b', 'artifacts/school-b/public/data'],
    ]);
    assert.equal(serverTenant.currentSchoolId(), 'great-class-quest');
});

test('functions: profile and id validation match the browser', () => {
    assert.throws(() => serverTenant.runInSchool('../x', () => {}));
    assert.equal(serverTenant.resolveProfileSchoolId({}), 'great-class-quest');
    assert.equal(serverTenant.resolveProfileSchoolId({ schoolId: 'school-b' }), 'school-b');
    assert.equal(serverTenant.resolveProfileSchoolId({ schoolId: 'Bad/Id' }), null);
});
});
