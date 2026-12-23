'use client'
import {useEffect,useState,useRef} from 'react'
import {writeDue,archiveCsv,csvName,interval,ist,Row} from './model'
type Config={dir:any,last:number}
async function settings(id:string,value?:Config|null):Promise<Config|undefined>{
 const db=await new Promise<IDBDatabase>((resolve,reject)=>{
 const req=indexedDB.open('endgame-csv',1)
 req.onupgradeneeded=()=>req.result.createObjectStore('folders')
 req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)
 })
 try{return await new Promise((resolve,reject)=>{
 const tx=db.transaction('folders',value===undefined?'readonly':'readwrite')
 const s=tx.objectStore('folders')
 const q=value===undefined?s.get(id):value?s.put(value,id):s.delete(id)
 tx.oncomplete=()=>resolve(q.result as any);tx.onabort=()=>reject(tx.error)
 })}finally{db.close()}
}
export function Archives({owner,rows,names,show,synced,begin,hours}:{begin:number,hours:number,owner:string,rows:Row[],names:string[],show:boolean,synced:number}){
 const [note,setNote]=useState(''),[enabled,setEnabled]=useState(false)
 const supported=typeof window!=='undefined'&&!!(window as any).showDirectoryPicker
 const live=useRef({rows,names,synced,hours,begin})
 live.current={rows,names,synced,hours,begin}
 const lock=(fn:()=>Promise<void>)=>navigator.locks?navigator.locks.request('csv-'+owner,fn):fn()
 async function run(){
 if(!supported)return
 try{await lock(async()=>{
 const cfg=await settings(owner)
 setEnabled(!!cfg)
 if(!cfg)return
 const {rows,names,synced,hours,begin}=live.current
 if(!synced||Date.now()-synced>90000){setNote('Waiting for a fresh sync.');return}
 if(await cfg.dir.queryPermission({mode:'readwrite'})!=='granted'){setNote('Select the folder again to restore access.');return}
 const t=await writeDue(cfg.dir,cfg,rows,names,Date.now(),async()=>{await settings(owner,cfg)},hours*3600000,begin)
 setNote(cfg.dir.name+' · Last saved '+ist(cfg.last).slice(0,16)+' IST · Next '+ist(t).slice(0,16)+' IST')
 })}catch{setNote('Backup paused. Check folder permissions and free space.')}
 }
 useEffect(()=>{if(supported){run();const timer=setInterval(run,30000);return()=>clearInterval(timer)}},[owner])
 useEffect(()=>{if(synced)run()},[synced])
 async function choose(){
 try{
 const dir=await (window as any).showDirectoryPicker({mode:'readwrite',startIn:'desktop',id:'endgame-csv'})
 await lock(async()=>{const prev=await settings(owner);await settings(owner,{dir,last:prev&&await dir.isSameEntry(prev.dir)?prev.last:0})})
 await run()
 }catch(e:any){if(e.name!=='AbortError')setNote('Open the tracker directly in desktop Chrome and choose a writable subfolder.')}
 }
 function download(){
 const now=Date.now(),url=URL.createObjectURL(new Blob([archiveCsv(rows,names,now,begin)],{type:'text/csv;charset=utf-8'}))
 const a=document.createElement('a');a.href=url;a.download=csvName(now);a.click();setTimeout(()=>URL.revokeObjectURL(url),30000)
 }
 return show?<article id="archive" className="archive"><h2>CSV backups</h2><p>Full activity history with start and end times in IST. A running timer ends at the snapshot time in the CSV only.</p>
 <div className="actions"><button onClick={download}>Download CSV</button>{supported&&<button className="on" onClick={choose}>{enabled?'Choose folder':'Set up '+hours+'-hour backups'}</button>}{enabled&&<button onClick={async()=>{await lock(async()=>{await settings(owner,null)});setEnabled(false);setNote('Backups stopped. Existing files are unchanged.')}}>Stop backups</button>}</div>
 <p>{supported?'Choose a dedicated subfolder for this account. Keep this tab open. Missed intervals are reconstructed from current history after sync.':'For automatic backups, open this page directly in desktop Chrome.'}</p>{note&&<p role="status" className="hint">{note}</p>}</article>:null
}
