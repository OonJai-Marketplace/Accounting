const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync('src/accounts/chart/ledger-rail379.js','utf8');
const css=fs.readFileSync('src/core/navigation/desktop-status-dock.js','utf8');
function node(){return {children:[],hidden:false,textContent:'',append(...items){this.children.push(...items)},replaceChildren(){this.children=[];this.textContent=''},querySelector(){return this.children[0]},setAttribute(){},insertAdjacentHTML(){},contains(){return false}}}
const input=node(),placeholder=node(),matches=node(),picker=node(),refresh=node(),editor=node(),tabs=node(),detail=node(),searchHost=node(),close=node();
const header={querySelector(s){return ({'.close':close,'[role=searchbox]':input,'.ledger-placeholder379':placeholder,'.ledger-matches379':matches,select:picker,'[data-refresh]':refresh,'[data-editor]':editor,'.ledger-search379':searchHost})[s]}};
const panel={previousElementSibling:header,querySelector(s){return s==='section'?detail:tabs}};
const data=new Map(),accounts=Array.from({length:12},(_,i)=>({id:'a'+i,code:String(i),name:'Account '+i,currency:'LAK'}));
const context={window:{OJM_SUPABASE_URL:'fixture'},location:{origin:'fixture'},liveProfile:{id:'owner'},AccountingStore:{accounts},appLocalDate:()=> '2026-12-23',localStorage:{getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)},document:{createElement:node},panel,scope:{begin:()=>({})}};
vm.createContext(context);
// Execute the actual element setup, search, activation, persistence, and tab handlers;
// only the unrelated remote ledger reader and table renderer are replaced with stubs.
const start=source.indexOf(' function ledger(panel,scope){'),end=source.indexOf('  async function read(view){',start);
vm.runInContext(source.slice(start,end)+'function draw(){} function read(view){view.lines=[];} activate(active); } ledger(panel,scope);',context);
const saved=()=>JSON.parse([...data.values()][0]),search=term=>{input.textContent=term;input.oninput();};
assert.equal(placeholder.hidden,false);
function open(id){search('Account '+id);assert.equal(placeholder.hidden,true);const match=matches.children.find(b=>b.textContent===id+' · Account '+id+' (LAK)');assert(match);match.onclick();assert.equal(input.textContent,'');assert.equal(placeholder.hidden,false);assert.equal(matches.hidden,true);}
for(let n=0;n<10;n++)open(n);
assert.deepEqual(saved().tabs.map(t=>t.id),Array.from({length:10},(_,i)=>'a'+i));
open(5);assert.equal(saved().active,'a5');assert.equal(saved().tabs[0].id,'a0');
open(10);assert.equal(saved().active,'a10');assert.deepEqual(saved().tabs.map(t=>t.id),Array.from({length:10},(_,i)=>'a'+(i+1)));
open(11);assert.equal(saved().active,'a11');assert.deepEqual(saved().tabs.map(t=>t.id),Array.from({length:10},(_,i)=>'a'+(i+2)));
search('does not exist');assert.equal(matches.textContent,'No matching accounts.');search('');assert.equal(placeholder.hidden,false);
assert(css.includes('>header{position:relative;z-index:4}'));
assert(css.includes('>.watch-body{position:relative;z-index:0}'));
assert(css.includes('.ledger-matches379{position:absolute;z-index:5'));
assert(css.includes('pointer-events:none}')&&source.includes('Search accounts…'));
assert(source.includes('views.includes(view)&&revision===view.revision'));
console.log('PASS ledger search hint, FIFO eviction, duplicate selection, ten-tab persistence, and layering rules');
