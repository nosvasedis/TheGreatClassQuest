import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import * as resilience from '../utils/aiResilience.js';
import { isFinalAiErrorSource, schoolAiLimitMessage, shouldCountAsCircuitFailure } from '../utils/aiResilience.js';
import { createConcurrencyQueue } from '../utils/asyncQueue.js';
import { readFile, readFileSync } from './helpers/source.mjs';

describe('Ai resilience', () => {
async function loadResilience() {
  return import('../utils/aiResilience.js');
}

async function loadQueue() {
  return import('../utils/asyncQueue.js');
}

test('rate limits do not trip the AI circuit breaker', async () => {
  const { shouldCountAsCircuitFailure, isRetryableHttpStatus } = await loadResilience();

  assert.equal(shouldCountAsCircuitFailure({ name: 'RateLimitError', status: 429 }), false);
  assert.equal(shouldCountAsCircuitFailure({ name: 'TimeoutError' }), true);
  assert.equal(shouldCountAsCircuitFailure({ name: 'Error', status: 502 }), true);
  assert.equal(shouldCountAsCircuitFailure({ name: 'CircuitBreakerError', isCircuitBreaker: true }), false);

  assert.equal(isRetryableHttpStatus(429), true);
  assert.equal(isRetryableHttpStatus(503), true);
  assert.equal(isRetryableHttpStatus(400), false);
});

test('a spent Workers AI image allowance is final and does not trip the breaker', async () => {
  const { shouldCountAsCircuitFailure, isFinalAiErrorSource } = await loadResilience();

  assert.equal(isFinalAiErrorSource('workers-ai-quota'), true);
  assert.equal(isFinalAiErrorSource('workers-ai-image'), false);
  assert.equal(isFinalAiErrorSource(''), false);
  assert.equal(shouldCountAsCircuitFailure({ status: 503, errorSource: 'workers-ai-quota' }), false);
  assert.equal(shouldCountAsCircuitFailure({ status: 503, errorSource: 'workers-ai-image' }), true);
});

test('concurrency queue never runs more tasks than the limit', async () => {
  const { createConcurrencyQueue } = await loadQueue();
  const run = createConcurrencyQueue(2);
  let inFlight = 0;
  let peak = 0;

  await Promise.all(Array.from({ length: 6 }, () => run(async () => {
    inFlight += 1;
    peak = Math.max(peak, inFlight);
    await new Promise((resolve) => setTimeout(resolve, 20));
    inFlight -= 1;
  })));

  assert.equal(peak, 2);
});
});

describe('Image api', () => {
function harness(fetch) {
    let source = readFileSync(new URL('../api.js', import.meta.url), 'utf8').replace(/^import .*;\r?$/gm, '').replace(/export /g, '');
    const start = source.indexOf('async function getAuthenticatedProxyHeaders');
    const end = source.indexOf('// Speech has its own', start);
    source = source.slice(0, start) + "async function getAuthenticatedProxyHeaders() { return { Authorization: 'Bearer synthetic' }; }\n" + source.slice(end);
    const deps = { fetch, createConcurrencyQueue, ...resilience, AI_TEXT_PROVIDERS: [], DEEPSEEK_MODEL_ID: 'unchanged', cloudflareWorkerUrl: 'https://worker.example', blobToBase64: async blob => `data:${blob.type};base64,${Buffer.from(await blob.arrayBuffer()).toString('base64')}`, console: { warn() {}, error() {} } };
    return new Function(...Object.keys(deps), source + '\nreturn { callCloudflareAiImageApi, recordAiFailure, isAiCircuitOpen, getGlobalRateLimitRemainingMs };')(...Object.values(deps));
}
const image = () => new Response(new Uint8Array(64), { headers: { 'Content-Type': 'image/jpeg' } });

test('overlapping images share one inference, later Redraw still paints fresh, at 512px', async () => {
    let calls = 0, finish;
    const api = harness(async (_, options) => {
        calls++;
        const payload = JSON.parse(options.body);
        assert.equal(payload.width, 512); assert.equal(payload.height, 512);
        await new Promise(resolve => { finish = resolve; });
        return image();
    });
    const a = api.callCloudflareAiImageApi('fox'), b = api.callCloudflareAiImageApi('fox');
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(calls, 1); finish();
    assert.equal(await a, await b);
    const redraw = api.callCloudflareAiImageApi('fox');
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(calls, 2); finish(); await redraw;
});

test('image failures neither retry a full model chain nor trip the text circuit', async () => {
    let calls = 0;
    const api = harness(async () => { calls++; return new Response('{}', { status: 503 }); });
    for (let i = 0; i < 3; i++) await assert.rejects(api.callCloudflareAiImageApi('fox'), /503/);
    assert.equal(calls, 3);
    assert.equal(api.isAiCircuitOpen(), false);
});

test('text failures do not block images, and image rate limits do not pause text', async () => {
    const api = harness(async () => new Response('{}', { status: 429, headers: { 'Retry-After': '60' } }));
    api.recordAiFailure(); api.recordAiFailure();
    assert.equal(api.isAiCircuitOpen(), true);
    await assert.rejects(api.callCloudflareAiImageApi('fox'), { status: 429 });
    assert.equal(api.getGlobalRateLimitRemainingMs(), 0);
});

test('school quota errors retain their cause and never retry; JSON success is not an image', async () => {
    let calls = 0;
    const api = harness(async () => { calls++; return new Response('{}', { status: 429, headers: { 'X-GCQ-Error-Source': 'school-ai-quota' } }); });
    await assert.rejects(api.callCloudflareAiImageApi('fox'), { errorSource: 'school-ai-quota' });
    assert.equal(calls, 1);
    await assert.rejects(harness(async () => new Response('{}')).callCloudflareAiImageApi('fox'), /invalid image/);
});
});

describe('School ai quota', async () => {
const source = await readFile(new URL('../scratch/ai-proxy-worker/src/worker.js', import.meta.url), 'utf8');
const worker = await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);

function memoryStorage() {
    const map = new Map();
    return {
        async get(key) { return map.get(key); },
        async put(key, value) { map.set(key, value); },
        async list({ prefix }) { return new Map([...map].filter(([key]) => key.startsWith(prefix))); }
    };
}

function usageNamespace() {
    const objects = new Map();
    return {
        idFromName: (name) => name,
        get(id) {
            if (!objects.has(id)) objects.set(id, new worker.SchoolAiUsage({ storage: memoryStorage() }));
            const object = objects.get(id);
            return { fetch: (url, init) => object.fetch(new Request(url, init)) };
        }
    };
}

function schoolDocument({ status = 'active', tier = 'pro', endsAt = '', startsAt = '' } = {}) {
    const plan = { tier: { stringValue: tier } };
    if (endsAt) plan.endsAt = { stringValue: endsAt };
    if (startsAt) plan.startsAt = { stringValue: startsAt };
    return { fields: { status: { stringValue: status }, subscription: { mapValue: { fields: plan } } } };
}

async function withFirestore(document, run) {
    const realFetch = globalThis.fetch;
    const calls = [];
    globalThis.fetch = async (url, init) => {
        calls.push(String(url));
        return document === null ? new Response('{}', { status: 404 }) : Response.json(document);
    };
    try {
        return await run(calls);
    } finally {
        globalThis.fetch = realFetch;
    }
}

const identity = { projectId: 'the-great-class-quest', uid: 'teacher-b', token: 'id-token' };

test('the counter allows up to the limit, per school, per month and per route', async () => {
    const usage = new worker.SchoolAiUsage({ storage: memoryStorage() });
    const consume = (route, limit, month = '2026-10') => usage.fetch(new Request('https://x/consume', { method: 'POST', body: JSON.stringify({ month, route, limit }) })).then((r) => r.json());
    assert.deepEqual(await consume('chat', 2), { allowed: true, used: 1, limit: 2 });
    assert.deepEqual(await consume('chat', 2), { allowed: true, used: 2, limit: 2 });
    assert.deepEqual(await consume('chat', 2), { allowed: false, used: 2, limit: 2 });
    assert.equal((await consume('image', 1)).allowed, true);
    assert.equal((await consume('chat', 2, '2026-11')).allowed, true);
    const report = await usage.fetch(new Request('https://x/usage?month=2026-10')).then((r) => r.json());
    assert.deepEqual(report, { month: '2026-10', usage: { chat: 2, image: 1 } });
});

test('plan dates and suspension decide the tier the allowance uses', () => {
    const now = Date.parse('2026-10-06T10:00:00Z');
    assert.equal(worker.effectiveSchoolTier({ status: 'active', tier: 'elite' }, now), 'elite');
    assert.equal(worker.effectiveSchoolTier({ status: 'suspended', tier: 'elite' }, now), 'expired');
    assert.equal(worker.effectiveSchoolTier({ status: 'active', tier: 'pro', endsAt: '2026-10-01T00:00:00Z' }, now), 'expired');
    assert.equal(worker.effectiveSchoolTier({ status: 'active', tier: 'pro', startsAt: '2026-11-01T00:00:00Z' }, now), 'pending');
    assert.equal(worker.effectiveSchoolTier({ status: 'active', tier: 'platinum' }, now), 'pending');
    assert.deepEqual(worker.schoolPlanFromDocument(schoolDocument({ tier: 'elite', endsAt: '2027-06-30T23:59:59.000Z' })),
        { status: 'active', tier: 'elite', startsAt: null, endsAt: '2027-06-30T23:59:59.000Z' });
    assert.equal(worker.schoolUsageMonth(Date.parse('2026-10-31T22:30:00Z')), '2026-11', 'Athens is already in November');
});

test('limits can be tuned with SCHOOL_AI_MONTHLY_LIMITS without code changes', () => {
    const limits = worker.resolveSchoolAiLimits({ SCHOOL_AI_MONTHLY_LIMITS: '{"pro":{"chat":2000},"elite":{"image":-5}}' });
    assert.equal(limits.pro.chat, 2000);
    assert.equal(limits.elite.image, worker.DEFAULT_SCHOOL_AI_LIMITS.elite.image);
    assert.deepEqual(worker.resolveSchoolAiLimits({ SCHOOL_AI_MONTHLY_LIMITS: 'not json' }), worker.resolveSchoolAiLimits({}));
});

test('the founding school is never metered and never reads a plan', async () => {
    await withFirestore(schoolDocument(), async (calls) => {
        assert.equal(await worker.enforceSchoolAiAllowance(identity, 'great-class-quest', 'image', {}), null);
        assert.equal(calls.length, 0);
    });
});

test('another school is refused at its allowance, by plan, and when suspended or unknown', async () => {
    const env = { SCHOOL_AI_USAGE: usageNamespace(), SCHOOL_AI_MONTHLY_LIMITS: '{"pro":{"chat":2}}' };
    await withFirestore(schoolDocument({ tier: 'pro' }), async (calls) => {
        assert.equal(await worker.enforceSchoolAiAllowance(identity, 'school-b', 'chat', env), null);
        assert.equal(await worker.enforceSchoolAiAllowance(identity, 'school-b', 'chat', env), null);
        const refused = await worker.enforceSchoolAiAllowance(identity, 'school-b', 'chat', env);
        assert.equal(refused.status, 403);
        assert.equal(refused.headers.get('X-GCQ-Error-Source'), 'school-ai-quota');
        assert.match(calls[0], /documents\/schools\/school-b$/);
        // Pro has no speech allowance at all.
        assert.equal((await worker.enforceSchoolAiAllowance(identity, 'school-b', 'speech', env)).headers.get('X-GCQ-Error-Source'), 'school-ai-plan');
        // Another school keeps its own counter.
        assert.equal(await worker.enforceSchoolAiAllowance(identity, 'school-c', 'chat', env), null);
    });
    await withFirestore(schoolDocument({ tier: 'elite', status: 'suspended' }), async () => {
        const refused = await worker.enforceSchoolAiAllowance(identity, 'school-d', 'chat', env);
        assert.equal(refused.headers.get('X-GCQ-Error-Source'), 'school-ai-plan');
    });
    await withFirestore(null, async () => {
        const refused = await worker.enforceSchoolAiAllowance(identity, 'school-e', 'chat', env);
        assert.equal(refused.headers.get('X-GCQ-Error-Source'), 'school-ai-plan');
    });
});

test('a counter outage never blocks a lesson', async () => {
    const env = { SCHOOL_AI_USAGE: { idFromName: (n) => n, get: () => ({ fetch: async () => { throw new Error('down'); } }) } };
    await withFirestore(schoolDocument({ tier: 'elite' }), async () => {
        assert.equal(await worker.enforceSchoolAiAllowance(identity, 'school-b', 'chat', env), null);
    });
});

test('the browser treats a school limit as final, plain and harmless to the AI breaker', () => {
    for (const source of ['school-ai-quota', 'school-ai-plan']) {
        assert.equal(isFinalAiErrorSource(source), true);
        assert.ok(schoolAiLimitMessage(source).length > 20);
        assert.equal(shouldCountAsCircuitFailure({ status: 403, errorSource: source }), false);
    }
    assert.equal(schoolAiLimitMessage('deepseek'), '');
});
});

describe('Wallpaper ai json', () => {
async function loadParser() {
  return import('../utils/aiJson.js');
}

test('truncated wallpaper AI JSON recovers complete items instead of throwing', async () => {
  const { parseDailyWallpaperAiItems } = await loadParser();
  const truncated = `[
    {"type":"joke","content":"Why did the pencil go to school? To get to the point."},
    {"type":"word","content":"beacon","answer":"a light that guides"},
    {"type":"fact_science","content":"Octopuses have three hearts`;

  assert.doesNotThrow(() => parseDailyWallpaperAiItems(truncated));
  const items = parseDailyWallpaperAiItems(truncated);
  assert.equal(items.length, 2);
  assert.equal(items[0].type, 'joke');
  assert.equal(items[1].type, 'word');
  assert.equal(items[1].answer, 'a light that guides');
});

test('empty or incomplete wallpaper AI JSON returns no items instead of throwing', async () => {
  const { parseDailyWallpaperAiItems } = await loadParser();
  assert.deepEqual(parseDailyWallpaperAiItems(''), []);
  assert.deepEqual(parseDailyWallpaperAiItems('   '), []);
  assert.deepEqual(parseDailyWallpaperAiItems('['), []);
  assert.deepEqual(parseDailyWallpaperAiItems('```json\n```'), []);
});

test('valid fenced wallpaper AI JSON still parses', async () => {
  const { parseDailyWallpaperAiItems } = await loadParser();
  const items = parseDailyWallpaperAiItems(`\`\`\`json
[{"type":"riddle","content":"What has keys but no locks?","answer":"A piano"}]
\`\`\``);
  assert.equal(items.length, 1);
  assert.equal(items[0].type, 'riddle');
  assert.equal(items[0].answer, 'A piano');
});

test('wallpaper AI items with braces in content survive truncated recovery', async () => {
  const { parseDailyWallpaperAiItems } = await loadParser();
  const truncated = '[{"type":"joke","content":"Set {1,2,3} is not a club."},{"type":"word","content":"partial';
  const items = parseDailyWallpaperAiItems(truncated);
  assert.equal(items.length, 1);
  assert.equal(items[0].content, 'Set {1,2,3} is not a club.');
});

test('wallpaper AI parser drops invalid types and blank content', async () => {
  const { parseDailyWallpaperAiItems } = await loadParser();
  const items = parseDailyWallpaperAiItems(JSON.stringify([
    { type: 'joke', content: 'A valid joke' },
    { type: 'gossip', content: 'skip me' },
    { type: 'riddle', content: '   ' }
  ]));
  assert.equal(items.length, 1);
  assert.equal(items[0].type, 'joke');
});
});
