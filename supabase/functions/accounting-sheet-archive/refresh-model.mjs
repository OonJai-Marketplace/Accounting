// Manual refresh. Google consent and Accounting authorization are scoped to this operation.
import {key,parts,currentViews} from './core.mjs';
import {formulaViews,formulaExpected} from './formulas.mjs';
import {router231} from './year-routing231.mjs';

const reportSources='journal_entries journal_lines accounts sub_accounts profiles staff_journals staff_journal_lines payroll_runs payroll_employees payroll_leave_records accounting_id_settings business_settings operational_reports hr_calendar_history14306 hr_calendar_events14306 hr_calendar_settings14306 tax_sso_records fund_adjustment_requests fund_adjustment_lines entry_submissions audit_log'.split(' ');
const header=['Revision part','Table','Operation','Captured UTC','Record ID','Part','Original JSON'];
const digest=async s=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),b=>b.toString(16).padStart(2,'0')).join('');
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const quote=s=>"'"+s.replaceAll("'","''")+"'";
export const column=n=>{let s='';for(;n;n=Math.floor((n-1)/26))s=String.fromCharCode(65+(n-1)%26)+s;return s};
export function batches(rows,bytes=650000){
 const chunks=[];let start=0,size=0;
 for(let i=0;i<rows.length;i++){const len=JSON.stringify(rows[i]).length;
  if(i>start&&(size+len>bytes||i-start>=300)){chunks.push([start,i]);start=i;size=0}size+=len;
 }if(start<rows.length)chunks.push([start,rows.length]);return chunks;
}
function entered(v){
 if(v==null||v==='')return {};
 if(typeof v==='object')return {userEnteredValue:{formulaValue:v.formula}};
 return {userEnteredValue:typeof v==='number'?{numberValue:v}:typeof v==='boolean'?{boolValue:v}:{stringValue:String(v)}};
}
export function put(id,rowIndex,rows,columnIndex=0){return {updateCells:{start:{sheetId:id,rowIndex,columnIndex},rows:rows.map(row=>({values:row.map(entered)})),fields:'userEnteredValue'}}}
export function clear(id,r0,r1,cols){return {repeatCell:{range:{sheetId:id,startRowIndex:r0,endRowIndex:r1,startColumnIndex:0,endColumnIndex:cols},cell:{},fields:'userEnteredValue'}}}
export const sheetHeaders={'Raw Data':['Table','Record ID','Part','Original JSON'],'Source Records':header};
export function rowEqual(expected,actual,formula=false){
 for(let i=0;i<Math.max(expected.length,actual.length);i++){
  const x=expected[i],v=(x&&typeof x==='object')?(formula?x.formula:formulaExpected(x)):x;
  if((actual[i]??'')===(v??''))continue;
  if(!formula&&typeof v==='number'&&typeof actual[i]==='number'&&Math.abs(v-actual[i])<=0.000001)continue;
  return false;
 }return true;
}
export function projections(tables,year){
 const subset=Object.fromEntries(reportSources.map(t=>[t,tables[t]||[]]));
 const sealed=new Set((tables.year_closings136||[]).map(r=>Number(r.year)));
 const views=formulaViews(subset,currentViews(subset,sealed,year,false));
 delete views['Raw Data'];
 views['Stored Files']=[['Bucket','File name','SHA-256','Bytes'],...(tables['storage.objects']||[]).map(f=>[f.bucket_id,f.name,'',Number(f.bytes)||0])];
 return views;
}
export function sourceRows(tables,source,when){
 const raw=[],history=[];
 for(const table of Object.keys(tables).sort())for(const row of tables[table]){
  const item=source.get(row);parts(item.raw).forEach((part,i)=>{
   raw.push([table,item.id,i+1,part]);history.push(['sync-'+table+'-'+item.hash+':'+(i+1),table,'SNAPSHOT',when,item.id,i+1,part]);
  });
 }return {raw,history};
}
