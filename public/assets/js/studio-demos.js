/* Local interactive product demos. No bookings, payments, microphone or camera access. */
export function createStudioDemos({esc, onChange=()=>{}}) {
 const font="system-ui,-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif";
 const theme=(name,ind,url,pri,tabs)=>({name,ind,url,fd:font,fb:font,r:18,mode:'light',tabs,
  L:{bg:'#F4F7FB',sf:'#FFFFFF',ink:'#17253D',mut:'#68788E',pri,on:'#FFFFFF',line:'#E1E8F1'},
  D:{bg:'#101827',sf:'#192438',ink:'#F1F5FC',mut:'#A0AEC2',pri,on:'#FFFFFF',line:'#30405A'}});
 const themes={
  taxi:theme('Metro Ride','Taxi booking','metroride.demo','#087F70',['Ride','Trips']),
  school:theme('Campus One','School ERP','campusone.demo','#5B50C7',['Attendance','Fees','Timetable']),
  calling:theme('Hello Circle','Voice & video calling','hellocircle.demo','#7160DC',['Contacts','Calls']),
 };
 const fresh={
  taxi:()=>({stage:'choose',destination:0,vehicle:0}),
  school:()=>({tab:'attendance',absent:[],saved:false,paid:false,day:0}),
  calling:()=>({stage:'contacts',contact:0,video:false,muted:false,speaker:false,camera:true}),
 };
 const state={taxi:fresh.taxi(),school:fresh.school(),calling:fresh.calling()};
 const destinations=['City Airport','Central Station','Lakeside Mall'];
 const rides=[['Mini','Everyday rides','₹240','4 min'],['Sedan','A little more comfort','₹320','3 min'],['SUV','Room for everyone','₹460','6 min']];
 const pupils=['Aarav','Diya','Ishan','Meera'];
 const contacts=['Ria Menon','Arjun Nair','Maya Thomas'];
 const button=(action,label,extra='',cls='')=>`<button type="button" class="x-button ${cls}" data-demo-action="${action}" data-say="${esc(label)}" ${extra}>${esc(label)}</button>`;
 const head=(theme,sub)=>`<header class="x-header"><div><span class="x-eyebrow">${esc(sub)}</span><h2>${esc(themes[theme].name)}</h2></div><span class="x-demo">DEMO</span></header>`;
 const note=text=>`<p class="x-note">${text}</p>`;
 const nav=(items,current)=>`<nav class="x-nav" aria-label="Demo navigation">${items.map(([id,label])=>button(id,label,`aria-current="${current===id?'page':'false'}"`)).join('')}</nav>`;
 const map=()=>`<div class="x-map" aria-label="Sample route from MG Road to ${destinations[state.taxi.destination]}"><svg viewBox="0 0 420 240" role="img" aria-label="Sample city route"><rect width="420" height="240" fill="#E5EFEB"/><g fill="#C8DCD1"><rect x="18" y="18" width="92" height="54" rx="12"/><rect x="136" y="18" width="100" height="54" rx="12"/><rect x="264" y="18" width="134" height="54" rx="12"/><rect x="18" y="101" width="92" height="65" rx="12"/><rect x="144" y="106" width="80" height="62" rx="12"/><rect x="264" y="103" width="130" height="60" rx="12"/><rect x="28" y="195" width="100" height="35" rx="10"/><rect x="162" y="195" width="100" height="35" rx="10"/></g><path d="M0 88H420M124 0V240M250 0V240M0 181H420" stroke="white" stroke-width="15"/><path d="M65 181H250V88H350" fill="none" stroke="#087F70" stroke-width="7" stroke-linejoin="round"/><path class="x-route" d="M65 181H250V88H350" fill="none" stroke="#B7FFE3" stroke-width="2" stroke-dasharray="5 8"/><circle cx="65" cy="181" r="10" fill="#087F70" stroke="white" stroke-width="4"/><circle cx="350" cy="88" r="11" fill="#17253D" stroke="white" stroke-width="4"/><text x="42" y="211" font-size="12" fill="#17253D">MG Road</text><text x="287" y="63" font-size="12" fill="#17253D">Destination</text></svg><span class="x-map-chip">Sample route · ${[12,8,6][state.taxi.destination]} km</span></div>`;
 function taxi(){const t=state.taxi;const ride=rides[t.vehicle];
  if(t.stage==='receipt')return head('taxi','Your trip')+`<div class="x-content"><div class="x-success">✓</div><h3>Trip completed</h3><p>MG Road → ${destinations[t.destination]}</p><div class="x-stat-grid"><div><strong>${ride[2]}</strong><span>Demo fare</span></div><div><strong>${ride[0]}</strong><span>Vehicle</span></div></div>${button('new-ride','New ride','','x-primary')}${note('Simulation complete. No driver was booked or payment collected.')}</div>`;
  if(t.stage!=='choose')return head('taxi',t.stage==='arriving'?'Driver assigned':'On your way')+`<div class="x-content x-layout">${map()}<section class="x-panel"><span class="x-eyebrow">${t.stage==='arriving'?'Arriving in '+ride[3]:'Trip in progress'}</span><h3>${t.stage==='arriving'?'Arjun is on his way':'Enjoy your ride'}</h3><div class="x-person"><span class="x-avatar">AN</span><div><strong>Arjun Nair · 4.9 ★</strong><small>${ride[0]} · DEMO 2048</small></div></div><p>MG Road → ${destinations[t.destination]}</p>${button(t.stage==='arriving'?'start-trip':'complete-trip',t.stage==='arriving'?'Start trip':'Complete trip','','x-primary')}${button('new-ride','Back to ride options','data-act="back"')}${note('Local preview. Driver and location are sample data.')}</section></div>`;
  return head('taxi','Let’s get you there')+`<div class="x-content x-layout">${map()}<section class="x-panel"><span class="x-eyebrow">Pickup · MG Road</span><h3>Where to?</h3><div class="x-choices">${destinations.map((d,i)=>button('destination',d,`data-index="${i}" aria-pressed="${t.destination===i}"`)).join('')}</div><h4>Choose your ride</h4><div class="x-rides">${rides.map((v,i)=>`<button class="x-ride" data-demo-action="vehicle" data-index="${i}" data-say="${v[0]}" aria-pressed="${t.vehicle===i}"><span class="x-car">▰</span><span><b>${v[0]}</b><small>${v[1]}</small></span><span><b>${v[2]}</b><small>${v[3]} away</small></span></button>`).join('')}</div>${button('request-ride','Request ride','','x-primary')}${note('Interactive preview · no real booking or location tracking.')}</section></div>`;
 }
 function school(){const t=state.school;const present=pupils.length-t.absent.length;let body='';
  if(t.tab==='attendance')body=`<section class="x-panel"><span class="x-eyebrow">Class 8 A · Morning session</span><h3>Attendance register</h3><div class="x-stat-grid"><div><strong>${present}</strong><span>Present</span></div><div><strong>${t.absent.length}</strong><span>Absent</span></div></div><div class="x-students">${pupils.map((name,i)=>`<div class="x-student"><span class="x-avatar">${name[0]}</span><span><strong>${name}</strong><small>Roll no. 0${i+1}</small></span>${button('attendance',t.absent.includes(i)?'Absent':'Present',`data-index="${i}" aria-label="Mark ${name} ${t.absent.includes(i)?'present':'absent'}" data-student="${name}" aria-pressed="${!t.absent.includes(i)}"`)}</div>`).join('')}</div>${button('save-attendance','Save attendance','','x-primary')}${t.saved?`<p class="x-feedback" role="status">Attendance saved in this demo: ${present} present, ${t.absent.length} absent.</p>`:''}</section>`;
  else if(t.tab==='fees')body=`<section class="x-panel"><span class="x-eyebrow">Ria Menon · Class 8 A</span><h3>Fees overview</h3><div class="x-invoice"><span>Term 2 tuition</span><strong>₹12,000</strong><span class="x-badge">${t.paid?'Paid in demo':'Pending'}</span></div><p>Tuition ₹10,000 · Activities ₹2,000</p>${t.paid?'<p class="x-feedback" role="status">Demo receipt SCH-2048 recorded.</p>':button('pay-fees','Record demo payment','','x-primary')}${note('No money is collected. This only changes the sample fee record.')}</section>`;
  else body=`<section class="x-panel"><span class="x-eyebrow">Class 8 A</span><h3>${t.day?'Tuesday':'Monday'} timetable</h3>${[['09:00','Mathematics','Room 204'],['10:00',t.day?'Science':'English','Room 204'],['11:15','Computer lab','Lab 2'],['13:00','Sports','Playground']].map(row=>`<div class="x-schedule"><b>${row[0]}</b><span><strong>${row[1]}</strong><small>${row[2]}</small></span></div>`).join('')}${button('next-day','Next day')}</section>`;
  return head('school','Teacher workspace')+nav([['attendance-tab','Attendance'],['fees-tab','Fees'],['timetable-tab','Timetable']],t.tab+'-tab')+`<div class="x-content">${body}${note('Sample students only · changes stay in this browser session.')}</div>`;
 }
 function calling(){const t=state.calling;const name=contacts[t.contact];
  if(t.stage==='ended')return head('calling','Session summary')+`<div class="x-content"><div class="x-success">✓</div><h3>Call ended</h3><p>${t.video?'Video':'Voice'} demo with ${name}</p>${button('call-again','Call again','','x-primary')}${button('contacts','Back to contacts','data-act="back"')}${note('Simulated call. No microphone, camera or network call was used.')}</div>`;
  if(t.stage==='connected')return head('calling',t.video?'Video preview':'Voice preview')+`<div class="x-content"><div class="x-call ${t.video?'x-video':''}"><span class="x-connected">● Connected · simulated session</span><span class="x-call-avatar">${name.split(' ').map(n=>n[0]).join('')}</span><h3>${name}</h3><p>${t.video?(t.camera?'Simulated video preview':'Camera off in demo'):'Voice-call interface preview'}</p>${!t.video?'<div class="x-wave" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>':''}${t.video?`<span class="x-self">${t.camera?'You · preview':'Camera off'}</span>`:''}</div><div class="x-call-controls">${button('mute',t.muted?'Unmute':'Mute',`aria-pressed="${t.muted}"`)}${button('speaker',t.speaker?'Speaker off':'Speaker on',`aria-pressed="${t.speaker}"`)}${t.video?button('camera',t.camera?'Camera off':'Camera on',`aria-pressed="${t.camera}"`):''}</div><p class="x-note" role="status">${t.muted?'Microphone muted':'Microphone unmuted'} · ${t.speaker?'Speaker on':'Speaker off'} (simulated)</p>${button('end-call','End call','','x-danger')}${note('No real audio or video is transmitted.')}</div>`;
  return head('calling','A little closer, wherever you are')+`<div class="x-content"><div class="x-call-intro"><span class="x-eyebrow">Your people</span><h3>Start a conversation</h3><p>Try voice and video calling in a safe local preview.</p></div><div class="x-contacts">${contacts.map((n,i)=>`<button class="x-contact" data-demo-action="contact" data-index="${i}" data-say="${n}" aria-pressed="${t.contact===i}"><span class="x-avatar">${n.split(' ').map(w=>w[0]).join('')}</span><span><b>${n}</b><small>Available · demo contact</small></span><i>●</i></button>`).join('')}</div><div class="x-action-pair">${button('voice-call','Start voice call','','x-primary')}${button('video-call','Start video call')}</div>${note('Simulated contacts · no microphone or camera permission needed.')}</div>`;
 }
 function act(kind,action,index){
  if(!themes[kind])return false;const t=state[kind];let handled=true;
  if(kind==='taxi'){
   if(action==='destination'&&index>=0&&index<destinations.length)t.destination=index;
   else if(action==='vehicle'&&index>=0&&index<rides.length)t.vehicle=index;
   else if(action==='request-ride'&&t.stage==='choose')t.stage='arriving';
   else if(action==='start-trip'&&t.stage==='arriving')t.stage='trip';
   else if(action==='complete-trip'&&t.stage==='trip')t.stage='receipt';
   else if(action==='new-ride')state.taxi=fresh.taxi();else handled=false;
  }else if(kind==='school'){
   if(['attendance-tab','fees-tab','timetable-tab'].includes(action))t.tab=action.replace('-tab','');
   else if(action==='attendance'&&index>=0&&index<pupils.length){t.absent=t.absent.includes(index)?t.absent.filter(n=>n!==index):[...t.absent,index];t.saved=false;}
   else if(action==='save-attendance')t.saved=true;
   else if(action==='pay-fees')t.paid=true;
   else if(action==='next-day')t.day=1-t.day;else handled=false;
  }else{
   if(action==='contact'&&index>=0&&index<contacts.length)t.contact=index;
   else if(action==='voice-call'||action==='video-call'){t.video=action==='video-call';t.stage='connected';t.muted=false;t.speaker=false;t.camera=true;}
   else if(action==='mute'&&t.stage==='connected')t.muted=!t.muted;
   else if(action==='speaker'&&t.stage==='connected')t.speaker=!t.speaker;
   else if(action==='camera'&&t.stage==='connected'&&t.video)t.camera=!t.camera;
   else if(action==='end-call'&&t.stage==='connected')t.stage='ended';
   else if(action==='call-again'&&t.stage==='ended')t.stage='connected';
   else if(action==='contacts')t.stage='contacts';else handled=false;
  }
  if(handled)onChange();return handled;
 }
 return {themes,has:kind=>!!themes[kind],render:kind=>`<div class="x-demo-app x-${kind}">${({taxi,school,calling})[kind]()}</div>`,act,
  handle:(kind,button)=>act(kind,button.dataset.demoAction,Number(button.dataset.index)),
  reset:kind=>{if(fresh[kind])state[kind]=fresh[kind]()}};
}
