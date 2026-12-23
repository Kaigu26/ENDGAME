import {env} from 'cloudflare:workers'
import {getChatGPTUser} from '../chatgpt-auth'
import {sharedDays,Profile,Row,valid,withPractice,S,stats,D,midnight,lengthOf,dayKey,initial} from '../model'
import {original} from '../original'
export async function POST(req:Request){
 const u=await getChatGPTUser()
 const reply=(data:unknown,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}})
 if(!u||req.headers.get('content-type')!=='application/json')return reply({},401)
 const b=await req.json() as any
 const id=u.userId,now=Date.now(),db=env.DB!
 if(!b||b.account!==id)return reply({},401)
 const query=(sql:string,...args:any[])=>db.prepare(sql).bind(...args)
 const error=(error:string)=>reply({error},409)
 const personal=id==='REPLACE_WITH_OWNER_ID'||u.email.toLowerCase()==='owner@example.invalid'
 const seed=personal?original():initial(now)
 const read=()=>query('SELECT config,revision FROM plans WHERE owner=?',id).first<any>()
 let me=await read()
 if(!me){
  await query('INSERT OR IGNORE INTO plans(owner,config,revision) VALUES(?,?,1)',id,JSON.stringify({...seed,practice:personal})).run()
  me=await read()
 }
 if(personal&&JSON.parse(me.config).practice!==true){await query('UPDATE plans SET config=? WHERE owner=? AND revision=?',JSON.stringify({...JSON.parse(me.config),practice:true}),id,me.revision).run();me=await read()}
 if(b.action==='save'){
  if(!valid(b.config)||JSON.stringify(b.config).length>80000)return error('Check your dates, goals and settings.')
  const res=await query('UPDATE plans SET config=?,revision=revision+1 WHERE owner=? AND revision=?',JSON.stringify({...b.config,practice:personal}),id,b.revision).run()
  if(!res.meta.changes)return error('Settings changed elsewhere. Reopen Settings to load the latest version.')
  me=await read()
 }
 if(b.action==='leave')await query('DELETE FROM pairs WHERE host=? OR guest=?',id,id).run()
 if(b.action==='invite'||b.action==='join'){
  await query('DELETE FROM pairs WHERE guest IS NULL AND created<?',now-D).run()
  if(b.action==='invite'){
   const res=await query('INSERT INTO pairs(host,created,code) SELECT ?,?,? WHERE NOT EXISTS(SELECT 1 FROM pairs WHERE host=? OR guest=?)',id,now,crypto.randomUUID().replaceAll('-',''),id,id).run()
   if(!res.meta.changes)return error('You already have a partner or an open invitation.')
  }else{
   const res=await query('UPDATE pairs SET guest=?,since=? WHERE code=? AND guest IS NULL AND created>=? AND NOT EXISTS(SELECT 1 FROM pairs WHERE host=? OR guest=?)',id,now,String(b.code).trim(),now-D,id,id).run()
   if(!res.meta.changes)return error('Check the code. It may be expired, already used or your own. Cancel your own invitation before joining.')
  }
 }
 if(b.action==='live'){
  if(typeof b.enable!=='boolean'||!Number.isSafeInteger(b.link))return error('Refresh the partner tab and try again.')
  const res=await query('UPDATE pairs SET hostLive=CASE WHEN host=? THEN ? ELSE hostLive END, guestLive=CASE WHEN guest=? THEN ? ELSE guestLive END WHERE (host=? OR guest=?) AND guest IS NOT NULL AND since=?',id,+b.enable,id,+b.enable,id,id,b.link).run()
  if(!res.meta.changes)return error('Your pairing changed. Refresh before updating.')
 }
 const pair=await query('SELECT * FROM pairs WHERE (host=? OR guest=?) AND (guest IS NOT NULL OR created>=?)',id,id,now-D).first<any>()
 let partner:any=null
 if(pair?.guest){
  const other=pair.host===id?pair.guest:pair.host
  const peer=await query('SELECT config FROM plans WHERE owner=?',other).first<any>()
  const p:Profile=JSON.parse(peer.config)
  const first=midnight(p.begin)
  const rows=withPractice((await query('SELECT id,kind,at,stamp FROM events WHERE owner=?',other).all<Row>()).results,now,first===S&&JSON.parse(peer.config).practice===true)
  const mine=Boolean(pair.host===id?pair.hostLive:pair.guestLive)
  const theirs=Boolean(pair.host===id?pair.guestLive:pair.hostLive)
  const since=dayKey(pair.since)
  const summary=sharedDays(p,rows,since,now)
  const days=summary.filter(x=>x.date<dayKey(now)).reverse().map(x=>({date:x.date,minutes:Math.floor(x.seconds/60),score:x.score}))
  partner={days,since,link:pair.since,mine,theirs}
  if(mine&&theirs)partner.live=summary
 }else if(pair)partner={code:pair.code}
 return reply({config:JSON.parse(me.config),revision:me.revision,partner})
}
