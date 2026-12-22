const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const handlers={},timers=new Map(),storage=new Map();let next=0,requests=0,sends=0,pending=true,connected=false;
const c={console,Date,Math,Map,Set,Promise,String,Number,location:{origin:'fixture'},navigator:{onLine:true},liveProfile:{id:'owner'},ojmDb:{},
 localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},
 setTimeout(fn,delay){const id=++next;timers.set(id,{fn,delay});return id},clearTimeout(id){timers.delete(id)},setInterval(){throw Error('No polling')},
 addEventListener(n,f){handlers[n]=f},document:{hidden:false,querySelector:()=>({id:'journal'}),addEventListener(n,f){handlers[n]=f}},
 offline14239:{onlineFirst:()=>true,canRefresh:()=>true,offline:()=>!connected,confirmConnection:async force=>{assert.equal(force,true);requests++;if(!connected)throw Object.assign(Error('Network failure'),{code:'NETWORK'});},changed(){},queue:()=>[],resumeStaff:async()=>{}},
 journalDurable14385:{initialize:async()=>{},pending:()=>pending?[{status:'pending'}]:[],sync:async()=>{sends++;pending=false}},offlineAudit143174:{initialize:async()=>{},pending:()=>[]},localFirst14333:{initialize:async()=>{},state:()=>({jobs:[]}),resumeBookkeeping:async()=>{},resumeApproved:async()=>{}},
 UpcomingPlans280:{hasPending:async()=>false},vouchers14299:{hasPendingDelivery:async()=>false}};
c.window=c;vm.createContext(c);const source=fs.readFileSync('src/core/sync/bookkeeping-delivery516.js','utf8');vm.runInContext(source,c);
const tick=async()=>{const [id,t]=timers.entries().next().value;timers.delete(id);t.fn();await new Promise(r=>setImmediate(r));};
(async()=>{
 const api=c.bookkeepingDelivery516;
 assert.equal(timers.size,0);
 await api.resume('online');assert.equal(requests,1);assert.equal(timers.size,1);
 await api.resume('return');assert.equal(requests,1,'navigation cannot bypass scheduled backoff');
 for(let i=1;i<7;i++){assert.equal(timers.size,1);await tick();}
 assert.equal(requests,7);assert.equal(sends,0);assert.equal(timers.size,0);assert.equal(api.retryStatus().paused,true);
 connected=true;await api.resume('online');assert.equal(requests,7,'reconnect cannot reset exhausted retry budget');
 vm.runInContext(source,c);await c.bookkeepingDelivery516.resume('session');assert.equal(requests,7,'reload retains cap');
 const key=[...storage.keys()].find(k=>k.startsWith('ojm-auto-delivery530:')&&!k.endsWith(':enabled'));
 assert.equal(api.retryStatus().attempts,7);storage.delete(key);assert.equal(api.retryStatus().attempts,0,'completion on another tab clears the old in-memory budget');storage.set(key,'7');
 // A manual send is still permitted and resets the budget only after pending work clears.
 await c.bookkeepingDelivery516.manualStart();await c.journalDurable14385.sync();c.bookkeepingDelivery516.manualFinished();await new Promise(r=>setImmediate(r));assert.equal(c.bookkeepingDelivery516.retryStatus().attempts,0);
 pending=true;await c.bookkeepingDelivery516.resume('online');assert.equal(sends,2);assert.equal(timers.size,0);assert.equal(c.bookkeepingDelivery516.retryStatus().attempts,0);
 await c.bookkeepingDelivery516.resume('return');assert.equal(requests,8,'no pending work means no database probe');
 pending=true;c.bookkeepingDelivery516.setEnabled(false);await c.bookkeepingDelivery516.resume('online');assert.equal(requests,8,'manual mode does not upload automatically');assert.equal(c.bookkeepingDelivery516.retryStatus().enabled,false);c.bookkeepingDelivery516.setEnabled(true);await new Promise(r=>setImmediate(r));assert.equal(requests,9);pending=true;connected=false;c.bookkeepingDelivery516.retrySoon();assert.equal(timers.size,1);c.navigator.onLine=false;handlers.offline();assert.equal(timers.size,0);await c.bookkeepingDelivery516.resume('online');assert.equal(requests,9);
 console.log('PASS seven-attempt persistent retry cap, backoff, reconnect and tab deduplication, manual recovery, no polling and no empty-queue database reads');
})().catch(e=>{console.error(e);process.exitCode=1});
