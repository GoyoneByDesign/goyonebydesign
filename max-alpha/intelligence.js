/** MAX-ALPHA Intelligence Toolkit. No account access, eval, network, or hidden actions. */
const number='(?:\\d{1,3}(?:,\\d{3})+|\\d+)(?:\\.\\d+)?';
const numeric=s=>Number(String(s).replace(/,/g,''));
const dollars=n=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(n);
const shown=n=>new Intl.NumberFormat('en-US',{maximumFractionDigits:2}).format(n);
const result=(text,tool)=>({text,type:'calculation',tool});
function time(s){const m=s.match(/^(\d{1,2})(?::(\d{2}))?\s*(a\.?m\.?|p\.?m\.?)$/i);if(!m||+m[1]<1||+m[1]>12||+(m[2]||0)>59)return null;return (+m[1]%12)*60+ +(m[2]||0)+(/^p/i.test(m[3])?720:0);}
function duration(n){return [Math.floor(n/60)+' hr',n%60+' min'].join(' ');}
export function localIntelligence(query){
 if(typeof query!=='string'||query.length>350)return null;
 const q=query.trim().replace(/[?!]+$/,'').replace(/\s+/g,' ');
 let m=q.match(new RegExp('^(?:(?:what(?: is|\'s)|calculate|how much is)\\s+)?(?:a\\s+)?('+number+')\\s*(?:%|percent)\\s*(?:off|discount on|discount off|discount from)\\s*\\$?('+number+')$','i'));
 if(m){const pct=numeric(m[1]),amount=numeric(m[2]);if(pct>100||!Number.isFinite(amount))return result('Enter a discount between 0% and 100%.','discount');const saved=Math.round(amount*pct)/100;return result(dollars(amount)+' less '+shown(pct)+'% = '+dollars(amount-saved)+'. Savings: '+dollars(saved)+'.','discount');}
 m=q.match(new RegExp('^(?:(?:what(?: is|\'s)|calculate)\\s+)?(?:the\\s+)?(?:percentage change|percent change|variance|percentage variance)\\s+from\\s+('+number+')\\s+to\\s+('+number+')$','i'));
 if(m){const previous=numeric(m[1]),current=numeric(m[2]);if(!Number.isFinite(previous)||!Number.isFinite(current))return null;const delta=current-previous;return result('Difference: '+shown(delta)+'. Percentage change: '+(previous===0?(current===0?'0%':'undefined (the starting value is zero)'):shown(delta/previous*100)+'%')+'.','variance');}
 m=q.match(new RegExp('^(?:(?:what(?: is|\'s)|calculate)\\s+)?('+number+')\\s*(?:%|percent)\\s+tip\\s+(?:on|for)\\s*\\$?('+number+')$','i'));
 if(m){const pct=numeric(m[1]),amount=numeric(m[2]);if(pct>100||!Number.isFinite(amount))return null;const tip=Math.round(amount*pct)/100;return result('Tip: '+dollars(tip)+'. Total: '+dollars(amount+tip)+'.','tip');}
 const pattern='(\\d{1,2}(?::\\d{2})?\\s*[ap]\\.?m\\.?)';
 m=q.match(new RegExp('^(?:(?:if\\s+i(?:m|\'m| am) working|i(?:m|\'m| am) working|working|work|shift|hours|how long(?: is)?|how many hours(?: is)?)\\s+)?(?:from\\s+)?'+pattern+'\\s+(?:to|until|–|-)\\s+'+pattern+'(?:\\s+(?:with|minus|less)\\s+(\\d{1,3})[- ]minute(?: unpaid)? break)?(?:[.,]\\s*(?:how long is that|how many hours(?: is that)?))?$','i'));
 if(m){const a=time(m[1]),b=time(m[2]);if(a===null||b===null||a===b)return null;let elapsed=(b-a+1440)%1440;const breakMinutes=m[3]?+m[3]:0;if(breakMinutes>elapsed)return result('The break cannot exceed the shift length.','shift');return result(duration(elapsed)+' elapsed'+(b<a?' (overnight)':'')+(m[3]?'; '+duration(elapsed-breakMinutes)+' after the '+breakMinutes+' min break':'. No break deducted')+'.','shift');}
 return null;
}
export const AI_TOOLKIT=Object.freeze([
 {name:'Shift calculator',detail:'Hours between AM/PM times; optionally deduct an unpaid break.',example:'9:30 AM to 6 PM with 30-minute unpaid break'},
 {name:'Discount calculator',detail:'Sale price and savings without starting a model.',example:'30% off $41.99'},
 {name:'Variance calculator',detail:'Difference and percentage change; zero baseline identified.',example:'percentage change from 80 to 100'},
 {name:'Tip calculator',detail:'Tip and total in U.S. dollars.',example:'20% tip on $42.50'},
 {name:'Public research',detail:'Uses existing public-source search only when permitted; no account access.',example:'/research current weather alert'},
 {name:'Reasoning budget',detail:'Adapts simple, complex, and creative requests to avoid unnecessary output. No claim of AGI.',example:'Compare two project plans'}
]);
export const PROVIDER_REFERENCES=Object.freeze([
 {name:'Gemini 3.5 Flash-Lite',detail:'Current free-tier-eligible Google API model. Actual eligibility and quota depend on your project.',url:'https://aistudio.google.com/docs/models/gemini-3.5-flash-lite'},
 {name:'Cloudflare GLM-4.7-Flash / Gemma 4',detail:'Documented free-plan options; changing the hosted Worker requires verified deployment and free-plan eligibility.',url:'https://developers.cloudflare.com/changelog/post/2026-07-28-models-require-workers-paid/'},
 {name:'OpenAI GPT-6 Luna',detail:'Low-cost API model; optional only with your configured account and explicit model choice. Not included in free local mode.',url:'https://developers.openai.com/api/docs/models/gpt-6-luna'}
]);
export function adaptiveBudget(query,{detailed=false,document=false,creative=false,level='auto'}={}){
 if(level==='fast')return 280;
 if(level==='medium')return detailed||creative||document?768:480;
 if(level==='super')return 4096;
 if(level==='high')return detailed||creative||document||/\b(?:compare|analy[sz]e|debug|step[- ]by[- ]step|architecture|implementation)\b/i.test(query)?1536:768;
 if(creative&&/\b(?:very short|one sentence|one line|tiny|microfiction)\b/i.test(query))return 384;
 if(document||creative)return 1024;
 if(detailed||/\b(?:step[- ]by[- ]step|detailed|in detail|compare|analy[sz]e|debug|architecture|implementation|tradeoffs?|strategy|plan)\b/i.test(query))return 768;
 return 384;
}
export function renderIntelligencePanel({cloudLabel='Selected provider',web=false}={}){
 const root=document.createElement('section');root.className='extensions-panel';
 const add=(parent,tag,text)=>{const e=document.createElement(tag);e.textContent=text;parent.append(e);return e;};
 add(root,'h3','MAX-ALPHA Intelligence Toolkit');
 add(root,'p','Local calculations run instantly without AI credits. Complex requests use your existing selected provider: '+cloudLabel+'. No external model or account is enabled automatically.');
 for(const tool of AI_TOOLKIT){const card=document.createElement('section');card.className='ext-card';add(card,'h4',tool.name);add(card,'p',tool.detail);add(card,'small','Try: '+tool.example);root.append(card);}
 add(root,'h3','Current model options');
 add(root,'p',web?'Reference catalog only. Hosted providers need owner setup; provider API keys are not accepted by this public app.':'Direct API use requires your own provider account and may be billed. No new connections or paid plan are enabled.');
 for(const provider of PROVIDER_REFERENCES){const card=document.createElement('section');card.className='ext-card';add(card,'h4',provider.name);add(card,'p',provider.detail);const link=add(card,'a','Official model documentation');link.href=provider.url;link.target='_blank';link.rel='noopener noreferrer';root.append(card);}
 return root;
}
