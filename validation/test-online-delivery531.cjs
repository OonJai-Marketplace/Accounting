const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const handlers={},timers=new Map(),storage=new Map();let next=0,requests=0,sends=0,pending=true,connected=false,workforce=false,workforceSends=0,stubborn=false,now=1700000000000;
const clock=class extends Date{static now(){return now}};
const c={console,Date:clock,Math,Map,Set,Promise,String,Number,location:{origin:'fixture'},navigator:{onLine:true},liveProfile:{id:'owner'},ojmDb:{},
 localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},
 setTimeout(fn,delay){const id=++next;timers.set(id,{fn,delay});return id},clearTimeout(id){timers.delete(id)},setInterval(){throw Error('No polling')},
 addEventListener(n,f){handlers[n]=f},document:{hidden:false,querySelector:()=>({id:'journal'}),addEventListener(n,f){handlers[n]=f}},
 offline14239:{onlineFirst:()=>true,canRefresh:()=>true,offline:()=>!connected,confirmConnection:async force=>{assert.equal(force,true);requests++;if(!connected)throw Object.assign(Error('Network failure'),{code:'NETWORK'});c.bookkeepingDelivery516?.confirmedConnection();},changed(){},queue:()=>[],resumeStaff:async()=>{}},
 journalDurable14385:{initialize:async()=>{},pending:()=>pending?[{status:'pending'}]:[],sync:async()=>{sends++;if(!stubborn)pending=false;}},offlineAudit143174:{initialize:async()=>{},pending:()=>[]},localFirst14333:{initialize:async()=>{},state:()=>({jobs:workforce?[{kind:'runs',status:'pending',row:{data:{}}}]:[]}),resumeDataGroup:async group=>{assert.equal(group,'workforce');workforceSends++;workforce=false}},
 UpcomingPlans280:{hasPending:async()=>false},vouchers14299:{hasPendingDelivery:async()=>false}};
c.window=c;vm.createContext(c);const source=fs.readFileSync('src/core/sync/bookkeeping-delivery516.js','utf8');vm.runInContext(source,c);
const tick=async()=>{const [id,t]=timers.entries().next().value;timers.delete(id);now+=t.delay;t.fn();await new Promise(r=>setImmediate(r));};
(async()=>{
 const api=c.bookkeepingDelivery516;
 assert.equal(timers.size,0);
 await api.resume('online');assert.equal(requests,1);assert.equal(timers.size,1);
 await api.resume('return');assert.equal(requests,1,'navigation cannot bypass scheduled backoff');
 for(let i=1;i<7;i++){assert.equal(timers.size,1);await tick();}
 assert.equal(requests,7);assert.equal(sends,0);assert.equal(timers.size,0);assert.equal(api.retryStatus().paused,true);
 connected=true;await api.resume('online');assert.equal(requests,7,'an online flag alone cannot reset exhausted retry budget');
 vm.runInContext(source,c);await c.bookkeepingDelivery516.resume('session');assert.equal(requests,7,'reload retains cap');
 const key=[...storage.keys()].find(k=>k.endsWith(':journal'));
 assert.equal(api.retryStatus().attempts,7);
 workforce=true;await c.bookkeepingDelivery516.resume('online');assert.equal(workforceSends,1,'exhausted journal cannot stop payroll');assert.equal(sends,0);assert.equal(c.bookkeepingDelivery516.retryStatus().groups.find(g=>g.id==='journal').attempts,7);
 assert.equal(c.bookkeepingDelivery516.retryStatus().groups.some(g=>g.id==='workforce'),false,'successful group resets only itself');
 // Manual send is permitted; completing a group resets that group only.
 await c.bookkeepingDelivery516.manualStart();await c.journalDurable14385.sync();c.bookkeepingDelivery516.manualFinished();await new Promise(r=>setImmediate(r));assert.equal(c.bookkeepingDelivery516.retryStatus().attempts,0);assert(!storage.has(key));
 pending=true;await c.bookkeepingDelivery516.resume('online');assert.equal(sends,2);assert.equal(timers.size,0);assert.equal(c.bookkeepingDelivery516.retryStatus().attempts,0);
 const before=requests;await c.bookkeepingDelivery516.resume('return');assert.equal(requests,before,'no pending work means no database probe');
 pending=true;c.bookkeepingDelivery516.setEnabled(false);await c.bookkeepingDelivery516.resume('online');assert.equal(requests,before,'manual mode does not upload automatically');assert.equal(c.bookkeepingDelivery516.retryStatus().enabled,false);c.bookkeepingDelivery516.setEnabled(true);await new Promise(r=>setImmediate(r));assert.equal(requests,before+1);pending=true;connected=false;c.bookkeepingDelivery516.retrySoon();assert.equal(timers.size,1);c.navigator.onLine=false;handlers.offline();assert.equal(timers.size,0);await c.bookkeepingDelivery516.resume('online');assert.equal(requests,before+1);
 // Real browser offline/online event alone sends nothing until the database
 // is actually proven reachable by the existing connection recovery check.
 c.navigator.onLine=true;handlers.online();await new Promise(r=>setImmediate(r));assert.equal(requests,before+1);assert.equal(timers.size,0);
 connected=true;c.bookkeepingDelivery516.confirmedConnection(true);await new Promise(r=>setImmediate(r));assert.equal(requests,before+1,'verified restoration reuses the successful database check');assert.equal(pending,false);
 const sentAfterRecovery=sends;c.bookkeepingDelivery516.confirmedConnection(true);await new Promise(r=>setImmediate(r));assert.equal(sends,sentAfterRecovery,'duplicate recovery confirmation does not start another episode');
 // Weak connection can recover without a browser online event. A real loss
 // followed by independent verified success renews exhausted pending groups.
 stubborn=true;pending=true;connected=false;await c.bookkeepingDelivery516.resume('return');
 for(let i=1;i<7;i++)await tick();
 assert.equal(c.bookkeepingDelivery516.retryStatus().attempts,7);assert.equal(timers.size,0);
 const exhaustedRequests=requests;await c.bookkeepingDelivery516.resume('foreground');assert.equal(requests,exhaustedRequests,'foreground alone does not check after exhaustion');
 connected=true;c.bookkeepingDelivery516.confirmedConnection();await new Promise(r=>setImmediate(r));
 assert.equal(c.bookkeepingDelivery516.retryStatus().attempts,1,'independent successful database operation renews allowance once');
 // Even successful automatic connection probes cannot repeatedly renew the allowance.
 for(let i=1;i<7;i++)await tick();
 assert.equal(c.bookkeepingDelivery516.retryStatus().attempts,7);assert.equal(timers.size,0);
 const capped=requests;c.bookkeepingDelivery516.confirmedConnection();await new Promise(r=>setImmediate(r));assert.equal(requests,capped);
 console.log('PASS independent seven-attempt cap, no polling, verified offline/weak recovery, duplicate-event and self-probe guards, manual and cross-area recovery');
})().catch(e=>{console.error(e);process.exitCode=1});
