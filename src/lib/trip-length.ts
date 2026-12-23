// IATA codes grouped from https://ourairports.com/data/ (public domain, Dec 2026).
import airports from './trip-airports.json' with {type:'json'};
const ranges = {domestic:[2,5],near:[3,5],medium:[6,10],long:[9,14]} as const;
const regions = new Map<string,keyof typeof ranges>();
for (const key of Object.keys(ranges) as Array<keyof typeof ranges>) {
    for (const code of airports[key].split(' ')) regions.set(code,key);
}

// One range per existing origin request. Rotate by airport visit, not weekday.
export function searchWindow(day:number, poolSize:number, index:number) {
    const visit = Math.floor((day*2 + (index===0 && (day*2)%poolSize===poolSize-1 ? 1 : 0))/poolSize);
    const cycle = ['3,4','2,4','6,10','3,4','4,5','3,5','9,14','3,4','6,10','2,4','4,5'];
    return cycle[(visit+index*3)%cycle.length];
}

export function tripPriority(code:string|undefined, start?:string, end?:string) {
    if (!start || !end) return -1;
    const nights=(Date.parse(end)-Date.parse(start))/86400000;
    if (!Number.isInteger(nights) || nights<1) return -1;
    const region=regions.get(code || '');
    if (!region) return 0;
    const [min,max]=ranges[region];
    if (nights<min || nights>max) return -1;
    return region==='domestic' && (nights===3 || nights===4) ? 1 : 0;
}

