import test from 'node:test';
import assert from 'node:assert/strict';
import {recordLeadSubmission, submitLead} from '../src/lib/lead-submission.ts';
const inquiry = {name:' Test User ',contact:' test@example.invalid ',projectBrief:' Demo project '};

test('lead validation rejects blank and invalid payloads before storage', async()=>{
  for(const input of [null,{}, {name:' ',contact:'x'}, {name:'Test',contact:42}, {...inquiry,projectBrief:[]}]) {
    const result=await recordLeadSubmission(input,async()=>assert.fail('must not save invalid data'));
    assert.equal(result.status,400); assert.equal(result.body.success,false);
  }
});
test('lead acknowledgement follows a successful durable write', async()=>{
  let persisted;
  const result=await recordLeadSubmission(inquiry,async lead=>{persisted=lead;return {success:true,mode:'firestore',id:'test-document'};});
  assert.deepEqual(persisted,{name:'Test User',contact:'test@example.invalid',projectBrief:'Demo project'});
  assert.deepEqual(result,{status:200,body:{success:true,id:'test-document',mode:'firestore'}});
});
test('missing configuration, denied writes and exceptions never return success',async()=>{
  for(const [save,status] of [
    [async()=>({success:false,reason:'unconfigured'}),503],
    [async()=>({success:false,reason:'failed'}),502],
    [async()=>{throw new Error('storage unavailable');},502],
  ]) { const result=await recordLeadSubmission(inquiry,save);assert.equal(result.status,status);assert.equal(result.body.success,false); }
});
test('client sends the inquiry and accepts only a verified save acknowledgement',async()=>{
  const id=await submitLead(inquiry,async(url,options)=>{
    assert.equal(url,'/api/lead');assert.equal(options.method,'POST');
    assert.deepEqual(JSON.parse(options.body),inquiry);
    return Response.json({success:true,mode:'firestore',id:'saved-id'});
  });assert.equal(id,'saved-id');
  for(const response of [Response.json({success:false},{status:503}),Response.json({success:true,mode:'local'}),Response.json({success:true}),new Response('not JSON',{status:502})]) {
    await assert.rejects(submitLead(inquiry,async()=>response));
  }
  await assert.rejects(submitLead(inquiry,async()=>{throw new Error('offline');}));
});
