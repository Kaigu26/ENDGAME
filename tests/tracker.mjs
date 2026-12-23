import {original} from '../app/original.ts'
import test from 'node:test'
import assert from 'node:assert/strict'
import {D,M,S,stats,start,day,plan,merge,active,editError,journal} from '../app/model.ts'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import {transformSync} from 'esbuild'
const row=(kind,minute,id=String(minute),stamp=minute+1000)=>({kind,at:S+minute*M,id,stamp})
const calc=(r,d=0,now=start(d+1))=>stats(active(r,now),d,now,original())
test('IST boundary, exam calendar, session count and 193h',()=>{
 assert.equal(day(S-1),-1);assert.equal(day(S),0);assert.equal(day(Date.parse('2024-11-15T09:00:00+05:30')),24)
 const plans=Array.from({length:25},(_,i)=>plan(i,original()))
 assert.deepEqual(plans.flatMap((p,i)=>p.gym?[i]:[]),[4,5,6,11,12,13,18,19,20])
 assert.equal(plans.reduce((n,p)=>n+p.goals[0],0),193*60)
 assert.equal(calc([],4,start(4)).free,-9);assert.equal(calc([],6,start(6)).free,51);assert.equal(calc([],5,start(5)).free,111)
})
test('midnight carryover, sleep, late parties and exam cutoff',()=>{
 for(const [d,from,to] of [[3,18,2],[9,15,4]]){
 let r=[row(9,d*1440+from*60),row(6,(d+1)*1440+to*60),row(10,(d+1)*1440+(to+7)*60)]
 assert.equal(calc(r,d).a[9],(24-from)*60);assert.equal(calc(r,d+1).a[9],to*60);assert.equal(calc(r,d+1).a[6],420)
 }
 assert.equal(calc([row(6,-60),row(10,360)]).a[6],360)
 let r=[row(2,24*1440-60),row(11,24*1440+30)]
 assert.equal(calc(r,23).study,60);assert.equal(calc(r,24).study,30)
})
test('full scores, overtime, walks, uncategorized time',()=>{
 const r=[row(6,0),row(0,420),row(1,660),row(2,780),row(3,900),row(4,1230),row(7,1290),row(8,1300),row(10,1310)]
 let s=calc(r);assert.equal(s.score,100);assert.equal(s.study,480);assert.equal(s.a[3],330);assert.equal(s.a[10],130)
 assert.equal(calc([],0,S+123*M).a[10],123)
 assert.equal(calc([],1,S).a.reduce((a,b)=>a+b),0)
})
test('reject crossing, duplicate, stale and future edits',()=>{
 let t=Date.now()-3600000,r=[0,1,2].map(i=>({...row(i,i),at:t+i*M}))
 for(const at of [t-1,t,t+2*M,t+4*M,Date.now()+1])assert.ok(editError(r,r[1],at))
 assert.ok(editError(r,{...r[1],stamp:0},t+M))
 assert.equal(editError(r,r[1],t+M+1000),'')
})
test('independent offline tabs, reload, in-flight edits and stale response',()=>{
 const map=new Map(),storage={get length(){return map.size},key:i=>[...map.keys()][i],getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)}
 const a=journal('a',storage),b=journal('a',storage)
 const old=row(0,3),later=row(1,4),edited=row(2,5,old.id)
 storage.setItem('a',JSON.stringify([[old],[old]]))
 a.read();b.put(later);a.put(edited);b.commit([old])
 assert.deepEqual(merge(a.read().queue),[later,edited])
 a.commit([later,edited]);b.commit([old]);assert.equal(a.read().queue.length,0)
 assert.equal(a.read().stored.find(r=>r.id===old.id).kind,2)
 assert.equal(journal('other',storage).read().stored.length,0)
})
test('API SQL via isolated SQLite, retries, deletion, account separation and batch cap',async()=>{
 const db=new DatabaseSync(':memory:');db.exec(readFileSync('drizzle/0000_burly_hobgoblin.sql','utf8'))
 db.exec(readFileSync('drizzle/0001_wet_menace.sql','utf8'))
 const DB={prepare:q=>({bind:(...args)=>()=>({results:db.prepare(q).all(...args)})}),batch:xs=>xs.map(x=>x())}
 const js=transformSync(readFileSync('app/api/route.ts','utf8').replace(/^import .*$/gm,''),{loader:'ts',format:'cjs'}).code
 let userId='p'
 const post=Function('module','env','getChatGPTUser',js+';return module.exports.POST')({}, {DB},()=>userId?{userId}:null)
 const send=rows=>post(new Request('https://example.org/api',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(rows)}))
 const r=Array.from({length:118},(_,i)=>row(i%11,i))
 assert.equal((await send(r)).status,400)
 for(let i=0;i<118;i+=50)await send(r.slice(i,i+50))
 assert.equal((await (await send(r.slice(0,50))).json()).length,118)
 await send([row(-1,0,'0',5000)])
 assert.equal(active(await (await send([r[0]])).json(),S+D).length,117)
 userId='x';assert.deepEqual(await (await send([])).json(),[])
 const add=async name=>(await send({rows:[],add:name})).json()
 assert.deepEqual((await add('Jogging')).fields,[{kind:12,name:'Jogging'}])
 assert.equal((await add('JOGGING')).fields.length,1)
 assert.equal((await add('Bath')).fields[1].kind,13)
 const custom=await (await send({rows:[row(12,400)]})).json()
 assert.equal(custom.events[0].kind,12)
 userId='p'
 assert.deepEqual((await add('Football')).fields,[{kind:12,name:'Football'}])
 assert.equal((await add('')).events.some(x=>x.id==='400'),false)
 userId='';assert.equal((await send([])).status,401)
})
test('1000 random days, exact conservation of milliseconds and bounded scores',()=>{
 let seed=15;const rand=()=>seed=seed*16807%2147483647
 for(let i=0;i<1000;i++){
 const d=i%25,now=start(d)+rand()%D,r=Array.from({length:80},(_,j)=>({...row(rand()%12,j),at:start(d)+rand()%(D*2)-D/2}))
 const s=calc(r,d,now)
 assert.equal(Math.round(s.a.reduce((n,m)=>n+m,0)*M),now-start(d));assert.ok(s.a.every(n=>n>=0)&&s.score>=0&&s.score<=100)
 }
})
import {archiveCsv,csvName,interval,labels} from '../app/model.ts'
test('custom time stays separate and reduces budget without scoring',()=>{
 const rows=[row(12,0),row(10,30)]
 const s=calc(rows,0,S+30*M)
 assert.equal(s.v[10],30);assert.equal(s.study,0);assert.equal(s.free,126);assert.equal(s.score,0)
})
test('CSV escaping, IST, running cutoff and archived intervals',()=>{
 const r=[row(12,0),row(0,70),row(6,150)]
 const csv=archiveCsv(r,[...labels,'=Test,"quoted"'],S+interval)
 assert.ok(csv.includes("'=Test,"));assert.ok(csv.includes('""quoted""'))
 assert.ok(csv.includes('4200.000,Complete'));assert.ok(csv.includes('3000.000,Running'))
 assert.ok(!csv.includes('Sleep'));assert.ok(csvName(S+interval).includes('2024-10-22-02-00'))
})
import {writeDue} from '../app/model.ts'
test('two-hour archive catches up, keeps old files, resumes after a write failure',async()=>{
 const files=new Map(),cfg={last:0},data=[row(1,0)]
 let failed=false
 const dir={getFileHandle:async name=>({getFile:async()=>({size:files.get(name)?.length||0}),createWritable:async()=>({write:async csv=>{if(failed)throw Error('no access');files.set(name,csv)},close:async()=>{}})})}
 const run=t=>writeDue(dir,cfg,data,labels,t,async()=>{})
 assert.equal(await run(S),S+interval)
 await run(S+interval-1);assert.equal(files.size,1)
 await run(S+interval*4);assert.equal(files.size,5)
 const first=files.get(csvName(S));cfg.last=0;await run(S);assert.equal(files.get(csvName(S)),first)
 await run(S+interval*4);failed=true;await assert.rejects(run(S+interval*5));assert.equal(cfg.last,S+interval*4)
 failed=false;await run(S+interval*5);assert.equal(files.size,6)
})
import * as model from '../app/model.ts'
test('personal dates, exceptions, changing targets, gym days and weights',()=>{
 const p=model.initial(S)
 assert.ok(model.valid(p));assert.equal(p.special.length,0)
 p.workDays=[];p.gymDays=[2];p.custom=[35];p.weights=[100,0,0,0,0,0,0]
 p.special=[{date:p.begin,holiday:true,rest:true,note:'Study break',study:90,social:20}]
 assert.ok(model.valid(p))
 const s=stats([row(0,0)],0,S+45*M,p)
 assert.equal(s.score,50);assert.equal(s.g[3],0);assert.equal(s.g[10],35)
 assert.equal(s.free,1440-90-420-24-20-35)
 assert.ok(!model.valid({...p,end:p.begin}))
 assert.ok(!model.valid({...p,special:[...p.special,...p.special]}))
})
test('profile separation, partner consent, time bounds, one-use codes, revocation and stale edits',async()=>{
 const db=new DatabaseSync(':memory:')
 for(const f of ['0000_burly_hobgoblin','0001_wet_menace','0002_lowly_red_shift','0003_productive_hobgoblin'])db.exec(readFileSync('drizzle/'+f+'.sql','utf8'))
 const DB={prepare:q=>({bind:(...args)=>({first:()=>db.prepare(q).get(...args),run:()=>({meta:db.prepare(q).run(...args)}),all:()=>({results:db.prepare(q).all(...args)})})})}
 const js=transformSync(readFileSync('app/profile/route.ts','utf8').replace(/^import .*$/gm,''),{loader:'ts',format:'cjs'}).code
 let id='one',time=S
 const post=Function('module','env','getChatGPTUser','Date','original',...Object.keys(model),js+';return module.exports.POST')({}, {DB},()=>({userId:id,email:id+'@example.org'}),{now:()=>time},original,...Object.values(model))
 const send=async(account,body={})=>{id=account;return await (await post(new Request('https://example.org/profile',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({account,...body})}))).json()}
 const one=await send('one')
 assert.equal(one.partner,null)
 const save={action:'save',revision:1,config:{...one.config,name:'Test',jobs:71}}
 assert.equal((await send('one',save)).config.jobs,71);assert.ok((await send('one',save)).error)
 assert.equal((await send('two')).config.jobs,0)
 const invite=async()=>(await send('one',{action:'invite'})).partner.code
 let code=await invite()
 assert.ok((await send('one',{action:'join',code})).error)
 time+=D+5;assert.ok((await send('two',{action:'join',code})).error)
 code=await invite()
 assert.deepEqual((await send('two',{action:'join',code})).partner.days,[])
 assert.ok((await send('three',{action:'join',code})).error)
 db.prepare('INSERT INTO events VALUES (?,?,?,?,?)').run('one','a',S+D,0,S+D)
 db.prepare('INSERT INTO events VALUES (?,?,?,?,?)').run('one','b',S+D+90*M,10,S+D+90*M)
 time+=D
 const peer=(await send('two')).partner
 assert.equal(peer.days.length,1);assert.equal(peer.days[0].minutes,90)
 assert.deepEqual(Object.keys(peer.days[0]).sort(),['date','minutes','score'])
 assert.equal(peer.live,undefined)
 const opt=(user,enable=true,link=peer.link)=>send(user,{action:'live',enable,link})
 assert.equal((await opt('one')).partner.live,undefined)
 assert.equal((await send('two')).partner.theirs,true)
 assert.ok((await opt('three')).error)
 assert.ok((await opt('two',true,peer.link-1)).error)
 db.prepare('INSERT INTO events VALUES (?,?,?,?,?)').run('one','c',S+2*D,2,S+2*D)
 db.prepare('INSERT INTO events VALUES (?,?,?,?,?)').run('two','d',S+2*D,1,S+2*D)
 time+=37*M
 const live=(await opt('two')).partner.live
 assert.equal(live.length,2)
 assert.equal(live[0].seconds,5400)
 assert.equal(live[1].seconds,2220)
 assert.equal(live[1].score,null)
 assert.equal(live[1].target,480)
 assert.deepEqual(Object.keys(live[1]).sort(),['date','score','seconds','target'])
 time+=12000
 assert.equal((await send('one')).partner.live.at(-1).seconds,2232)
 assert.equal((await opt('one',false)).partner.live,undefined)
 assert.equal((await send('two')).partner.live,undefined)
 assert.equal((await send('two')).partner.days.length,1)
 assert.ok((await opt('one')).partner.live)
 await send('two',{action:'leave'})
 assert.equal((await send('one')).partner,null)
 assert.ok((await send('three',{action:'join',code})).error)
})
test('21 Oct practice excludes earlier idle time, splits at midnight and preserves sleep',()=>{
 const p=original(),now=S+15*M
 const rows=model.withPractice([row(0,-30),row(1,-10)],now,true)
 const test=stats(rows,-1,now,p)
 assert.equal(test.study,30);assert.equal(test.a[10],0);assert.equal(test.scorable,false)
 const real=stats(rows,0,now,p)
 assert.equal(real.a[10],15);assert.equal(real.study,0)
 assert.equal(stats(model.withPractice([row(6,-30)],now,true),0,now,p).a[6],15)
 assert.equal(stats(model.withPractice([row(1,-30)],now,false),0,now,p).study,15)
 assert.equal(stats(model.withPractice([row(0,-10),row(1,0)],now,true),0,now,p).study,15)
 assert.equal(stats([], -1,S-M,p).a[10],0)
})
test('removed activities retain history, resume after restoration and have no post-exam penalty',()=>{
 const p=original()
 p.removed=[{kind:3,from:'2024-10-23',until:'2024-10-25'}]
 assert.ok(model.valid(p))
 assert.equal(stats([],0,S,p).g[1],300)
 assert.equal(stats([row(3,1440)],1,S+D+90*M,p).v[1],90)
 assert.equal(stats([],1,S,p).g[1],0)
 assert.equal(stats([],3,S,p).g[1],300)
 const s=stats([row(2,25*1440)],25,S+25*D+32*M,p)
 assert.equal(s.study,32);assert.equal(s.scorable,false)
})
test('retapping an activity starts Misc, freezes activity, then selecting an activity freezes Misc',()=>{
 const entries=[row(0,0)]
 assert.equal(model.switchTo(0,0),10)
 entries.push(row(model.switchTo(0,0),12))
 for(const t of [13,32])assert.deepEqual(model.timerPair(entries,S+t*M,S),{activity:0,elapsed:12*M,misc:(t-12)*M,miscRunning:true})
 assert.equal(model.switchTo(10,10),null)
 entries.push(row(model.switchTo(10,1),35))
 for(const t of [36,49])assert.deepEqual(model.timerPair(entries,S+t*M,S),{activity:1,elapsed:(t-35)*M,misc:23*M,miscRunning:false})
 entries.push(row(0,50))
 assert.equal(model.timerPair(entries,S+51*M,S).misc,23*M)
 assert.equal(calc(entries,0,S+51*M).a[0],13)
 assert.equal(model.switchTo(12,12),10)
 assert.equal(model.timerPair([],S+M,S).activity,null)
})
test('every activity records to Today, history totals and reports with no doubled GRE hours',()=>{
 const p=original()
 for(const d of [-1,0,24,25]){
 const entries=Array.from({length:13},(_,kind)=>row(kind,d*1440+kind*2))
 const s=stats(entries,d,start(d)+26*M,p)
 for(let i=0;i<13;i++){
 assert.equal(s.a[i],2)
 if(i>2)assert.equal(s.v[i-2],2)
 }
 assert.equal(s.v[0],6)
 assert.equal(s.v.reduce((n,x)=>n+x,0),26)
 }
})

test('partner ranking, zero targets, midnight, streaks, plan boundaries',()=>{
 const a={date:'2024-10-22',seconds:3600,target:120,score:null}
 const b={...a,seconds:5400,target:240}
 assert.equal(model.ranking(a,b),1)
 assert.equal(model.ranking(b,a),-1)
 assert.equal(model.ranking(a,{...b,seconds:7200}),0)
 assert.equal(model.ranking(a,{...b,target:0}),null)
 assert.equal(model.ranking(undefined,b),null)
 const today='2024-10-23'
 const c={...a,date:today,seconds:0}
 assert.equal(model.summarize([a,c],today).streak,1)
 assert.equal(model.summarize([a,{...c,seconds:60}],today).streak,2)
 assert.equal(model.summarize([a,c,{...a,date:'2024-10-24'}],'2024-10-24').streak,1)
 assert.equal(model.sharedDays(original(),[], '2024-10-21',S-1).length,0)
 assert.equal(model.sharedDays(original(),[], '2024-10-21',S+25*D).length,24)
})

test('Add switch at 15:03 IST after a practice reset preserves later switches',async t=>{
 const {withPractice}=await import('../app/model.ts')
 const now=S+960*M
 t.mock.method(Date,'now',()=>now)
 const data=[row(0,-10),row(1,900),row(2,930)]
 const rows=withPractice(data,now,true)
 const draft={id:'',kind:10,at:S+720*M,stamp:0}
 const time=Date.parse('2024-10-22T15:03:00+05:30')
 assert.equal(editError(rows,draft,time),'')
 assert.match(editError(rows,draft,S+900*M),/already exists/)
 assert.match(editError(rows,data[1],S+931*M),/neighbours/)
 const result=withPractice([...data,{...draft,at:time,id:'misc'}],now,true)
 assert.deepEqual(result.slice(-3).map(r=>r.kind),[1,10,2])
 assert.equal(stats(result,0,now,original()).a[1],3)
})
