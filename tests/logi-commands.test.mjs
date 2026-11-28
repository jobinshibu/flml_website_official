import test from 'node:test';
import assert from 'node:assert/strict';
import { parsePageCommand, matchControlNames, requestsTradingBotBuild, getCallingAppEnquiry, getRelatedProjectEnquiry, getStudioDemoCommand, getStudioBuildRequest } from '../src/lib/logi-commands.ts';

test('navigation works without an AI response, including spoken variants and typo', () => {
  for (const text of ['open life page', 'Logi please open the Life tab', 'can you touch Life', 'tach on life']) {
    assert.deepEqual(parsePageCommand(text), {kind:'navigate', target:'life', label:'Life'});
  }
  assert.equal(parsePageCommand('open architucture page').target, 'architecture');
  assert.equal(parsePageCommand('go to home').target, 'flml');
});
test('ordinary questions and negated requests are not commands', () => {
  for (const text of ['What is Life?', 'Do not click Payments', "don't open life", 'How do I open architecture?', 'tell me about clicking buttons']) {
    assert.equal(parsePageCommand(text), null);
  }
});
test('click requests preserve the requested control label', () => {
  assert.deepEqual(parsePageCommand('please click on the Pause button'), {kind:'click',target:'pause'});
  assert.deepEqual(parsePageCommand('touch the Blockchain link'), {kind:'navigate',target:'architecture',section:'chain-demo',label:'Blockchain'});
});
test('exact label wins, icons are ignored, and ambiguous or missing targets stay unresolved', () => {
  assert.deepEqual(matchControlNames('Payments', [['Payments'], ['Payments Charge']]), [0]);
  assert.deepEqual(matchControlNames('Tamper Block 1', [['⚠ Tamper Block #1']]), [0]);
  assert.deepEqual(matchControlNames('Reset', [['Reset'], ['Reset']]), [0,1]);
  assert.deepEqual(matchControlNames('pay', [['Payments'], ['Repay']]), []);
  assert.deepEqual(matchControlNames('missing', [['Architecture']]), []);
});

test('trading-bot build intent opens the demo, while questions and negations do not', () => {
  for (const text of ['i need build a trading bot', 'I want to build a trading bot', 'Build a trading bot', 'Can you help me build a trading bot?']) {
    assert.equal(requestsTradingBotBuild(text), true, text);
  }
  for (const text of ['What is a trading bot?', 'I do not want a trading bot', 'How do I build a trading bot?', 'I need a mobile app']) {
    assert.equal(requestsTradingBotBuild(text), false, text);
  }
});


test('section destinations do not depend on the current page or visible buttons', () => {
  for (const query of ['open trading bot', 'open the trading bot page', 'open trading bot in architecture page', 'go to trading', 'open bot-demo']) {
    assert.deepEqual(parsePageCommand(query), {kind:'navigate',target:'architecture',section:'bot-demo',label:'Trading Bot'}, query);
  }
  for (const [name, section] of [['App Studio','app-studio'], ['Design System','design-system'], ['Planner','planner'], ['AI Blueprint','blueprint'], ['Platforms','platform-demo'], ['Blockchain','chain-demo'], ['Realtime Scale','scale-demo'], ['Payments','pay-demo']]) {
    assert.equal(parsePageCommand(`open ${name}`).section, section);
  }
});

test('existing project routes work anywhere, unknown pages stay unresolved', () => {
  assert.deepEqual(parsePageCommand('open cabco page'), {kind:'route',href:'/cabco',label:'Cabco'});
  assert.deepEqual(parsePageCommand('open careers'), {kind:'route',href:'/careers',label:'Careers'});
  assert.deepEqual(parsePageCommand('open imaginary page'), {kind:'click',target:'imaginary'});
  assert.equal(parsePageCommand('do not open trading bot'), null);
});


test('e-commerce build requests select the store demo and web platform, including misspellings', () => {
  for (const text of ['i need to build a e-comers website', 'I want to create an e-commerce website', 'Can you help me build an online store website?', 'Build an ecommerce web app']) {
    const result = getStudioBuildRequest(text);
    assert.equal(result?.theme, 'maison', text);
    assert.equal(result?.platform, 'web', text);
    assert.equal(result?.command, 'show maison, then switch to web');
  }
  assert.equal(getStudioBuildRequest('build a food delivery android app')?.theme, 'bloom');
  assert.equal(getStudioBuildRequest('build a food delivery android app')?.platform, 'android');
  assert.equal(getStudioBuildRequest('I need to build a clinic website')?.theme, 'vita');
});

test('questions, negations, unsupported builds and trading bots do not select a store demo', () => {
  for (const text of ['What is e-commerce?', 'How do I build an e-commerce website?', 'I do not want to build an online store', 'I need to build a trading bot', 'Build a weather app']) {
    assert.equal(getStudioBuildRequest(text), null, text);
  }
});


test('calling-app enquiries open the simulated calling demo', () => {
  for (const text of ['I need a calling app', 'i need to build a calling app', 'I want a voice calling application', 'Can you build a video calling app?', 'I need an audio call app', 'Build a VoIP platform']) {
    const result = getCallingAppEnquiry(text);
    assert.match(result?.command || '', /show calling/, text);
    assert.match(result.reply, /calling demo in App Studio/);
    assert.match(result.reply, /Calls are simulated/);
    assert.equal(getStudioBuildRequest(text)?.theme, 'calling');
  }
  assert.match(getCallingAppEnquiry('I want an app like Relax Call')?.command || '', /show calling/);
});
test('calling enquiries respect negations and do not hijack unrelated questions', () => {
  for (const text of ['What is a calling app?', 'I do not want a calling app', 'I need a calling app but do not open anything', 'I need you to call me', 'I need a trading bot', 'Build a hotel website']) {
    assert.equal(getCallingAppEnquiry(text), null, text);
  }
});
test('calling project names accept spacing and page descriptions', () => {
  for (const text of ['open Cool Talk', 'open cooltalk', 'open Cool Talk app', 'open Cool Talk case study']) {
    assert.equal(parsePageCommand(text)?.href, '/cool-talk', text);
  }
  for (const text of ['open Relax Call', 'open relaxcall app', 'open Relax Call project']) {
    assert.equal(parsePageCommand(text)?.href, '/relax-call', text);
  }
});


test('food delivery enquiries work without build wording and tolerate common misspellings', () => {
  for (const text of ['I need a food delivary app', 'food delivery app', 'I want a food delivery application', 'open food delivry app', 'Do you have a food delivery app?', 'I am looking for a restaurant website']) {
    assert.match(getRelatedProjectEnquiry(text)?.action || '', /STUDIO:cmd:show bloom/, text);
  }
  assert.match(getRelatedProjectEnquiry('I need a food delivary website').action, /switch to web/);
  assert.match(getRelatedProjectEnquiry('I want an android food delivery app').action, /switch to android/);
  assert.match(getRelatedProjectEnquiry('Build an ecommerce website for food delivery').action, /show bloom/);
});
test('related projects cover industries that do not have a dedicated Studio demo', () => {
  const cases = [['taxi booking app','cabco'], ['school ERP','schosys'], ['restaurant POS','clubq'], ['garage software','myvaahan'], ['chatbot platform','ebotto'], ['NFC business card app','first-tap'], ['grocery delivery app','karikku'], ['education platform','american-board'], ['interior design app','flexifold'], ['debt management app','vivlino']];
  for (const [need] of cases) {const action=getRelatedProjectEnquiry(`I need a ${need}`)?.action; assert.ok(action && !action.includes('clients:'), need); assert.match(action,/STUDIO:|architecture:app-studio/,need);}
  assert.match(getRelatedProjectEnquiry('I want an app like Foodzer').action,/show bloom/);
  assert.match(getRelatedProjectEnquiry('I need an ecommerce website').action,/show maison/);
  assert.match(getRelatedProjectEnquiry('I want a hotel app').action,/show aurum/);
  assert.match(getRelatedProjectEnquiry('I need a calling app').action,/show calling/);
});
test('unknown project enquiries stay in App Studio, while questions and negations stay in chat', () => {
  assert.equal(getRelatedProjectEnquiry('I need a weather app').action,'[[NAVIGATE:architecture:app-studio]]');
  for (const text of ['hello','thanks','What is a food delivery app?', 'How do I build a taxi app?', 'I do not want a food delivery app', 'I need an app but do not navigate', 'open Life', 'click Reset', 'click the app button', 'can you tap the website link']) {
    assert.equal(getRelatedProjectEnquiry(text),null,text);
  }
});


test('new demos are selected through Logi instead of opening project routes',()=>{
 for(const [query,theme] of [['I need a taxi app','taxi'],['open Cabco','taxi'],['school ERP app','school'],['open Schosys','school'],['open Cool Talk','calling'],['I want a calling app','calling']]){
  assert.match(getRelatedProjectEnquiry(query)?.action || '',new RegExp('show '+theme),query);
 }
 assert.equal(getStudioDemoCommand('mark Aarav absent','school'),'mark aarav absent');
 assert.equal(getStudioDemoCommand('start video call','calling'),'start video call');
 assert.equal(getStudioDemoCommand('book a taxi','taxi'),'request ride');
 assert.equal(getStudioDemoCommand('do not start video call','calling'),null);
});
