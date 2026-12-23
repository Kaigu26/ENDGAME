import Tracker from './tracker'
import {getChatGPTUser} from './chatgpt-auth'
import {original} from './original'
import {initial} from './model'
export const dynamic='force-dynamic'
export default async function Page(){
 const u=await getChatGPTUser()
 const personal=u?.userId==='REPLACE_WITH_OWNER_ID'||u?.email.toLowerCase()==='owner@example.invalid'
 const seed=personal?original():initial(Date.now())
 return <Tracker key={u?.userId} owner={u?.userId||'preview'} practice={personal} seed={seed}/>
}
