import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const root=new URL('../',import.meta.url),code=fs.readFileSync(new URL('portfolio.js',root),'utf8');
function harness(){const el=(dataset={})=>({dataset,handlers:{},hidden:false,disabled:false,attributes:{},addEventListener(t,f){this.handlers[t]=f;},setAttribute(k,v){this.attributes[k]=v;},focus(){this.focused=true;}});const dialog={...el(),open:false,showModal(){this.open=true;},close(){this.open=false;this.handlers.close?.();},getBoundingClientRect:()=>({left:10,right:100,top:10,bottom:100})};const open=el(),close=el(),note=el(),count=el(),submit=el();let calls=0,valid=true,ok=true;const form={...el(),action:'https://formspree.io/f/mregjvak',elements:{namedItem:()=>({value:''})},reportValidity:()=>valid,reset(){this.resetDone=true;},querySelector:()=>submit};const filters=['all','private','test','development'].map(appFilter=>el({appFilter}));const cards=[...fs.readFileSync(new URL('../index.html',import.meta.url),'utf8').matchAll(/<article class="app-project" data-category="([^"]+)"/g)].map(([,category])=>el({category}));const body={style:{}};const singles={'#story':dialog,'#open-story':open,'#close-story':close,'#contactForm':form,'#formNote':note,'#app-count':count};vm.runInNewContext(code,{document:{body,querySelector:s=>singles[s],querySelectorAll:s=>s==='[data-app-filter]'?filters:cards},FormData:class{},fetch:async()=>{calls++;return {ok};},Error});return{dialog,open,close,filters,cards,body,form,submit,note,get calls(){return calls},set valid(x){valid=x},set ok(x){ok=x}};}
test('story repeats, closes and restores focus/scroll state',()=>{const h=harness();h.open.handlers.click();assert.equal(h.dialog.open,true);assert.equal(h.body.style.overflow,'hidden');h.close.handlers.click();assert.equal(h.dialog.open,false);assert.equal(h.body.style.overflow,'');assert.equal(h.open.focused,true);h.open.handlers.click();h.dialog.handlers.click({target:h.dialog,clientX:0,clientY:0});assert.equal(h.dialog.open,false);});
test('project filters recover all cards',()=>{const h=harness();h.filters[1].handlers.click();assert.equal(h.cards.filter(c=>!c.hidden).length,3);h.filters[0].handlers.click();assert.equal(h.cards.filter(c=>!c.hidden).length,11);});
test('contact blocks invalid input and restores submit after success/failure',async()=>{const h=harness();const event={preventDefault(){}};h.valid=false;await h.form.handlers.submit(event);assert.equal(h.calls,0);h.valid=true;await h.form.handlers.submit(event);assert.equal(h.calls,1);assert.match(h.note.textContent,/Message sent/);assert.equal(h.submit.disabled,false);h.ok=false;await h.form.handlers.submit(event);assert.match(h.note.textContent,/could not be sent/);assert.equal(h.submit.disabled,false);});
test('public source has no client-side credential gate and private routes remain external',()=>{const html=fs.readFileSync(new URL('index.html',root),'utf8');assert.ok(!html.includes('PRIVATE DESIGN PREVIEW'));assert.ok(html.includes('href="/owner/"'));assert.ok(!/localStorage|sessionStorage|password|pinValue|PIN_CODE/.test(code));const owner=fs.readFileSync(new URL('owner/index.html',root),'utf8');assert.ok(owner.includes('https://goyone-owner-hub.michaelgoyone78.chatgpt.site'));assert.ok(!owner.includes('type="password"'));});
test('MAX-OMEGA connects only to the owner-private external workspace',()=>{
  const read=name=>fs.readFileSync(new URL(name,root),'utf8');
  const direct='https://max-omega.michaelgoyone78.chatgpt.site';
  const home=read('index.html');
  const gallery=read('apps/index.html');
  const launcher=read('max-omega/index.html');
  assert.match(home,/<article class="app-project" data-category="private" id="app-max-omega">/);
  assert.match(home,/href="\/max-omega\/">Open private MAX-OMEGA/);
  assert.ok(gallery.includes(`href="${direct}" target="_blank" rel="noopener noreferrer"`));
  assert.ok(launcher.includes(`content="0; url=${direct}"`));
  assert.ok(launcher.includes(`href="${direct}" rel="noreferrer"`));
  assert.doesNotMatch(launcher,/<(?:script|form|iframe)\b|localStorage|sessionStorage/);
});
