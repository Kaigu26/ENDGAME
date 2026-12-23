import {S,M,D,timerPair,stats,initial} from '../app/model.ts'
import assert from 'node:assert/strict'
import test from 'node:test'
const midnightIST=S+D
for(const [name,events,offset,misc,sleep] of [
 ['running at midnight',[[10,-45]],0,0],
 ['open after midnight',[[10,-45]],7,7],
 ['stopped at midnight',[[10,-45],[0,-15]],0,0],
 ['no activity for days',[],12,12],
 ['sleep restarted',[[6,10],[10,60],[6,70]],70,10,50],
 ['sleep after 5 minutes',[[6,10],[10,60],[6,70]],75,10,55],
 ['overnight sleep with pause',[[6,-60],[10,120],[6,140]],150,20,130],
 ['sleep stopped',[[6,10],[10,60],[6,70],[10,75]],80,5,55]
])test(name,()=>{
 const now=midnightIST+offset*M,rows=events.map(([kind,t],i)=>({kind,at:midnightIST+t*M,id:String(i),stamp:i+1}))
 const pair=timerPair(rows,now,S),daily=stats(rows,1,now,initial(S)).a
 if(sleep!==undefined){assert.equal(daily[6],sleep);assert.equal(pair.elapsed/M,sleep)}
 assert.equal(pair.misc/M,misc)
})
