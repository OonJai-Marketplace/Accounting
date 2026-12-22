const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const events=new Map(),calls=[],builds=[];
const element=()=>({hidden:false,attributes:new Set(),setAttribute(k){this.attributes.add(k)},removeAttribute(k){this.attributes.delete(k)},querySelector(){return null},append(){}});
const panels={dashboard:element(),'hr-leave':element(),'settings-legal':element(),'transactions-voided':element(),journal:element()};
const location={view:'dashboard'},box=element();
const context={console,Map,Set,Date,Promise,clearTimeout,setTimeout,Event:class{constructor(type){this.type=type}},Location69:location,liveProfile:{id:'admin',role:'admin'},ojmDb:{},freshLoginRequested:true,navigator:{onLine:true},requestAnimationFrame(){},innerWidth:1440,
 document:{readyState:'complete',documentElement:{dataset:{device132:'desktop'}},body:{classList:{toggle(){}}},querySelector:()=>panels[location.view],querySelectorAll:()=>[],getElementById:id=>id==='loginGate'?{classList:{contains:()=>true}}:box,createElement:element,addEventListener(){}},
 addEventListener(type,fn){if(!events.has(type))events.set(type,[]);events.get(type).push(fn)},dispatchEvent(e){for(const fn of events.get(e.type)||[])fn()},
 switchTab(view){location.view=view},scrollToAccountModule(view){location.view=view},access113:{can:()=>true},canAccessAppTarget:()=>true,
 localFirst14333:{initialize:async()=>{}},offline14239:{cachedReads:fn=>fn(),canRefresh:()=>false},idleSync14341:{preparation(){},request(){}},dashboardWarm112:{state:{tab:'Home'}},
 workspaceViews14364:{build:async()=>{builds.push(location.view)}},AccountGroups143180:{prepare:async()=>{}},TemplateCloud275:{sync:async()=>{}},
 workflow136:{reload:async()=>calls.push('workflow'),state:{}},loadSchedules91:async()=>calls.push('schedules'),UpcomingPlans280:{load:async()=>true},
 loadReferenceDataFromSupabase:async()=>calls.push('reference'),loadJournalFromSupabase:async()=>calls.push('journal'),loadBusinessSettingsFromSupabase:async()=>calls.push('business'),loadProfilesFromSupabase:async()=>calls.push('profiles'),
 Work82:{},payrollTaxSettings:{load:async()=>{}},loadWork82:async()=>calls.push('payroll'),loadLegalDocumentsFromSupabase:async()=>calls.push('legal'),loadTransactionAudit:async()=>calls.push('audit'),loadSubmissionsFromSupabase:async()=>calls.push('submissions'),loadStaffJournalsForReview:async()=>calls.push('review'),reportWindow143195:{preload:async()=>calls.push('reports')},openingBalances14234:{check:async()=>calls.push('opening')},reportNames79:{tb:'Trial Balance'}};
context.window=context;
vm.createContext(context);vm.runInContext(fs.readFileSync('src/core/startup/startup14257.js','utf8'),context);
(async()=>{
 await context.startupData1443(()=>{});
 assert.deepEqual([...calls].sort(),['business','journal','reference','schedules','workflow']);
 assert.equal(context.startup14257.interactive,true);
 assert.equal(context.startup14257.prepared,true);
 assert.deepEqual(builds,['dashboard']);
 location.view='hr-leave';await context.startup14257.activate();
 assert.equal(calls.filter(x=>x==='payroll').length,1);
 location.view='settings-legal';let release;context.loadLegalDocumentsFromSupabase=()=>new Promise(resolve=>{calls.push('legal');release=resolve});const slow=context.startup14257.activate();await new Promise(resolve=>setImmediate(resolve));
 location.view='transactions-voided';await context.startup14257.activate();assert.equal(context.startup14257.interactive,true);assert.equal(builds.at(-1),'transactions-voided');release();await slow;assert.equal(builds.at(-1),'transactions-voided');
 location.view='hr-leave';await context.startup14257.activate();assert.equal(calls.filter(x=>x==='payroll').length,1);
 const count=calls.length;await context.startup14257.revalidate(false);assert.equal(calls.length,count);
 location.view='settings-users';let fail=true;context.loadProfilesFromSupabase=async()=>{calls.push('profiles');if(fail)throw Error('Connection interrupted')};
 await context.startup14257.activate();assert.equal(context.startup14257.interactive,false);assert.equal(context.startup14257.isPrepared('profiles'),false);
 fail=false;await context.startup14257.activate();assert.equal(context.startup14257.interactive,true);assert.equal(context.startup14257.isPrepared('profiles'),true);
 assert.equal(calls.filter(x=>x==='profiles').length,2);
 // Refresh the current workspace, not every area, including its shared reference dependencies.
 context.idleSync14341.areaStatus=()=>{};context.idleSync14341.areaUpdated=()=>{};context.offline14239.canRefresh=()=>true;context.offline14239.offline=()=>false;context.offline14239.confirmConnection=async()=>{};
 location.view='hr-leave';const beforeRefresh=calls.length;await context.startup14257.refreshVisible();
 assert.deepEqual(calls.slice(beforeRefresh).sort(),['business','payroll','reference']);
 // A slow refresh must stop after navigation changes, rather than continue downloading the old area.
 location.view='settings-users';let finishReference;context.loadReferenceDataFromSupabase=()=>new Promise(resolve=>{calls.push('reference');finishReference=resolve});
 const refresh=context.startup14257.refreshVisible();await new Promise(resolve=>setImmediate(resolve));location.view='hr-leave';finishReference();await refresh;
 assert.equal(calls.filter(x=>x==='profiles').length,2,'refresh stops on navigation');
 console.log('PASS only selected dependencies load; visited areas reuse data; slow navigation does not block the next area; no automatic full refresh');
})().catch(e=>{console.error(e);process.exitCode=1});
