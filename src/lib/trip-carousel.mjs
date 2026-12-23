import {tripLogo} from './trip-logo.mjs';
import {escape} from './trip-guide.mjs';

// Self-contained review file. No tracking, outbound requests or publishing controls.
export function carousel(draft) {
    const {flight,seed,stay,hotels,flags}=draft;
    const room=hotels.find(h=>h.combinedUSD);
    if (!room || flags.length) throw Error('Incomplete quote');
    const usd=n=>n.toLocaleString('en-US',{style:'currency',currency:'USD',maximumFractionDigits:2,minimumFractionDigits:0});
    const slides=[
        [seed.origin+' → '+seed.airport,seed.destination,stay.nights+' nights for two','Flights + room from '+usd(room.combinedUSD)+' in this search'],
        ['01 / Take off',usd(flight.roundTripUSD),'Nonstop for two','Round trip · '+seed.startDate+' to '+seed.endDate],
        ['02 / Check in',usd(room.afterTaxUSD),room.name,stay.nights+' nights with taxes · '+stay.checkIn+' to '+stay.checkOut],
        ['03 / Split it',usd(room.combinedUSD/2),'Per person sharing one room',usd(room.combinedUSD)+' for both · flights and hotel only'],
        ['04 / Save the dates',seed.origin+' → '+seed.airport,seed.startDate+' to '+seed.endDate,'Recheck prices, baggage and hotel fees. Meals and rides extra.']
    ];
    return `<!doctype html><html lang=en><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1">
<title>Private motion draft · ${escape(seed.destination)}</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#050a14;color:#eff5ff;font:16px system-ui;display:grid;justify-items:center}
main{width:min(100vw,560px);container-type:inline-size}article{position:relative;isolation:isolate;aspect-ratio:4/5;background:radial-gradient(ellipse at 90% 10%,#21496c,transparent 62%),#101f32;overflow:hidden;padding:7cqw;display:flex;flex-direction:column;justify-content:space-between}
header,footer,small{font:bold 2.6cqw system-ui;letter-spacing:.12em;text-transform:uppercase}small,b{color:#d4a843}h1{font:bold 13cqw/1 system-ui;letter-spacing:-.06em;margin:4cqw 0;overflow-wrap:anywhere;text-wrap:balance}h2{font:600 5.6cqw/1.15 system-ui;margin:0}p{font-size:3.7cqw;color:#c4d2e4}footer{font-size:2.2cqw;line-height:1.6}svg{position:absolute;top:14%;left:0;width:100%;z-index:-1}path{stroke-dasharray:600;animation:fly 3s ease-out both}section{animation:rise .65s ease-out both}nav{display:flex;gap:8px;padding:12px}button{background:#142337;color:white;border:1px solid #49617b;padding:12px;border-radius:8px;flex:1;cursor:pointer}
@keyframes fly{from{stroke-dashoffset:600}to{stroke-dashoffset:0}}@keyframes rise{from{opacity:0;transform:translateY(24px)}}@media(prefers-reduced-motion:reduce){section,path{animation:none}}
</style><main><article><header style="display:flex;align-items:center;justify-content:space-between"><img src="${tripLogo}" alt="Texas Cheap Flights" style="width:38%"/><b>PRIVATE DRAFT</b></header>
<svg viewBox="0 0 500 125"><path d="M-10 110 Q220 -60 510 86" fill="none" stroke="#d4a843" stroke-width="2"/><circle cx="365" cy="32" r="5" fill="#d4a843"/></svg>
${slides.map(([tag,title,sub,detail],i)=>`<section ${i?'hidden':''}><small>${escape(tag)}</small><h1>${escape(title)}</h1><h2>${escape(sub)}</h2><p>${escape(detail)}</p></section>`).join('')}
<footer>Google Flights + Hotels via SerpApi<br>${escape(draft.hotelObserved)} · Prices may change　<b id=count>1 / 5</b></footer></article>
<nav><button>Previous</button><button>Pause</button><button>Next</button></nav></main>
<script>
const cards=[...document.querySelectorAll('section')],buttons=document.querySelectorAll('button');
let i=0,timer;
function move(n){cards[i].hidden=true;i=(i+n+cards.length)%cards.length;cards[i].hidden=false;document.querySelector('#count').textContent=(i+1)+' / '+cards.length}
function play(on){clearInterval(timer);timer=on?setInterval(()=>move(1),4800):null;buttons[1].textContent=on?'Pause':'Play'}
buttons[0].onclick=()=>{play(false);move(-1)};buttons[1].onclick=()=>play(!timer);buttons[2].onclick=()=>{play(false);move(1)};
play(!matchMedia('(prefers-reduced-motion: reduce)').matches)
</script></html>`;
}
