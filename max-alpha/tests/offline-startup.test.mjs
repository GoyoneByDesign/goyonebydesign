import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const src=fs.readFileSync(new URL('../app.js',import.meta.url),'utf8');
const source=src.slice(src.indexOf('async function prepareOfflineShell(){'),src.indexOf('\n\nasync function boot()'));
const tick=()=>Promise.resolve().then(()=>Promise.resolve());
async function fixture(mode){
  let timer=null,notices=[],attached=0,readyResolve;
  const worker={state:'installing',listeners:new Set(),addEventListener(type,fn){this.listeners.add(fn)},removeEventListener(type,fn){this.listeners.delete(fn)},emit(state){this.state=state;for(const f of [...this.listeners])f();}};
  const registration={active:mode==='existing'?{}:null,installing:worker};
  const sw={register:async()=>{if(mode==='reject')throw Error('network error');return registration;},ready:new Promise(resolve=>readyResolve=resolve)};
  const context=vm.createContext({desktopMode:mode==='desktop',navigator:{serviceWorker:sw},updates:{attach(){attached++}},toast:x=>notices.push(x),setTimeout:f=>{timer=f;return 1},clearTimeout:()=>{timer=null},Error,Promise});
  vm.runInContext(source,context);
  let resolved=false;const p=vm.runInContext('prepareOfflineShell()',context).then(v=>{resolved=true;return v});
  await tick();await tick();
  return {p,worker,registration,notices,readyResolve,get timer(){return timer},get attached(){return attached},get resolved(){return resolved}};
}
test('slow first install reports preparation, not failure, and finishes',async()=>{const f=await fixture('slow');assert.ok(f.timer);assert.equal(f.resolved,false);f.timer();assert.match(f.notices[0],/still preparing/);assert.equal(f.resolved,false);f.registration.active=f.worker;f.worker.emit('activated');f.readyResolve(f.registration);assert.equal(await f.p,true);assert.equal(f.timer,null);assert.equal(f.worker.listeners.size,0);assert.equal(f.notices.length,1);});
test('failed first install reports failure exactly once and clears observer',async()=>{const f=await fixture('failed');f.worker.emit('redundant');assert.equal(await f.p,false);assert.match(f.notices[0],/could not finish/);assert.equal(f.notices.length,1);assert.equal(f.timer,null);assert.equal(f.worker.listeners.size,0);});
test('fast initial install clears timer without notice',async()=>{const f=await fixture('fast');f.registration.active=f.worker;f.worker.emit('activated');f.readyResolve(f.registration);assert.equal(await f.p,true);assert.equal(f.timer,null);assert.equal(f.notices.length,0);});
test('existing worker lets update flow continue immediately',async()=>{const f=await fixture('existing');assert.equal(await f.p,true);assert.equal(f.attached,1);assert.equal(f.timer,null);assert.equal(f.notices.length,0);});
test('registration rejection is a real failure, not a slow-install notice',async()=>{const f=await fixture('reject');assert.equal(await f.p,false);assert.equal(f.attached,0);assert.match(f.notices[0],/network error/);assert.equal(f.timer,null);});
test('desktop skips service worker registration',async()=>{const f=await fixture('desktop');assert.equal(await f.p,undefined);assert.equal(f.attached,0);assert.equal(f.timer,null);});
test('startup never awaits optional offline staging',()=>{const boot=src.slice(src.indexOf('async function boot()'));assert.doesNotMatch(boot,/await shellReady/);assert.match(boot,/shellReady\.then\(ready=>\{if\(ready!==false\)backgroundUpdateCheck\(\);\}\)/);});
