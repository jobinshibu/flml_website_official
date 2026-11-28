import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const source=readFileSync(new URL('../public/assets/js/studio.js',import.meta.url),'utf8');
// Exercise the actual legacy controller with a lightweight demo surface.
const controller=source.slice(source.indexOf('function isNegatedStudioCommand'),source.indexOf("form.addEventListener('submit'"));
const tap=source.slice(source.indexOf('async function tap('),source.indexOf('const STOP='));
function fixture(delayed=false){
  const calls=[], waits=[];
  const target={closest:()=>null,getBoundingClientRect:()=>({left:100,top:100,width:100,height:40}),appendChild:()=>{},click:()=>calls.push('click')};
  const c=vm.createContext({busy:false,commandEpoch:0,queue:[],hasUserCommand:false,speakOn:false,session:false,RM:false,
    ST:{getBoundingClientRect:()=>({left:0,top:0})},bot:{offsetWidth:120,offsetHeight:130},
    sleep:()=>delayed?new Promise(resolve=>waits.push(resolve)):Promise.resolve(),
    setBot:()=>{},dock:()=>{},bubble:()=>{},talk:()=>{},place:()=>{},
    setTimeout:()=>0,document:{createElement:()=>({remove:()=>{}})},
    splitCmds:raw=>{calls.push('split');return [raw]},plan:()=>({el:target,label:'Book now'}),
  });vm.runInContext(tap+'\n'+controller,c);return {c,calls,waits};
}
test('negated, contracted and mixed requests are blocked before splitting or clicking',async()=>{
 for(const q of ['do not book now',"don’t book now","don't book now",'never confirm appointment','show healthcare then do not book now','book now but do not confirm','stop','cancel']){
   const {c,calls}=fixture();await c.run(q);assert.deepEqual(calls,[],q);assert.equal(c.hasUserCommand,true);
 }
});
test('ordinary affirmative commands still tap the demo control',async()=>{
 const {c,calls}=fixture();await c.run('book now');assert.deepEqual(calls,['split','click']);
});
test('stop cancels a pending tap and clears queued commands before click',async()=>{
 const {c,calls,waits}=fixture(true);
 const pending=c.run('book now');await c.run('confirm appointment');
 assert.equal(c.queue.length,1);await c.run('stop');assert.equal(c.queue.length,0);
 waits.shift()();await pending;assert.equal(calls.includes('click'),false);
});
