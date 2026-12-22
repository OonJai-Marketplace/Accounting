const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const classes=new Map(),updates=[];
const parts={p:{},'.loading-orbit1444':{},button:{}};
const box={hidden:false,querySelector:key=>parts[key],setAttribute(){}};
let authenticated=true;
const document={
 readyState:'loading',addEventListener(){},documentElement:{dataset:{device132:'desktop'}},
 body:{classList:{toggle:(key,value)=>classes.set(key,value)}},
 getElementById:key=>key==='loginGate'?{classList:{contains:()=>authenticated}}:key==='startup1443'?box:null,
};
const context={document,window:{idleSync14341:{preparation(){}},startup14257:{}},globalThis:null};
context.globalThis=context;
vm.createContext(context);
const source=fs.readFileSync('src/core/startup/startup14257.js','utf8');
vm.runInContext(source.replace(/\}\)\(\);\s*$/, 'globalThis.testPending=pending;globalThis.setShellStatus=fn=>shellStatus=fn;})();'),context);
context.setShellStatus((...args)=>updates.push(args));
context.testPending(true,'Preparing Home');
assert.equal(classes.get('startup-pending1443'),false,'Authenticated desktop navigation remains visible');
assert.equal(box.hidden,true,'The page-wide loader does not cover navigation');
assert.deepEqual(updates[0],[true,'Preparing Home',undefined]);
context.testPending(false);
assert.deepEqual(updates[1],[false,'Loading this area…',undefined]);
authenticated=false;
context.testPending(true,'Verifying sign-in');
assert.equal(classes.get('startup-pending1443'),true,'The workspace remains protected before authentication');
assert.equal(box.hidden,false);
console.log('PASS authenticated shell opens before area data while unauthenticated workspace stays covered');
