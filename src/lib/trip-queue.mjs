import {carousel} from './trip-carousel.mjs';
import {belowAverage,claimSearches} from './scout-budget.ts';
import {research} from './hotel-research.mjs';
import {guide} from './trip-guide.mjs';

const bucket = 'private-trip-research';
const date = now => now.toISOString().slice(0,10);
async function privateStore(storage) {
    const {data,error} = await storage.getBucket(bucket);
    if (error || data?.public !== false) throw Error('Private storage required');
    return storage.from(bucket);
}
async function save(store,path,value) {
    const {error} = await store.upload(path,value,{contentType:'text/plain',upsert:false});
    if (error) throw Error('Private write failed');
}

export function rank(deals,now) {
    const seen = new Set();
    return deals.filter(d=>belowAverage(d.price,d.average))
        .sort((a,b)=>a.price/a.average-b.price/b.average || a.price-b.price)
        .map(d=>{
            const id=[d.origin,d.destinationCode,d.start_date,d.end_date].join('_');
            const valid=/^[A-Z]{3}_[A-Z]{3}_\d{4}-\d\d-\d\d_\d{4}-\d\d-\d\d$/.test(id)
                && d.start_date>date(now) && d.start_date<d.end_date && d.destination;
            const tier=!valid?'missing data':seen.has(id)?'duplicate':
                d.price*10<=d.average*3?'priority':d.price*2<=d.average?'guide':
                d.price*10<=d.average*7?'watch':'alert';
            seen.add(id);
            return {id,tier,origin:d.origin,airport:d.destinationCode,destination:d.destination,
                startDate:d.start_date,endDate:d.end_date,price:d.price,average:d.average,
                source:'Google Flights Deals',observed:now.toISOString()};
        });
}

export async function enqueue(storage,deals,now) {
    const store=await privateStore(storage);
    await save(store,'queue/'+date(now)+'.json',JSON.stringify(rank(deals,now)));
}

export async function work(storage,search,now=new Date()) {
    const store=await privateStore(storage);
    const today=date(now);
    const listing=await store.list('queue',{search:today+'.json'});
    if (listing.error || !listing.data) throw Error('Queue unavailable');
    if (!listing.data.some(file=>file.name===today+'.json')) return 'no batch';
    const {data,error}=await store.download('queue/'+today+'.json');
    if(error || !data) throw Error('No batch available');
    const batch=JSON.parse(await data.text());
    const ready=batch.filter(d=>['priority','guide'].includes(d.tier));
    if (!ready.length) return 'no eligible fares';
    if (!await claimSearches(storage,'trip-day/'+today,1,1)) return 'already run';
    for (const seed of ready) {
        if (!await claimSearches(storage,'trip-route/'+seed.id,1,1)) continue;
        const path='drafts/'+today+'-'+seed.id;
        try {
            const draft=await research(seed,search,now);
            await save(store,path+'.json',JSON.stringify(draft));
            if (!draft.hotels.some(h=>h.combinedUSD) || draft.flags.length) return 'incomplete';
            await save(store,path+'.html',guide(draft));
            await save(store,path+'.carousel.html',carousel(draft));
            return 'private draft';
        } catch {
            await save(store,path+'.failed','Check credit caps, provider and storage before retrying.');
            throw Error('Research stopped');
        }
    }
    return 'duplicates';
}


