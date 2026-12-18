
(function(root){
'use strict';
const fields=['customerName','phone','email','eventDate','eventTime','address','questions','type','status','takenBy'];
const statuses=['New','Contacted','Closed'],types=['Catering inquiry','Call-in order','Existing order question','Other'];
const limits={customerName:160,phone:60,email:254,eventDate:10,eventTime:5,address:2000,questions:12000,type:40,status:20,takenBy:120};
function validate(data){
 const out={};for(const k of fields){out[k]=String(data[k]??'').trim();if(out[k].length>limits[k])throw Error(k+' is too long.');}
 if(!out.customerName)throw Error('Please enter the customer name.');
 if(out.phone.replace(/\D/g,'').length<7)throw Error('Please enter a complete phone number.');
 if(out.email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(out.email))throw Error('Please enter a valid email address.');
 if(out.eventDate){if(!/^\d{4}-\d{2}-\d{2}$/.test(out.eventDate)||new Date(out.eventDate+'T12:00:00Z').toISOString().slice(0,10)!==out.eventDate)throw Error('Please check the event date.');}
 if(out.eventTime&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(out.eventTime))throw Error('Please check the event start time.');
 if(!statuses.includes(out.status)||!types.includes(out.type))throw Error('Invalid message type or status.');
 return out;
}
const stamp=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(v)&&Number.isFinite(Date.parse(v));
function backupRecords(value){
 if(value?.app!=='aaa-catering'||value.schema!==1||!Array.isArray(value.records)||value.records.length>20000)throw Error('This is not a supported AAA catering backup.');
 const seen=new Set();return value.records.map(r=>{
  if(!r||typeof r.id!=='string'||!/^[a-zA-Z0-9-]{6,80}$/.test(r.id)||seen.has(r.id))throw Error('Invalid or duplicate record ID.');
  seen.add(r.id);if(!stamp(r.createdAt)||!stamp(r.updatedAt)||r.updatedAt<r.createdAt||(r.deletedAt!==null&&!stamp(r.deletedAt)))throw Error('Invalid record timestamp.');
  if(!Array.isArray(r.audit)||r.audit.length>10000)throw Error('Invalid activity history.');
  const audit=r.audit.map(a=>{if(!a||!stamp(a.at)||!['Created','Edited','Deleted','Restored'].includes(a.action)||String(a.by||'').length>120)throw Error('Invalid activity entry.');return{at:a.at,action:a.action,by:String(a.by||'')};});
  if(!audit.length||audit[0].action!=='Created'||audit[0].at!==r.createdAt)throw Error('Missing original creation history.');
  return {...validate(r),id:r.id,createdAt:r.createdAt,updatedAt:r.updatedAt,deletedAt:r.deletedAt,audit};
 });
}
function formatStamp(v){return new Intl.DateTimeFormat('en-US',{dateStyle:'medium',timeStyle:'medium',timeZone:'America/New_York'}).format(new Date(v))+' ET';}
function dayKey(v){return new Intl.DateTimeFormat('en-CA',{year:'numeric',month:'2-digit',day:'2-digit',timeZone:'America/New_York'}).format(new Date(v));}
function eventDate(v){return v?new Intl.DateTimeFormat('en-US',{dateStyle:'long',timeZone:'UTC'}).format(new Date(v+'T12:00:00Z')):'Not provided';}
function eventTime(v){if(!v)return 'Not provided';const [h,m]=v.split(':').map(Number);return (h%12||12)+':'+String(m).padStart(2,'0')+' '+(h<12?'AM':'PM');}
function create(data,at,id){return{...validate(data),id,createdAt:at,updatedAt:at,deletedAt:null,audit:[{action:'Created',at,by:data.takenBy||''}]};}
function revise(old,data,at){return{...old,...validate(data),updatedAt:at,audit:[...old.audit,{action:'Edited',at,by:data.takenBy||''}]};}
function filter(records,q,status,deleted){q=q.trim().toLocaleLowerCase();return records.filter(r=>!!r.deletedAt===deleted&&(!status||r.status===status)&&(!q||[r.customerName,r.phone,r.email,r.address,r.questions,r.takenBy,r.id,r.type].join(' ').toLocaleLowerCase().includes(q))).sort((a,b)=>b.createdAt.localeCompare(a.createdAt));}
const api={fields,statuses,types,validate,backupRecords,formatStamp,dayKey,eventDate,eventTime,create,revise,filter};
root.AAACore=api;
})(typeof window==='undefined'?globalThis:window);
