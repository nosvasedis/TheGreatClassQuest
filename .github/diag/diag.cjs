const R=process.cwd();const {openSite}=require(R+'/e2e/updateSite.cjs');const GIFT='.gcq-update-ready-button:visible';
(async()=>{const first=await openSite();const lanes=Number(process.argv[2]||1);const run=async(k)=>{const site=await first.another();const ctx=await site.visitor({viewport:{width:1366,height:650}});
await ctx.addInitScript(()=>{try{localStorage.setItem('gcq_device_cache_choice_v1','shared')}catch{}});
let t0=0;const log=[];const say=(m)=>log.push(((Date.now()-t0)/1000).toFixed(1)+' '+m);
const open=async(n)=>{const p=await ctx.newPage();p.on('framenavigated',f=>{if(f===p.mainFrame()&&t0)say(n+' navigated')});p.on('pageerror',e=>t0&&say(n+' ERR '+e.message.slice(0,100)));await p.goto(site.origin);await p.waitForFunction(()=>document.getElementById('loading-screen')?.classList.contains('hidden')&&navigator.serviceWorker.controller,null,{timeout:60000});return p};
const q=await open('quiet');
await q.evaluate(async()=>{(await navigator.serviceWorker.getRegistration()).active.postMessage({type:'SETTLED',build:window.__GCQ_BUILD_ID__,keep:true})});
await q.evaluate(async()=>{const {files}=await(await fetch('./build-files.json')).json();const n=files.find(f=>/\/pdf\.min-.*\.js$/.test(f));for(let i=0;i<120;i++){if(await caches.match(new URL(n,location.href).href))return;await new Promise(r=>setTimeout(r,500))}});
const b=await open('busy');site.deploy(2);await b.evaluate(()=>window.dispatchEvent(new Event('focus')));await b.waitForSelector(GIFT,{timeout:60000});await b.waitForTimeout(2300);
await b.evaluate(()=>{window.__t=performance.now();navigator.serviceWorker.addEventListener('controllerchange',()=>console.log('DIAG controllerchange '+Math.round(performance.now()-window.__t)))});b.on('console',m=>/DIAG/.test(m.text())&&say(m.text()));
const mode=process.env.MODE||'base';if(mode!=='base')await b.evaluate((m)=>{const poke=()=>navigator.serviceWorker.controller?.postMessage({type:'NUDGE'});if(m==='late')setTimeout(poke,12000);if(m==='often')setTimeout(()=>setInterval(poke,500),3000)},mode);
t0=Date.now();await b.locator(GIFT).click();say('clicked');
let ok=false;const until=Date.now()+60000;while(Date.now()<until){const s=await Promise.race([b.evaluate(async()=>{const r=await navigator.serviceWorker.getRegistration();return {b:window.__GCQ_BUILD_ID__,w:r?.waiting?.state,a:r?.active?.state,i:r?.installing?.state}}).catch(e=>({e:e.message.slice(0,60)})),new Promise(r=>setTimeout(()=>r('no answer'),1500))]);const j=JSON.stringify(s);if(log.at(-1)?.slice(log.at(-1).indexOf(' ')+1)!==j)say(j);if(s.b?.endsWith('2')){ok=true;break}await new Promise(r=>setTimeout(r,400))}
console.log('RUN',mode,ok?'ok':'NEVER',log.filter(l=>/navigated|DIAG/.test(l)).join(' | '));await site.close()};
await Promise.all(Array.from({length:lanes},(_,i)=>run(i)));await first.close()})().catch(e=>{console.log(e.message.slice(0,300));process.exit(1)});
