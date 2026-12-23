import {createClient} from '@supabase/supabase-js';
import {existsSync,mkdirSync,writeFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {resolve} from 'node:path';

const root=resolve('private-reels');
const {storage}=createClient(process.env.SUPABASE_URL.trim(),process.env.SUPABASE_SERVICE_KEY.trim());
const bucket='private-trip-research';
if ((await storage.getBucket(bucket)).data?.public!==false) throw Error('Private storage required');
const store=storage.from(bucket);
const {data,error}=await store.list('drafts',{limit:100,sortBy:{column:'name',order:'desc'}});
if(error) throw Error('Unable to list drafts');
for(const row of data){
    if(!/^\d{4}-\d\d-\d\d-[A-Z]{3}_[A-Z]{3}_\d{4}-\d\d-\d\d_\d{4}-\d\d-\d\d\.json$/.test(row.name))continue;
    if(Date.now()-Date.parse(row.created_at)>86400000) continue;
    const output=resolve(root,'output',row.name.replace('.json','.mp4'));
    if(existsSync(output))continue;
    const file=await store.download('drafts/'+row.name);
    if(file.error) throw Error('Cannot read private quote');
    const draft=JSON.parse(await file.data.text());
    if(!draft.draftOnly || draft.flags.length || !draft.hotels.some(h=>h.combinedUSD))continue;
    const {airport,destination}=draft.seed;
    if(!/^[A-Z]{3}$/.test(airport))continue;
    const dir=resolve(root,'footage',airport);
    mkdirSync(dir,{recursive:true});
    const shots=resolve(dir,'shots.json');
    if(!existsSync(shots)){
        writeFileSync(resolve(dir,'request.txt'),[destination,airport,'Five verified local clips, each at least 5 seconds. Keep source and license details.',
          ...['skyline','arrival','downtown','landmark','sunset'].map(scene=>'https://www.pexels.com/search/videos/'+encodeURIComponent(destination+' '+scene)+'/')].join('\n'));
        console.log('Awaiting footage',airport);
        continue;
    }
    mkdirSync(resolve(root,'output'),{recursive:true});
    const input=resolve(root,row.name);
    writeFileSync(input,JSON.stringify(draft));
    const result=spawnSync(process.env.REEL_PYTHON||'python',['-X','utf8','scripts/trip-reel.py',input,shots,output],{stdio:'inherit'});
    if(result.status!==0) throw Error('Private render failed');
    console.log('Rendered',row.name);
    break;
}
