import test from 'node:test';
import assert from 'node:assert/strict';
import {research,reserve} from './hotel-research.mjs';
import seed from './nashville.json' with {type:'json'};
const now=new Date('2026-12-23');
const account={plan_id:'free', searches_per_month:250,total_searches_left:146,plan_renewal_date:'2027-01-05'};
test('cycle caps shared by concurrent requests, reserve fails closed', async()=>{
    const used=new Set();
    const storage={from:()=>({upload:async key=>{
        if(used.has(key)) return {error:{statusCode:409}};
        used.add(key);
        return {};
    }})};
    for(const [kind,n] of Object.entries({hotel:20,flight:40,extra:30})){
        const results=await Promise.allSettled(Array.from({length:n+2},()=>reserve(storage,account,kind,now)));
        assert.equal(results.filter(x=>x.status==='fulfilled').length,n);
    }
    assert.equal(used.size,90);
    await assert.rejects(reserve(storage,{...account,total_searches_left:92},'hotel',now),/guard/);
});
test('overnight arrival and partial quotes',async()=>{
    const leg=(from,to,start,end)=>({search_metadata:{created_at:now.toISOString()},best_flights:[{price:210,departure_token:'test',flights:[{
        departure_airport:{id:from,time:start+' 23:00'},arrival_airport:{id:to,time:end+' 01:00'}
    }]}]});
    const draft=await research(seed,async p=>{
        if(p.engine==='google_hotels'){
            assert.equal(p.check_in_date,'2027-03-08');
            assert.equal(p.check_out_date,seed.endDate);
            assert.equal(p.adults,2);
            return {properties:[{name:'Test',type:'hotel',total_rate:{extracted_before_taxes_fees:99}}]};
        }
        return p.departure_token ? leg('BNA','DFW',seed.endDate,'2027-03-15') : leg('DFW','BNA',seed.startDate,'2027-03-08');
    },now);
    assert.equal(draft.stay.nights,6);
    assert.equal(draft.hotels[0].combinedUSD,null);
    assert.equal(draft.flags.length,1);
});
test('reject non-deals before spending and stop on missing outbound',async()=>{
    await assert.rejects(research({...seed,average:68},assert.fail,now),/Invalid fare/);
    const result=await research(seed,async()=>({search_metadata:{created_at:now.toISOString()}}),now);
    assert.equal(result.hotels.length,0);
    assert.match(result.flags.at(-1),/outbound/);
});

import {rank,enqueue,work} from '../src/lib/trip-queue.mjs';
const deal={...seed,destinationCode:'BNA',start_date:seed.startDate,end_date:seed.endDate,average:100};
test('thresholds use exact provider ratios',()=>{
    const rows=[30,30.01,50,50.01,70,71,100].map((price,i)=>({...deal,price,origin:'AA'+'ABCDEFG'[i]}));
    assert.deepEqual(rank(rows,now).map(r=>r.tier),['priority','guide','guide','watch','watch','alert']);
});
function memory(){
    const files=new Map();
    return {files,getBucket:async()=>({data:{public:false}}),from:()=>({
        upload:async(k,v)=>{if(files.has(k))return {error:{statusCode:409}};files.set(k,v);return {}},
        list:async folder=>({data:[...files.keys()].filter(k=>k.startsWith(folder+'/')).map(k=>({name:k.split('/')[1]}))}),
        download:async k=>({data:new Blob([files.get(k)])})
    })};
}
function fake(calls,stamp=now){
    return async p=>{
        calls.push(p.engine);
        const search_metadata={created_at:stamp.toISOString()};
        if(p.engine==='google_hotels')return {search_metadata,properties:[{name:'<script>bad()</script>',type:'hotel',total_rate:{extracted_lowest:379}}]};
        const back=!!p.departure_token;
        const time=(back?seed.endDate:seed.startDate)+' 12:00';
        return {search_metadata,best_flights:[{price:110,departure_token:'private-token',flights:[{
            departure_airport:{id:back?'BNA':'DFW',time},arrival_airport:{id:back?'DFW':'BNA',time}
        }]}]};
    };
}
test('one private guide across parallel triggers and repeat routes',async()=>{
    const storage=memory(),calls=[];
    await enqueue(storage,[{...deal,price:25}],now);
    const run=()=>work(storage,fake(calls),now);
    assert.deepEqual((await Promise.all([run(),run()])).sort(),['already run','private draft']);
    assert.equal(calls.length,3);
    const html=[...storage.files.entries()].find(([k])=>k.endsWith('.html'))[1];
    const motion=[...storage.files.entries()].find(([k])=>k.endsWith('.carousel.html'))[1];
    assert.equal(motion.match(/<section /g).length,5);
    assert.doesNotMatch(motion,/private-token|<script>bad|fetch\(/);
    assert.match(html,/489/);
    assert.doesNotMatch(html,/private-token|<script>bad/);
    const later=new Date(+now+86400000);
    await enqueue(storage,[{...deal,price:25}],later);
    assert.equal(await work(storage,assert.fail,later),'duplicates');
});
test('stale flights stop before hotels and public storage fails closed',async()=>{
    const calls=[],storage=memory();
    await enqueue(storage,[{...deal,price:45}],now);
    assert.equal(await work(storage,fake(calls,new Date(0)),now),'incomplete');
    assert.ok(!calls.includes('google_hotels'));
    storage.getBucket=async()=>({data:{public:true}});
    await assert.rejects(work(storage,assert.fail,now),/Private storage/);
});



test('idle without a Scout batch',async()=>assert.equal(await work(memory(),assert.fail,now),'no batch'));
