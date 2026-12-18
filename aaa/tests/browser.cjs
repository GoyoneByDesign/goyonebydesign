
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const http=require('node:http');
const path=require('node:path');
const {chromium}=require('playwright');
(async()=>{
const root=process.cwd();
const server=http.createServer(async(req,res)=>{try{let file=path.join(root,decodeURIComponent(new URL(req.url,'http://localhost').pathname));if((await fs.stat(file)).isDirectory())file=path.join(file,'index.html');const bytes=await fs.readFile(file);res.setHeader('Content-Type',file.endsWith('.js')?'application/javascript':file.endsWith('.css')?'text/css':file.endsWith('.png')?'image/png':'text/html');res.end(bytes);}catch{res.writeHead(404);res.end('Not found');}});
await new Promise(resolve=>server.listen(4179,'127.0.0.1',resolve));
const browser=await chromium.launch({headless:true});let checks=0;
const check=(name,value)=>{assert.ok(value,name);checks++;console.log('PASS '+name);};
try{
 const context=await browser.newContext({acceptDownloads:true,viewport:{width:1440,height:1000}});
 const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:4179/aaa/catering/');await page.waitForFunction(()=>!document.getElementById('submitBtn').disabled);
 const add=async(name,notes='Synthetic catering inquiry')=>{await page.getByRole('tab',{name:'New message',exact:true}).click();await page.getByLabel('Customer name',{exact:false}).fill(name);await page.getByLabel('Phone number',{exact:false}).fill('703-555-0101');await page.getByLabel('Email',{exact:true}).fill('test@example.com');await page.getByLabel('Date of the event',{exact:true}).fill('2026-12-24');await page.getByLabel('Event start time',{exact:true}).fill('18:30');await page.getByLabel('Any questions / order details',{exact:true}).fill(notes);await page.getByRole('button',{name:'Submit message',exact:true}).click();await page.locator('#recordDialog').waitFor({state:'visible'});};
 await add('TEST José <img src=x onerror="window.__xss=true">');
 check('User text cannot inject markup',!(await page.evaluate(()=>window.__xss)));
 const read=()=>page.evaluate(()=>new Promise((resolve,reject)=>{const req=indexedDB.open('aaa-catering-v1',1);req.onsuccess=()=>{const db=req.result;const q=db.transaction('messages').objectStore('messages').getAll();q.onsuccess=()=>{resolve(q.result);db.close();};q.onerror=reject;};}));
 let records=await read();const created=records[0].createdAt;check('Timestamp stamped at submission',Math.abs(Date.now()-Date.parse(created))<30000);
 await page.locator('#dialogClose').click();await page.locator('[data-action=edit]').click();await page.getByLabel('Any questions / order details',{exact:true}).fill('Edited synthetic details');await page.getByRole('button',{name:'Save changes',exact:true}).click();await page.locator('#recordDialog').waitFor({state:'visible'});
 records=await read();check('Editing retains original timestamp',records[0].createdAt===created&&records[0].audit.length===2);check('Edited details stored',records[0].questions==='Edited synthetic details');
 const oneDownload=page.waitForEvent('download');await page.locator('#dialogPdf').click();const one=await oneDownload;const oneBytes=await fs.readFile(await one.path());check('Single PDF valid header',oneBytes.subarray(0,8).toString()==='%PDF-1.4');check('Single PDF has one page',oneBytes.toString('latin1').includes('/Count 1 '));
 await page.locator('#dialogClose').click();await page.reload();await page.getByRole('tab',{name:/History log/}).click();await page.waitForSelector('#historyRows tr');check('Records survive reload',(await read()).length===1);
 await add('TEST Second Customer','Line with long content. '.repeat(280));await page.locator('#dialogClose').click();await page.locator('#selectAll').check();check('Multiple selection',await page.locator('#selectionCount').innerText()==='2 selected');
 const multipleDownload=page.waitForEvent('download');await page.locator('#pdfSelected').click();const multiple=await multipleDownload;const multipleBytes=await fs.readFile(await multiple.path());const count=Number(multipleBytes.toString('latin1').match(/\/Count (\d+)/)[1]);check('Bulk PDF paginates long notes',count>=3);
 await page.evaluate(()=>window.print=()=>window.__printed=true);await page.locator('#printSelected').click();check('Bulk print sheets and print called',await page.evaluate(()=>window.__printed&&document.querySelectorAll('#printZone .print-sheet').length===2));
 await page.locator('#deleteSelected').click();await page.locator('#confirmYes').click();await page.waitForFunction(()=>document.getElementById('statTotal').textContent==='0');check('Bulk delete saved',(await read()).every(r=>r.deletedAt));
 await page.locator('#viewFilter').selectOption('deleted');await page.locator('[data-action=restore]').first().click();await page.waitForFunction(()=>document.getElementById('statTotal').textContent==='1');check('Delete restore works',(await read()).filter(r=>!r.deletedAt).length===1);
 await page.getByRole('tab',{name:'Backup & restore',exact:true}).click();const backupDownload=page.waitForEvent('download');await page.locator('#backupBtn').click();const backup=await backupDownload;const backupPath=await backup.path();const payload=JSON.parse(await fs.readFile(backupPath,'utf8'));check('Backup includes active and deleted with audit',payload.records.length===2&&payload.records.every(r=>r.audit.length));
 await page.locator('#restoreFile').setInputFiles({name:'backup.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(payload))});await page.locator('#confirmYes').click();await page.waitForFunction(()=>document.getElementById('toast').textContent==='Backup merged successfully.');check('Backup restores without duplicates',(await read()).length===2);
 await page.goto('http://127.0.0.1:4179/aaa/');check('Hub contains ten destinations',await page.locator('.app-card').count()===10);
 check('No browser script errors',errors.length===0);
 for(const width of [1440,393]){await page.setViewportSize({width,height:1000});for(const route of ['aaa/','aaa/catering/','']){await page.goto('http://127.0.0.1:4179/'+route);check('No horizontal page overflow '+route+' '+width,await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));}}
 await context.close();
 const bad=await browser.newContext();await bad.addInitScript(()=>Object.defineProperty(window,'indexedDB',{get(){throw Error('Storage blocked for test');}}));const badPage=await bad.newPage();await badPage.goto('http://127.0.0.1:4179/aaa/catering/');await badPage.waitForSelector('#storageNote.error');check('Unavailable storage disables submissions',await badPage.locator('#submitBtn').isDisabled());await bad.close();
 console.log('AAA_BROWSER_CHECKS_PASSED='+checks);
}finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
})().catch(e=>{console.error(e);process.exitCode=1;});
