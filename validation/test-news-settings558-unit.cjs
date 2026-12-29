const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm'),path=require('path');
const source=n=>fs.readFileSync(path.join(__dirname,'..',n),'utf8');
(async()=>{
 let reads=0,allowed=true,hidden=true,active=true,record={version:4,data:{chatgptAccountEmail:'initial@example.org',googleSheets143129:{accountEmail228:'receipts@example.org'}}},host;
 const root={classList:{contains:()=>active}};
 const google={children:[],contains(n){return this.children.includes(n)},append(n){this.children.push(n);n.isConnected=true},closest(){return hidden?this:null}};
 const input={value:''},button={disabled:false},message={textContent:''},saveForm={elements:{chatgptAccountEmail:input},querySelector(q){return q==='[type=submit]'?button:message}};
 function newHost(){return {dataset:{},isConnected:false,html:'',set innerHTML(v){this.html=v},get innerHTML(){return this.html},replaceChildren(){this.html=''},remove(){this.isConnected=false;google.children=google.children.filter(x=>x!==this)},querySelector(q){if(q==='form'||q==='form[data-chatgpt-account14319]')return this.html.includes('data-chatgpt-account14319')?saveForm:null;if(q==='[data-account-retry14319]')return null;return message}}}
 const context=vm.createContext({window:{access113:{can:()=>allowed},addEventListener(){}},document:{getElementById:id=>id==='googleSheets143129'?google:id==='settings-accounting'?root:null,createElement(){return host=newHost()}},liveProfile:{id:'admin-1',role:'admin',status:'active'},hrCalendarNews14309:{state:{}},hrCalendar14306:{},HRCalendarModel14306:{},escapeHtml:String,ojmDb:{from(){return {select(){return {eq(){return {async maybeSingle(){reads++;return {data:record}}}}}}}},async rpc(){return {data:{authorized:true,enabled:true,google_token_current:true}}}},console,Intl,Date});
 context.window.window=context.window;
 vm.runInContext(source('scripts/company-accounts14319.js'),context);
 context.companyAccounts14319=context.window.companyAccounts14319;
 vm.runInContext(source('scripts/local-events14310.js'),context);
 const render=context.window.localEvents14310.renderSettings;
 render();assert.equal(reads,0,'hidden Google settings must not load');
 hidden=false;render();render();await new Promise(r=>setImmediate(r));assert.equal(reads,1,'same visible form must load once');assert.match(host.html,/initial@example.org/);assert.match(host.html,/Connect news spreadsheet/);
 google.children=[];host.isConnected=false;render();assert.equal(google.children.length,1);assert.equal(reads,1,'receipt redraw remounts without fetching');
 context.liveProfile={id:'admin-2',role:'admin',status:'active'};record={...record,data:{...record.data,chatgptAccountEmail:'other@example.org'}};render();await new Promise(r=>setImmediate(r));assert.equal(reads,2);assert.match(host.html,/other@example.org/);assert.doesNotMatch(host.html,/initial@example.org/);
 context.liveProfile={id:'staff',role:'staff',status:'active'};render();assert.equal(google.children.length,0);assert.equal(reads,2);
 assert.throws(()=>context.companyAccounts14319.guard('settings-accounting'),/access changed/i);
 console.log('PASS: visibility-gated one-time loading, form remount, account isolation, admin-only access');
})().catch(e=>{console.error(e);process.exitCode=1});
