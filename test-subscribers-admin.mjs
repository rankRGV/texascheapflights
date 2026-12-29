import test from 'node:test';
import assert from 'node:assert/strict';
import {load} from './test-helpers.mjs';

process.env.RESEND_API_KEY='x'; process.env.RESEND_AUDIENCE_ID='x';
const resend=`export class Resend { contacts={
  update:async p=>{globalThis.log.push(['update',p]);return globalThis.updateError?{data:null,error:globalThis.updateError}:{data:{},error:null}},
  create:async p=>{globalThis.log.push(['create',p]);return {data:{},error:null}}};
  emails={send:async()=>({data:{id:'1'},error:null})} }`;
const supabase=`export const supabase={from:()=>{const q=new Proxy({},{get:(_,k)=>k==='single'
  ?async()=>({data:{email:'a@b.co',magical_token:'tok',home_airport:'DFW',alert_scope:'statewide',max_price:null},error:null})
  :k==='then'?undefined:(...a)=>{if(k==='update'||k==='insert')globalThis.log.push(['db',a[0]]);return k==='insert'?Promise.resolve({error:null}):q}});return q}}`;
const post=(m,body)=>m.POST({request:new Request('https://localhost/',{method:'POST',body:JSON.stringify(body)})});
const reset=e=>{globalThis.log=[];globalThis.updateError=e;};

test('pausing and resuming alerts reaches the Resend list',async()=>{
  const m=await load("export * from './src/pages/api/update-preferences'",{resend,supabase});
  reset(); assert.equal((await post(m,{token:'tok',active:false})).status,200); assert.equal(log[0][1].unsubscribed,true);
  reset(); await post(m,{token:'tok',active:true}); assert.equal(log[0][1].unsubscribed,false);
  reset({name:'rate_limit_exceeded',message:'x'}); assert.equal((await post(m,{token:'tok',active:false})).status,500);
  assert.ok(!log.some(l=>l[0]==='db'),'not saved as paused when Resend refused');
  reset({name:'not_found',message:'x'}); assert.equal((await post(m,{token:'tok',active:false})).status,200);
  reset(); await post(m,{token:'tok',max_price:'300'}); assert.ok(!log.some(l=>'unsubscribed' in l[1]));
});
test('signing up again turns emails back on and keeps the saved scope',async()=>{
  const m=await load("export * from './src/pages/api/subscribe'",{resend,supabase});
  reset(); assert.equal((await post(m,{email:'a@b.co',airport:'dfw'})).status,200);
  assert.deepEqual(log.map(l=>l[0]),['update']); assert.equal(log[0][1].unsubscribed,false);
  assert.equal(log[0][1].properties.alert_scope,'statewide');
  reset({name:'not_found',message:'x'}); await post(m,{email:'a@b.co',airport:'dfw'});
  assert.deepEqual(log.map(l=>l[0]),['update','create']);
});
test('a signup that was not saved is an error, and a lost welcome email is not',async()=>{
  const down="const q=new Proxy({},{get:(_,k)=>k==='single'?async()=>({data:null,error:new Error('down')}):()=>q});export const supabase={from:()=>q}";
  reset(); const lost=await load("export * from './src/pages/api/subscribe'",{resend,supabase:down});
  assert.equal((await post(lost,{email:'a@b.co',airport:'dfw'})).status,503); assert.equal(log.length,0);
  const quiet=resend.replace("({data:{id:'1'},error:null})","({data:null,error:{message:'down'}})"); assert.notEqual(quiet,resend);
  const r=await post(await load("export * from './src/pages/api/subscribe'",{resend:quiet,supabase}),{email:'a@b.co',airport:'dfw'});
  assert.equal(r.status,200); assert.deepEqual(await r.json(),{success:true,subscriberRecorded:true,welcomeSent:false});
});
test('admin routes stay locked when no password is configured',async()=>{
  const mocks={supabase,'social-publisher':'export const publishDealToSocial=async()=>({skipped:false})'};
  const [block,social,discord]=await Promise.all(['blocklist','social-post','discord-social'].map(n=>load(`export * from './src/pages/api/admin/${n}'`,mocks)));
  const status=async pw=>{
    const cookies={get:()=>pw===undefined?undefined:{value:pw}}; const req=b=>new Request('https://localhost/',{method:'POST',body:b});
    const form=new FormData(); form.set('token',pw??''); form.set('dealId','1');
    return [(await block.POST({cookies,request:req('{"type":"airline","value":"x"}')})).status,(await social.POST({cookies,request:req('{"dealId":"1"}')})).status,
      (await discord.GET({url:new URL('https://localhost/?dealId=1&token='+(pw??''))})).status,(await discord.POST({request:req(form)})).status];
  };
  delete process.env.ADMIN_PASSWORD; reset();
  for(const pw of ['tcf-admin-2026','',undefined]) assert.deepEqual(await status(pw),[401,401,401,401]);
  process.env.ADMIN_PASSWORD='right';
  assert.deepEqual(await status('wrong'),[401,401,401,401]); assert.deepEqual(await status('right'),[200,200,200,200]);
});
