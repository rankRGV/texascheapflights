import test from 'node:test';
import assert from 'node:assert/strict';
import {load} from './test-helpers.mjs';

const now=Date.parse('2027-01-07T16:00:00Z');
const deal=(id,origin,destination,price,extra={})=>({id,origin,destination,price,airline:'Southwest',score:8,raw_title:'x',travel_dates:'2027-03-01 to 2027-03-05',sent_at:'2027-01-06T14:00:00Z',...extra});
const down="const r={data:null,error:new Error('down')};const q={select:()=>q,not:()=>q,order:()=>q,limit:async()=>r};export const supabase={from:()=>q};";
const lib=await load("export * from './src/lib/home-fares'",{supabase:down});

test('the map skips repeats, parks, unknown airports and long-haul prices',()=>{
  const {map}=lib.buildHomeFares([deal('1','MFE','Orlando',90),deal('2','MFE','Orlando',90),deal('3','MFE','Zion National Park',80),
    deal('4','JFK','Austin',50),deal('5','DFW','Hanoi, Vietnam',901),deal('6','MFE','Denver',0)],now);
  assert.deepEqual(map.map(x=>x.id),['1']);
});

test('a recent fare beats a cheaper old one, then price decides',()=>{
  const {map}=lib.buildHomeFares([deal('old','SAT','Miami',40,{sent_at:'2026-06-01T14:00:00Z'}),deal('b','SAT','Denver',120),deal('a','SAT','Memphis',98)],now);
  assert.deepEqual(map.map(x=>x.id),['a','b','old']);
});

test('the comparison uses only a recent average from Google',()=>{
  const avg=(p,a)=>({raw_title:`SCOUT FIND for $${p} (Google average $${a})`});
  const {proof}=lib.buildHomeFares([deal('none','SAT','Miami',40),deal('half','SAT','Denver',100,avg(100,200)),deal('best','LRD','Las Vegas',112,avg(112,395)),
    deal('stale','BRO','Orlando',50,{...avg(50,500),sent_at:'2026-10-01T14:00:00Z'})],now);
  assert.equal(proof.id,'best'); assert.equal(proof.avg,395);
  assert.equal(lib.buildHomeFares([deal('none','SAT','Miami',40)],now).proof,null);
});

test('the example email matches the weekly email rules',()=>{
  const {emails}=lib.buildHomeFares([deal('1','BRO','Orlando',158),deal('low','MFE','Tampa',90,{score:5}),deal('old','HRL','Austin',99,{sent_at:'2026-12-20T14:00:00Z'})],now);
  assert.deepEqual(emails.MFE.map(x=>x.id),['1']); assert.deepEqual(emails.MAF,[]);
});

test('a database failure gives an empty page, not an error',async()=>{
  assert.deepEqual(await lib.loadHomeFares(now),{ok:false,map:[],emails:{},proof:null});
});
