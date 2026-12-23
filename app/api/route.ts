import {getChatGPTUser} from '../chatgpt-auth'
import {env} from 'cloudflare:workers'
export async function POST(req:Request){
 const u=await getChatGPTUser()
 if(!u) return new Response(null,{status:401})
 if(req.headers.get('content-type')!=='application/json')return new Response(null,{status:400})
 const payload=await req.json() as any,legacy=Array.isArray(payload),rows:any[]=legacy?payload:payload?.rows
 if(payload?.account&&payload.account!==u.userId)return new Response(null,{status:401})
 const add=typeof payload?.add==='string'?payload.add.trim().replace(/\s+/g,' '):''
 if(add.length>32||/[\x00-\x1f]/.test(add)||!Array.isArray(rows)||rows.length>50||rows.some(e=>!e||typeof e.id!=='string'||e.id.length>64||![e.at,e.kind,e.stamp].every(Number.isSafeInteger)||e.kind< -1||e.kind>111))return new Response(null,{status:400})
 const db=env.DB!
 const result=await db.batch([
 ...(add?[db.prepare('INSERT INTO fields(owner,kind,name,normalized) SELECT ?,COALESCE(MAX(kind),11)+1,?,? FROM fields WHERE owner=? HAVING COUNT(*)<100 AND NOT EXISTS(SELECT 1 FROM fields WHERE owner=? AND normalized=?)').bind(u.userId,add,add.toLowerCase(),u.userId,u.userId,add.toLowerCase())]:[]),
 ...rows.map(e=>db.prepare('INSERT INTO events(owner,id,at,kind,stamp) SELECT ?,?,?,?,? WHERE ?<12 OR EXISTS(SELECT 1 FROM fields WHERE owner=? AND kind=?) ON CONFLICT(owner,id) DO UPDATE SET at=excluded.at,kind=excluded.kind,stamp=excluded.stamp WHERE excluded.stamp>events.stamp').bind(u.userId,e.id,e.at,e.kind,e.stamp,e.kind,u.userId,e.kind)),
 db.prepare('SELECT kind,name FROM fields WHERE owner=? ORDER BY kind').bind(u.userId),
 db.prepare('SELECT id,at,kind,stamp FROM events WHERE owner=?').bind(u.userId)])
 const events=result.at(-1)!.results
 return Response.json(legacy?events.map((e:any)=>e.kind>11?{...e,kind:10}:e):{events,fields:result.at(-2)!.results},{headers:{'Cache-Control':'no-store'}})
}
