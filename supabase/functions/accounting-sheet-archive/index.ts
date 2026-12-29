// Server-only pending archive worker. No browser session or Google token is exposed.
import {admin,connection,googleToken,hash,reply} from '../_shared/google143150.ts';
import {key} from './core.mjs';
import {router231} from './year-routing231.mjs';
import {projections,sourceRows,batches,rowEqual,put,clear,column,sheetHeaders} from './refresh-model.mjs';
const rpc=async(name:string,args:Record<string,unknown>)=>{const r=await admin.rpc(name,args);if(r.error)throw Error(r.error.message);return r.data};
const quote=(s:string)=>"'"+s.replaceAll("'","''")+"'";
const same=(a:any,b:any)=>JSON.stringify(a)===JSON.stringify(b);
const stop=()=>Date.now();
const maxBytes=1450000;
async function model(snapshot:Record<string,string[]>){
 const tables:Record<string,any[]>={},source=new Map();
 for(const [t,records] of Object.entries(snapshot)){
  const seen=new Set();tables[t]=[];
  for(const raw of records){
   const row=JSON.parse(raw),id=key(row,t);if(seen.has(id))throw Error('Duplicate record key in '+t);
   seen.add(id);tables[t].push(row);source.set(row,{id,raw});
  }
 }
 return {tables,source};
}
async function workbook(book:any,token:string){
 const call=async(path:string,body?:unknown)=>{
  const r=await fetch('https://sheets.googleapis.com/v4/spreadsheets/'+encodeURIComponent(book.id)+path,
   {method:body?'POST':'GET',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
   ...(body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(25000)});
  if(!r.ok)throw Error('Google Sheets '+r.status+' on '+book.name+(r.status===401?' (reconnect Google)':''));
  return r.json();
 };
 const meta=await call('?fields=sheets(properties(sheetId,title,gridProperties))');
 const sheets=new Map<string,any>(meta.sheets.map((s:any)=>[s.properties.title,s.properties]));
 const batch=(requests:any[])=>call(':batchUpdate',{requests});
 const values=async(name:string,range:string,mode='FORMULA')=>(await call('/values/'+encodeURIComponent(quote(name)+'!'+range)+'?valueRenderOption='+mode)).values||[];
 const tab=(name:string)=>{const p=sheets.get(name);if(!p)throw Error('Missing archive tab '+name);return p};
 const grow=(p:any,rows:number,cols:number)=>{
  const req:any[]=[];for(const [dim,n,k] of [['ROWS',rows,'rowCount'],['COLUMNS',cols,'columnCount']] as const){
   if(n>p.gridProperties[k]){req.push({appendDimension:{sheetId:p.sheetId,dimension:dim,length:n-p.gridProperties[k]}});p.gridProperties[k]=n;}
  }return req;
 };
 const validate=async(name:string,rows:any[][],start=0,mode='FORMULA')=>{
  const width=rows.reduce((n,r)=>Math.max(n,r.length),1);
  for(const [a,b] of batches(rows,800000)){
   const got=await values(name,'A'+(start+a+1)+':'+column(width)+(start+b),mode);
   if(got.length!==b-a||got.some((r:any[],i:number)=>!rowEqual(rows[a+i],r,mode==='FORMULA')))throw Error('Readback differs: '+name+' row '+(start+a+1));
  }
 };
 // Atomic publish of each managed tab. Larger tables are staged in a hidden tab,
 // checked, then copied in one write. Existing formatting is preserved.
 async function replace(name:string,rows:any[][],operation:string){
  const p=tab(name),width=rows.reduce((n,r)=>Math.max(n,r.length),1),height=rows.length;
  if(!height)throw Error('Empty report '+name);
  if(height<=p.gridProperties.rowCount&&width<=p.gridProperties.columnCount){
   try{await validate(name,rows);const tail=height<p.gridProperties.rowCount?await values(name,'A'+(height+1)+':'+column(width)+p.gridProperties.rowCount):[];if(!tail.length)return;}catch(e){if(!(e as Error).message.startsWith('Readback differs'))throw e;}
  }
  const req=[...grow(p,height,width),clear(p.sheetId,0,p.gridProperties.rowCount,width),put(p.sheetId,0,rows)];
  if(JSON.stringify(req).length<=maxBytes){await batch(req);await validate(name,rows);return;}
  const temp='_AutoStage_'+operation.replaceAll('-','').slice(0,12);
  if(sheets.has(temp)){await batch([{deleteSheet:{sheetId:tab(temp).sheetId}}]);sheets.delete(temp);}
  const created=await batch([{duplicateSheet:{sourceSheetId:p.sheetId,newSheetName:temp}}]);
  const scratch=created.replies[0].duplicateSheet.properties,id=scratch.sheetId;
  await batch([...grow(scratch,height,width),{updateSheetProperties:{properties:{sheetId:id,hidden:true},fields:'hidden'}},clear(id,0,scratch.gridProperties.rowCount,width)]);
  try{
   for(const [a,b] of batches(rows,500000))await batch([put(id,a,rows.slice(a,b))]);
   await validate(temp,rows);
   // Copy formulas as formulas without shifting relative references (same coordinates).
   const bounds={startRowIndex:0,endRowIndex:height,startColumnIndex:0,endColumnIndex:width};
   // Growth was calculated above but has not been applied.
   await batch([...req.slice(0,-2),clear(p.sheetId,0,p.gridProperties.rowCount,width),
    {copyPaste:{source:{sheetId:id,...bounds},destination:{sheetId:p.sheetId,...bounds},pasteType:'PASTE_NORMAL'}},
    {deleteSheet:{sheetId:id}}]);
   await validate(name,rows);
  }catch(e){await batch([{deleteSheet:{sheetId:id}}]).catch(()=>{});throw e}
 }
 async function appendHistory(rows:any[][]){
  const name='Source Records',p=tab(name);
  const head=(await values(name,'A1:G1'))[0];
  if(!same(head,sheetHeaders[name]))throw Error('Unexpected Source Records header');
  const known=(await values(name,'A2:A'+p.gridProperties.rowCount,'UNFORMATTED_VALUE')).map((r:any[])=>r[0]||'');
  const set=new Set(known);let start=known.length+1;
  const missing=rows.filter(r=>!set.has(r[0]));
  for(const [a,b] of batches(missing,500000)){
   const part=missing.slice(a,b);
   await batch([...grow(p,start+part.length,7),put(p.sheetId,start,part)]);
   await validate(name,part,start,'UNFORMATTED_VALUE');start+=part.length;
  }
  return start-1;
 }
 async function rawTable(table:string,rows:any[][]){
  const name='Raw Data',p=tab(name);
  const labels=(await values(name,'A2:A'+p.gridProperties.rowCount,'UNFORMATTED_VALUE')).map((r:any[])=>r[0]||'');
  const first=labels.indexOf(table),last=labels.lastIndexOf(table);
  if(first>=0&&labels.slice(first,last+1).some((x:string)=>x!==table))throw Error('Raw Data table rows are not contiguous: '+table);
  const start=first<0?labels.length+1:first+1,old=first<0?0:last-first+1;
  if(rows.length===old){
   if(!old)return;
   try{await validate(name,rows,start,'UNFORMATTED_VALUE');return;}catch(e){if(!(e as Error).message.startsWith('Readback differs'))throw e;}
  }
  const delta=rows.length-old,requests:any[]=[];
  if(delta>0){
   requests.push(...grow(p,labels.length+1+delta,4));
   if(first>=0&&last<labels.length-1)requests.push({insertRange:{range:{sheetId:p.sheetId,startRowIndex:start+old,endRowIndex:start+old+delta,startColumnIndex:0,endColumnIndex:4},shiftDimension:'ROWS'}});
  }else if(delta<0){
   requests.push({deleteRange:{range:{sheetId:p.sheetId,startRowIndex:start+rows.length,endRowIndex:start+old,startColumnIndex:0,endColumnIndex:4},shiftDimension:'ROWS'}});
  }
  for(const [a,b] of batches(rows,500000))requests.push(put(p.sheetId,start+a,rows.slice(a,b)));
  if(requests.length)await batch(requests);
  if(rows.length)await validate(name,rows,start,'UNFORMATTED_VALUE');
 }
 async function startStatus(){
  for(const name of ['Raw Data','Source Records']){
   const header=(await values(name,'A1:'+column(sheetHeaders[name].length)+'1'))[0];
   if(!same(header,sheetHeaders[name]))throw Error('Unexpected archive header: '+name);
  }
  await batch([put(tab('Archive Status').sheetId,13,[['Automatic synchronization in progress.']],1)]);
 }
 async function finishStatus(tables:any,year:number,when:string){
  const records=Object.values(tables).reduce((n:number,r:any)=>n+r.length,0);
  const status=tab('Archive Status'),receipt=tab('Import Receipt');
  await batch([put(status.sheetId,2,[[year],[(tables.journal_entries||[]).length],[(tables.journal_lines||[]).length],[Object.keys(tables).length],[when],['Automatic accounting refresh with readback.']],1),
   put(status.sheetId,13,[[records+' accounting source records verified; full technical snapshot available via manual archive.']],1),
   put(receipt.sheetId,1,[[year],[(tables.journal_entries||[]).length],[(tables.journal_lines||[]).length],[when]],1)]);
  const got=await values('Archive Status','B3:B8','UNFORMATTED_VALUE');
  if(Number(got[1]?.[0])!==(tables.journal_entries||[]).length||Number(got[2]?.[0])!==(tables.journal_lines||[]).length||got[5]?.[0]!=='Automatic accounting refresh with readback.')throw Error('Archive status readback failed');
 }
 return {tab,replace,appendHistory,rawTable,startStatus,finishStatus,validate};
}
Deno.serve(async(req:Request)=>{
 if(req.method!=='POST')return reply({error:'Method not allowed'},405);
 const secret=req.headers.get('x-archive-key')||'';
 if(!/^[a-f0-9-]{36}$/i.test(secret))return reply({error:'Unauthorized'},401);
 const lock=crypto.randomUUID(),started=stop();let job:any=null,cursor=0;
 try{
  job=await rpc('accounting_auto_archive_claim',{p_secret:secret,p_lock:lock});
  if(!job)return reply({status:'idle'});
  cursor=job.cursor;
  const c=await connection(job.connection_sheet);
  if(!c)throw Error('Google authorization missing. Reconnect Google.');
  const token=await googleToken(c),{tables,source}=await model(job.snapshot);
  if(!Array.isArray(job.books)||job.books.length!==2)throw Error('Archive destinations incomplete');
  const year=Number(new Intl.DateTimeFormat('en',{timeZone:'Asia/Vientiane',year:'numeric'}).format(new Date(job.captured_at)));
  const jobs:any[]=[];
  const bookIndex=Math.floor(cursor/10000);cursor=cursor%10000;
  for(const book of job.books.slice(bookIndex,bookIndex+1)){
   // Closed annual workbooks are immutable; active workbooks can be refreshed.
   if(book.year&&(tables.year_closings136||[]).some(r=>Number(r.year)===book.year))continue;
   const subset=book.year?router231(tables).select(book.year):tables;
   const views=projections(subset,book.year||year);
   jobs.push({book,type:'start'});
   for(const [name,rows] of Object.entries(views))jobs.push({book,type:'replace',name,rows});
   for(const name of ['Journal','Current Year Journal','Open Years Journal','General Ledger','Trial Balance','Income Statement','Balance Sheet','Monthly Results','Accounts','Payroll','Attendance'])jobs.push({book,type:'verify',name,rows:views[name]});
   for(const table of Object.keys(subset).sort())jobs.push({book,type:'source',table,sourceTable:subset[table]});
   jobs.push({book,type:'finish',tables:subset,year:book.year||year});
  }
  let w:any,bookId:string|undefined;
  for(let steps=0;cursor<jobs.length&&steps<8;steps++){
   if(steps&&stop()-started>35000)break;
   const j=jobs[cursor];
   if(j.book.year){
    const closed=await admin.from('year_closings136').select('year').eq('year',j.book.year).maybeSingle();
    if(closed.error)throw Error('Unable to verify annual lock');
    if(closed.data)throw Error('Annual year was locked during refresh; retry with sealed year excluded.');
   }
   if(bookId!==j.book.id){w=await workbook(j.book,token);bookId=j.book.id;}
   if(j.type==='start')await w.startStatus();
   else if(j.type==='source'){for(const row of j.sourceTable){const item=source.get(row);item.hash=await hash(item.raw)}const {raw,history}=sourceRows({[j.table]:j.sourceTable},source,job.captured_at);await w.appendHistory(history);await w.rawTable(j.table,raw);}
   else if(j.type==='replace')await w.replace(j.name,j.rows,job.operation);
   else if(j.type==='verify')await w.validate(j.name,j.rows,0,'UNFORMATTED_VALUE');
   else if(j.type==='finish')await w.finishStatus(j.tables,j.year,job.captured_at);
   cursor++;
  }
  const finishedBook=cursor===jobs.length,done=finishedBook&&bookIndex===job.books.length-1;const nextCursor=finishedBook?(bookIndex+1)*10000:bookIndex*10000+cursor;
  if(!await rpc('accounting_auto_archive_progress',{p_lock:lock,p_cursor:nextCursor,p_done:done}))throw Error('Archive lease lost');
  return reply({status:done?'verified':'pending',cursor:nextCursor,total:jobs.length});
 }catch(e){
  const error=(e as Error).message.slice(0,350);
  if(job)await rpc('accounting_auto_archive_progress',{p_lock:lock,p_cursor:cursor,p_done:false,p_error:error}).catch(()=>{});
  return reply({error:job?error:'Archive request rejected'},job?500:401);
 }
});
