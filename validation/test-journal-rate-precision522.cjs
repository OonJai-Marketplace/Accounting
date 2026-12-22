const assert=require('node:assert/strict');
const fs=require('node:fs');
const {PGlite}=require(process.env.PGLITE_MODULE||'@electric-sql/pglite');

(async()=>{
 const db=new PGlite();
 try{
  await db.exec('CREATE ROLE anon; CREATE ROLE authenticated;');
  await db.exec(fs.readFileSync('supabase/migrations/20261221123000_journal_rate_precision143522.sql','utf8'));
  const base=[{account_id:'bank',description:'Payment',currency_code:'USD',debit:0,credit:650,fx_rate_lak:22395,book_rate_lak:22406.0302056012},
   {account_id:'clearing',description:'Payment',currency_code:'USD',debit:650,credit:0,fx_rate_lak:22395,book_rate_lak:22395}];
  const shape=async lines=>(await db.query("SELECT journal_shape14385('2026-12-18','Payment',$1::jsonb) AS shape",[JSON.stringify(lines)])).rows[0].shape;
  const actual=await shape(base);
  assert.deepEqual(await shape([{...base[0],book_rate_lak:22406.03020560115},base[1]]),actual,'Original calculated BR matches stored numeric(24,10)');
  assert.notDeepEqual(await shape([{...base[0],book_rate_lak:22406.04},base[1]]),actual,'A true changed BR must still conflict');
  assert.notDeepEqual(await shape([{...base[0],credit:651},base[1]]),actual,'A changed amount must still conflict');
  console.log('PASS journal expected rates round to storage precision while genuine changes conflict');
 }finally{await db.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
