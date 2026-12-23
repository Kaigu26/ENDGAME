import {dayKey,midnight,D,M,initial,merge,Row} from '../app/model'
const now=Date.now(),today=midnight(dayKey(now))
export const seed={...initial(today-12*D),name:'Sam',goal:'GRE prep',weekday:240,weekend:360,work:360,gym:60}
let events:Row[]=[],config=seed,revision=1,live=true,paired=true,invited=false
const fields:{name:string,kind:number}[]=[]
function add(kind:number,at:number){
 if(at<now-26*M)events.push({kind,at,id:'sample-'+at,stamp:at})
}
for(let i=12;i>=0;i--){
 const t=today-i*D,w=new Date(dayKey(t)).getUTCDay(),weekend=w===6||w===0
 const schedule=[[0,6],[420,0],[505+i%4*9,2],[555,weekend?1:3],[750,7],[762,10],[810,weekend?9:3],[975,1],[1050+i%3*15,5],[1110,10],[1170,8],[1182,2],[1255-i%4*9,9],[1350,10]]
 for(const [minutes,kind] of schedule)add(kind,t+minutes*M)
}
events.push({kind:0,id:'current',at:now-26*M,stamp:now-26*M})
const values=new Map<string,string>()
export const memory={get length(){return values.size},key:(n:number)=>Array.from(values.keys())[n]??null,getItem:(k:string)=>values.get(k)??null,setItem:(k:string,v:string)=>values.set(k,v),removeItem:(k:string)=>values.delete(k),clear:()=>values.clear()}
export async function simulate(path:string,options:RequestInit){
 const b=JSON.parse(String(options.body))
 if(path==='/api'){
  events=merge(events,b.rows)
  if(b.add)fields.push({name:b.add,kind:12+fields.length})
  return Response.json({fields,events})
 }
 if(b.action==='save'){config=b.config;revision++}
 if(b.action==='live')live=b.enable
 if(b.action==='leave'){paired=false;live=false}
 if(b.action==='invite')invited=true
 if(b.action==='cancel')invited=false
 if(b.action==='join'){paired=true;invited=false}
 const peer=Array.from({length:13},(_,i)=>({date:dayKey(today+(i-12)*D),target:300,seconds:i===12?Math.floor((now-today)/6000):(144+i*47%174)*60,score:i===12?null:66+i*13%35}))
 const partner=paired?{mine:live,theirs:true,link:1,since:peer[0].date,live:live?peer:undefined,days:peer.slice(0,-1).reverse().map(x=>({...x,minutes:x.seconds/60}))}:invited?{code:'DEMO-ONLY'}:null
 return Response.json({config,revision,partner})
}
