import test from 'node:test';
import assert from 'node:assert/strict';
import {createStudioDemos} from '../public/assets/js/studio-demos.js';
const make=()=>createStudioDemos({esc:value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')});
test('taxi demo carries selected destination and fare through a complete ride',()=>{
 const demo=make();demo.act('taxi','destination',1);demo.act('taxi','vehicle',2);
 demo.act('taxi','request-ride');assert.match(demo.render('taxi'),/Arjun is on his way/);
 demo.act('taxi','start-trip');assert.match(demo.render('taxi'),/Trip in progress/);
 demo.act('taxi','complete-trip');const html=demo.render('taxi');
 assert.match(html,/Trip completed/);assert.match(html,/Central Station/);assert.match(html,/₹460/);
 demo.act('taxi','new-ride');assert.match(demo.render('taxi'),/Request ride/);
});
test('school demo saves attendance and updates a simulated fee record',()=>{
 const demo=make();demo.act('school','attendance',0);demo.act('school','save-attendance');
 assert.match(demo.render('school'),/3 present, 1 absent/);
 demo.act('school','fees-tab');assert.match(demo.render('school'),/Pending/);
 demo.act('school','pay-fees');assert.match(demo.render('school'),/Paid in demo/);
 demo.act('school','timetable-tab');demo.act('school','next-day');assert.match(demo.render('school'),/Tuesday/);
 demo.act('school','attendance-tab');assert.match(demo.render('school'),/3 present, 1 absent/);
});
test('calling demo supports both modes and reversible mute/camera controls',()=>{
 const demo=make();demo.act('calling','contact',2);demo.act('calling','voice-call');
 assert.match(demo.render('calling'),/Maya Thomas/);assert.match(demo.render('calling'),/Voice preview/);
 demo.act('calling','mute');assert.match(demo.render('calling'),/Microphone muted/);
 demo.act('calling','speaker');assert.match(demo.render('calling'),/Speaker on \(simulated\)/);
 demo.act('calling','end-call');assert.match(demo.render('calling'),/Call ended/);
 demo.act('calling','contacts');demo.act('calling','video-call');demo.act('calling','camera');
 assert.match(demo.render('calling'),/Camera off in demo/);
 demo.reset('calling');assert.match(demo.render('calling'),/Start a conversation/);
});
