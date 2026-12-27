import test from 'node:test';
import assert from 'node:assert/strict';
import {load} from './test-helpers.mjs';

process.env.CRON_SECRET='test'; process.env.RESEND_AUDIENCE_ID='a'; process.env.RESEND_API_KEY='k';
process.env.DISCORD_WEBHOOK_URL='https://discord.invalid/hook';
const asOf=Date.parse('2027-01-07T16:00:00Z');
const deal=(id,origin,destination,price,extra={})=>({id,origin,destination,price,airline:'Southwest',score:8,
  raw_title:`x (Google average $${price*2})`,travel_dates:'2027-03-01 to 2027-03-05',booking_link:'https://example.org/'+id,sent_at:'2027-01-06T14:00:00Z',...extra});
const sub=(email,home_airport,extra={})=>({email,home_airport,alert_scope:'regional',max_price:null,magical_token:'tok-'+email,...extra});
const issue={asOf,relaunch:false,mailingAddress:'1 Main St, McAllen, TX 78501'};
const lib=await load("export * from './src/lib/weekly-email';export * from './src/lib/deal-showcase'",{});

test('each subscriber only gets deals for their area, price limit and future dates',()=>{
  const deals=[deal('1','DAL','Detroit',167),deal('2','DFW','Rome',500),deal('3','SAT','Memphis',98),
    deal('4','DFW','Detroit',66),deal('5','DAL','Tampa',90,{travel_dates:'2027-01-08 to 2027-01-10'})];
  const ids=(s,i=issue)=>lib.pickWeeklyDeals(deals,s,i).deals.map(d=>d.id).sort();
  assert.deepEqual(ids(sub('a','GGG')),['2','4'],'one row per destination, the cheapest');
  assert.deepEqual(ids(sub('a','DAL',{alert_scope:'local'})),['1'],'a cheaper fare elsewhere must not hide the local one');
  assert.deepEqual(ids(sub('a','DFW',{max_price:200})),['4']);
  assert.deepEqual(ids(sub('a','AMA',{alert_scope:'statewide'})),['2','3','4']);
  assert.deepEqual(ids(sub('a','AMA')),[]);
  const back=lib.pickWeeklyDeals(deals,sub('a','AMA'),{...issue,relaunch:true});
  assert.equal(back.elsewhere,true); assert.equal(back.deals.length,3);
});

test('the average shown is the one Google gave us, or nothing',()=>{
  assert.equal(lib.googleAverage({price:100,raw_title:'A to B for $100 (Google average $180)'}),180);
  assert.equal(lib.googleAverage({price:100,raw_title:'A to B for $100'}),null);
  assert.equal(lib.googleAverage({price:100,raw_title:'A (Google average $90)'}),null);
  const mail=lib.buildWeeklyEmail(sub('a','DFW'),{elsewhere:false,deals:[deal('1','DFW','<b>Rome',100),deal('2','DFW','Oslo',90,{raw_title:'x'})]},issue);
  assert.equal(mail.html.match(/You save/g).length,1); assert.match(mail.html,/Usually about \$200\.<br>You save \$100\./);
  assert.ok(!mail.html.includes('<b>Rome')); assert.ok(!/error fare/i.test(mail.html));
  assert.match(mail.html,/1 Main St/); assert.match(mail.headers['List-Unsubscribe'],/token=tok-a>/);
});

// Approval page with an in-memory database, storage and Resend.
let store, sentBatches, fail, inResend, dbSubs;
const reset=()=>{store=new Map();sentBatches=[];fail=null;process.env.MAILING_ADDRESS='1 Main St';inResend=[];
  dbSubs=[sub('dal@x.co','DFW'),sub('sat@x.co','SAT'),sub('gone@x.co','DFW'),sub('ama@x.co','AMA')];};
globalThis.w={deals:()=>[deal('1','DAL','Detroit',167),deal('3','SAT','Memphis',98)],subs:()=>dbSubs,contacts:()=>inResend,
  files:{download:async k=>store.has(k)?{data:new Blob([store.get(k)])}:{data:null,error:{}},
    list:async()=>({data:[...store.keys()].slice(0,1),error:null}),
    upload:async(k,v)=>store.has(k)?{error:{}}:(store.set(k,v),{error:null}),
    update:async(k,v)=>{store.set(k,v);return {}},
    remove:async([k])=>{store.delete(k);return {}}},
  send:async(emails,o)=>{if(fail==='throw')throw new Error('socket closed');if(fail)return {data:null,error:fail};sentBatches.push([emails,o]);return {data:{},error:null}}};
const page=await load("export * from './src/pages/api/admin/weekly-email';export * from './src/lib/email-approval'",{
  supabase:`export const supabase={storage:{from:()=>globalThis.w.files},from:t=>{const q=new Proxy({},{get:(_,k)=>k==='then'
    ?f=>f({data:t==='deals'?globalThis.w.deals():globalThis.w.subs(),error:null}):()=>q});return q}}`,
  resend:'export class Resend{contacts={list:async()=>({data:{data:globalThis.w.contacts(),has_more:false},error:null})};batch={send:(...a)=>globalThis.w.send(...a)}}'});
const url=page.weeklyApprovalUrl(asOf);
const run=(method,link=url,approve='send')=>page[method]({request:new Request(link,{method,body:method==='POST'?new URLSearchParams({approve}):undefined})});

test('a preview sends nothing and shows no addresses',async()=>{
  reset(); const r=await run('GET'); assert.equal(r.status,200); const html=await r.text();
  assert.ok(!html.includes('@x.co')); assert.ok(!html.includes('tok-')); assert.match(html,/Send to 4 subscribers/); assert.equal(sentBatches.length,0);
  assert.equal((await run('GET',url.replace('asOf=','asOf=1'))).status,403);
  assert.equal((await run('POST',url,'no')).status,400); assert.equal(sentBatches.length,0);
});
test('no postal address means no send',async()=>{
  reset(); process.env.MAILING_ADDRESS=''; assert.equal((await run('POST')).status,400); assert.equal(sentBatches.length,0); assert.equal(store.size,0);
});
test('two clicks send once, and people who left on Resend are excluded',async()=>{
  reset(); inResend=[{id:'1',email:'Gone@x.co',unsubscribed:true}];
  const statuses=(await Promise.all([run('POST'),run('POST')])).map(r=>r.status).sort();
  assert.deepEqual(statuses,[200,409]); assert.equal(sentBatches.length,1);
  assert.deepEqual(sentBatches[0][0].map(e=>e.to),['dal@x.co','sat@x.co','ama@x.co']);
  assert.ok(sentBatches[0][0].every(e=>e.subject.startsWith('We went quiet')));
  assert.equal((await run('POST')).status,409);
});
test('after the first issue: no comeback intro, and nobody gets another region',async()=>{
  reset(); store.set('weekly/old.txt','sent'); assert.equal((await run('POST')).status,200);
  assert.deepEqual(sentBatches[0][0].map(e=>e.to),['dal@x.co','sat@x.co','gone@x.co']);
  assert.ok(sentBatches[0][0].every(e=>!e.html.includes('went quiet')));
});
test('a refusal can be retried, an unclear failure cannot',async()=>{
  reset(); fail={message:'quota',statusCode:429}; assert.equal((await run('POST')).status,502); assert.equal(store.size,0);
  fail='throw'; assert.equal((await run('POST')).status,502); fail=null; assert.equal((await run('POST')).status,409); assert.equal(sentBatches.length,0);
});
test('the cron only posts a link, and only with the secret',async()=>{
  const {GET}=await load("export * from './src/pages/api/weekly-email'",{}); const posts=[];
  globalThis.fetch=async(u,o)=>{posts.push(o.body);return new Response(null,{status:204})};
  const call=h=>GET({request:new Request('https://localhost/api/weekly-email',{headers:h})});
  assert.equal((await call({})).status,401); assert.equal(posts.length,0);
  assert.equal((await call({Authorization:'Bearer test'})).status,200); assert.match(posts[0],/admin\/weekly-email\?asOf=/);
});
test('unsubscribe: opening the link changes nothing, confirming does',async()=>{
  globalThis.calls=[];
  const m=await load("export * from './src/pages/api/unsubscribe'",{'update-preferences':'export const POST=async({request})=>{globalThis.calls.push(await request.json());return new Response("{}")}'});
  const req=method=>({request:new Request('https://localhost/api/unsubscribe?token=t',{method})});
  assert.equal((await m.GET(req('GET'))).status,200); assert.equal(calls.length,0);
  assert.equal((await m.POST(req('POST'))).status,200); assert.deepEqual(calls,[{token:'t',active:false}]);
});
