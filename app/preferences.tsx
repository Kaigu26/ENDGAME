'use client'
import {useState} from 'react'
import {SharedDay,removed,Profile,valid,lengthOf,plan,dayKey,D,midnight} from './model'
import {Plus,Trash2} from 'lucide-react'
export type Pair={live?:SharedDay[],mine?:boolean,theirs?:boolean,link?:number,code?:string,since?:string,days?:{date:string,minutes:number,score:number|null}[]}|null
export function Preferences({value,revision,names,request,pair,online}:{value:Profile,revision:number,names:string[],request:(b:any)=>Promise<void>,pair:Pair,online:boolean}){
 const [p,P]=useState(value),[rev,V]=useState(revision),[msg,F]=useState(''),[notice,H]=useState(''),[code,C]=useState(''),[busy,W]=useState(false)
 const update=(changes:Partial<Profile>)=>{P({...p,...changes});F('')}
 const num=(label:string,n:number,fn:(n:number)=>void,max=1440,step=1)=><label key={label}>{label}<input type="number" required min={0} max={max} step={step} value={Number.isNaN(n)?'':n} onChange={e=>fn(e.target.valueAsNumber)}/></label>
 const pick=(label:string,k:'workDays'|'gymDays')=><div className="pick"><p>{label} · {p[k].length} days</p><div>{['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map((l,i)=>{
 const day=(i+1)%7,on=p[k].includes(day)
 return <button type="button" key={l} aria-pressed={on} className={on?'on':''} onClick={()=>update({[k]:on?p[k].filter(x=>x!==day):[...p[k],day]})}>{l}</button>
 })}</div></div>
 async function act(action:string){
 W(true)
 const status=action==='save'?F:H
 status('')
 try{await request({action,revision:rev,config:p,code});if(action==='save'){V(rev+1);F('Saved. Your reports now use this plan.')}else C('')}
 catch(e:any){status(e.message)}finally{W(false)}
 }
 const allowed=valid(p)
 const days=allowed?Array.from({length:lengthOf(p)},(_,i)=>plan(i,p)):[],total=days.reduce((t,d)=>t+d.goals[0],0),over=days.filter(d=>d.goals.reduce((n,v)=>n+v,0)>1440)
 return <div className="grid pref"><form onSubmit={e=>{e.preventDefault();act('save')}}>
 <article><div className="line"><h2>My GRE plan</h2><a href="#partner">Partner settings</a></div><p>Changes apply to all reports in your plan. Your recorded switches stay intact.</p>
 <div className="fields">{(['name','goal','begin','end'] as const).map((k,i)=><label key={k}>{['My name','Personal goal','First scored day','Exam day'][i]}<input required maxLength={60} type={i<2?'text':'date'} value={p[k]} onChange={e=>update({[k]:e.target.value})}/></label>)}</div>
 <p className="hint">{allowed?lengthOf(p)+' prep days · '+(total/60).toFixed(1)+' study hours'+(over.length?' · '+over.length+(over.length===1?' day exceeds 24 hours':' days exceed 24 hours'):''):'Check your settings. Choose 1–366 prep days and only one exception per date.'}</p></article>
 {names.some((_,i)=>removed(p,i,dayKey(Date.now())))&&<article><h2>Removed activities</h2><p>Restore a button and save settings to use it again.</p>
 {names.map((name,i)=>removed(p,i,dayKey(Date.now()))?<button type="button" key={i} onClick={()=>update({removed:p.removed?.map(x=>x.kind===i&&!x.until?{...x,until:dayKey(Date.now())}:x).filter(x=>x.until!==x.from)})}>Restore {name}</button>:null)}</article>}
 <article><h2>Daily targets</h2><p>Enter minutes. Set a target to zero to skip it.</p><div className="fields">
 {(['weekday','weekend','work','jobs','gym','sleep','walk'] as const).map((k,i)=>num(['Weekday study','Weekend study','Work','Job applications','Gym session','Sleep','Each of two walks'][i],p[k],x=>update({[k]:x})))}
 {names.slice(12).map((name,i)=>num(name,p.custom[i]??0,x=>update({custom:names.slice(12).map((_,j)=>i===j?x:p.custom[j]||0)})))}</div>
 {pick('Work','workDays')}{pick('Gym','gymDays')}</article>
 <article><h2>Holidays and commitments</h2><p>Set a study target for a specific date. Holiday skips work. Rest skips gym.</p>
 {p.special.map((e,i)=>{
 const set=(change:object)=>update({special:p.special.map((old,j)=>j===i?{...old,...change}:old)})
 return <div className="exception" key={i}><div className="fields"><label>Date<input required type="date" value={e.date} onChange={x=>set({date:x.target.value})}/></label><label>Note<input required maxLength={60} value={e.note} onChange={x=>set({note:x.target.value})}/></label>{num('Study min',e.study,study=>set({study}))}{num('Social min',e.social,social=>set({social}))}</div>
 <div className="line">{(['holiday','rest'] as const).map(k=><label key={k}><input type="checkbox" checked={e[k]} onChange={x=>set({[k]:x.target.checked})}/>{k==='rest'?'Rest':'Holiday'}</label>)}<button type="button" aria-label="Remove exception" onClick={()=>update({special:p.special.filter((_,j)=>i!==j)})}><Trash2/></button></div></div>
 })}
 <button type="button" onClick={()=>{const i=days.findIndex((_,j)=>!p.special.some(e=>e.date===dayKey(midnight(p.begin)+j*D)));if(i<0)return;update({special:[...p.special,{date:dayKey(midnight(p.begin)+i*D),note:'Holiday',study:days[i].goals[0],social:0,holiday:true,rest:false}]})}}><Plus/>Add date</button></article>
 <article><h2>Score weights</h2><p>Weights scale to 100 across active targets. Give study a positive weight. Custom activities use time without changing the score.</p><div className="fields">{['Study','Work','Jobs','Gym','Sleep','Lunch walk','Dinner walk'].map((n,i)=>num(n,p.weights[i],v=>update({weights:p.weights.map((w,j)=>i===j?v:w)}),100,0.5))}</div></article>
 <article><h2>Reminders and backups</h2><p>In-app reminders appear while the tracker is visible on prep days. ChatGPT reminders run separately.</p>
 <div className="fields"><label>In-app reminder<select value={p.reminder} onChange={e=>update({reminder:+e.target.value})}>{[0,15,30,60,120,180].map(x=><option key={x} value={x}>{x?x+' min':'Off'}</option>)}</select></label>
 <label>CSV interval<select value={p.backup} onChange={e=>update({backup:+e.target.value})}>{[1,2,4,6,12,24].map(x=><option key={x} value={x}>{x}h</option>)}</select></label>
 {num('First hour (IST)',p.from,x=>update({from:x}),23)}{num('Last hour (IST)',p.to,x=>update({to:x}),23)}</div><p>Choose a backup folder or stop backups in History on each computer.</p></article>
 <div className="saveplan"><button disabled={!online||busy||!allowed} className="primary">Save settings</button><p role="status">{online?msg:'Connect to load settings before saving.'}</p></div></form>
 <section id="partner"><article><h2>Accountability partner</h2>
 <p>Each person needs their own account and tracker access. You share completed prep days’ scores and study minutes from the day you connect. The Partner tab lets both of you opt into live progress. Either can stop sharing.</p>
 {!online?<p>Connect to see partner status.</p>:pair?.days?<><p className="hint">Connected since {pair.since}</p><button disabled={busy} onClick={()=>act('leave')}>Stop sharing for both</button><h3>Partner results</h3>{!pair.days.length&&<p>Results appear after the first shared prep day ends in IST.</p>}
 {pair.days.map(x=><div key={x.date} className="entry">{x.date}<small>{Math.floor(x.minutes/60)}h {x.minutes%60}m</small>{x.score===null?'—':x.score+'/100'}</div>)}</>:pair?.code?<><p>Send this one-use code privately. It expires after 24 hours. Sharing starts when another user joins.</p><input aria-label="Partner code" readOnly value={pair.code} onClick={e=>e.currentTarget.select()}/><button onClick={()=>act('leave')} disabled={busy}>Cancel invitation</button></>:<>
 <p className="hint">Sharing is off. Only one of you needs to create a code.</p><button disabled={busy} onClick={()=>act('invite')}>Create sharing code</button>
 <label>Have their code?<input placeholder="Paste code" value={code} onChange={e=>C(e.target.value)}/></label><button disabled={busy||!code.trim()} onClick={()=>act('join')}>Join and share results</button></>}
 <p role="status">{notice}</p></article></section></div>
}
