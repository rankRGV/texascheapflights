import test from 'node:test';
import assert from 'node:assert/strict';
import {load} from './test-helpers.mjs';

process.env.CRON_SECRET='test'; process.env.RESEND_WEBHOOK_SECRET='x'; process.env.RESEND_API_KEY='x';
process.env.GEMINI_API_KEY='x'; process.env.DISCORD_WEBHOOK_URL='https://discord.invalid/hook';
const engineMock='export const processDeal=async(...a)=>{globalThis.processed.push(a);return {success:true}};';

test('Air Canada, Japan Airlines and VivaAerobus keep their own names', async()=>{
  const {normalizeAirlineName:n,getCarrierTier:t}=await load("export * from './src/lib/airlines'",{});
  assert.equal(n('Air Canada'),'Air Canada'); assert.equal(n('Japan Airlines'),'JAL');
  assert.equal(n('VivaAerobus'),'VivaAerobus'); assert.equal(n('Bahamasair'),'Bahamasair');
  assert.equal(n('ANA'),'ANA'); assert.equal(n('AA'),'American'); assert.equal(n('All Nippon Airways'),'ANA');
  assert.equal(n('American Airlines'),'American'); assert.equal(n('KLM Royal Dutch'),'KLM');
  assert.equal(t('Air Canada'),'unknown');
});

test('repeat checks: each cap only compares the deals it applies to', async()=>{
  const {findFatigueReason:f}=await load("export * from './src/lib/deal-quality'",{});
  const d=(origin,destination,price,start_date,end_date)=>({origin,destination,price,score:7,deal_type:'sale',start_date,end_date});
  const paris=[d('DFW','Paris',600),d('AUS','Paris',650)];
  assert.equal(f(d('IAH','Paris',620),paris),'destination');
  assert.equal(f(d('IAH','Paris',400),[...paris,d('SAT','Houston',80)]),false,'an unrelated $80 fare must not block a real drop');
  assert.equal(f(d('DFW','Paris',590),paris),'route');
  const w=['2027-02-05','2027-02-08'];
  const trips=['Miami','Denver','Tampa'].map(x=>d('DFW',x,100,...w));
  assert.equal(f(d('DFW','Boston',100,...w),trips),'trip-profile');
  assert.equal(f(d('DFW','Boston',100,...w),trips.slice(1)),false);
  assert.equal(f(d('SAT','Boston',100,...w),trips),false);
  assert.equal(f(d('DFW','Boston',100),trips),false,'unknown dates are excluded');
});

test('RSS: the daily run covers a full day and requires the secret', async()=>{
  globalThis.processed=[];
  const hoursAgo=h=>new Date(Date.now()-h*3600000).toUTCString();
  globalThis.items=[18.3,24.5,26].map(h=>({title:h+'h',pubDate:hoursAgo(h),content:'x'}));
  const {GET}=await load("export * from './src/pages/api/poll-rss'",{'lib/engine':engineMock,
    'rss-parser':'export default class { async parseURL(){ return {title:"t",items:globalThis.items.splice(0)} } }'});
  const run=h=>GET({request:new Request('https://localhost/api/poll-rss',{headers:h})});
  assert.equal((await run({})).status,401);
  assert.equal((await run({Authorization:'Bearer test'})).status,200);
  assert.deepEqual(processed.map(p=>p[0]),['18.3h','24.5h']);
});

test('inbound email: body comes from the receiving API and keeps its lines', async()=>{
  globalThis.processed=[];
  const {POST}=await load("export * from './src/pages/api/ingest'",{'lib/engine':engineMock,
    svix:'export class Webhook { verify(s){ return JSON.parse(s) } }',
    resend:`export class Resend { emails={get:async()=>({data:null,error:{name:'not_found'}}),
      receiving:{get:async()=>({data:{text:null,html:'<style>p{color:red}</style><p>DFW to Rome $400</p><p>Dates: March 3 to March 9</p><p>Book soon</p>'}})}} }`});
  const r=await POST({request:new Request('https://localhost/api/ingest',{method:'POST',headers:{'svix-id':'1','svix-timestamp':'1','svix-signature':'1'},
    body:JSON.stringify({type:'email.received',data:{email_id:'1',subject:'Deal'}})})});
  assert.equal(r.status,200);
  assert.equal(processed[0][1],'DFW to Rome $400\nDates: March 3 to March 9\nBook soon');
});

test('engine: null airline still hits the blocklist, and a Discord failure is reported', async()=>{
  const reply={isTexasOrigin:true,originAirport:'DFW',destination:'Rome',price:400,airline:null,totalScore:8,explanation:'x'};
  globalThis.reply=reply; globalThis.block=[]; globalThis.ors=[];
  const m=await load("export * from './src/lib/engine'",{'social-publisher':'export const publishDealToSocial=null',resend:'export const Resend=null',
    '@google/generative-ai':'export class GoogleGenerativeAI { getGenerativeModel(){ return {generateContent:async()=>({response:{text:()=>JSON.stringify(globalThis.reply)}})} } }',
    supabase:`export const supabase={from:t=>{const q=new Proxy({},{get:(_,k)=>k==='then'
      ?f=>f({data:t==='blocklist'?globalThis.block:t==='deals'?[]:null,count:19})
      :k==='single'?async()=>({data:{id:'1'}}):(...a)=>{if(k==='or')globalThis.ors.push(a[0]);return q}});return q}}`});
  let status=204; globalThis.fetch=async()=>new Response(null,{status});
  assert.equal((await m.processDeal('t','c','RSS: x')).success,true);
  assert.ok(ors.includes('max_price.is.null,max_price.gte.400'),'counts subscribers whose limit is at or above the fare');
  status=500; assert.equal((await m.processDeal('t','c','RSS: x')).success,false);
  block=[{type:'airline',value:'Spirit'},{type:'destination',value:'rome'}];
  assert.equal((await m.processDeal('t','c','RSS: x')).reason,'Blocklisted');

  // A rare fare gets its own alert link even with a low score. Others do not.
  block=[]; const posts=[];
  globalThis.fetch=async(u,o)=>{posts.push(JSON.parse(o.body).content);return new Response(null,{status:204})};
  const scout=(price,totalScore)=>{posts.length=0;globalThis.reply={...reply,price,totalScore};
    return m.processDeal(`SCOUT FIND: DFW to Rome for $${price} (Google average $700)`,'c','Regional Scout')};
  assert.equal((await scout(200,6)).success,true); assert.equal(posts.length,2); assert.match(posts[1],/RARE DEAL[^]*admin\/deal-alert\?id=1&/);
  await scout(300,8); assert.equal(posts.length,1);
  assert.equal((await scout(300,6)).reason,'Score too low');
});
