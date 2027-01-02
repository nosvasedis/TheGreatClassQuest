// The built app, opened with the outside world shut off: no check may ever reach the school's own live database, and an
// outage of a font or weather service must not fail one. What the sign-in page asks of others gets a fixed
// answer; any other outside request fails the test and is named.
const { test: base, expect } = require('@playwright/test');

const forecast = () => ({
  current: {
    time: Math.floor(Date.now() / 1000), weather_code: 1, temperature_2m: 18,
    cloud_cover: 20, wind_speed_10m: 6, wind_direction_10m: 90
  },
  daily: { temperature_2m_max: [20], temperature_2m_min: [12] }
});

const ANSWERS = [
  [/^https:\/\/fonts\.googleapis\.com\//, { contentType: 'text/css', body: '' }],
  [/^https:\/\/api\.open-meteo\.com\/v1\/forecast/, () => ({ json: forecast() })],
  [/cloudfunctions\.net\/getSecretaryBootstrapStatus$/, { json: { data: { state: 'active', requiresToken: false } } }],
  // Firebase's own helper for signing in with Google, which it fetches ahead on a phone and can do without. An empty
  // one, so Firebase gives up on it at once instead of waiting.
  [/^https:\/\/apis\.google\.com\/js\/api\.js/, (url) => ({
    contentType: 'text/javascript', body: `window.gapi = {}; window[${JSON.stringify(new URL(url).searchParams.get('onload'))}]?.();`
  })],
];

const test = base.extend({
  outsideRequests: [async ({ context }, use) => {
    const unexpected = [];
    await context.route(/^(?:https?|wss?):\/\/(?!127\.0\.0\.1[:/])/, (route) => {
      const url = route.request().url();
      const answer = ANSWERS.find(([address]) => address.test(url))?.[1];
      if (answer) return route.fulfill(typeof answer === 'function' ? answer(url) : answer);
      unexpected.push(`${route.request().method()} ${url}`);
      return route.abort();
    });
    await use(unexpected);
    expect(unexpected, 'requests to the outside world').toEqual([]);
  }, { auto: true }],
});

module.exports = { test, expect };
