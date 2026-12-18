
(function(){
'use strict';
function ascii(s){return Uint8Array.from(s,c=>c.charCodeAt(0));}
function combine(chunks){const out=new Uint8Array(chunks.reduce((n,c)=>n+c.length,0));let pos=0;for(const c of chunks){out.set(c,pos);pos+=c.length;}return out;}
function encodePdf(images){
 const count=images.length,objects=[],pageIds=images.map((_,i)=>3+i*3);
 objects[1]=ascii('<< /Type /Catalog /Pages 2 0 R >>');
 objects[2]=ascii('<< /Type /Pages /Count '+count+' /Kids ['+pageIds.map(id=>id+' 0 R').join(' ')+'] >>');
 images.forEach((image,i)=>{const page=pageIds[i],im=page+1,content=page+2;
  objects[page]=ascii('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /XObject << /Im'+i+' '+im+' 0 R >> >> /Contents '+content+' 0 R >>');
  objects[im]=combine([ascii('<< /Type /XObject /Subtype /Image /Width 1224 /Height 1584 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+image.length+' >>\nstream\n'),image,ascii('\nendstream')]);
  const command='q 612 0 0 792 0 0 cm /Im'+i+' Do Q';
  objects[content]=ascii('<< /Length '+command.length+' >>\nstream\n'+command+'\nendstream');
 });
 const chunks=[ascii('%PDF-1.4\n%AAA\n')],offsets=[0];let size=chunks[0].length;
 for(let i=1;i<objects.length;i++){offsets[i]=size;const c=combine([ascii(i+' 0 obj\n'),objects[i],ascii('\nendobj\n')]);chunks.push(c);size+=c.length;}
 const xref=size;chunks.push(ascii('xref\n0 '+objects.length+'\n0000000000 65535 f \n'+offsets.slice(1).map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+objects.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n'));
 return new Blob(chunks,{type:'application/pdf'});
}
async function renderPdf(records){
 if(!records.length)throw Error('Select at least one message.');
 const C=window.AAACore,images=[];let canvas,ctx,y,pageNumber=0,record;
 function text(value,size=23,bold=false,color='#22262d',x=80){ctx.font=(bold?'600 ':'')+size+'px Arial, sans-serif';ctx.fillStyle=color;ctx.fillText(value,x,y);y+=size+9;}
 function finish(){
  if(!canvas)return;ctx.fillStyle='#657080';ctx.font='18px Arial';ctx.fillText('AAA · Catering Phone Messages · 1.0.0 / Build 1',80,1518);ctx.fillText('Page '+pageNumber,1030,1518);
  const raw=atob(canvas.toDataURL('image/jpeg',.94).split(',')[1]);images.push(Uint8Array.from(raw,c=>c.charCodeAt(0)));
 }
 function start(continued=false){
  if(canvas)finish();pageNumber++;canvas=document.createElement('canvas');canvas.width=1224;canvas.height=1584;ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,1224,1584);
  ctx.fillStyle='#b51e2b';ctx.fillRect(80,76,1064,8);y=130;text('ANITA’S',43,true,'#b51e2b');text('CATERING PHONE MESSAGE',30,true);text('CORPORATE LEVEL'+(continued?' · CONTINUED':''),21,true,'#616b78');y+=10;
  text('Message ID: '+record.id,17,false,'#616b78');text('Received: '+C.formatStamp(record.createdAt),20,true);if(record.updatedAt!==record.createdAt)text('Last updated: '+C.formatStamp(record.updatedAt),18,false,'#616b78');y+=20;
 }
 function line(s,size=23,bold=false,color='#22262d'){if(y+size+9>1460)start(true);text(s,size,bold,color);}
 function wrap(value,max=1064){
  ctx.font='23px Arial, sans-serif';const lines=[];
  for(const paragraph of String(value||'Not provided').split(/\r?\n/)){
   let current='';for(const token of paragraph.split(/\s+/)){
    if(ctx.measureText(current+(current?' ':'')+token).width<=max){current+=(current?' ':'')+token;continue;}
    if(current){lines.push(current);current='';}
    for(const char of token){if(ctx.measureText(current+char).width>max){lines.push(current);current='';}current+=char;}
   }lines.push(current);
  }return lines;
 }
 for(const r of records){
  record=r;start();const pairs=[['Customer name',r.customerName],['Phone number',r.phone],['Email',r.email],['Date of the event',C.eventDate(r.eventDate)],['Event start time',C.eventTime(r.eventTime)],['Delivery address',r.address],['Any questions / order details',r.questions],['Message type',r.type],['Follow-up status',r.status],['Message taken by',r.takenBy]];
  for(const [label,value]of pairs){if(y+85>1460)start(true);line(label.toUpperCase(),18,true,'#616b78');for(const v of wrap(value))line(v);y+=12;}
  if(r.deletedAt){y+=10;line('DELETED: '+C.formatStamp(r.deletedAt),20,true,'#b51e2b');}
 }
 finish();return encodePdf(images);
}
window.AAAPdf={render:renderPdf,encode:encodePdf};
})();
