import {createRoot} from 'react-dom/client'
import Tracker from '../app/tracker'
import {seed} from './sample'
import '../app/globals.css'
import './style.css'

createRoot(document.getElementById('root')!).render(<>
<div className="demo"><div className="wrap">
<span><b>Interactive demo</b> · Sample data and simulated partner. Refresh to reset.</span>
<div><button onClick={()=>location.reload()}>Reset demo</button><a href="https://github.com/Kaigu26/ENDGAME" target="_blank" rel="noreferrer">View code</a></div>
</div></div>
<Tracker owner="demo" seed={seed} practice={false}/>
</>)
