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

test('airport groups go both ways, and your own airport leads the email',async()=>{
  const {getClusterAirports,AIRPORT_NAMES}=await load("export * from './src/lib/regions'",{});
  for(const a in AIRPORT_NAMES) for(const b of getClusterAirports(a)) assert.ok(AIRPORT_NAMES[b]&&getClusterAirports(b).includes(a),`${a} ${b}`);
  assert.deepEqual(getClusterAirports('ELP'),['ELP']); assert.ok(getClusterAirports('ABI').includes('DFW')); assert.ok(!getClusterAirports('ABI').includes('LRD'));
  const pick=lib.pickWeeklyDeals([deal('near','HRL','Austin',60,{score:10}),deal('home','MFE','Orlando',90)],sub('a','MFE'),issue);
  assert.deepEqual(pick.deals.map(d=>d.id),['home','near']); assert.match(lib.buildWeeklyEmail(sub('a','MFE'),pick,issue).subject,/^McAllen to Orlando/);
});

test('a long haul fare never leads when there is a cheap one, and the comeback email says what it covers',()=>{
  const far=deal('far','DFW','Phnom Penh, Cambodia',876,{score:10}), near=deal('near','DFW','Detroit, USA',66);
  const pick=lib.pickWeeklyDeals([far,near],sub('a','DFW'),issue); assert.deepEqual(pick.deals.map(d=>d.id),['near','far']);
  assert.equal(lib.pickWeeklyDeals([far],sub('a','DFW'),issue).deals.length,1);
  const text=(home,scope)=>lib.buildWeeklyEmail(sub('a',home,{alert_scope:scope}),pick,{...issue,relaunch:true}).text;
  assert.match(text('DFW','regional'),/DFW to Detroit: \$66/); assert.match(text('MFE','regional'),/fares from McAllen, Harlingen/);
  assert.match(text('MFE','regional'),/Nothing from McAllen itself/); assert.doesNotMatch(text('DFW','regional'),/itself/); assert.match(text('MFE','local'),/fares from McAllen\./); assert.match(text('ELP','regional'),/fares from El Paso\./); assert.match(text('MFE','statewide'),/all over Texas/);
});

test('the average shown is the one Google gave us, or nothing',()=>{
  assert.equal(lib.googleAverage({price:100,raw_title:'A to B for $100 (Google average $180)'}),180);
  assert.equal(lib.googleAverage({price:100,raw_title:'A to B for $100'}),null);
  assert.equal(lib.googleAverage({price:100,raw_title:'A (Google average $90)'}),null);
  const mail=lib.buildWeeklyEmail(sub('a','DFW'),{elsewhere:false,deals:[deal('1','DFW','<b>Rome',100),deal('2','DFW','Oslo',90,{raw_title:'x'})]},issue);
  assert.equal(mail.html.match(/<br>Google's average/g).length,1); assert.match(mail.html,/Google's average is \$200\. This is \$100 less\./);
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
test('without a postal address the email still sends, with no empty footer line',async()=>{
  reset(); process.env.MAILING_ADDRESS=''; assert.match(await (await run('GET')).text(),/Send to 4 subscribers/);
  assert.equal((await run('POST')).status,200); assert.ok(sentBatches[0][0].every(e=>/unsubscribe<\/a>\.<\/p>/.test(e.html)));
});
test('two clicks send once, and people who left on Resend are excluded',async()=>{
  reset(); inResend=[{id:'1',email:'Gone@x.co',unsubscribed:true}];
  const statuses=(await Promise.all([run('POST'),run('POST')])).map(r=>r.status).sort();
  assert.deepEqual(statuses,[200,409]); assert.equal(sentBatches.length,1);
  assert.deepEqual(sentBatches[0][0].map(e=>e.to),['dal@x.co','sat@x.co','ama@x.co']);
  assert.ok(sentBatches[0][0].every(e=>e.subject.endsWith('(and sorry we went quiet)')));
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
// Rare deal alerts use the same mocks, with one deal looked up by id.
const rare={...deal('r1','DAL','Rome',190),raw_title:'SCOUT FIND: DAL to Rome for $190 (Google average $700)',travel_dates:null};
const alertPage=await load("export * from './src/pages/api/admin/deal-alert';export * from './src/lib/email-approval';export * from './src/lib/rare-deal'",{
  supabase:`export const supabase={storage:{from:()=>globalThis.w.files},from:t=>{const q=new Proxy({},{get:(_,k)=>k==='then'
    ?f=>f({data:t==='deals'?globalThis.w.one:globalThis.w.subs(),error:null}):()=>q});return q}}`,
  resend:'export class Resend{contacts={list:async()=>({data:{data:globalThis.w.contacts(),has_more:false},error:null})};batch={send:(...a)=>globalThis.w.send(...a)}}'});
const alertRun=(method,id='r1',approve='send')=>alertPage[method]({request:new Request(alertPage.dealAlertUrl(id),{method,body:method==='POST'?new URLSearchParams({approve}):undefined})});
const alertReset=()=>{reset();w.one=rare;w.age=0;
  w.files.list=async f=>({data:[...store.keys()].filter(k=>k.startsWith(f+'/')).map(k=>({name:k.slice(f.length+1),created_at:new Date(Date.now()-w.age).toISOString()})),error:null});};

test('rare means 70% under the real average, or a 9 when there is no average',()=>{
  const r=(price,avg,score=8,pre='')=>alertPage.rareReason({price,score,raw_title:pre+`A to B for $${price}`+(avg?` (Google average $${avg})`:'')});
  assert.equal(r(300,1000),'average'); assert.equal(r(301,1000),null); assert.equal(r(301,1000,10),null,'a high score cannot replace the price');
  assert.equal(r(300,null,9),'score'); assert.equal(r(300,null,8),null); assert.equal(r(100,1000,10,'[TEST] '),null);
  assert.equal(alertPage.rareReason({price:17,score:9,raw_title:'A to B for $117 (Google average $352)'}),null,'a misread price is not a deal');
});
test('an alert reaches only people near that airport within their price limit',async()=>{
  alertReset(); dbSubs.push(sub('cheap@x.co','DFW',{max_price:100}),sub('all@x.co','ELP',{alert_scope:'statewide'}));
  inResend=[{id:'1',email:'gone@x.co',unsubscribed:true}];
  const html=await (await alertRun('GET')).text(); assert.equal(sentBatches.length,0); assert.equal(store.size,0);
  assert.match(html,/Send alert to 2 subscribers/); assert.match(html,/comeback email has not gone out/); assert.ok(!html.includes('@x.co')&&!html.includes('tok-'));
  assert.deepEqual((await Promise.all([alertRun('POST'),alertRun('POST')])).map(r=>r.status).sort(),[200,409]);
  assert.equal(sentBatches.length,1); assert.deepEqual(sentBatches[0][0].map(e=>e.to),['dal@x.co','all@x.co']);
  const mail=sentBatches[0][0][0]; assert.equal(mail.subject,"Rare fare: Dallas Love Field to Rome for $190 (Google's average is $700)");
  assert.match(mail.html,/73% below/); assert.ok(!mail.html.includes('went quiet')); assert.ok(![...store.values()].join().includes('@'));
});
test('one alert per person per week',async()=>{
  alertReset(); assert.equal((await alertRun('POST')).status,200);
  w.one={...rare,id:'r2'}; dbSubs.push(sub('new@x.co','DFW'));
  assert.equal((await alertRun('POST','r2')).status,200); assert.deepEqual(sentBatches[1][0].map(e=>e.to),['new@x.co']);
  w.one={...rare,id:'r3'}; assert.equal((await alertRun('POST','r3')).status,400,'everyone was alerted this week');
  w.age=8*86400000; assert.equal((await alertRun('POST','r3')).status,200); assert.equal(sentBatches[2][0].length,3);
});
test('an alert is refused without a valid link, a rare fare or a readable history',async()=>{
  alertReset();
  assert.equal((await alertRun('POST','r1','no')).status,400);
  assert.equal((await alertPage.POST({request:new Request(alertPage.dealAlertUrl('r1').replace('id=r1','id=r9'),{method:'POST'})})).status,403);
  w.one=deal('x','DAL','Tampa',100); assert.equal((await alertRun('POST','x')).status,404);
  w.one=rare; w.files.list=async()=>({data:null,error:{}}); assert.equal((await alertRun('POST')).status,502);
  assert.equal(sentBatches.length,0); assert.equal(store.size,0);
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
