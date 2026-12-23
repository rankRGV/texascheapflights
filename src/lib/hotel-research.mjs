import { allowance, belowAverage, claimSearches } from './scout-budget.ts';

const day = 86400000;
const valid = d => /^\d{4}-\d\d-\d\d$/.test(d) && Number.isFinite(Date.parse(d)) && new Date(d).toISOString().startsWith(d);
const money = n => Number.isFinite(n) && n > 0;
export async function reserve(storage, account, kind, now = new Date()) {
    const cap = {flight:40, hotel:20, extra:30}[kind];
    const renewal = account.plan_renewal_date;
    const days = (Date.parse(renewal) - Date.parse(now.toISOString().slice(0,10))) / day;
    // Leave room for every remaining Scout call, including today's parallel run.
    if (!Number.isInteger(cap) || !allowance(account, now) ||
        account.total_searches_left <= 40 + Math.min(120, days * 4))
        throw Error('Free plan or reserve guard');
    if (!await claimSearches(storage, 'followup/' + renewal + '/' + kind, 1, cap))
        throw Error('Cycle cap reached');
}

function local(time) {
    const d = time?.split(' ')[0];
    return valid(d) ? d : null;
}
function options(data, from, to, date) {
    return [...data.best_flights || [], ...data.other_flights || []].filter(x =>
        money(x.price) && x.flights?.[0]?.departure_airport?.id === from &&
        local(x.flights[0].departure_airport.time) === date &&
        x.flights.at(-1).arrival_airport?.id === to &&
        local(x.flights.at(-1).arrival_airport.time) &&
        x.flights.length === 1).sort((a,b) => a.price-b.price);
}
export async function research(seed,search,now=new Date()) {
    if (!belowAverage(seed.price,seed.average)) throw Error('Invalid fare');
    return quoteDates(seed,search,now);
}

// Manual date comparisons have no discovery benchmark for the new dates.
export async function quoteDates(seed, search, now = new Date()) {
    const {origin,airport,destination,startDate,endDate,price,average} = seed;
    if (!valid(startDate) || !valid(endDate) ||
        startDate >= endDate || startDate <= now.toISOString().slice(0,10) ||
        !destination || ![origin,airport].every(s=>/^[A-Z]{3}$/.test(s))) throw Error('Invalid fare');
    const flags = [];
    const draft = {draftOnly:true, seed, adults:2, currency:'USD', flags, hotels:[]};
    function observed(data, label) {
        const stamp = data.search_metadata?.created_at;
        const age = +now - Date.parse(stamp);
        if (!Number.isFinite(age) || age > day || age < -300000) flags.push(label+' stale or unknown time');
        return stamp || null;
    }
    const params = {adults:2,currency:'USD',hl:'en',gl:'us'};
    const flight = {...params,engine:'google_flights',departure_id:origin,arrival_id:airport,
        outbound_date:startDate,return_date:endDate,type:1,stops:1};
    const out = await search(flight);
    draft.outboundObserved = observed(out,'Outbound');
    if (flags.length) return draft;
    const first = options(out,origin,airport,startDate).find(x=>x.departure_token);
    if (!first) {flags.push('Missing nonstop outbound or token'); return draft}
    const checkIn = local(first.flights[0].arrival_airport.time);
    if (checkIn < startDate || checkIn >= endDate) {flags.push('Invalid stay'); return draft}
    const back = await search({...flight,departure_token:first.departure_token});
    draft.returnObserved = observed(back,'Return');
    const last = options(back,airport,origin,endDate)[0];
    if (!last) {flags.push('Missing nonstop return'); return draft}
    const checkOut = local(last.flights[0].departure_airport.time);
    draft.flight = {source:'Google Flights via SerpApi',roundTripUSD:last.price,overnightStops:0,
        legs:[first,last].map(x=>{const f=x.flights[0];return [f.flight_number,f.departure_airport.time,f.arrival_airport.time]})};
    if (money(average) && last.price >= average*2) flags.push('Rechecked fare no longer below twice the single traveler average');
    draft.stay = {checkIn,checkOut,nights:(Date.parse(checkOut)-Date.parse(checkIn))/day};
    if (flags.length) return draft;
    const data = await search({...params,engine:'google_hotels',q:'Hotels in '+destination,
        check_in_date:checkIn,check_out_date:checkOut});
    draft.hotelObserved = observed(data,'Hotels');
    draft.hotelSource = 'Google Hotels via SerpApi';
    draft.hotels = (data.properties || []).filter(p=>p.type==='hotel' && p.name).map(p=>{
        const total = p.total_rate?.extracted_lowest;
        const neighborhood = p.neighborhood || null;
        return {name:p.name,neighborhood,source:p.link || null,afterTaxUSD:money(total)?total:null,
            combinedUSD:money(total)?Math.round((last.price+total)*100)/100:null,
            missing:[!neighborhood && 'neighborhood',!money(total) && 'after-tax stay total',!p.link && 'property link'].filter(Boolean)};
    }).sort((a,b)=>(a.afterTaxUSD??Infinity)-(b.afterTaxUSD??Infinity)).slice(0,3);
    if (!draft.hotels.length) flags.push('No hotels returned');
    return draft;
}

export function provider(storage,key) {
        async function get(path,params={}) {
            const query = new URLSearchParams({...params,api_key:key.trim()});
            const response = await fetch('https://serpapi.com/'+path+'.json?'+query,{signal:AbortSignal.timeout(60000)});
            if (!response.ok) throw Error('Provider HTTP '+response.status);
            const data = await response.json();
            if (data.error) throw Error('Provider error');
            return data;
        }
        return async params=>{
            await reserve(storage,await get('account'),params.engine==='google_hotels'?'hotel':'flight');
            return get('search',params);
        };
}
