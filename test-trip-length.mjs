import test from 'node:test';
import assert from 'node:assert/strict';
import {searchWindow,tripPriority} from './src/lib/trip-length.ts';
test('domestic, nearby and long-haul limits',()=>{
 for(const [code,min,max] of [['RSW',2,5],['FLL',2,5],['CUN',3,5],['SJU',3,5],['CDG',6,10],['GRU',6,10],['HND',9,14],['SYD',9,14]]){
  for(let n=1;n<=15;n++) assert.equal(tripPriority(code,'2027-02-01','2027-02-'+String(n+1).padStart(2,'0'))>=0,n>=min&&n<=max,code+' '+n);
 }
 assert.equal(tripPriority('MIA','2027-02-05','2027-02-08'),1);
});
test('every origin rotates through all durations and favors shorter trips',()=>{
 for(const size of [6,13])for(let index=0;index<size;index++){
  const windows=[];
  for(let d=0;d<11*size;d++)if([2*d%size,(2*d+1)%size].includes(index))windows.push(searchWindow(d,size,index));
  assert.equal(new Set(windows).size,6);
  assert.ok(windows.filter(w=>w.endsWith(',4')).length>=10);
 }
});
