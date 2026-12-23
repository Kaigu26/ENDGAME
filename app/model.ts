export const D=86400000,M=60000,S=Date.parse('2024-10-22T00:00:00+05:30'),start=(d:number)=>S+d*D,day=(t:number)=>Math.floor((t-S)/D)
export type Row={id:string,at:number,kind:number,stamp:number}
export const labels=['Quant','Verbal','Words','Work','Jobs','Gym','Sleep','Lunch walk','Dinner walk','Social','Misc','GRE exam']
export type EventDay={date:string,note:string,study:number,social:number,holiday:boolean,rest:boolean}
export type Profile={removed?:{kind:number,from:string,until?:string}[],name:string,goal:string,begin:string,end:string,weekday:number,weekend:number,work:number,jobs:number,gym:number,sleep:number,walk:number,workDays:number[],gymDays:number[],weights:number[],custom:number[],special:EventDay[],reminder:number,from:number,to:number,backup:number}
export const dayKey=(t:number)=>new Date(t+330*M).toISOString().slice(0,10)
export const midnight=(date:string)=>Date.parse(date+'T00:00:00+05:30')
export const lengthOf=(p:Profile)=>(midnight(p.end)-midnight(p.begin))/D
export function initial(now:number):Profile{
 return {name:'GRE learner',goal:'GRE preparation',begin:dayKey(now),end:dayKey(now+30*D),weekday:480,weekend:720,work:300,jobs:0,gym:105,sleep:420,walk:12,workDays:[1,2,3,4,5],gymDays:[1,6,0],weights:[65,8,8,6,10,1.5,1.5],custom:[],special:[],reminder:0,from:7,to:22,backup:2}
}
export function valid(p:Profile){
 const int=(x:number,max=1440)=>Number.isInteger(x)&&x>=0&&x<=max
 const date=(x:string)=>typeof x==='string'&&/^20\d\d-\d\d-\d\d$/.test(x)&&Number.isFinite(midnight(x))&&dayKey(midnight(x))===x
 const text=(x:string)=>typeof x==='string'&&x.trim().length>0&&x.length<=60
 return !!p&&(p.removed===undefined||(Array.isArray(p.removed)&&p.removed.every(x=>x&&int(x.kind,111)&&date(x.from)&&(x.until===undefined||date(x.until)))))&&text(p.name)&&text(p.goal)&&date(p.begin)&&date(p.end)&&lengthOf(p)>0&&lengthOf(p)<=366&&
 [p.weekday,p.weekend,p.work,p.jobs,p.gym,p.sleep,p.walk].every(x=>int(x))&&[p.workDays,p.gymDays].every(a=>Array.isArray(a)&&a.length<=7&&a.every(x=>int(x,6)))&&
 Array.isArray(p.custom)&&p.custom.length<=100&&p.custom.every(x=>int(x))&&
 Array.isArray(p.weights)&&p.weights.length===7&&p.weights.every(x=>Number.isFinite(x)&&x>=0&&x<=100)&&p.weights[0]>0&&
 [0,15,30,60,120,180].includes(p.reminder)&&int(p.from,23)&&int(p.to,23)&&p.from<=p.to&&[1,2,4,6,12,24].includes(p.backup)&&
 Array.isArray(p.special)&&p.special.length<=366&&p.special.every(e=>e&&date(e.date)&&text(e.note)&&int(e.study)&&int(e.social)&&typeof e.holiday==='boolean'&&typeof e.rest==='boolean')&&new Set(p.special.map(e=>e.date)).size===p.special.length
}
export function removed(p:Profile,kind:number,date:string){
 return !!p.removed?.some(x=>x.kind===kind&&x.from<=date&&(!x.until||date<x.until))
}
export function plan(d:number,p:Profile){
 const t=midnight(p.begin)+d*D,w=new Date(t+330*M).getUTCDay(),weekend=w===0||w===6
 const exam=d===lengthOf(p),e=p.special.find(x=>x.date===dayKey(t))
 const gym=!exam&&!e?.rest&&p.gymDays.includes(w)
 const work=!exam&&!e?.holiday&&p.workDays.includes(w)?p.work:0
 return {note:exam?'GRE exam':e?.note||(weekend?'Weekend':'Weekday'),goals:[exam?0:e?.study??(weekend?p.weekend:p.weekday),work,p.jobs,gym?p.gym:0,p.sleep,p.walk,p.walk,e?.social||0,0,0,...p.custom],gym}
}
export function stats(rows:Row[],d:number,now:number,p:Profile){
 const base=midnight(p.begin)+d*D,l=d===-1?Math.max(base,rows[0]?.at??now):base,r=Math.min(base+D,now),a=Array(Math.max(12,rows.reduce((n,e)=>Math.max(n,e.kind+1),12))).fill(0)
 let curr=10,t=l
 for(const e of rows){if(e.at>=r)break;if(e.at>l){a[curr]+=(e.at-t)/M;t=e.at}curr=e.kind}
 if(r>t)a[curr]+=(r-t)/M
 let {goals:g,note}=plan(d,p),study=a[0]+a[1]+a[2],v=[study,...a.slice(3)]
 if(d===-1||d>lengthOf(p)){g.fill(0);note=d===-1?'Test day · Unscored':'Daily tracking · Unscored'}
 if(d>=0&&d<lengthOf(p)){
 for(let i=1;i<g.length;i++)if(removed(p,i+2,dayKey(base)))g[i]=0
 if([0,1,2].every(i=>removed(p,i,dayKey(base))))g[0]=0
 }
 let weights=p.weights,points=0,max=0
 weights.forEach((w,i)=>{if(g[i]){max+=w;points+=w*Math.min(1,v[i]/(i===5||i===6?Math.min(10,g[i]):g[i]))}})
 const free=1440-v.slice(g.length).reduce((s,x)=>s+x,0)-g.reduce((s,x,i)=>s+Math.max(x,v[i]||0),0)
 return {a,v,g,note,study,free,score:max?Math.round(100*points/max):0,scorable:max>0}
}

export function merge(...sets:Row[][]){
 const byId=new Map<string,Row>()
 for(const rows of sets)for(const r of rows){
   const old=byId.get(r.id)
   if(!old||old.stamp<=r.stamp)byId.set(r.id,r)
 }
 return [...byId.values()]
}
export function active(data:Row[],now:number){
 return data.filter(x=>x.kind>=0&&x.at<=now).sort((a,b)=>a.at-b.at||a.stamp-b.stamp||a.id.localeCompare(b.id))
}
export function editError(rows:Row[],edit:Row,t:number){
 if(!Number.isFinite(t)||t>Date.now())return 'Choose a past time.'
 // New switches and the automatic midnight reset both have an empty id.
 const i=edit.id ? rows.findIndex(x=>x.id===edit.id) : -1
 if(edit.id&&(i<0||rows[i].stamp!==edit.stamp))return 'This entry changed on another device. Reopen it in History.'
 if(i>=0&&(rows[i-1]?.at>=t||rows[i+1]?.at<=t))return 'Keep this switch between its neighbours. To log a different session, use Add switch.'
 if(rows.some(x=>x.id!==edit.id&&Math.floor(x.at/1000)===Math.floor(t/1000)))return 'A switch already exists at that second. Edit the existing row instead.'
 return ''
}
export function journal(key:string,storage:Storage){
 const prefix=key+'-pending-'
 function put(r:Row){storage.setItem(prefix+r.id+'-'+r.stamp,JSON.stringify(r))}
 function read(){
   const [stored,legacy]=JSON.parse(storage.getItem(key)||'[[],[]]') as [Row[],Row[]]
   for(const r of legacy)put(r)
   const queue:Row[]=[]
   for(let i=0;i<storage.length;i++){
     const k=storage.key(i)
     if(k?.startsWith(prefix)){const value=storage.getItem(k);if(value)queue.push(JSON.parse(value))}
   }
   return {stored,queue}
 }
 function commit(remote:Row[]){
   const {stored,queue}=read()
   const records=merge(stored,remote)
   storage.setItem(key,JSON.stringify([records,[]]))
   const seen=new Map(remote.map(r=>[r.id,r.stamp]))
   for(const r of queue)if((seen.get(r.id)??-1)>=r.stamp)storage.removeItem(prefix+r.id+'-'+r.stamp)
 }
 return {read,put,commit,prefix}
}

export const ist=(t:number)=>new Date(t+330*M).toISOString().replace('T',' ').slice(0,-1)
export const interval=120*M
export function archiveCsv(data:Row[],names:string[],until:number,begin=S){
 const records=active(data,until)
 const lines=['Activity,Start IST,End IST,Duration seconds,Status,As of IST,Switch ID']
 if(until>=begin&&!records.some(r=>r.at<=begin))records.unshift({kind:10,id:'',stamp:begin,at:begin})
 const quote=(s:string)=>'"'+(/^[\s]*[=+@-]/.test(s)?"'":"")+s.replace(/"/g,'""')+'"'
 records.forEach((r,i)=>{
 const next=records[i+1]
 const end=next?.at??until
 lines.push([quote(names[r.kind]??'Activity '+r.kind),ist(r.at),ist(end),((end-r.at)/1000).toFixed(3),next?'Complete':'Running',ist(until),quote(r.id)].join(','))
 })
 return '\uFEFF'+lines.join('\r\n')+'\r\n'
}
export const csvName=(t:number)=>'Endgame_'+ist(t).replace(/[:. ]/g,'-')+'_IST.csv'

export async function writeDue(dir:any,cfg:{last:number},rows:Row[],names:string[],now:number,save:(t:number)=>Promise<void>,period=interval,begin=S){
 let t=cfg.last?cfg.last+period:now
 let count=0
 while(t<=now&&count++<24){
 const name=csvName(t)
 const file=await dir.getFileHandle(name,{create:true})
 if((await file.getFile()).size===0){
 const stream=await file.createWritable()
 await stream.write(archiveCsv(rows,names,t,begin))
 await stream.close()
 }
 cfg.last=t
 await save(cfg.last)
 t+=period
 }
 return t
}

// Test sessions end at the start of the plan. Sleep continues overnight.
export function withPractice(data:Row[],now:number,enabled:boolean){
 const rows=active(data,now)
 if(!enabled||now<S)return rows
 const last=rows.filter(r=>r.at<=S).at(-1)
 if(!last||last.at<S-D||last.at===S||last.kind===6||last.kind===10)return rows
 return active([...rows,{at:S,kind:10,stamp:S,id:''}],now)
}

export function switchTo(current:number,tap:number){
 return tap===current?(tap===10?null:10):tap
}
export function timerPair(rows:Row[],now:number,idleStart:number){
 const todayStart=midnight(dayKey(now))
 const miscRunning=(rows.at(-1)?.kind??10)===10
 let activity:number|null=null,elapsed=0,misc=0,foundMisc=false
 for(let i=rows.length-1;i>=0;i--){
  const r=rows[i],duration=Math.max(0,(rows[i+1]?.at??now)-r.at)
  if(r.kind===10&&!foundMisc){misc=Math.max(0,(rows[i+1]?.at??now)-Math.max(todayStart,r.at));foundMisc=true}
  if(r.kind!==10&&activity===null){activity=r.kind;elapsed=duration}
  if(foundMisc&&activity!==null)break
 }
 if(!foundMisc)misc=Math.max(0,(rows[0]?.at??now)-Math.max(todayStart,idleStart))
 // Sleep is a daily total, including naps and excluding time awake.
 if(activity===6){
  elapsed=0
  for(let i=rows.length-1;i>=0;i--){
   const r=rows[i]
   if(r.kind===6)elapsed+=(rows[i+1]?.at??now)-Math.max(todayStart,r.at)
   if(r.at<=todayStart)break
  }
 }
 return {activity,elapsed,misc,miscRunning}
}

export type SharedDay={date:string,seconds:number,target:number,score:number|null}
export function sharedDays(p:Profile,rows:Row[],since:string,now:number){
 const result:SharedDay[]=[],begin=midnight(p.begin),today=dayKey(now)
 for(let i=0;i<lengthOf(p);i++){
  const date=dayKey(begin+i*D)
  if(date<since||date>today)continue
  const s=stats(rows,i,now,p)
  result.push({date,seconds:Math.floor(s.study*60+0.000001),target:s.g[0],score:date===today||!s.scorable?null:s.score})
 }
 return result
}
export function summarize(days:SharedDay[],today:string){
 let streak=0
 const current=days.find(x=>x.date===today)
 for(let i=days.length-1;i>=0;i--){
  const d=days[i]
  if(d.seconds>=60)streak++
  else if(d.date!==today)break
 }
 return {current,streak,total:days.reduce((n,d)=>n+d.seconds,0)}
}
export function ranking(me?:SharedDay,peer?:SharedDay){
 if(!me?.target||!peer?.target)return null
 return Math.sign(me.seconds*peer.target-peer.seconds*me.target)
}
