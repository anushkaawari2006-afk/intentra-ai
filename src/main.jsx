import Applications from './Applications.jsx'
const server=document.querySelector('meta[name="runtime"]')?.content==='spring'
import React,{useEffect,useState} from 'react'
import {createRoot} from 'react-dom/client'
import {gsap} from 'gsap'
import {LayoutDashboard,Activity,ShieldCheck,FlaskConical,Bot,SlidersHorizontal,Download,ChevronRight,Search,Menu,X,Globe,Terminal,Play,ShieldBan,Fingerprint,ScanLine,Check,Clock3,ArrowDownToLine,Box,UserRound,Hexagon} from 'lucide-react'
import Mission,{Meter,Recommend} from './Mission.jsx'
import Shield from './Shield.jsx'

import results from './results.json'
const pages=[['Overview',LayoutDashboard],['Decision log',Activity],['Scenario lab',FlaskConical],['AI agents',Bot],['Policies',SlidersHorizontal],['Connected Applications',Globe],['Investigation',Clock3],['Evaluation lab',ScanLine],['Insights',Activity],['Intent lab',Fingerprint]]
const defaults=['Atlas AI','Nova Assist','Orion Sync','Member']
const actions=['Read catalog','Export records','Update settings','Purchase','Compare products']
const scopes=[[0,4],[0,1,4],[0,1,4],[0,1,2,3,4]]
const samples=[
 ['Authorized assistant',0,0,8,1,'A registered agent reads the catalog within its assigned scope.'],
 ['Permission violation',0,1,6,0,'A read-only agent requests an export.'],
 ['Unusual activity',1,0,72,16,'A permitted agent shows a sudden increase in repeated activity.'],
 ['Sensitive change',3,2,10,2,'A member requests a settings change requiring confirmation.'],
 ['High-volume sync',2,1,167,58,'An integration requests a large number of repeated exports.']
]
if(!server)samples.push(['Purchase approval',3,3,7,1,'Simulate an owner reviewing a ₹500 order.'],['Product research',0,4,12,2,'Compare products using delegated catalog access.'])
const initial={level:50,disabled:[],log:[],registry:[],audit:[],apps:['Demo store'],app:0,policies:{},auto:false,stop:false}
const key='aithon-v4'

const clock=t=>new Date(t).toLocaleTimeString('en-GB',{hour12:false})
const stamp=t=>new Date(t).toLocaleString('en-GB',{dateStyle:'medium',timeStyle:'medium'})
function decide([,actor,operation,rate,repeats,amount=0],state){
 const started=performance.now(),pass=state.registry[actor-4],at=Date.now()
 const prev=state.log.filter(d=>d.actor===actor&&(d.app??0)===state.app&&!d.seed&&at-d.at<1800000)
 const prior=prev[0],session=prior?.session||('SES-'+crypto.randomUUID().slice(0,8))
 const failures=prev.slice(0,5).filter(d=>d.outcome==='Blocked').length
 const surge=prev.length>=3&&rate>Math.max(30,prev.slice(0,5).reduce((t,d)=>t+d.rate,0)/Math.min(prev.length,5)*2)
 const level=state.auto&&(surge||failures>=2||rate>60)?Math.max(75,state.level):state.level
 const risk=Math.min(100,Math.round(rate*.4+repeats*1.6+failures*4+(surge?12:0)))
 const threshold=80-level*.6
 let outcome='Allowed',reason='The action is within scope and below the review threshold.'
 if(state.disabled.includes(actor)){outcome='Blocked';reason='Access for this agent has been revoked.'}
 else if(state.websites?.[state.app]&&operation===1&&!state.websites[state.app].allowExport){outcome='Blocked';reason='Record exports are disabled for this application.'}
 else if(state.websites?.[state.app]&&rate>120-state.level){outcome='Limited';reason='Application rate limit reached.'}
 else if(pass&&at>=pass.expiry){outcome='Blocked';reason='The permission passport has expired.'}
 else if(state.stop&&actor!==3&&[1,2,3].includes(operation)){outcome='Blocked';reason='Sensitive automation is paused.'}
 else if(pass&&pass.used>=pass.limit){outcome='Blocked';reason='The passport usage limit was reached.'}
 else if(operation===3&&pass&&amount>pass.cap){outcome='Blocked';reason='The purchase exceeds the per-order limit.'}
 else if(!(pass?.ops||scopes[actor]).includes(operation)){outcome='Blocked';reason='The identity has no permission for this operation.'}
 else if(risk>=85){outcome='Limited';reason='The activity burst requires a cooldown.'}
 else if(operation===3){outcome='Review';reason='The owner must approve this exact purchase.'}
 else if(operation===2||risk>=threshold){outcome='Review';reason=operation===2?'Settings changes require owner approval.':'Risk reached the current review threshold.'}
 return {actor,operation,rate,repeats,risk,outcome,reason,level,session,app:state.app,amount:operation===3?amount:0,deadline:at+300000,failures,surge,prior:prior?.operation,gap:prior?Math.round((at-prior.at)/1000):null,latency:performance.now()-started}
}
function seed(){
 const log=[]
 let n=194
 const rand=()=>{n=(n*16807)%2147483647;return n/2147483647}
 for(let i=0;i<24;i++){
  const total=Math.floor(18+rand()*61)
  for(let j=0;j<total;j++){
   const pick=rand(),s=pick<.77?['',Math.floor(rand()*4),0,Math.floor(rand()*38),Math.floor(rand()*5)]:samples[1+Math.floor(rand()*4)]
   log.push({...decide(s,initial),session:undefined,deadline:undefined,id:'EX-'+(10000+log.length),at:Date.now()-(i+rand())*36e5,seed:true})
  }
 }
 return {...initial,log:log.sort((a,b)=>b.at-a.at)}
}
function load(){try{return {...initial,...(JSON.parse(localStorage.getItem(key))||seed())}}catch{return seed()}}
async function api(body,path='/api/console'){
 const r=await fetch(path,body?{method:'POST',headers:{'Content-Type':'application/json','X-Aithon':'console'},body:JSON.stringify(body)}:{})
 if(r.status===409)throw Error('That name is already registered. Choose another name.')
 if(r.status===400)throw Error('Check the name, owner, permissions and limits.')
 if(!r.ok)throw Error('Service unavailable. Check your console login and connected services.')
 const result=await r.json()
 if(path==='/api/console'){
   const bySlot=[]
   for(const agent of result.registry||[])bySlot[agent.actor-4]=agent
   result.registry=bySlot
 }
 return result
}
function Graph({log,hours}){
 const [hover,setHover]=useState(null)
 const now=Date.now(),bins=Array.from({length:24},()=>[0,0])
 log.forEach(d=>{let i=23-Math.floor((now-d.at)/(hours*3600000/24));if(bins[i])bins[i][d.outcome==='Allowed'?0:1]++})
 const top=Math.max(4,Math.ceil(Math.max(...bins.flat())/4)*4)
 const path=k=>bins.map((b,i)=>{const x=36+i*18,y=146-b[k]*132/top,py=146-(bins[i-1]?.[k]||0)*132/top;return i?'C'+(x-9)+' '+py+' '+(x-9)+' '+y+' '+x+' '+y:'M36 '+y}).join(' ')
 return <div className="graph" onMouseLeave={()=>setHover(null)}><svg viewBox="0 0 465 175" role="img" aria-label={'Activity over '+hours+' hours. '+log.length+' decisions.'}>
 <defs>{['#568dff','#ff748f'].map((c,i)=><linearGradient key={i} id={'g'+i} x1="0" y1="0" x2="0" y2="1"><stop stopColor={c} stopOpacity=".25"/><stop offset="100%" stopColor={c} stopOpacity="0"/></linearGradient>)}</defs>
 {[0,1,2,3,4].map(i=><g key={i}><line x1="36" x2="450" y1={14+i*33} y2={14+i*33} stroke="#273347" strokeDasharray="3 4"/><text x="0" y={18+i*33}>{top-i*top/4}</text><text x={36+i*103.5} y="169" textAnchor={i===4?'end':i===0?'start':'middle'}>{i===4?'Now':hours===1?(4-i)*15+'m':(4-i)*hours/4+'h'}</text></g>)}
 {['#6598ff','#ff778c'].map((c,i)=><g key={i}><path d={path(i)+' L450 146 L36 146 Z'} fill={'url(#g'+i+')'}/><path d={path(i)} fill="none" stroke={c} strokeWidth="2.5"/></g>)}
 {bins.map((b,i)=><rect key={i} x={27+i*18} width="18" height="152" fill="transparent" onMouseEnter={()=>setHover(i)}/>)}</svg>{hover!==null&&<div className="tooltip">{bins[hover][0]} allowed · {bins[hover][1]} flagged</div>}</div>
}
const tone={Allowed:'green',Blocked:'red',Review:'amber',Limited:'violet'}
function Badge({value}){return <span className={'badge '+tone[value]}><i/>{value}</span>}
function App(){
 const [state,setState]=useState(()=>server?initial:load()),[page,go]=useState(0),[drawer,open]=useState(false),[detail,show]=useState(null),[query,search]=useState(''),[filter,select]=useState('All'),[limit,expand]=useState(20),[hours,range]=useState(24),[error,fail]=useState(''),[busy,wait]=useState(false),[scenario,pick]=useState(0),[level,adjust]=useState(state.level),[custom,setCustom]=useState(samples[0])
 const [windowOnly,restrict]=useState(false)
 const [amount,setAmount]=useState(500),[focus,setFocus]=useState(null),[tick,refresh]=useState(0)
 useEffect(()=>{const t=setInterval(()=>refresh(x=>x+1),5000);const sync=e=>{if(!server&&e.key===key)setState(load())};window.addEventListener('storage',sync);return()=>{clearInterval(t);window.removeEventListener('storage',sync)}},[])
 const agents=defaults.concat((state.registry||[]).map(a=>a.name))
 async function issue(fields){
  wait(true)
  try{
   const issued=await api(fields,'/api/passports')
   setState(prev=>{
    const registry=prev.registry.slice()
    registry[issued.agent.actor-4]=issued.agent
    return {...prev,registry}
   })
   return issued
  }finally{wait(false)}
 }
 const log=state.log
 function save(patch,message){
 const audit=message?[{at:Date.now(),message},...state.audit].slice(0,200):state.audit
 const next={...state,...patch,audit}
 try{localStorage.setItem(key,JSON.stringify(next));setState(next);adjust(next.level);fail('');return true}catch{fail('Browser storage full. Changes could not be saved.');return false}
 }
 function review(d,yes){
 if(Date.now()>=d.deadline||d.resolved)return
 const fresh=decide(['',d.actor,d.operation,d.rate,d.repeats,d.amount],{...state,app:d.app,registry:state.registry.map((a,i)=>i===d.actor-4?{...a,used:a.used-1}:a)})
 const resolved=yes?'Approved':'Rejected'
 if(yes&&['Blocked','Limited'].includes(fresh.outcome)){fail(fresh.reason);show(null);return}
 const revised={...d,resolved,reviewAt:Date.now()}
 if(save({log:log.map(x=>x.id===d.id?revised:x)},resolved+' · '+d.id))show(revised)
 }
 const filtered=log.filter(d=>!windowOnly||Date.now()-d.at<hours*36e5).filter(d=>(filter==='All'||filter===d.outcome)&&[d.id,agents[d.actor],actions[d.operation],d.reason].join(' ').toLowerCase().includes(query.toLowerCase()))
 const recent=log.filter(d=>Date.now()-d.at<hours*36e5)
 const count=o=>recent.filter(d=>d.outcome===o).length
 useEffect(()=>{if(server)api().then(s=>{setState(s);adjust(s.level)}).catch(e=>fail(e.message))
 else try{localStorage.setItem(key,JSON.stringify(state))}catch{fail('Browser storage unavailable. Changes last until you reload.')}},[])
 useEffect(()=>{
  if(!server || busy)return
  let valid=true
  const timer=setInterval(()=>api().then(s=>{if(valid){setState(s);fail('')}}).catch(e=>{if(valid)fail(e.message)}),8000)
  return()=>{valid=false;clearInterval(timer)}
 },[busy])
 useEffect(()=>{open(false);window.scrollTo(0,0);if(!matchMedia('(prefers-reduced-motion: reduce)').matches)gsap.fromTo('.enter',{opacity:0,y:10},{opacity:1,y:0,duration:.38,stagger:.055,clearProps:'all'})},[page])
 useEffect(()=>{const onKey=e=>{if(e.key==='Escape'){show(null);open(false)}};window.addEventListener('keydown',onKey);return()=>window.removeEventListener('keydown',onKey)},[])
 async function update(type,fields={}){
  wait(true);fail('')
  try{
   let next={...state}
   if(server)next=await api({type,...fields})
   else{
    if(type==='policy'){next.previous=state.level;next.level=fields.level;next.policies={...state.policies,[state.app]:fields.level}}
    if(type==='toggle')next.disabled=next.disabled.includes(fields.actor)?next.disabled.filter(a=>a!==fields.actor):[...next.disabled,fields.actor]
    if(type==='run'){
     const d=decide(['',fields.actor,fields.operation,fields.rate,fields.repeats,amount],state)
     if(d.actor>=4&&['Allowed','Review'].includes(d.outcome))next.registry=state.registry.map((a,i)=>i===d.actor-4?{...a,used:a.used+1}:a)
     next.log=[{...d,at:Date.now(),id:crypto.randomUUID()},...log].slice(0,4000)
    }
    if(!save(next,type==='policy'?'Policy · '+state.apps[state.app]+' · '+fields.level+'%':type==='toggle'?agents[fields.actor]+(next.disabled.includes(fields.actor)?' revoked':' restored'):null))return;else{if(type==='run')show(next.log[0]);return}
   }
   setState(next);adjust(next.level)
   if(type==='run')show(next.log[0])
  }catch(e){fail(e.message)}finally{wait(false)}
 }
 const run=()=>update('run',{actor:custom[1],operation:custom[2],rate:custom[3],repeats:custom[4],amount:custom[2]===3?amount:0})
 function navigate(i){go(i);restrict(false);search('');select('All');expand(20);show(null)}
 const scenarioField=(idx,v)=>{const a=[...custom];a[idx]=Number(v);setCustom(a)}
 const logPanel=<section className="panel enter log"><div className="flex items-center justify-between gap-3 flex-wrap">{page===1&&windowOnly&&<button onClick={()=>restrict(false)}>Last {hours}h ×</button>}<h2>{page?'Decision log':'Recent decisions'}</h2>{!page?<button className="link" onClick={()=>navigate(1)}>View all <ChevronRight size={16}/></button>:<div className="flex gap-2 flex-wrap"><label className="find"><Search size={16}/><input placeholder="Search decisions" aria-label="Search decisions" value={query} onChange={e=>search(e.target.value)}/></label><select aria-label="Decision filter" value={filter} onChange={e=>select(e.target.value)}>{['All',...Object.keys(tone)].map(v=><option key={v}>{v}</option>)}</select></div>}</div>
 <div className="scroll"><table><thead><tr>{['Time','Identity','Action','Risk score','Decision',''].map(s=><th key={s}>{s}</th>)}</tr></thead><tbody>{filtered.slice(0,page?limit:5).map(d=><tr key={d.id} onClick={()=>show(d)}><td title={stamp(d.at)}>{clock(d.at)}</td><td><span className="identity">{d.actor===3?<UserRound size={16}/>:<Bot size={17}/>}{agents[d.actor]}</span></td><td>{actions[d.operation]}</td><td><span className="score">{d.risk}<span className="track"><i style={{width:d.risk+'%',background:d.risk>75?'#ff788d':d.risk>40?'#ffbb6b':'#678fff'}}/></span></span></td><td><Badge value={d.outcome}/>{d.resolved&&<p>{d.resolved}</p>}</td><td><button className="icon" aria-label={'Open decision '+d.id} onClick={()=>show(d)}><ChevronRight size={17}/></button></td></tr>)}</tbody></table></div>
 {!filtered.length&&<p className="empty">No matching decisions. Run a scenario to record an event.</p>}{page===1&&filtered.length>limit&&<button onClick={()=>expand(limit+25)}>Show more</button>}</section>
 return <div className={'layout '+(state.stop?'isolated':'')}>
 {drawer&&<button className="scrim" aria-label="Close navigation" onClick={()=>open(false)}/>}
 <aside className={drawer?'open':''}><div className="brand"><div className="logo"><Hexagon size={35} strokeWidth={1.8}/><b>I</b></div>Intentra AI</div>
 <nav>{[0,9,1,8,6,2,3,4,5,7].map(i=>{const [title,Icon]=pages[i];return <React.Fragment key={title}>{[0,2,5].includes(i)&&<small>{i===0?'Monitor':i===2?'Configure':'Developers'}</small>}<button className={page===i?'active':''} onClick={()=>navigate(i)}><Icon size={19}/>{title}</button></React.Fragment>})}</nav>
 <div className="sidefoot"><div className="profile"><div className="avatar">DO</div><div>Demo operator<span>{server?'Administrator':'Browser workspace'}</span></div></div></div></aside>
 <main><header><div className="flex items-center gap-3"><button className="icon menu" aria-label="Open navigation" onClick={()=>open(true)}><Menu/></button><span className="muted">Workspace</span><ChevronRight size={15}/>{pages[page][0]}</div><div className="flex items-center gap-4"><span className="demo"><Box size={15}/>{server?'MySQL console':'Demo workspace'}</span></div></header>
 <div className="content"><div className="title flex items-center justify-between gap-3 flex-wrap"><div><h1>{['Firewall overview','Decision history','Scenario lab','AI agents','Firewall policies','Connected Applications','Investigation replay','Evaluation lab','Activity insights','Intent lab'][page]}</h1><p>{['Monitor agent activity and investigate access decisions.','Inspect the evidence behind each recorded action.','Evaluate a sample request against the current policy.','Manage agent permissions, limits and expiry.','Adjust how sensitive the firewall is to unusual activity.','Manage website connections, API keys and security policies.','Step through recorded decisions in time order.','Compare two models on the same 600 held-out synthetic examples.','Explore the last '+hours+' hours of recorded activity.','Test how agents handle a task, a budget and delegated permissions.'][page]}</p></div>{![2,5,9].includes(page)&&<button className="primary" onClick={()=>navigate(2)}><Play size={15} fill="currentColor"/>Run simulation</button>}</div>
 {state.stop&&<button className="isolation" onClick={()=>navigate(4)}><ShieldBan size={18}/>Sensitive automation paused · Manage</button>}{error&&<p className="notice" role="alert">{error}</p>}
 {page===9&&<Mission go={navigate} stop={state.stop}/>}{page===0&&<><button className="launch" onClick={()=>navigate(9)}><Fingerprint size={24}/><span>Explore intent drift <small>3D laptop demo · Digital twin · Privacy budget · Agent network</small></span><ChevronRight size={20}/></button><div className="topgrid">
 <section className="hero panel enter"><Shield/><div className="heroText"><div className="status"><i/> {server?'Lab online':'Simulation active'}</div><h2>AI Firewall</h2><p>Policy strictness</p><strong>{state.level}<span>%</span></strong><button onClick={()=>navigate(4)}><SlidersHorizontal size={15}/>Manage policy</button></div></section>
 <section className="panel enter traffic"><div className="flex items-center justify-between"><h2>Traffic activity</h2><select aria-label="Time range" value={hours} onChange={e=>range(+e.target.value)}><option value={24}>Last 24h</option><option value={12}>Last 12h</option><option value={1}>Last hour</option></select></div><div className="legend"><span>Allowed</span><span>Flagged</span></div><Graph log={recent} hours={hours}/></section></div>
 <div className="stats enter">{[['Total requests',recent.length,Activity,'blue'],['Allowed',count('Allowed'),ShieldCheck,'green'],['Blocked',count('Blocked'),ShieldBan,'red'],['Under review',count('Review'),ScanLine,'amber']].map(([s,n,I,c])=><button className="panel metric" key={s} onClick={()=>{navigate(1);restrict(true);select(s==='Total requests'?'All':s==='Under review'?'Review':s)}}><div className={'tile '+c}><I size={21}/></div><div><p>{s}</p><strong>{n.toLocaleString()}</strong></div></button>)}</div></>}
 {page<2&&logPanel}
 {page===2&&<div className="lab enter"><section className="panel"><h2>Scenario presets</h2>{samples.map((s,i)=><button key={s[0]} className={'preset '+(scenario===i?'chosen':'')} onClick={()=>{pick(i);setCustom(s);setAmount(500)}}><span>{s[0]}<p>{s[5]}</p></span>{i===scenario&&<Check size={20}/>}</button>)}</section><form className="panel stack" onSubmit={e=>{e.preventDefault();run()}}><h2>Request details</h2>{[agents,actions].map((list,j)=><label key={j}>{j?'Requested action':'Identity'}<select value={custom[j+1]} onChange={e=>scenarioField(j+1,e.target.value)}>{list.map((s,i)=><option key={s} value={i}>{s}</option>)}</select></label>)}{['Requests per minute','Repeated actions'].map((s,j)=><label key={s}>{s}<input required type="number" min="0" max={j?custom[3]:10000} value={custom[j+3]} onChange={e=>scenarioField(j+3,e.target.value)}/></label>)} {!server&&<p>Application · {state.apps[state.app]} · Switch in Connected Applications</p>}{custom[2]===3&&<label>Order value (₹)<input required type="number" min="1" max="10000000" value={amount} onChange={e=>setAmount(+e.target.value)}/></label>}<p>Strictness {state.level}% · {server?'Server preview':'Browser rules'} · No external action is executed.</p><button className="primary" disabled={busy}><Play size={16}/>{busy?'Evaluating…':'Evaluate request'}</button></form></div>}
 {page===3&&<div className="stack enter">{agents.map((a,i)=>i!==3&&<section key={i} className="panel flex items-center justify-between flex-wrap gap-4"><div><h2>{a}</h2><p>{state.disabled.includes(i)?'Revoked':(state.registry?.[i-4]?.ops||scopes[i]).filter(j=>actions[j]).map(j=>actions[j]).join(' · ')}</p>{i>=4&&<Passport pass={state.registry[i-4]}/>}</div><button disabled={busy} onClick={()=>update('toggle',{actor:i,revoked:!state.disabled.includes(i)})}>{state.disabled.includes(i)?'Restore access':'Revoke access'}</button></section>)}<Register state={state} save={save} issue={issue} busy={busy}/></div>}
 {page===4&&<section className="panel stack enter"><div className="flex gap-2 flex-wrap">{['Relaxed','Balanced','Strict','Critical'].map((m,i)=><button key={m} onClick={()=>adjust([20,50,75,90][i])}>{m}</button>)}</div><h2>Adaptive strictness · {level}%</h2><input aria-label="Strictness" type="range" value={level} onChange={e=>adjust(+e.target.value)}/><p>Higher strictness sends more unusual requests to review. Revoked identities and unauthorized actions are always blocked.</p><h2>Preview on recent decisions</h2><p>{log.filter(d=>['Review','Allowed'].includes(d.outcome)&&![2,3].includes(d.operation)&&(server||(d.app??0)===state.app)&&(d.risk>=80-level*.6)!==(d.outcome==='Review')).length} decisions would change between Allowed and Review based on stored scores. Preview only.</p><div className="flex gap-3"><button className="primary" disabled={level===state.level||busy} onClick={()=>update('policy',{level})}>Save policy</button><button onClick={()=>adjust(50)}>Reset to 50%</button></div><p>Current policy · {state.level}% {state.apps?.[state.app]} · Shadow preview keeps the saved policy active.</p>{!server&&<><div className="flex gap-2 flex-wrap"><button onClick={()=>save({auto:!state.auto},'Automatic mode '+(!state.auto?'on':'off'))}>Automatic · {state.auto?'On':'Off'}</button><button onClick={()=>save({stop:!state.stop},state.stop?'Automation resumed':'Sensitive automation paused')}>{state.stop?'Resume sensitive automation':'Pause sensitive automation'}</button>{state.previous!=null&&<button onClick={()=>update('policy',{level:state.previous})}>Restore {state.previous}%</button>}</div><p>Automatic mode raises strictness to at least 75% during a burst or after repeated denials. Emergency pause blocks automated exports, purchases and settings changes across all demo apps.</p><h2>Change history</h2>{state.audit.length?state.audit.slice(0,25).map((x,i)=><p key={i}>{stamp(x.at)} · {x.message}</p>):<p>No changes yet.</p>}</>}</section>}
 {page===6&&<Replay log={log} focus={focus} agents={agents} show={show}/>}
 {page===7&&<Evaluation/>}
 {page===8&&<Insights log={recent} state={state} show={show} agents={agents}/>}
 {page===5&&<Applications server={server} state={state} save={save} go={navigate}/>}

 <footer>{server?'Local lab · Latest 4,000 decisions':'Synthetic activity · Saved in this browser'} · Times shown in your local time</footer></div></main>
 {detail&&<div className="backdrop" onClick={()=>show(null)}><section role="dialog" aria-modal="true" aria-label="Decision receipt" className="panel receipt stack" onClick={e=>e.stopPropagation()}><div className="flex items-center justify-between"><h2>Decision receipt</h2><button autoFocus className="icon" aria-label="Close receipt" onClick={()=>show(null)}><X/></button></div><div className="flex items-center justify-between"><Badge value={detail.outcome}/><Meter n={detail.risk}/></div><p className="reason">{detail.reason}</p>{[['Identity',agents[detail.actor]],['Action',actions[detail.operation]],['Estimated intent',intent(detail)],['Evidence',detail.prior!=null?'Medium · session history':'Low · single event'],['Impact',['Low','High · data','High · account','Financial','Low'][detail.operation]],['Authorization',detail.outcome==='Blocked'?'Denied':detail.outcome==='Review'?(detail.resolved||(detail.deadline<Date.now()?'Expired':'Review required')):'In scope'],...(detail.amount?[['Order','₹'+detail.amount]]:[]),['Risk score',detail.risk+' / 100'],['Strictness',detail.level+'%'],['Volume',detail.rate+' requests/min'],['Repetitions',detail.repeats],['Source',detail.source||(detail.seed?'Sample history':'Browser simulation')],['Time',stamp(detail.at)],['Decision ID',detail.id]].map(([k,v])=><div className="line" key={k}><span>{k}</span>{v}</div>)}<p>{!server&&'Application · '+state.apps[detail.app??0]+' · '}{detail.gap!=null?'Previous action · '+actions[detail.prior]+' · '+detail.gap+'s ago. ':''}{detail.surge?'Volume doubled against recent activity. ':''}{detail.failures?detail.failures+' recent denials. ':''}Risk uses request volume and repetition{server?' plus anomaly screening.':' plus recent denials and volume changes.'}</p>
 {!server&&!detail.seed&&detail.outcome==='Review'&&<><p>Simulated owner review · {detail.resolved|| (detail.deadline>Date.now()?'Expires '+clock(detail.deadline):'Expired')}</p>{!detail.resolved&&detail.deadline>Date.now()&&<div className="flex gap-2"><button className="primary" onClick={()=>review(detail,true)}>Approve</button><button onClick={()=>review(detail,false)}>Reject</button></div>}</>}
 {!server&&detail.outcome!=='Allowed'&&<button onClick={()=>{const revised={...detail,falsePositive:!detail.falsePositive};if(save({log:log.map(x=>x.id===detail.id?revised:x)},(revised.falsePositive?'Marked':'Cleared')+' false positive · '+detail.id))show(revised)}}>{detail.falsePositive?'Clear false positive':'Mark false positive'}</button>}
 <button onClick={()=>{setFocus(groupId(detail));navigate(6)}}>Replay session</button><button onClick={()=>navigate(1)}>Open decision log</button></section></div>}
 </div>
}
createRoot(document.getElementById('root')).render(<App/>)
function intent(d){
 if(d.outcome==='Blocked')return 'Permission misuse or restriction'
 if(d.operation===3)return d.risk>=50?'Transaction abuse risk':'Purchase request'
 if(d.operation===2)return d.failures?'Account abuse risk':'Settings change'
 if(d.operation===1&&d.risk>=50)return 'Data exposure risk'
 if(d.rate>60||d.repeats>15)return 'Suspicious data collection'
 if(d.operation===4||d.prior===4)return 'Product research'
 if(!d.rate)return 'Unknown intent'
 return d.actor===3?'Normal browsing':'Authorized automation'
}
function Passport({pass:p}){
 return <div className="passport"><p><strong>{Date.now()>=p.expiry?'Expired':p.used>=p.limit?'Limit reached':p.revoked?'Revoked':'Active'}</strong> · {p.owner}</p><p>{p.id} · {Date.now()>p.expiry?'Expired':'Expires'} {stamp(p.expiry)}</p><p>{p.used}/{p.limit} uses · ₹{p.cap} per order · Purchases require approval</p></div>
}
function Register({state:s,save,issue,busy}){
 const [issued,reveal]=useState(null),[visible,display]=useState(false)
 const [msg,set]=useState(''), form=React.useRef()
 async function submit(e){
 e.preventDefault()
 const f=e.currentTarget,d=Object.fromEntries(new FormData(f))
 if(!d.name.trim()||!d.owner.trim()||defaults.concat(s.registry.map(a=>a.name)).some(n=>n.toLowerCase()===d.name.trim().toLowerCase()))return set('Enter a unique agent name and owner alias.')
 if(server){
  if(issued||busy)return
  set('')
  try{
   const issued=await issue({name:d.name.trim(),owner:d.owner.trim(),hours:+d.hours,limit:+d.limit,cap:+d.cap,allowExport:!!d.export})
   f.reset()
   display(false)
   reveal(issued)
  }catch(error){set(error.message)}
  return
 }
 const pass={name:d.name.trim(),owner:d.owner,id:'AG-'+(1024+s.registry.length),ops:[0,4,...d.export?[1]:[],...+d.cap?[3]:[]],cap:+d.cap,limit:+d.limit,used:0,expiry:Date.now()+d.hours*36e5}
 if(save({registry:[...s.registry,pass]},'Issued '+pass.id+' · '+pass.name)){f.reset();set(pass.name+' is ready in Scenario lab.')}
 }
 return <form ref={form} className="panel stack" onSubmit={submit}><h2>Issue a permission passport</h2><p>{server?'Saved to MySQL. Use an owner alias. Successful sample API calls count toward the lifetime limit. Scenario previews use no quota.':'Browser demo only. Use fictional aliases.'} Catalog and comparison are included. Set a positive per-order cap for purchase previews. No payments are executed.</p><div className="fields">{[['name','Agent name'],['owner','Owner alias'],['hours','Valid for (hours)',24,1,720],['limit','Maximum uses',50,1,1000],['cap','Per-order limit (₹)',0,0,10000000]].map(([k,label,v,min,max])=><label key={k}>{label}<input name={k} required maxLength={32} type={v==null?'text':'number'} min={min} max={max} defaultValue={v}/></label>)}</div><label><span><input type="checkbox" name="export"/> Allow record exports</span></label><Recommend register onApply={role=>{form.current.elements.namedItem("export").checked=role===2;form.current.elements.cap.value=role===1?50000:0}}/><button disabled={busy||!!issued} className="primary">Register agent</button>
 {issued&&<section className="stack issued" role="status"><h2>Agent registered in MySQL</h2>
 <p>{issued.agent.name} · Save the API password before leaving. It is shown only here and cannot be retrieved later.</p>
 <label>Agent ID and API username<input readOnly value={issued.agent.id} onFocus={e=>e.target.select()}/></label>
 <label>One-time password display<input readOnly type={visible?'text':'password'} value={issued.secret} autoComplete="off" onFocus={e=>e.target.select()}/></label>
 <div className="flex gap-2 flex-wrap"><button type="button" onClick={()=>display(!visible)}>{visible?'Hide':'Show'} password</button>
 <button type="button" onClick={async()=>{try{await navigator.clipboard.writeText(issued.secret);set('Password copied. Store it privately.')}catch{set('Select the password and press Ctrl+C.')}}}>Copy password</button>
 <button type="button" onClick={()=>{reveal(null);set('')}}>Done</button></div>
 <p>Test in PowerShell. Paste the password only when prompted.</p><code>curl.exe -i -u {issued.agent.id} {location.origin}/sample/catalog</code></section>}<p role="status">{msg}</p></form>
}
function groupId(d){return d.session||('Actor '+d.actor+' · '+stamp(Math.floor(d.at/36e5)*36e5))}
function Replay({log,focus,agents,show}){
 const ids=[...new Set(log.map(groupId))]
 const [id,choose]=useState(focus||ids[0]),[step,jump]=useState(0),[play,set]=useState(false)
 const rows=log.filter(d=>groupId(d)===(id||ids[0])).flatMap(d=>d.resolved?[d,{...d,event:d.resolved,at:d.reviewAt,original:d}]:[d]).sort((a,b)=>a.at-b.at)
 const d=rows[step]
 useEffect(()=>{if(!play)return;if(step>=rows.length-1){set(false);return}const t=setTimeout(()=>jump(step+1),1400);return()=>clearTimeout(t)},[play,step,rows.length])
 if(!d)return <p>Run a scenario to start a session.</p>
 return <div className="stack"><section className="panel stack"><label>Session<select value={id} onChange={e=>{choose(e.target.value);jump(0);set(false)}}>{ids.map(k=><option key={k}>{k}</option>)}</select></label><p>{agents[d.actor]} · {rows.length} events · {Math.round((rows.at(-1).at-rows[0].at)/1000)} seconds · {rows.filter(x=>!x.event&&x.operation===3).length} purchases requested</p><p>{d.session?'A session groups the same identity and app until 30 minutes of inactivity.':'Historical view grouped by identity and hour.'}</p></section>
 <section className="panel hero replay"><Shield/><div className="heroText" key={step}><p>{clock(d.at)} · {step+1} / {rows.length}</p><h2>{d.event||actions[d.operation]}</h2><Badge value={d.outcome}/><button onClick={()=>show(d.original||d)}>Inspect decision</button></div></section>
 <section className="panel stack"><p>{d.event?'Owner response · '+d.event:d.reason}</p><div className="rail">{rows.map((x,i)=><button aria-label={'Event '+(i+1)} title={clock(x.at)} key={i} className={step===i?'here':''} onClick={()=>{set(false);jump(i)}}>{i+1}</button>)}</div><input aria-label="Timeline" type="range" min="0" max={rows.length-1} value={step} onChange={e=>{set(false);jump(+e.target.value)}}/><div className="flex gap-2"><button disabled={!step} onClick={()=>{set(false);jump(step-1)}}>Back</button><button className="primary" disabled={rows.length===1} onClick={()=>{if(step===rows.length-1)jump(0);set(!play)}}>{play?'Pause':'Play session'}</button><button disabled={step===rows.length-1} onClick={()=>{set(false);jump(step+1)}}>Next</button></div>{rows.length===1&&<p>Run another scenario for this identity to extend the timeline.</p>}</section></div>
}
function Stats({items}){
 return <div className="fields">{items.map(([k,v])=><div key={k} className="stat"><p>{k}</p><strong>{v}</strong></div>)}</div>
}
function Evaluation(){
 const [cut,set]=useState(50)
 return <div className="stack enter"><section className="panel stack"><h2>Operating threshold · {cut}%</h2><input type="range" min="1" max="99" value={cut} aria-label="Operating threshold" onChange={e=>set(+e.target.value)}/><p>Move the slider to recalculate metrics from stored predictions. The classifier uses probability. The forest uses a signed anomaly cutoff. Both models use volume and repetition. Labels were assigned before generating those signals.</p></section><div className="fields">{['Logistic regression','Isolation Forest'].map((m,i)=>{
 let tp=0,fp=0,fn=0,tn=0,brier=0
 const threshold=i?(cut-50)/250:cut/100
 for(const [y,p,a] of results.rows){
 const flag=i?-a>=threshold:p>=threshold
 if(flag)y?tp++:fp++;else y?fn++:tn++
 brier+=(p-y)**2
 }
 const pct=(a,b)=>b?(100*a/b).toFixed(1)+'%':'—'
 return <section className="panel stack" key={i}><h2>{m}</h2><p>Cutoff {threshold.toFixed(3)} · {i?'Anomaly score':'Probability'}</p><Stats items={[['Precision',pct(tp,tp+fp)],['Recall',pct(tp,tp+fn)],['F1',pct(2*tp,2*tp+fp+fn)],['Flagged',pct(tp+fp,600)],['False positive rate',pct(fp,tn+fp)],['False negative rate',pct(fn,tp+fn)]]}/><h2>Confusion matrix</h2><Stats items={[['True positive',tp],['False positive',fp],['False negative',fn],['True negative',tn]]}/><p>Offline batch time · {results.latency[i]} μs per example {i?'':' · Brier score '+(brier/600).toFixed(3)}</p></section>
 })}</div><p>1,800 training examples · 600 test examples. These results describe synthetic data only. Changing this threshold leaves firewall policies unchanged.</p></div>
}
function Insights({log,state,show,agents}){
 const pending=log.filter(d=>d.outcome==='Review'&&!d.resolved&&d.deadline>Date.now()&&!d.seed)
 const measured=log.filter(d=>d.latency!=null&&!d.seed)
 const groups=fn=>Object.entries(log.reduce((a,d)=>{let k=fn(d);a[k]=(a[k]||0)+1;return a},Object.create(null))).sort((a,b)=>b[1]-a[1])
 return <div className="stack enter"><section className="panel stack"><h2>Behaviour analysis</h2><Stats items={[['Recent sessions',new Set(log.filter(x=>Date.now()-x.at<18e5).map(groupId)).size],['AI identities',agents.filter(Boolean).length-1],['Pending approvals',pending.length],['Mean risk',log.length?Math.round(log.reduce((n,d)=>n+d.risk,0)/log.length)+'/100':'—'],['Mean rule time',measured.length?(measured.reduce((n,d)=>n+d.latency,0)/measured.length).toFixed(2)+' ms':'—'],['Marked false positives',log.filter(x=>x.falsePositive).length],['Flagged',log.filter(x=>x.outcome!=='Allowed').length]]}/><p>Intent is estimated from permitted actions, repetition and request context. No keyboard, message, clipboard or pointer history is recorded.</p>{pending.map(d=><button key={d.id} onClick={()=>show(d)}>Review · {agents[d.actor]} · {actions[d.operation]} · {clock(d.at)}</button>)}</section>
 <div className="fields">{[['Estimated intent',intent],['Applications',d=>state.apps?.[d.app??0]||'Local lab'],['Decision distribution',d=>d.outcome],['Identity',d=>d.actor===3?'Human':'AI agent']].map(([name,fn])=><section className="panel stack" key={name}><h2>{name}</h2>{groups(fn).map(([k,n])=><div key={k}><div className="line"><span>{k}</span>{n}</div><div className="bar" style={{width:(100*n/log.length)+'%'}}/></div>)}</section>)}</div></div>
}
