import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {localIntelligence,adaptiveBudget,AI_TOOLKIT} from '../intelligence.js';
test('deterministic offline tools return accurate values and do not perform tasks',()=>{
 assert.match(localIntelligence('30% off $41.99').text,/\$29\.39.*\$12\.60/);
 assert.match(localIntelligence('9:30 AM to 6 PM with 30-minute unpaid break').text,/8 hr 30 min.*8 hr 0 min/);
 assert.match(localIntelligence('11 PM until 2 AM').text,/3 hr 0 min.*overnight/);
 assert.match(localIntelligence('percentage change from 80 to 100').text,/20.*25%/);
 assert.match(localIntelligence('percentage change from 0 to 100').text,/undefined/);
 assert.match(localIntelligence('20% tip on $42.50').text,/\$8\.50.*\$51\.00/);
 assert.equal(localIntelligence('Send an email for me'),null);
 assert.equal(localIntelligence('9:90 AM to 6 PM'),null);
});
test('complex queries receive larger budgets; short requests do not generate unnecessary output',()=>{assert.ok(adaptiveBudget('Hello')<adaptiveBudget('Compare these architectures'));assert.equal(adaptiveBudget('one sentence',{creative:true}),384);assert.ok(AI_TOOLKIT.length>=6);});
test('integration uses offline toolkit before AI, adds it to extensions and keeps hosted credentials guard',()=>{const app=fs.readFileSync(new URL('../app.js',import.meta.url),'utf8');assert.match(app,/basicDeviceAnswer\(query\)\|\|localIntelligence\(query\)\|\|quickAnswer/);assert.match(app,/renderIntelligencePanel\(\{cloudLabel:inferenceLabel\(\),web:true\}\)/);assert.match(app,/containsProviderCredential/);assert.ok(!app.includes('askOpenAIDirect'));assert.ok(!app.includes('maxg_cloud_token'));});
