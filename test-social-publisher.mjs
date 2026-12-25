import test from 'node:test';
import assert from 'node:assert/strict';
import {load} from './test-helpers.mjs';

process.env.META_ACCESS_TOKEN='x'; process.env.SUPABASE_URL='https://db.invalid'; process.env.ADMIN_PASSWORD='pw';
const realTimeout=globalThis.setTimeout; globalThis.setTimeout=(f,ms,...a)=>realTimeout(f,Math.min(ms,1),...a);
// A one-row deals table with the same conditional update Postgres performs.
const {publishDealToSocial:publish}=await load("export * from './src/lib/social-publisher'",{supabase:`export const supabase={
  storage:{from:()=>({upload:async()=>({error:null})})},
  from:()=>({update:v=>({eq:()=>{const all=()=>{globalThis.row.posted_to_social=v.posted_to_social;return {data:[{}],error:null}};
    return {or:()=>({select:async()=>globalThis.row.posted_to_social?{data:[],error:null}:all()}),then:f=>f(all())}}})})}`});
const deal={id:'1',origin:'DFW',destination:'Rome',price:400,posted_to_social:false};
let calls, fail;
const reset=f=>{globalThis.row={posted_to_social:false};calls=[];fail=f;};
globalThis.fetch=async url=>{
  const path=new URL(url).pathname.split('/').at(-1);
  if(!String(url).includes('graph.facebook.com')) return new Response('png');
  calls.push(path);
  if(fail===path) return Response.json({error:{message:'refused'}},{status:400});
  if(fail==='network-'+path) throw new TypeError('socket closed');
  return Response.json({id:'9'});
};
test('two approvals at once publish one post',async()=>{
  reset(); const r=await Promise.all([publish(deal),publish(deal)]);
  assert.deepEqual(r.map(x=>x.skipped).sort(),[false,true]);
  assert.equal(calls.filter(c=>c==='photos').length,1); assert.equal(calls.filter(c=>c==='media_publish').length,1);
});
test('Instagram refusing the image stops before Facebook and can be retried',async()=>{
  reset('media'); await assert.rejects(publish(deal),/refused/);
  assert.ok(!calls.includes('photos')); assert.equal(row.posted_to_social,false);
  fail=null; assert.equal((await publish(deal)).skipped,false);
});
test('a failure after Facebook is live cannot create a second Facebook post',async()=>{
  reset('media_publish'); await assert.rejects(publish(deal),/Already live: Facebook post/);
  fail=null; assert.equal((await publish(deal)).skipped,true);
  assert.equal(calls.filter(c=>c==='photos').length,1);
});
test('Facebook refusing releases the deal, an unclear network error does not',async()=>{
  reset('photos'); await assert.rejects(publish(deal),/refused/); assert.equal(row.posted_to_social,false);
  reset('network-photos'); await assert.rejects(publish(deal),/Check Facebook/); assert.equal(row.posted_to_social,true);
});
