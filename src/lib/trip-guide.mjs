import {tripLogo} from './trip-logo.mjs';
const nashville=[
['Sun 7','Broadway after dark','Drop your bags, grab dinner and walk Lower Broadway. Pick a band by listening from the sidewalk.','Lower Broadway'],
['Mon 8','The stories behind the songs','Start at the Country Music Hall of Fame. After lunch, head to the Ryman and look for a tour before the evening shows.','Country Music Hall of Fame and Museum','Ryman Auditorium'],
['Tue 9','A quieter side of town','Pack a picnic for Centennial Park. Walk around the Parthenon, then head to Hillsboro Village for coffee.','Centennial Park','The Parthenon','Hillsboro Village'],
['Wed 10','A market lunch and a skyline walk','Build lunch at the farmers’ market and take a walk through Bicentennial Mall. Leave the evening open.','Nashville Farmers’ Market','Bicentennial Capitol Mall State Park'],
['Thu 11','Spend a day in East Nashville','Browse the shops around Five Points. Pick a dinner spot nearby and check the listings at The 5 Spot.','Five Points East Nashville','The 5 Spot'],
['Fri 12','Hear the writers sing','Keep the morning easy. Look for a songwriter round at the Bluebird Cafe and confirm tickets before making the trip.','The Bluebird Cafe'],
['Sat 13','One last look at the skyline','Walk the pedestrian bridge before sunset. Head back downtown for one last night of live music.','John Seigenthaler Pedestrian Bridge','Lower Broadway'],
['Sun 14','Back to Dallas','Check out after breakfast. Allow time for airport traffic and security before the 2:51 pm flight.','Nashville International Airport']];

const css=`
*{box-sizing:border-box}body{background:#050a14;color:#eff5ff;font:17px/1.55 Outfit,system-ui;margin:auto;max-width:1120px;padding:4vw}header,section{border-bottom:1px solid #314259;padding:22px 0}b,small,summary{color:#d4a843}small{letter-spacing:1.6px;font-weight:700}h1,h2,h3{font-family:Satoshi,system-ui;line-height:1.08;margin:16px 0}h1{font-size:clamp(44px,7vw,87px);letter-spacing:-.055em}p{color:#c4d2e4;margin:9px 0}a{color:#6dccff}button,select,input{background:#142337;color:white;border:1px solid #49617b;padding:10px;border-radius:8px;font:inherit;max-width:100%}button,summary{cursor:pointer}button.active{background:#d4a843;color:#050a14}nav{display:flex;gap:6px;flex-wrap:wrap;margin:16px 0}.grid{display:grid;grid-template-columns:1fr 1fr;gap:24px}#map{height:330px;background:#101f32;border-radius:16px}label{display:block;margin:10px 0}input{width:95px}strong{color:#fff;font-size:32px}details{margin:16px 0}#caption{white-space:pre-wrap} @media(max-width:720px){.grid{grid-template-columns:minmax(0,1fr)}.grid>div{min-width:0}}@media print{body,p,b,summary,a,small,strong{background:white;color:black}nav,#map,button{display:none}details{break-inside:avoid}}
.grid{grid-template-columns:repeat(auto-fit,minmax(min(290px,100%),1fr))}select{width:100%}button{padding:7px 10px}small{font-size:12px}#base{font-size:clamp(42px,7vw,78px);letter-spacing:-.055em;color:#d4a843}#day{border-left:3px solid #d4a843;padding-left:18px}#day h3{margin-top:0}a{display:inline-block}summary{padding:6px 0}section{padding:14px 0}h2{letter-spacing:-.035em}header{padding-top:8px}input{padding:6px}nav{gap:5px}button.active{font-weight:bold}
`;
// Editorial suggestions only. No assertion of opening hours or ticket availability.
const stops={
    DTW:['Detroit Institute of Arts','Eastern Market','Detroit Riverwalk','Belle Isle Park','Motown Museum','The Henry Ford Museum'],
    MSY:['Jackson Square','Garden District','City Park','Frenchmen Street','The National WWII Museum','Crescent Park'],
    TPA:['Tampa Riverwalk','Ybor City','Florida Aquarium','Tampa Museum of Art','Bayshore Boulevard','Armature Works'],
    RIC:['Virginia Museum of Fine Arts','Maymont','Carytown','Belle Isle','Church Hill','Lewis Ginter Botanical Garden'],
    SMF:['Old Sacramento Waterfront','California State Railroad Museum','Crocker Art Museum','Capitol Park','Midtown Sacramento','Sutter’s Fort'],
    MCO:['Lake Eola Park','Winter Park','Orlando Science Center','Harry P. Leu Gardens','Disney Springs','Mills 50'],
    CTG:['Plaza de Bolívar','Getsemaní','Castillo San Felipe de Barajas','Plaza de San Diego','Bocagrande','Museo Naval del Caribe'],
    CMH:['German Village','North Market Downtown','Franklin Park Conservatory','Scioto Mile','Columbus Museum of Art','Short North'],
    CDG:['Rue Mouffetard','Sacré-Cœur','Musée du Louvre','Palace of Versailles','Eiffel Tower','Musée d’Orsay']
};
export const escape = value => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const map = name => '<a href="https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(name)+'">'+escape(name)+' ↗</a>';
export function guide(draft) {
    const {flight,seed,stay}=draft;
    const city=escape(seed.destination);
    const hotels=draft.hotels.filter(h=>h.combinedUSD);
    if(!hotels.length || draft.flags.length) throw Error('Incomplete quote');
    const days=Array.from({length:stay.nights+1},(_,i)=>{
        const date=new Date(Date.parse(stay.checkIn)+86400000*i).toISOString().slice(0,10);
        const last=i===stay.nights;
        const stop=stops[seed.airport]?.[i-1];
        const suggestion=seed.airport==='BNA' && i<=6 && !last ? nashville[i] :
            stop && !last ? [date,stop,'Plan the day around this stop. Check hours and transport from your hotel.',stop+', '+seed.destination] : null;
        const idea=last?'Check out and leave time for airport security.':i===0?'Check in and explore near your hotel.':
            ['Explore the historic center','Visit a local museum','Try a neighborhood market','Walk through a city park'][(i-1)%4];
        const places=suggestion?suggestion.slice(3):[last?seed.airport+' airport':i===0?seed.destination:idea.split(' ').slice(-2).join(' ')+' '+seed.destination];
        return '<details><summary>'+date+' · '+(suggestion?suggestion[1]:idea)+'</summary>'+
            (suggestion?'<p>'+suggestion[2]+'</p>':'')+places.map(map).join(' · ')+'</details>';
    });
    return `<!doctype html><html lang=en><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1">
<title>${city} for two</title><style>${css}</style>
<header><img src="${tripLogo}" alt="Texas Cheap Flights" width="192" height="60" style="display:block;margin-bottom:16px"><small>PRIVATE DRAFT · REVIEW REQUIRED</small>
<h1>${stay.nights} nights in ${city}</h1>
<p>${seed.origin} → ${seed.airport} · ${stay.checkIn} to ${stay.checkOut} · Two adults</p>
<strong id=base></strong> flights + one room
<p>Google Flights and Hotels via SerpApi · ${escape(draft.returnObserved)} / ${escape(draft.hotelObserved)}</p></header>
<section class=grid><div><h2>Nonstop · $${flight.roundTripUSD}</h2>
${flight.legs.map(([n,a,b])=>'<p>'+escape(n)+' · '+escape(a)+' → '+escape(b)+'</p>').join('')}
<a href="https://www.google.com/travel/flights?q=${encodeURIComponent(seed.origin+' to '+seed.airport+' '+seed.startDate+' return '+seed.endDate+' two adults')}">Recheck flights</a>
<label>Stay including taxes<select id=room>${hotels.map(h=>'<option value="'+h.combinedUSD+'">'+escape(h.name)+' · $'+h.afterTaxUSD+'</option>').join('')}</select></label>
${hotels.map(h=>'<div class=property>'+map(h.name+' '+seed.destination)+
    (/^https:\/\//i.test(h.source)?' · <a href="'+escape(h.source)+'">Hotel site</a>':'')+
    '<p>'+escape(h.neighborhood||'Neighborhood unverified')+'</p></div>').join('')}</div>
<div><h2>Budget for two</h2><small>EXAMPLE ALLOWANCES · USD</small>
${[['Meals',80*stay.nights],['Transport',30*stay.nights],['Attractions',120],['Bags and extras',0]].map(([k,v])=>'<label><input type=number min=0 value='+v+'> '+k+'</label>').join('')}
<strong id=sum></strong><p id=split></p></div></section>
<section><h2>Suggested days</h2><p>Verify places, opening times and travel distances before sharing.</p>${days.join('')}</section>
<section><h2>Facebook draft</h2><p id=caption></p></section>
<script>
const room=document.querySelector('#room'),usd=n=>n.toLocaleString('en-US',{style:'currency',currency:'USD'});
function update(){
 const base=Number(room.value),total=base+Array.from(document.querySelectorAll('input')).reduce((n,e)=>n+Math.max(0,+e.value),0);
 document.querySelectorAll('.property').forEach((p,i)=>p.hidden=i!==room.selectedIndex);
 document.querySelector('#base').textContent=usd(base);
 document.querySelector('#sum').textContent=usd(total)+' estimated';
 document.querySelector('#split').textContent=usd(total/2)+' each';
 document.querySelector('#caption').textContent=document.title+' from ${seed.origin}, ${seed.startDate} to ${stay.checkOut}. We found '+usd(base)+' for nonstop round trips and a shared room at '+room.selectedOptions[0].textContent.split(' · $')[0]+'. Prices change. Check room fees and baggage before booking. Meals and transport extra.';
}
document.oninput=update;update();
</script></html>`;
}

