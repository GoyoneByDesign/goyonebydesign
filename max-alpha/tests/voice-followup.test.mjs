import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const src=fs.readFileSync(new URL('../app.js',import.meta.url),'utf8');
const busy=src.slice(src.indexOf('function updateBusy(){'),src.indexOf('function checkRun('));
const branch=src.slice(src.indexOf('  if(active){if(queued)return toast('),src.indexOf('  const writing=creativeRequest('));
function fixture(active){
 const nodes=new Map(),events=[];
 const context=vm.createContext({active,queued:null,attachments:[{name:'old'}],activityFrame:{set:(...args)=>events.push(['activity',...args])},$:id=>{if(!nodes.has(id))nodes.set(id,{value:'draft'});return nodes.get(id)},renderAttachments:()=>events.push(['render']),pauseVoiceOutput:()=>events.push(['stopVoice']),stop:o=>events.push(['stopTask',o.preserveQueue]),toast:s=>events.push(['toast',s])});
 vm.runInContext(busy+';function offer(text,selected){'+branch+'}',context);
 return {context,nodes,events,run:()=>vm.runInContext('updateBusy()',context),submit:()=>vm.runInContext("offer('follow-up',[{name:'file'}])",context)};
}
test('model generation still shows Stop only while preserving keyboard queue',()=>{const f=fixture({kind:'chat',replyComplete:false,signal:{aborted:false}});f.run();assert.equal(f.nodes.get('sendBtn').hidden,true);assert.equal(f.nodes.get('stopBtn').hidden,false);assert.deepEqual(f.events.at(-1),['activity','task',true]);f.submit();assert.equal(f.context.queued.text,'follow-up');assert.equal(f.context.queued.attachments[0].name,'file');assert.ok(!f.events.some(e=>e[0]==='stopVoice'));});
test('rendered text unlocks Send before narration wraps, leaves Stop available',()=>{const f=fixture({kind:'chat',replyComplete:true,signal:{aborted:false}});f.run();assert.equal(f.nodes.get('sendBtn').hidden,false);assert.equal(f.nodes.get('stopBtn').hidden,false);assert.match(f.nodes.get('composerHint').textContent,/Reply ready/);assert.deepEqual(f.events.at(-1),['activity','task',false]);});
test('follow-up queues intact and stops only old narration',()=>{const f=fixture({kind:'chat',replyComplete:true,signal:{aborted:false}});f.submit();assert.equal(f.context.queued.text,'follow-up');assert.equal(f.context.queued.attachments[0].name,'file');assert.equal(f.nodes.get('messageInput').value,'');assert.equal(f.events.filter(e=>e[0]==='stopVoice').length,1);assert.ok(!f.events.some(e=>e[0]==='stopTask'));});
test('existing queued follow-up protects newly typed draft',()=>{const f=fixture({kind:'chat',replyComplete:true,signal:{aborted:false}});f.context.queued={text:'existing'};vm.runInContext("$('messageInput').value='new draft'",f.context);f.submit();assert.equal(f.context.queued.text,'existing');assert.equal(f.nodes.get('messageInput').value,'new draft');assert.ok(!f.events.some(e=>e[0]==='stopVoice'));});
test('background study retains existing stop-and-queue semantics',()=>{const f=fixture({kind:'study',signal:{aborted:false}});f.submit();assert.equal(f.context.queued.text,'follow-up');assert.deepEqual(f.events.find(e=>e[0]==='stopTask'),['stopTask',true]);});
test('reply completion refreshes composer before awaiting speech',()=>{assert.match(src,/run\.replyComplete=true;updateBusy\(\);\s*if\(canSpeakReply\(\)\)/);});
