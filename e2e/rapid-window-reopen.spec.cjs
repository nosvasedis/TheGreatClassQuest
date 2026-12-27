const { test, expect } = require('@playwright/test');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const src = p => readFileSync(resolve(__dirname, '..', p), 'utf8');
const noopExports = names => names.split(' ').map(n => 'export const ' + n + '=()=>{};').join('\n');

// Real entry points, templates, DOM, picture controls, animations and transaction callback.
// Only the dependencies that normally need the school, Firestore, or another screen are faked.
const stubs = {
  'state.js': 'export const get=k=>window.fixture.state[k];export const getActiveSchoolYearKey=()=>window.fixture.year;',
  'utils.js': "export const datesMatch=(a,b)=>a===b, parseFlexibleDate=()=>null, getTodayDateString=()=>'today', compressImageBase64=async x=>x, uploadImageToStorage=()=>{};",
  'utils/subscription.js': "export const canUseFeature=k=>k==='adventureLog'||k==='storyWeavers';",
  'utils/runtimeMetrics.js': 'export const quietly=()=>()=>{};',
  'firebase.js': `const F=window.fixture;
      export const db={}, storage={}, ref=()=>{}, deleteObject=()=>{},serverTimestamp=()=>123, doc=(_,path,id)=>({path,id});
      const snap=id=>({exists:()=>true,id,data:()=>({...F.logs[id]})});
      export async function getDoc({path,id}) { const isStory=path.endsWith('/story_data'); await F.gates[(isStory?'story:':'log:')+id]?.promise; return isStory ? {exists:()=>false} : snap(id); }
      export async function runTransaction(_,fn){await F.gates.save?.promise; if(F.fail){F.settled=true;throw Error('Synthetic save failure');} const value=await fn({get:async r=>snap(r.id),update:(r,v)=>F.writes.push({r,v})});F.settled=true;return value;}`,
  'ui/effects.js': 'export const showToast=(...a)=>window.fixture.toasts.push(a),showUndoToast=()=>{};',
  'ui/tabs/log.js': 'export const focusDiaryPage=id=>window.fixture.focused.push(id);',
  'ui/core/avatar.js': noopExports('wrapAvatarWithLevelUpIndicator'),
  'ui/modals/index.js': '', 'features/trialMonths.js': 'export const trialMonths={};',
  'features/trainingGroundsCore.mjs': 'export const gameWinsOn=()=>[];',
  'features/specialQuestEngine.js': 'export const QUEST_TYPE_LABELS={},isSpecialQuestType=()=>false, normalizeQuestType=x=>x;',
  'features/assessmentConfig.js': `export const getClassAssessmentUsage=()=>({any:true,tests:true,dictations:true}),
      listScheduledAssessmentsNeedingGrades=id=>[{phase:'today', testData:{date:'2027-01-08',title:'Test '+id}}];` +
      noopExports('getAssessmentSchemeForClass getAssessmentValueLabel getNearestQualitativeLabel getNormalizedPercentForScore getScheduledAssessmentStatus getScheduledAssignmentForClassOnDate classUsesTests isAssessmentSchemeEnabled isUnmarkableScore normalizeAssessmentScheme getUpcomingScheduledAssessment getAnnouncedPaperLinks'),
};
test.beforeEach(async ({page}) => {
  await page.route('**/*', route => {
    const {hostname,pathname} = new URL(route.request().url()), file=pathname.slice(1);
    if (hostname !== 'gcq.test') return route.abort();
    if (!file) return route.fulfill({ contentType:'text/html',body:`<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><style>${src('styles/bulk_trial.css')}</style><body><button id="outside">Outside</button><script>
      const ids=['a','b','c'];window.fixture={year:'y', state:{currentUserId:'t',currentUserRole:'teacher',currentTeacherName:'T',
        allTeachersClasses:ids.map(id=>({id,name:id})), allSchoolClasses:ids.map(id=>({id,name:id})),allAwardLogs:[]},
        logs:Object.fromEntries(ids.map(id=>[id,{id,hero:id,classId:id,pageStatus:'awaiting',schoolYearKey:'y',createdBy:{uid:'t'},date:'past'}])),
        gates:{},writes:[],toasts:[],focused:[],hold(key){let release;const promise=new Promise(r=>release=r);return this.gates[key]={promise,release};}};
    </script><script type="module">import {openTrialTypeModal} from '/features/scholarScroll.js';import {openAdventurePageWriter} from '/features/adventurePageWriter.js';Object.assign(window,{openTrialTypeModal,openAdventurePageWriter});</script>`});
    if (file.endsWith('.css')) return route.fulfill({ contentType:'application/javascript',body:'' });
    if (Object.hasOwn(stubs,file) || /^(features|utils|ui)\/[\w/.-]+\.m?js$/.test(file)) {
      return route.fulfill({ contentType:'application/javascript',body:stubs[file] ?? src(file) });
    }
    return route.abort();
  });
  await page.goto('http://gcq.test/');
  await page.waitForFunction(()=>!!window.openAdventurePageWriter);
});

for (const reducedMotion of ['no-preference','reduce']) {
  test('rapid replacements keep just one accessible prompt and Escape owner ('+reducedMotion+')', async ({page}) => {
    await page.emulateMedia({reducedMotion});
    const result=await page.evaluate(()=>{
      window.openTrialTypeModal('a'); const a=document.querySelector('.ptp-overlay'), backdrop=getComputedStyle(a).backgroundColor;
      window.openTrialTypeModal('b'); const b=document.getElementById('pending-test-prompt-modal');
      a.querySelector('[data-ptp-action="dismiss"]').click();
      const duplicates=[...document.querySelectorAll('[id]')].map(e=>e.id);
      const snapshot=[b!==a,b.textContent.includes('Test b'),a.inert,backdrop===getComputedStyle(a).backgroundColor || !a.isConnected,new Set(duplicates).size===duplicates.length];
      document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true})); window.openTrialTypeModal('c');
      return snapshot;
    });
    expect(result).toEqual([true,true,true,true,true]);
    const c=page.locator('#pending-test-prompt-modal');
    await expect(c).toContainText('Test c'); await expect(c.locator('[data-ptp-action="log"]')).toBeFocused();
    await expect(page.locator('.ptp-overlay')).toHaveCount(1); await page.keyboard.press('Escape');
    await expect(page.locator('.ptp-overlay')).toHaveCount(0);
  });
  test('rapid writer replacement retains draft, newer focus and Escape ('+reducedMotion+')', async ({page}) => {
    await page.emulateMedia({reducedMotion});
    const flags=await page.evaluate(async()=>{
      await window.openAdventurePageWriter('a'); const a=document.querySelector('.adventure-log-editor-overlay');
      const oldClose=a.querySelector('#close-manual-log-btn'), input=a.querySelector('#manual-log-text');
      input.value='Typed just before switching'; input.dispatchEvent(new Event('input'));
      await window.openAdventurePageWriter('b'); const b=document.getElementById('adventure-log-new-modal');oldClose.click();
      const ids=[...document.querySelectorAll('[id]')].map(e=>e.id);
      return [b!==a,b.textContent.includes("b's diary"),a.inert,new Set(ids).size===ids.length,JSON.parse(localStorage.gcq_diary_draft_a).text];
    });
    expect(flags).toEqual([true,true,true,true,'Typed just before switching']);
    await expect(page.locator('#manual-log-title')).toBeFocused(); await page.keyboard.press('Escape');
    await expect(page.locator('.adventure-log-editor-overlay')).toHaveCount(0);
    await expect(page.locator('body')).not.toHaveClass(/adventure-log-editor-open/);
  });
}
for (const stage of ['log','story']) test('a later writer request wins a delayed '+stage+' read',async({page})=>{
  const result=await page.evaluate(async stage=>{
    const f=window.fixture; if(stage==='story')f.logs.a.date='today';
    const gate=f.hold(stage+':a');const opening=window.openAdventurePageWriter('a');
    await new Promise(r=>setTimeout(r,0)); await window.openAdventurePageWriter('b');gate.release();await opening;
    return document.getElementById('adventure-log-new-modal').textContent.includes("b's diary");
  },stage);
  expect(result).toBe(true);
});
test('a late successful save uses the original form, not the replacement of the same log',async({page})=>{
  await page.evaluate(async()=>{
    const f=window.fixture;f.hold('save'); await window.openAdventurePageWriter('a');
    const el=s=>document.getElementById(s);
    el('manual-log-title').value='First';el('manual-log-text').value='First story';
    el('manual-log-highlights').value='One';el('manual-log-learned-extra').value='Alpha';
    el('save-manual-log-btn').click(); el('manual-log-highlights').value='Changed after submit';
    await window.openAdventurePageWriter('a');el('manual-log-title').value='Second';el('manual-log-text').value='Second draft';
    el('manual-log-text').dispatchEvent(new Event('input'));f.gates.save.release();
  });
  await page.waitForFunction(()=>window.fixture.settled);
  await expect(page.locator('#manual-log-title')).toHaveValue('Second');
  await expect(page.locator('#manual-log-text')).toBeFocused();
  await page.keyboard.press('Escape');await expect(page.locator('.adventure-log-editor-overlay')).toHaveCount(0);
  const x=await page.evaluate(()=>({writes:window.fixture.writes,focused:window.fixture.focused,draft:JSON.parse(localStorage.gcq_diary_draft_a),success:window.fixture.toasts.some(t=>t[1]==='success')}));
  expect(x.writes).toHaveLength(1);expect(x.writes[0].r.id).toBe('a');expect(x.writes[0].v).toMatchObject({title:'First',highlights:['One'],writtenBy:{uid:'t',name:'T'}});
  expect(JSON.stringify(x.writes[0].v.learnedToday)).toContain('Alpha');expect(x.draft.text).toBe('Second draft');expect(x.focused).toEqual([]);expect(x.success).toBe(false);
});
test('a late failed transaction does not reopen a retiring editor or warn on the new page', async ({page})=>{
  await page.evaluate(async()=>{
    const f=window.fixture;f.hold('save');f.fail=true;await window.openAdventurePageWriter('a');
    document.querySelector('#manual-log-title').value='A';document.querySelector('#manual-log-text').value='Original draft';
    document.querySelector('#save-manual-log-btn').click();await window.openAdventurePageWriter('b');f.gates.save.release();
  });
  await page.waitForFunction(()=>window.fixture.settled);
  await expect(page.locator('#manual-log-title')).toBeFocused();
  expect(await page.evaluate(()=>[window.fixture.writes.length,window.fixture.toasts.length,JSON.parse(localStorage.gcq_diary_draft_a).text])).toEqual([0,0,'Original draft']);
  await page.keyboard.press('Escape');await expect(page.locator('.adventure-log-editor-overlay')).toHaveCount(0);
});
test('a failed save can retry; normal successful save clears the draft and focuses the saved page', async ({page})=>{
  await page.evaluate(async()=>{
    const f=window.fixture;f.fail=true;await window.openAdventurePageWriter('a');
    document.querySelector('#manual-log-title').value='A';document.querySelector('#manual-log-text').value='Original draft';
    document.querySelector('#save-manual-log-btn').click();
  });
  await page.waitForFunction(()=>window.fixture.toasts.some(t=>t[1]==='error'));
  await expect(page.locator('#save-manual-log-btn')).toBeEnabled();
  await page.evaluate(()=>{window.fixture.fail=false;document.querySelector('#save-manual-log-btn').click();});
  await page.waitForFunction(()=>window.fixture.focused.includes('a'));
  await expect(page.locator('.adventure-log-editor-overlay')).toHaveCount(0);
  expect(await page.evaluate(()=>[window.fixture.writes.length,localStorage.getItem('gcq_diary_draft_a')])).toEqual([1,null]);
});
