'use client'
import {useState} from 'react'
import {Trophy,Users,RefreshCw} from 'lucide-react'
import type {Pair} from './preferences'
import {dayKey,D,midnight,sharedDays,summarize,ranking,Profile,Row,SharedDay} from './model'

const duration=(seconds:number)=>{
 const h=Math.floor(seconds/3600),m=Math.floor(seconds/60)%60,s=seconds%60
 return h?h+'h'+(m?' '+m+'m':''):m?m+'m'+(s?' '+s+'s':''):s+'s'
}
const format=(date:string)=>new Date(date+'T00:00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'short',timeZone:'UTC'})
const rate=(d:SharedDay)=>d.seconds*100/(d.target*60)
const percent=(d:SharedDay)=>Math.floor(rate(d)*10)/10+'%'
export function PartnerBoard({pair,online,checked,now,profile,rows,request,settings}:{pair:Pair,online:boolean,checked:number,now:number,profile:Profile,rows:Row[],request:(b:any)=>Promise<void>,settings:()=>void}){
 const [busy,setBusy]=useState(false),[error,notice]=useState(''),[back,week]=useState(0)
 async function run(b:any){
  setBusy(true);notice('')
  try{await request(b)}catch(e:any){notice(e.message)}finally{setBusy(false)}
 }
 if(!online||now-checked>65000)return <article><h2>Checking partner status</h2><p>Connect to load the latest results.</p><button disabled={busy} onClick={()=>run({})}>Refresh</button></article>
 if(!pair?.since)return <article><h2><Users/>Study together</h2><p>{pair?.code?'Your invitation is waiting for a partner.':'Create a code or use your partner’s code to connect.'}</p><button className="primary" onClick={settings}>Partner settings</button></article>
 const today=dayKey(now),since=pair.since
 const mine=sharedDays(profile,rows,since,now)
 const full=!!pair.live
 const peer=pair.live??(pair.days||[]).slice().reverse().map(x=>({date:x.date,seconds:x.minutes*60,target:0,score:x.score}))
 const us=summarize(mine,today),them=summarize(peer,today)
 const lead=full?ranking(us.current,them.current):null
 const monday=midnight(today)-((new Date(today).getUTCDay()+6)%7)*D
 const offset=Math.min(back,Math.max(0,Math.ceil((monday-midnight(since))/(7*D))))
 const first=monday-offset*7*D
 const dates=Array.from({length:7},(_,i)=>dayKey(first+i*D))
 const lookup=(list:SharedDay[])=>dates.map(date=>list.find(x=>x.date===date))
 const weekData=[lookup(mine),lookup(peer)]
 const peak=Math.max(60,...weekData.flat().map(x=>x?.seconds||0))
 const weekTotals=weekData.map(series=>series.reduce((acc,d)=>acc+(d?.seconds||0),0))
 const headline=lead===null?'No ranking today':lead===0?'You’re tied':lead>0?'You’re leading':'Your partner leads'
 function card(name:string,s:typeof us,isPeer:boolean){
  const d=s.current,waiting=isPeer&&!full
  return <div className={'racer '+(isPeer?'peer':'')}><h2><i/>{name}</h2>
   <strong>{d?duration(d.seconds):'—'}</strong>
   <small>{waiting?'Live sharing off':!d?'Outside prep dates':d.target?percent(d)+' of '+duration(d.target*60):'Rest day'}</small>
   <div className="bar"><i style={{width:(d?.target?Math.min(100,rate(d)):0)+'%'}}/></div>
   <div className="mstat">Total study<b>{duration(s.total)}</b></div>
   <div className="mstat">Study streak<b>{s.streak} {s.streak===1?'day':'days'}</b></div>
  </div>
 }
 const results=dates.slice().reverse().filter(date=>date<today&&date>=since)
 return <div className="board">
 <section><article><div className="line"><h2><Trophy/>Today’s leaderboard</h2><button aria-label="Refresh progress" disabled={busy} onClick={()=>run({})}><RefreshCw size={17}/></button></div>
 <div className="racers">{card('You',us,false)}{card('Partner',them,true)}</div>
 <div className="hint">{full?headline:pair.mine?'Waiting for your partner to enable live sharing.':'Enable live sharing below to compare today’s progress.'}
 {full&&<p>{lead===null?'Both people need a study target today.':'Ranked by percentage of each person’s target.'}</p>}</div>
 <p>Totals start {format(since)}. A streak counts consecutive days with at least one study minute. Today can extend yesterday’s streak. Practice and exam days are excluded.</p>
 <small className="checktime">Checked {new Date(checked).toLocaleTimeString('en-GB',{timeZone:'Asia/Kolkata'})} IST · Refreshes every 12 seconds</small>
 </article>
 <article><h2>Live sharing</h2><p>Both partners must opt in. You’ll share study time, daily study targets and progress from {format(since)}. Your activity log, session times and notes stay private.</p>
 <p>{pair.mine?'You opted in.':'You haven’t opted in.'} {pair.theirs?'Your partner opted in.':'Your partner hasn’t opted in.'}</p>
 <button className="primary" disabled={busy} onClick={()=>run({action:'live',link:pair.link,enable:!pair.mine})}>{pair.mine?'Turn off live sharing':'Enable live sharing'}</button>
 {error&&<p role="alert">{error}</p>}<small>Turning live sharing off keeps completed daily results shared.</small><button onClick={settings}>Manage connection</button></article>
 </section>
 <section><article><h2>Weekly comparison</h2><div className="line weekpick"><button disabled={first<=midnight(since)} onClick={()=>week(offset+1)}>Earlier</button><b>{format(dates[0])} – {format(dates[6])}</b><button disabled={!offset} onClick={()=>week(offset-1)}>Later</button></div>
 <div className="line legend">{['You','Partner'].map((name,i)=><span key={name} className={i?'peer':''}><i/>{name} · {duration(weekTotals[i])}</span>)}</div>
 {dates.map((date,j)=><div className="daychart" key={date}><span>{['Mon','Tue','Wed','Thu','Fri','Sat','Sun'][j]}</span><div>{weekData.map((a,i)=><div className={'barrow '+(i?'peer':'')} key={i}><div className="bar"><i style={{width:100*(a[j]?.seconds||0)/peak+'%'}}/></div><small>{a[j]?duration(a[j]!.seconds):'—'}</small></div>)}</div></div>)}
 <p>{full?'Study time for shared prep dates.':'Partner totals include completed days only.'} A dash means no shared result.</p></article>
 <article><h2>Completed daily scores</h2>
 {results.length?<table><thead><tr><th>Date</th><th>You</th><th>Partner</th></tr></thead><tbody>{results.map(date=><tr key={date}><td>{format(date)}</td>{[mine,peer].map((a,i)=><td key={i}>{a.find(x=>x.date===date)?.score??'—'}</td>)}</tr>)}</tbody></table>:<p>Scores appear after midnight IST, once a prep day is complete.</p>}</article>
 </section></div>
}
