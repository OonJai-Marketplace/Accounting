const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),{stripTypeScriptTypes}=require('node:module'),{PGlite}=require('@electric-sql/pglite');
const read=p=>fs.readFileSync(p,'utf8');
const chart=[{id:'root',code:'1000',name:'Funds',is_posting:false,currency_code:'LAK'},{id:'bank',code:'1010',name:'BCEL',parent_code:'1000',currency_code:'LAK',is_posting:true},{id:'saving',code:'1010-S',name:'Savings',parent_code:'1010',currency_code:'LAK',is_posting:true}];
chart.forEach(a=>a.account_type='ASSET');
(async()=>{
 const c={};c.window=c;vm.createContext(c);vm.runInContext(read('src/maintenance/backup/backup-validation1441.js'),c);
 const pack={format:'oonjai-data-113',tables:{accounts:chart,sub_accounts:[{id:'s',code:'1010-S',parent_account_id:'bank',posting_account_id14285:'saving'}],journal_entries:[{id:'j'}],journal_lines:[{id:'l',account_id:'saving',journal_entry_id:'j',debit:10,credit:0}]}};
 const before=JSON.stringify(pack);assert.equal(c.backupValidation1441.validate(pack),pack);assert.equal(JSON.stringify(pack),before);
 const bad=mutate=>{const p=structuredClone(pack);mutate(p.tables);assert.throws(()=>c.backupValidation1441.validate(p));};
 bad(t=>t.accounts[1].parent_code='missing');bad(t=>t.accounts[0].parent_code='1010-S');bad(t=>t.accounts.push({id:'fourth',code:'fourth',parent_code:'1010-S'}));bad(t=>t.accounts[2].currency_code='USD');bad(t=>t.sub_accounts[0].posting_account_id14285='bank');
 const refs={liveProfile:{id:'admin'},AccountingStore:{},CurrencyStore:{render(){}},refreshSettingsCurrencyOptions(){},renderChartOfAccountsTable(){},renderSubAccountsTable(){},setupJournalColumns(){}};
 const tables={accounts:chart,sub_accounts:pack.tables.sub_accounts,currencies:[]};let reads=0;
 refs.ojmDb={from:t=>{reads++;const q={select:()=>q,eq:()=>q,order:()=>q,setHeader:()=>q,then:fn=>fn({data:structuredClone(tables[t])})};return q}};vm.createContext(refs);
 vm.runInContext(read('src/accounts/data/reference-data.js').split('CurrencyStore.add =')[0],refs);
 await refs.loadReferenceDataFromSupabase();assert.equal(refs.AccountingStore.accounts[2].parentCode,'1010');assert.equal(refs.AccountingStore.accounts[2].subAccountId14285,'s');assert.equal(await refs.loadReferenceDataFromSupabase({onlyIfChanged:true}),false);assert.equal(reads,6);
 for(const file of ['payroll-template1431.js','payroll-journal1429.js']){const line=read('src/bridges/payroll-bookkeeping/'+file).match(/const eligible=\(\)=>[^;]+;/)[0];const p={AccountingStore:refs.AccountingStore};vm.createContext(p);vm.runInContext(line+'this.result=eligible()',p);assert.deepEqual(Array.from(p.result,a=>a.id),['bank','saving']);}
 const source=read('supabase/functions/_shared/google143150.ts');let old=[],requests=[];
 const sheet={Date,Map,Set,JSON,sheetRequest:async(_c,path,_method,body)=>{if(path.startsWith('/values/'))return {values:old};if(path.startsWith('?'))return {sheets:[{properties:{title:'Accounts',sheetId:1,gridProperties:{rowCount:20,columnCount:8}}}]};requests=body.requests;const update=requests.find(r=>r.updateCells).updateCells;old=update.rows.map(r=>r.values.map(v=>Object.values(v.userEnteredValue)[0]));return {};}};
 vm.createContext(sheet);vm.runInContext(stripTypeScriptTypes(source.slice(source.indexOf('async function syncAccounts('),source.indexOf('// Publish only'))),sheet);
 assert.equal((await sheet.syncAccounts({},chart)).changed,true);assert.equal(old[0][7],'refreshed_at');assert.deepEqual(Array.from(old[3].slice(8)),['1010',3,'1000 — Funds / 1010 — BCEL / 1010-S — Savings']);assert.equal(requests.find(r=>r.updateCells).updateCells.range.endColumnIndex,11);assert.equal((await sheet.syncAccounts({},chart)).changed,false);
 const plans={AccountingStore:{accounts:[]}};vm.createContext(plans);vm.runInContext(read('src/bookkeeping/journal/completion-core258.js'),plans);vm.runInContext(read('src/bookkeeping/recurring/plan-model280.js'),plans);
 const prepaid=[{id:'p',code:'1310',parent_code:'1300',account_type:'ASSET',currency_code:'LAK'},{id:'child',code:'1310-S',parent_code:'1310',account_type:'ASSET',currency_code:'LAK'},{id:'expense',code:'5010',account_type:'EXPENSE',currency_code:'LAK'}];plans.AccountingStore.accounts=prepaid;
 assert(plans.JournalPlanModel280.prepaidPair(prepaid[2],prepaid[1]));const ls=[{account_id:'expense',debit:100,credit:0},{account_id:'child',debit:0,credit:100}];assert.equal(plans.JournalPlanModel280.prepare(ls,prepaid,'amortization')[1].account_id,'child');
 const db=new PGlite();await db.exec("create schema private; create role anon; create role authenticated; create table accounts(id uuid primary key,code text,parent_code text,account_type text,currency_code text,is_posting boolean default true,is_active boolean default true,is_technical boolean default false);");
 const sql=read('setup/STAGING-ACCOUNT-HIERARCHY-PHASE5.sql');const helper=sql.slice(sql.indexOf('CREATE OR REPLACE FUNCTION private.hierarchy_'),sql.indexOf('REVOKE ALL'));
 await db.exec(helper);for(const name of ['validate_plan_lines280','prepaid_release_lines298']){const start=sql.indexOf('CREATE OR REPLACE FUNCTION private.'+name+'(');const end=sql.indexOf('$function$',sql.indexOf('$function$',start)+10)+10;await db.exec(sql.slice(start,end)+';');}
 const id=n=>'00000000-0000-0000-0000-'+String(n).padStart(12,'0');
 for(const [i,a] of prepaid.entries())await db.query('insert into accounts(id,code,parent_code,account_type,currency_code) values($1,$2,$3,$4,$5)',[id(i+1),a.code,a.parent_code||null,a.account_type,a.currency_code]);
 const lines=[{account_id:id(3),currency_code:'LAK',debit:100,credit:0,book_rate_lak:1,fx_rate_lak:1},{account_id:id(2),currency_code:'LAK',debit:0,credit:100,book_rate_lak:1,fx_rate_lak:1}];
 await db.query("select private.validate_plan_lines280($1,'amortization')",[JSON.stringify(lines)]);assert.equal((await db.query('select private.prepaid_release_lines298($1) ok',[JSON.stringify(lines)])).rows[0].ok,true);
 await db.query("update accounts set parent_code='other' where id=$1",[id(1)]);await assert.rejects(db.query("select private.validate_plan_lines280($1,'amortization')",[JSON.stringify(lines)]),/prepaid/);await db.close();
 console.log('PASS phase 5 backup hierarchy guards, reference identity round-trip, payroll choices, Sheets hierarchy/idempotence, and client/server nested prepaid recognition');
})().catch(e=>{console.error(e);process.exitCode=1});
