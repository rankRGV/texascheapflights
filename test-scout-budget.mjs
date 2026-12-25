import assert from 'node:assert/strict';
import { allowance, claimSearches, belowAverage } from './src/lib/scout-budget.ts';
import { build } from 'esbuild';
const account = {plan_id:'free', searches_per_month:250, total_searches_left:146, plan_renewal_date:'2027-01-05'};
const now = new Date('2026-12-22');
for (const n of [28,29,30,31]) {
  const caps = Array.from({length:n},(_,i)=>allowance(account,new Date(Date.parse(account.plan_renewal_date)-(i+1)*86400000)));
  assert.ok(caps.reduce((a,b)=>a+b)<=120);
}
for(const changes of [{plan_id:'paid'},{total_searches_left:43},{plan_renewal_date:null}, {searches_per_month:500}])
  assert.equal(allowance({...account,...changes},now),0);
assert.equal(allowance(account,now),4);
for (const avg of [NaN,Infinity,0,66,68]) assert.equal(belowAverage(68,avg),false);
const claimed = new Set();
const storage = {from:()=>({upload:async key=>{
 if(claimed.has(key)) return {error:{statusCode:409}};
 claimed.add(key);return {error:null};
}})};
assert.equal((await Promise.all(Array.from({length:8},()=>claimSearches(storage,'test',4,4)))).reduce((a,b)=>a+b),4);
await assert.rejects(claimSearches({from:()=>({upload:async()=>({error:{statusCode:500}})})},'bad',1,1));
const bundle = await build({entryPoints:['src/pages/api/scout.ts'],bundle:true,write:false,format:'esm',platform:'node',
 define:{'import.meta.env':'{}'},plugins:[{name:'isolate',setup(b){
 b.onResolve({filter:/lib\/(engine|supabase|fli-validator|deal-observations)$/},a=>({path:a.path,namespace:'mock'}));
 b.onLoad({filter:/.*/,namespace:'mock'},()=>({contents:'export const supabase={storage:globalThis.store}, processDeal=null, validateWithFli=null, persistDealObservations=null;'}))
 }}]});
globalThis.store=storage;
const {GET}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
process.env.CRON_SECRET='test';process.env.SERP_API_KEY='dummy';
let calls=0;
globalThis.fetch=async url=>{
 if(url.includes('account.json'))return Response.json({...account,plan_renewal_date:new Date(Date.now()+10*86400000).toISOString().slice(0,10)});
 const q=new URL(url).searchParams;
 assert.equal(q.get('engine'),'google_flights_deals');assert.ok(['2,4','3,4','4,5','3,5','6,10','9,14'].includes(q.get('trip_length')));calls++;
 return Response.json({deals:[223,68,30,null].map(average_price=>({name:'Nashville',arrival_airport_code:'BNA',airline:'Southwest',price:68,average_price,outbound_date:'2027-03-07',return_date:'2027-03-10'}))});
};
const run=token=>GET({request:new Request('https://localhost/api/scout?dryRun=true',{headers:{Authorization:'Bearer '+token}})});
assert.equal((await run('invalid')).status,401);
const result=await (await run('test')).json();
assert.equal(result.dealsFound,4);assert.equal(result.topDeals[0].average,223);
assert.equal(result.topDeals[0].start_date,'2027-03-07');
assert.equal((await (await run('test')).json()).skipped,true);
assert.equal(calls,4);
console.log('Scout budget and endpoint checks passed');
// One airport failing or returning nothing must not discard the others.
claimed.clear();
const okFetch=globalThis.fetch; let n=0;
globalThis.fetch=async url=>{
 if(url.includes('account.json'))return okFetch(url);
 n++; if(n===1)return Response.json({error:"Google Flights Deals hasn't returned any results for this query."});
 if(n===2)return Response.json({error:'timeout'},{status:500});
 return okFetch(url);
};
const mixed=await (await run('test')).json();
assert.equal(n,4);assert.equal(mixed.success,true);assert.equal(mixed.dealsFound,2);assert.equal(mixed.failedOrigins.length,1);
claimed.clear();
globalThis.fetch=async url=>url.includes('account.json')?okFetch(url):Response.json({error:'x'},{status:500});
assert.equal((await run('test')).status,500);
console.log('Scout partial failure checks passed');
