const assert=require('node:assert/strict'),fs=require('node:fs');
const {PGlite}=require(process.env.PGLITE_MODULE||'@electric-sql/pglite');
(async()=>{
 const db=new PGlite();try{
 await db.exec(`
 create role anon;create role authenticated;create role service_role;
 create schema private;create schema auth;
 create function auth.uid() returns uuid language sql stable as $$select '00000000-0000-4000-8000-000000000001'::uuid$$;
 create table journal_entries(id uuid primary key,status text,posted_by uuid,memo text,updated_at timestamptz default now());
 create table journal_lines(journal_entry_id uuid references journal_entries,line_no integer,account_id uuid,currency_code text,fx_rate_lak numeric(24,10),book_rate_lak numeric(24,10),primary key(journal_entry_id,line_no));
 create table journal_fx_evidence288(entry_id uuid primary key references journal_entries,entry_updated_at timestamptz not null,display_memo text not null,line_kinds jsonb not null,revision uuid default gen_random_uuid());
 create table operation_receipts14228(actor_id uuid,request_key text,operation text,payload jsonb,result jsonb,primary key(actor_id,request_key));
 `);
 await db.exec(fs.readFileSync('supabase/migrations/20261223111200_manual_journal_rate_types536.sql','utf8'));
 const actor='00000000-0000-4000-8000-000000000001',account='00000000-0000-4000-8000-000000000002';
 const line=(kind,fx=22000,book=21900,currency='USD')=>({account_id:account,currency_code:currency,fx_rate_lak:fx,book_rate_lak:book,...(kind?{fx_rate_kind:kind}:{})});
 const id=i=>'00000000-0000-4000-8000-'+String(i).padStart(12,'0');
 async function post(i,lines,key='request-'+i,owner=actor){
  const entry=id(i);
  await db.transaction(async tx=>{
   await tx.query("insert into journal_entries(id,status,posted_by,memo) values($1,'posted',$2,'Fixture')",[entry,owner]);
   for(let n=0;n<lines.length;n++){const l=lines[n];await tx.query('insert into journal_lines values($1,$2,$3,$4,$5,$6)',[entry,n+1,l.account_id,l.currency_code,l.fx_rate_lak,l.book_rate_lak]);}
   await tx.query("insert into operation_receipts14228 values($1,$2,'journal',$3::jsonb,$4::jsonb)",[actor,key,JSON.stringify([{p_lines:lines}]),JSON.stringify([{entry_id:entry}])]);
  });
 }
 async function kinds(i){return (await db.query('select line_kinds from journal_fx_evidence288 where entry_id=$1',[id(i)])).rows[0]?.line_kinds;}
 await post(11,[line('valuation'),line('actual'),line('book',21900,21900),line(null,1,1,'LAK')]);
 assert.deepEqual(await kinds(11),{'1':'valuation','2':'actual','3':'book'});
 await post(12,[line(null),line(null)]);assert.equal(await kinds(12),undefined,'Legacy client unchanged');
 await assert.rejects(post(13,[line('bad')]),/Invalid journal rate type/);
 await assert.rejects(post(14,[line('book',22000,21900)]),/Book rate evidence/);
 await assert.rejects(post(15,[line('actual')],'invalid-owner',id(99)),/matching posted journal/);
 assert.equal((await db.query('select count(*)::int as n from journal_entries')).rows[0].n,2,'invalid receipt rolls back its journal');
 await assert.rejects(post(16,[line('book',null,null)]),/Book rate evidence/);
 await post(17,[line('book',22000.12345678912,22000.1234567891)]);
 assert.deepEqual(await kinds(17),{'1':'book'});
 assert.equal((await db.query("select has_function_privilege('authenticated','private.manual_journal_rate_types536()','EXECUTE') as allowed")).rows[0].allowed,false);
 console.log('PASS atomic rate evidence, legacy compatibility, invalid values rollback and precision, restricted trigger permissions');
 }finally{await db.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
