import assert from 'node:assert/strict';
import {build} from 'esbuild';
process.env.CRON_SECRET='test'; process.env.RESEND_AUDIENCE_ID='test';
const out = await build({stdin:{contents:"export * from './src/pages/api/admin/email-draft';export * from './src/lib/email-approval'",resolveDir:process.cwd()},bundle:true,format:'esm',platform:'node',write:false,define:{'import.meta.env':'{}'},plugins:[{name:'mock',setup(b){
 b.onResolve({filter:/\/(gemini|supabase|social-publisher)$|^resend$/},a=>({path:a.path,namespace:'mock'}));
 b.onLoad({filter:/.*/,namespace:'mock'},()=>({contents:'export const supabase=globalThis.db,Resend=globalThis.Client,parseEmailToDeal=null,publishDealToSocial=null'}))
}}]});
let saved, drafts=[];
const id='12345678-1234-1234-1234-123456789012';
globalThis.Client=class { broadcasts={create:async p=>{drafts.push(p);return {data:{id}}}} };
globalThis.db={from:()=>({select:()=>({eq:()=>({single:()=>({data:{origin:'DFW',destination:'Paris',price:500,booking_link:'https://example.org',travel_dates:'March 7'}})})})}),
storage:{from:()=>({upload:async(_,v)=>saved?{error:true}:(saved=v,{}),download:async()=>({data:new Blob([saved])}),update:async(_,v)=>{saved=v}})}};
const m=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].text).toString('base64'));
const url=m.approvalLink(id).match(/https:.*(?=\)$)/)[0];
const run=(method,link=url,approve='draft')=>m[method]({request:new Request(link,{method,body:method==='POST'?new URLSearchParams({approve}):undefined})});
assert.equal((await run('GET')).status,200);
assert.equal((await run('POST',url+'x')).status,403);
assert.equal((await run('POST',url,'no')).status,400);
assert.equal(drafts.length,0);
for(const r of await Promise.all([run('POST'),run('POST')])) assert.ok([303,409].includes(r.status));
assert.equal((await run('POST')).status,303);
assert.equal(drafts.length,1);
assert.equal(drafts[0].send,false);
assert.match(drafts[0].html,/March 7/);
assert.match(drafts[0].html,/token=\{\{\{contact\.magical_token\}\}\}/);
assert.match((await run('GET')).headers.get('Content-Security-Policy'),/form-action 'self' https:\/\/resend\.com/);
console.log('Approval tests passed');
