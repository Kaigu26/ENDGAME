'use client'
import {useEffect,useState,useRef} from 'react'
import {Minus,Settings,Calculator,BookOpen,Languages,BriefcaseBusiness,Send,Dumbbell,Moon,Footprints,Users,Ellipsis,GraduationCap,Mountain,Timer,ChartNoAxesColumn,History,Check,Plus,Pencil,Undo2,X,Square,CloudCheck} from 'lucide-react'
import {timerPair,switchTo,withPractice,editError,journal,merge,M,D,S,start,day,stats,labels as defaults,Row} from './model'
import {PartnerBoard} from './partner'
import {Preferences,Pair} from './preferences'
import {removed,Profile,lengthOf,midnight,dayKey} from './model'
import {Archives} from './archive'
const icons=[Calculator,BookOpen,Languages,BriefcaseBusiness,Send,Dumbbell,Moon,Footprints,Footprints,Users,Ellipsis,GraduationCap]
const colors=['#166e5b','#166e5b','#166e5b','#4169ad','#98538a','#c16729','#7156ab','#208392','#208392','#bb5062','#627073','#18695c']
const pad=(x:number)=>String(x).padStart(2,'0'),clock=(x:number)=>[Math.floor(x/3600),Math.floor(x/60)%60,x%60].map(pad).join(':')
const dur=(n:number)=>{
 const seconds=Math.floor(Math.abs(n)*60+0.000001)
 if(n===0)return '0m'
 const sign=n<0?'−':''
 if(!seconds)return sign+'<1s'
 const hours=Math.floor(seconds/3600),minutes=Math.floor(seconds/60)%60,remainder=seconds%60
 return sign+[hours&&hours+'h',minutes&&minutes+'m',remainder&&remainder+'s'].filter(Boolean).join(' ')
}
const date=(i:number)=>new Date(start(i)).toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short',timeZone:'Asia/Kolkata'})
const local=(t:number)=>new Date(t+330*M).toISOString().slice(0,19)

function Peaks(){return <svg className="art" viewBox="0 0 600 300" preserveAspectRatio="none" aria-hidden="true">
<defs><linearGradient id="sky" x2="0" y2="1"><stop stopColor="#103d41"/><stop offset=".65" stopColor="#70ab98"/><stop offset="1" stopColor="#ffc98b"/></linearGradient><linearGradient id="fade"><stop stopColor="#093333"/><stop offset=".7" stopColor="#093333" stopOpacity="0"/></linearGradient></defs>
<rect width="600" height="300" fill="url(#sky)"/>{Array.from({length:25},(_,i)=>i).map(i=><circle key={i} cx={i*71%600} cy={i*37%115} r={i%2+.5} fill="#fff8"/>)}
<circle cx="443" cy="120" r="58" fill="#ffdc98"/><path fill="#60988b" d="M0 230L240 138 300 168 365 124 450 180 557 89 600 112V300H0"/>
<path fill="#367670" d="M0 190L200 160 264 184 379 89 410 122 425 128 495 195 600 150V300H0"/>
<path fill="#c9e2cd" d="M310 146L379 89 410 122 425 128 451 154 402 128 409 140 378 105 354 139 360 117"/>
<path fill="#205552" d="M0 180L235 130 370 212 425 223 535 162 600 115V300H0"/>
<path fill="#0c3939" d="M0 150Q200 140 390 257L600 183V300H0"/>
{Array.from({length:58},(_,i)=><path key={i} fill="#092f30" transform={'translate('+(310+i*5.3)+' '+(299-i*1.9)+') scale('+(0.25+i%7*.075+i*.009)+')'} d="M0 -65L-9 -38H-5L-14 -22H-8L-17 2H17L8 -22H14L5 -38H9Z"/>)}
<rect width="600" height="300" fill="url(#fade)"/></svg>}
export default function Tracker({owner,seed,practice}:{owner:string,seed:Profile,practice:boolean}){
 const [now,N]=useState(0),[data,set]=useState<Row[]>([]),[tab,T]=useState(0),[status,F]=useState('Connecting'),[edit,E]=useState<Row|null>(null),[range,R]=useState(0),[selected,B]=useState(-2)
 const key='endgame2-'+owner,cache=useRef<Row[]>([]),pending=useRef<Row[]>([]),busy=useRef(false)
 const [labels,rename]=useState(defaults),[adding,add]=useState(false),[saving,wait]=useState(false),[warning,warn]=useState(''),[synced,mark]=useState(0)
 function applyFields(fields:{kind:number,name:string}[]){
 const next=[...defaults]
 for(const f of fields)next[f.kind]=f.name
 rename(old=>old.length>next.length?old:next)
 try{localStorage.setItem(key+'-names',JSON.stringify(next))}catch{}
 }
 async function createField(name:string){
 name=name.trim().replace(/\s+/g,' ')
 if(!name||labels.some(l=>l.toLowerCase()===name.toLowerCase()))return warn('Enter a new activity name.')
 if(labels.length>=112)return warn('You have reached 100 personal activities.')
 wait(true)
 try{
 const res=await fetch('/api',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({account:owner,rows:[],add:name})})
 if(!res.ok)throw Error()
 const {fields}=await res.json() as {fields:{name:string,kind:number}[]}
 if(!fields.some((x:any)=>x.name.toLowerCase()===name.toLowerCase()))throw Error()
 applyFields(fields);add(false);sync()
 }catch{warn('Unable to save. Check your connection and sign-in, then retry.')}finally{wait(false)}
 }
 const [saved,savedAt]=useState(false),[profile,setProfile]=useState(seed),[revision,version]=useState(0),[pair,partner]=useState<Pair>(null),[online,connected]=useState(false),[remind,ping]=useState(false)
 const [checked,checkedAt]=useState(0)
 const profileRef=useRef(0),profileSeq=useRef(0)
 async function preferences(b:any={}){
 const seq=++profileSeq.current
 try{
 const res=await fetch('/profile',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...b,account:owner}),signal:AbortSignal.timeout(10000)})
 const result=await res.json() as any
 if(!res.ok)throw new Error(result.error||'Sign in again to save settings.')
 if(result.revision>=profileRef.current){
 profileRef.current=result.revision;version(result.revision);setProfile(result.config)
 try{localStorage.setItem(key+'-profile',JSON.stringify(result.config))}catch{}
 }
 if(b.action==='save')savedAt(true);if(seq===profileSeq.current){partner(result.partner);checkedAt(Date.now())}
 connected(true)
 }catch(e){if(!b.action)connected(false);else throw e}
 }
 useEffect(()=>{
 try{const prev=localStorage.getItem(key+'-profile');if(prev)setProfile(JSON.parse(prev))}catch{}
 preferences()
 const timer=setInterval(()=>{if(!document.hidden)preferences()},tab===4?12000:45000)
 const refreshProfile=()=>{if(!document.hidden)preferences()}
 document.addEventListener('visibilitychange',refreshProfile)
 return()=>{clearInterval(timer);document.removeEventListener('visibilitychange',refreshProfile)}
 },[tab===4])
 const base=midnight(profile.begin),end=lengthOf(profile)
 const days=Array.from({length:end+1},(_,i)=>i)
 const start=(i:number)=>base+i*D,day=(t:number)=>Math.floor((t-base)/D)
 const date=(i:number)=>new Date(start(i)).toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short',timeZone:'Asia/Kolkata'})
 useEffect(()=>{
 if(!profile.reminder){ping(false);return}
 function check(){
 const t=Date.now(),mins=Math.floor((t-start(day(t)))/M),offset=mins-profile.from*60
 if(document.hidden||day(t)<0||day(t)>=end||offset<0||mins>profile.to*60||offset%profile.reminder!==0)return
 const token=String(Math.floor(t/M))
 try{if(localStorage.getItem(key+'-alert')===token)return;localStorage.setItem(key+'-alert',token)}catch{}
 ping(true)
 }
 check();const id=setInterval(check,10000);return()=>clearInterval(id)
 },[profile.reminder,profile.from,profile.to,base,end])
 const conflict=useRef(false)
 function refresh(){
  try{
   const {stored,queue}=journal(key,localStorage).read()
   pending.current=merge(pending.current,queue)
   cache.current=merge(cache.current,stored,pending.current)
   set(cache.current)
  }catch{F('Local save unavailable')}
 }
 async function sync(){
 if(busy.current)return
 busy.current=true;let ok=false
 refresh()
 const batch=pending.current.slice(0,50)
 try{
 const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),10000)
 const res=await fetch('/api',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({account:owner,rows:batch}),signal:controller.signal,keepalive:true}).finally(()=>clearTimeout(timeout))
 if(res.status===401){F(owner==='preview'?'Local preview':'Sign in again · unsynced');return}
 if(!res.ok)throw Error()
 const {events:remote,fields}:{events:Row[],fields:{kind:number,name:string}[]}=await res.json()
 applyFields(fields)
 const byId=new Map(remote.map(r=>[r.id,r]))
 for(const r of batch){
  const saved=byId.get(r.id)
  if(!saved||saved.stamp<r.stamp)throw Error()
  if(saved.at!==r.at||saved.kind!==r.kind)conflict.current=true
 }
 pending.current=pending.current.filter(r=>!batch.includes(r))
 cache.current=merge(cache.current,remote,pending.current)
 set(cache.current)
 try{journal(key,localStorage).commit(remote);refresh()}catch{F('Synced · local save unavailable');return}
 ok=true;if(!pending.current.length)mark(Date.now());F(pending.current.length?'Saving':conflict.current?'Conflict · check History':'Synced')
 }catch{F(owner==='preview'?'Local preview':'Offline · retrying')}finally{busy.current=false;if(ok&&pending.current.length)setTimeout(sync,300)}
 }
 useEffect(()=>{
 try{const saved=JSON.parse(localStorage.getItem(key+'-names')||'null');if(Array.isArray(saved))rename(saved)}catch{}
 refresh()
 function resume(){N(Date.now());sync()}
 function update(e:StorageEvent){if(e.key?.startsWith(key+'-pending-')&&e.newValue){refresh();resume()}}
 resume();let tick=setInterval(()=>N(Date.now()),1000),poll=setInterval(()=>{if(!document.hidden||Date.now()-lastPoll>60000){lastPoll=Date.now();resume()}},12000),lastPoll=Date.now()
 window.addEventListener('storage',update);window.addEventListener('online',resume);document.addEventListener('visibilitychange',resume)
 return ()=>{clearInterval(tick);clearInterval(poll);window.removeEventListener('storage',update);window.removeEventListener('online',resume);document.removeEventListener('visibilitychange',resume)}
 },[])
 function change(kind:number,at=Date.now(),id=crypto.randomUUID() as string){
 const r={id,kind,at,stamp:Math.max(Date.now(),(cache.current.find(x=>x.id===id)?.stamp??0)+1)}
 try{journal(key,localStorage).put(r)}catch{alert('Local storage unavailable. Keep this window open until the switch syncs.')}
 pending.current=merge(pending.current,[r]);cache.current=merge(cache.current,[r]);set(cache.current);N(Date.now());F('Saving');E(null);sync()
 }
 if(!now)return <main>Opening Endgame…</main>
 async function removeTile(i:number){
 if(!online||!revision)return alert('Connect to save activity changes.')
 const note=i===10?'Misc still catches gaps automatically.':i===k?'Your running session will end and Misc will start.':'You can restore it in Settings.'
 if(!confirm('Are you sure you want to remove “'+labels[i]+'” from your tracker?\n\nPast entries stay in History. '+note))return
 try{
 await preferences({action:'save',revision,config:{...profile,removed:[...profile.removed||[],{kind:i,from:dayKey(Date.now())}]}})
 if(i===k&&i!==10)change(10)
 }catch(e:any){alert(e.message)}
 }
 const test=practice&&base===S
 const rows=withPractice(data,now,test),last=rows.at(-1),k=last?.kind??10
 const today=day(now),d=Math.max(test?-1:0,today),limit=Math.max(end,d)
 const sel=tab===2&&range===1?Math.min(end-1,Math.max(0,selected===-2?d:selected)):Math.max(test?-1:0,Math.min(limit,selected===-2?d:selected))
 const all=days.map(i=>stats(rows,i,now,profile))
 if(d>end)all[d]=stats(rows,d,now,profile)
 if(sel>end&&d!==sel)all[sel]=stats(rows,sel,now,profile)
 if(test)all[-1]=stats(rows,-1,now,profile)
 const todayStats=all[d],{v,g,a,free,note}=todayStats
 const practiceDay=sel===-1&&range===0,after=sel>end&&range===0
 const group=range===0?[sel]:range===1?days.filter(i=>Math.floor(i/7)===Math.floor(Math.min(sel,end-1)/7)&&i<end):days
 const sum=(ids:number[],f:(s:typeof todayStats)=>number)=>ids.reduce((n,i)=>n+f(all[i]),0)
 const prep=days.slice(0,end),goal=sum(prep,s=>s.g[0]),done=sum(prep,s=>s.study),scored=group.filter(i=>i<=today&&i<end&&all[i].scorable)
 const score=scored.length?Math.round(sum(scored,s=>s.score)/scored.length):null
 function bar(n:number,target:number){return <div className="bar"><i style={{width:Math.min(100,target?n/target*100:0)+'%'}}/></div>}
 function metrics(ids:number[]){
 const live=tab===0&&d===today
 const breakdown=tab===0?labels.slice(0,3).map((label,index)=>{
 const minutes=sum(ids,s=>s.a[index])
 if(!minutes&&removed(profile,index,dayKey(now))&&index!==k)return null
 return <div className={'line subject'+(live&&index===k?' tracking':'')} key={index}><span>{label}</span><b>{dur(minutes)}</b></div>
 }):null
 return ['GRE study','Work','Job applications','Gym','Sleep','Lunch walk','Dinner walk','Social','Miscellaneous','Exam',...labels.slice(12)].map((name,i)=>{
 const n=sum(range===2&&tab===2&&i===0?prep:ids,s=>s.v[i]||0),target=sum(ids,s=>s.g[i]||0)
 const running=live&&i>0&&k===i+2
 return (n||target||i===8||running||(tab===0&&i===0))?<div className="metric" key={i}><div className={'line'+(running?' tracking':'')}><span>{name}</span><b>{dur(n)} {target>0&&<small>/ {dur(target)}</small>}</b></div>{target>0&&bar(n,target)}{i===0&&breakdown&&<div className="subjects">{breakdown}</div>}</div>:null
 })
 }
 const {activity,elapsed,misc,miscRunning}=timerPair(rows,now,test?(rows[0]?.at??now):base)
 const Active=activity===null?Timer:icons[activity]||Timer
 const currentName=activity===null?'None yet':labels[activity]||'Custom activity'
 function tapTile(i:number){
 const target=switchTo(k,i)
 if(target!==null)change(target)
 }
 const picker=<select aria-label="Report date" value={sel} onChange={e=>B(+e.target.value)}>{test&&(tab===1||range===0)&&<option value={-1}>{date(-1)} · Test</option>}{Array.from({length:limit+1},(_,i)=>i).filter(i=>tab!==2||range!==1||i<end).map(i=><option key={i} value={i}>{date(i)}</option>)}</select>
 const longRun=last&&now-last.at>[240,240,180,480,180,150,600,25,25,840,Infinity,300][k]*M
 const logRows=rows.filter(e=>day(e.at)===sel),prior=rows.filter(e=>e.at<start(sel)).at(-1)
 return <><header><div className="line wrap"><strong><Mountain/> Endgame</strong><nav>{['Timer','History','Reports','Partner','Settings'].map((x,j)=>{const i=[0,1,2,4,3][j],Icon=[Timer,History,ChartNoAxesColumn,Settings,Users][i];return <button key={x} className={tab===i?'on':''} onClick={()=>{T(i);B(-2);if(i===2)R(0);savedAt(false);if(i===3)preferences()}}><Icon/>{x}</button>})}</nav><small><CloudCheck size={17}/>{status}</small></div></header>
 <main className="wrap"><div className="line heading"><h1>{['Activity timer','Activity history','Report cards','Settings','Study partners'][tab]}</h1><small>{date(today)} · IST</small></div>
 {remind&&<article className="line" role="alert">Still tracking {labels[k]}? Check your current activity.<button onClick={()=>ping(false)}>Got it</button></article>}
 {tab===3&&saved&&<p className="hint" role="status">Plan saved. Reports updated.</p>} {tab===4?<PartnerBoard pair={pair} online={online} checked={checked} now={now} profile={profile} rows={rows} request={preferences} settings={()=>{T(3);setTimeout(()=>document.getElementById('partner')?.scrollIntoView(),80)}}/>:tab===3?(revision||owner==='preview'?<Preferences key={revision} revision={revision} names={labels} value={profile} pair={pair} request={preferences} online={online}/>:<article>Connecting to settings…<button onClick={()=>preferences()}>Retry</button></article>):tab===0?<div className="grid"><section>
 <div className="hero"><Peaks/><div className="front"><div className="dual">
 <div className={miscRunning?'watch':'watch running'}>
 <div className="live">{!miscRunning&&<i/>}{miscRunning?'Last activity':'Current activity'}</div>
 <h2><Active/>{currentName}</h2><div className="clock">{clock(Math.floor(elapsed/1000))}</div>
 </div>
 <div className={miscRunning?'watch running':'watch'}>
 <div className="live">{miscRunning&&<i/>}{miscRunning?'Running':'Stopped'}</div>
 <h2><Ellipsis/>Misc</h2><div className="clock">{clock(Math.floor(misc/1000))}</div>
 </div></div>
  <div className="actions">{k!==10&&<button onClick={()=>change(10)}><Square size={15}/>Stop</button>}<button onClick={()=>E(last||{id:'',at:now,kind:k,stamp:0})}><Pencil size={15}/>Edit start</button>{last?.id&&<button title="Undo switch" aria-label="Undo switch" onClick={()=>{if(confirm('Remove the latest switch?'))change(-1,last.at,last.id)}}><Undo2 size={17}/></button>}</div></div></div>
 {longRun&&<article role="status">Still tracking {labels[k]||"Custom activity"}? If you missed a switch, add it in History. The timer keeps running.<button onClick={()=>{B(d);T(1)}}>Review history</button></article>}
 <article><div className="line"><h2>Switch activity</h2><small>{miscRunning?'Tap to start':'Tap again for Misc'}</small></div><div className="tiles">{labels.map((name,i)=>{let Icon=icons[i]||Timer;return (i===11&&today!==end)||removed(profile,i,dayKey(now))?null:<div className="tile" key={i}><button aria-pressed={k===i} title={k===i&&i!==10?"Stop and start Misc":name} onClick={()=>tapTile(i)}><Icon color={colors[i]||"#166e5b"}/>{name}{i===k&&<Check size={15}/>}</button><button className="minus" aria-label={'Remove '+name} title={'Remove '+name} onClick={()=>removeTile(i)}><Minus/></button></div>})}<button className="addfield" onClick={()=>{warn('');add(true)}}><Plus/>Add activity</button></div></article>
 </section><section><article><div className="line"><h2>{profile.name} · {profile.goal}</h2><small>{date(end)}</small></div><h3>{dur(done)} <small>of {dur(goal)}</small></h3>{bar(done,goal)}<p>{d===-1?'Live practice until midnight IST. Sleep continues. Other tests stop automatically.':today<0?'Starts '+date(0):today>=end?'Preparation complete':end-d+' prep days left, including today'}</p></article>
 <article><div className="line"><h2>{d===-1?'Today':today<0?'Tomorrow':'Today'}</h2><small>{note}</small></div>{metrics([d])}<p className="hint">{d===-1?'Testing starts with your first switch. Check History or Reports to review it.':free<0?'Over budget by '+dur(-free)+'. Sleep stays. Adjust the plan.':dur(free)+' left after remaining targets.'} {d>=0&&d<end&&g[1]>0&&v[1]>g[1]?'Overtime '+dur(v[1]-g[1])+'.':''}</p></article></section></div>
 :tab===1?<article><div className="line">{picker}<button disabled={sel>today} onClick={()=>E({id:'',kind:10,at:Math.min(now,start(sel)+12*60*M),stamp:0})}><Plus/>Add switch</button></div><p>Each switch runs until the next one. Tap a row to correct it. <a href="#archive">CSV backups</a></p>
 {sel<=today&&<>{[...(sel!==-1&&(!logRows.length||logRows[0].at>start(sel))?[{id:'',kind:prior?.kind??10,at:start(sel),stamp:0}]:[]),...logRows].map((e,i,arr)=><button className="entry" key={e.id} onClick={()=>E(e)}><span>{local(e.at).slice(11,19)}</span>{labels[e.kind]||"Custom activity"}<small>{dur(((arr[i+1]?.at??Math.min(now,start(sel+1)))-e.at)/M)}</small><Pencil size={16}/></button>).reverse()}</>}</article>
 :<><div className="line filters"><div>{['Day','Week','Final'].map((x,i)=><button key={x} className={range===i?'on':''} onClick={()=>{R(i);if(i===1&&(sel>=end||sel<0))B(sel<0?0:end-1)}}>{x}</button>)}</div>{range!==2&&picker}</div>
 <div className="grid"><section><article><div className="line"><h2>{date(group[0])}{range>0?' – '+date(group.at(-1)!):''}</h2><small>{range===0?all[sel].note:'IST'}</small></div>
 <h3>{after?'Daily tracking':practiceDay?'Test day':score===null?sel===end&&!range?'Exam day':'Upcoming':score+' / 100'}</h3><p>{after?'This day is outside your GRE report.':practiceDay?'Recorded separately. These minutes do not affect the study goal or score.':score!==null?(today<=group.at(-1)!?'In progress · ':'')+(score>=90?'Excellent. You earned this.':score>=75?'Good. Close the remaining gaps.':'The timer is honest. Give it something to brag about.'):'Exam day is unscored. Preparation ends the day before the exam.'}</p>
 {['Quant','Verbal','Words'].map((name,i)=><div className="line split" key={name}>{name}<b>{dur(sum(range===2?prep:group,s=>s.a[i]))}</b></div>)}
 {range===2&&all[end].study>0&&<p>Exam-day review · {dur(all[end].study)} outside the study goal</p>}{after?<p className="hint">{dur(all[sel].study)} studied today</p>:<p className="hint">{dur(sum(group.filter(i=>i<end),s=>s.study))} {practiceDay?'in practice':'studied before exam day'} · {dur(sum(group,s=>s.g[0]))} planned</p>}</article>
 <article><h2>Daily results</h2>{group.map(i=><button key={i} className="entry" onClick={()=>{B(i);R(0)}}>{date(i)}<small>{dur(all[i].study)} / {dur(all[i].g[0])}</small>{i<=today&&i<end&&all[i].scorable?all[i].score+'%':'—'}</button>)}<details><summary>How scoring works</summary><p>Weights for study, work, jobs, gym, sleep and both walks are {profile.weights.join(', ')} respectively. Each earns proportional credit up to its target. Walk credit caps at ten minutes or the shorter target. Days without a target omit its weight. Weekly and final scores average elapsed prep days.</p></details></article></section><article><h2>Time breakdown</h2>{metrics(group)}</article></div></>}
 <Archives owner={owner} rows={rows} names={labels} begin={base} hours={profile.backup} show={tab===1} synced={revision&&status==='Synced'?synced:0}/>
 </main>
 {adding&&<div className="overlay"><form onSubmit={e=>{e.preventDefault();createField(String(new FormData(e.currentTarget).get('name')))}}><div className="line"><h2>Add activity</h2><button type="button" onClick={()=>add(false)} aria-label="Close"><X/></button></div><label>Activity name<input autoFocus required name="name" maxLength={32} placeholder="e.g. Commute"/></label><p>Only you see this activity. Its time appears in reports and backups without changing your score.</p>{warning&&<p role="alert">{warning}</p>}<button disabled={saving} className="primary">{saving?'Saving…':'Add activity'}</button></form></div>}
 {edit&&<div className="overlay"><form onSubmit={e=>{e.preventDefault();let fd=new FormData(e.currentTarget),t=Date.parse(fd.get('at')+'+05:30');if(t===Math.floor(edit.at/1000)*1000)t=edit.at;const error=editError(rows,edit,t);if(error)return alert(error);change(Number(fd.get('kind')),t,edit.id||undefined)}}><div className="line"><h2>{edit.id?'Edit switch':'Add switch'}</h2><button type="button" onClick={()=>E(null)}><X/></button></div><label>Activity<select name="kind" defaultValue={edit.kind}>{labels.map((x,i)=><option key={x} value={i}>{x}</option>)}</select></label><label>Start time · IST<input required type="datetime-local" name="at" step="1" defaultValue={local(edit.at)}/></label><p>Runs until the next switch or until you change activity.</p><button className="primary">Save switch</button>{edit.id&&<button type="button" onClick={()=>{if(!rows.some(x=>x.id===edit.id&&x.stamp===edit.stamp))return alert('Entry changed. Reopen it in History.');if(confirm('Delete this switch and extend the previous activity?'))change(-1,edit.at,edit.id)}}>Delete switch</button>}</form></div>}</>
}
