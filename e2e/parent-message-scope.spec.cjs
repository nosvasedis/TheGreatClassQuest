const { test, expect } = require('@playwright/test');
const { readFileSync } = require('node:fs');
const { resolve, posix } = require('node:path');
const src = (file) => readFileSync(resolve(__dirname,'..',file),'utf8');
const real = ['features/parentPortal.js', 'features/parent/messages.js', 'features/parent/messageDrafts.mjs'];
const mods = new Map(real.map(file => [file,src(file)]));
const deps = new Map();
for (const [file,code] of mods) {
  for (const [,bindings,url] of code.matchAll(/import\s*\{([^}]+)\}\s*from\s*'([^']+)'/g)) {
    const path = posix.join(posix.dirname(file),url), names = deps.get(path) || new Set();
    for (const b of bindings.split(',')) names.add(b.trim().split(/\s+as\s+/)[0]);
    deps.set(path,names);
  }
}
const fns = {
  tr:'(en) => en', bi:'(en) => en', escapeHtml:'v => String(v ?? "")', firstName:'s => s || "Student"',
  familyTopics:'() => [{key:"question",label:"Question",placeholder:"Ask"}, {key:"absence",label:"Absence",placeholder:"Why"}]',
  getSnapshot:'() => ({studentName:"A"})', threadMeta:'k => ({label:k})',
  getLang:'() => "en"', absenceStarter:'() => "Away because "',
  postCommunicationMessage:'payload => new Promise(resolve=>{window.sent=payload; window.ack=resolve})',
  sendFamilyMessage:'payload => new Promise(resolve=>{window.sent=payload; window.ack=resolve})',
};
for (const [file,names] of deps) if (!mods.has(file)) {
  mods.set(file,[...names].map(n => 'export const '+n+' = '+(fns[n] || '()=>""')+';').join('\n'));
}
mods.set('state.js', 'export const get=k=>window.s[k], setParentView=x=>Object.assign(window.s.parentView,x),getSessionRevision=()=>window.epoch;');
test.beforeEach(async({page})=>{
  await page.route('**/*',route=>{
    const url=new URL(route.request().url()), file=url.pathname.slice(1);
    if(url.hostname!=='gcq.test') return route.abort();
    if(!file) return route.fulfill({ contentType:'text/html', body:`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1">
      <main id="parent-screen"><section data-parent-section="messages"></section></main>
      <script type="module">
        import * as portal from '/features/parentPortal.js';
        window.epoch=1; window.s={currentUserId:'parent', currentUserProfile:{linkedStudentId:'child'},parentView:{activeTab:'messages',messageView:'thread'},
        currentCommunicationThreadId:'A',currentCommunicationThreads:[{id:'A',threadType:'Teacher'},{id:'B',threadType:'Office'}]};
        portal.wireParentPortalListeners({onSelectThread:id=>s.currentCommunicationThreadId=id});
        window.draw=()=>portal.renderParentTab('messages'); draw();
      </script>`});
    if (mods.has(file)||file.endsWith('.css')) return route.fulfill({contentType:'application/javascript',body:mods.get(file)||''});
    return route.abort();
  });
  await page.goto('http://gcq.test/'); await page.waitForFunction(()=>!!window.draw);
});
test('switching threads, live redraws, delayed replies and sign-out keep each draft private', async({page})=>{
  const field=page.locator('#parent-message-text'), send=page.locator('#parent-message-form button[type=submit]');
  await field.fill('A private reply'); await send.click();
  await page.locator('[data-parent-thread-id=B]').click(); await expect(field).toHaveValue('');
  await field.fill('Office draft'); await page.evaluate(()=>window.ack());
  await expect(field).toHaveValue('Office draft'); await expect(send).toBeEnabled();
  expect(await page.evaluate(()=>window.sent.threadId)).toBe('A');
  await page.locator('[data-parent-thread-id=A]').click(); await expect(field).toHaveValue('');
  await field.fill('Second reply'); await send.click(); await field.fill('Next question');
  await page.evaluate(()=>{window.s.currentCommunicationThreads[0].previewText='New event'; window.draw(); window.ack();});
  await expect(field).toHaveValue('Next question'); await expect(send).toBeEnabled();
  await page.evaluate(()=>{window.epoch++; window.draw()});
  await expect(field).toHaveValue('');
});
test('late compose confirmation never navigates away from the newly selected recipient or undoes its text', async({page})=>{
  await page.locator('[data-parent-message-view=compose]').first().click();
  const field=page.locator('#parent-compose-text'), send=page.locator('#parent-compose-form button[type=submit]');
  await field.fill('About class'); await send.click();
  await page.locator('[data-parent-topic=absence]').click(); await expect(send).toBeEnabled();
  await field.fill('Absence draft');
  await page.evaluate(()=>window.ack({threadId:'A'}));
  await expect(field).toHaveValue('Absence draft');
  await page.locator('[data-parent-topic=question]').click(); await expect(field).toHaveValue('');
});
