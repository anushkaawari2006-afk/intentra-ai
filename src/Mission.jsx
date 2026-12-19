import React,{useState,useEffect,useRef} from 'react'
const tabs=['Intent drift','Digital twin','Privacy budget','Agent network','Minimum access']
const tasks=['Search laptops','Compare specifications','Read customer reviews','Add laptop to cart','Purchase laptop']
const meanings=['Product search','Product comparison','Product research','Cart modification','Purchase']
const reasons=['Search fits the research task.','Comparing specifications supports the goal.','Reviews help evaluate each laptop.','Changing the cart requires confirmation.','Buying is outside the research mandate.']
const access=['Product search','Read specifications','Read reviews','Personal information','Make payments','Change settings','Export records']
const agents=['Atlas · Search','Nova · Compare','Orion · Payment']
const costs=[['Product details',0],['Preferences',5],['Purchase history',20],['Delivery address',30],['Contact details',25]]
const money=n=>'₹'+Number(n).toLocaleString('en-IN')
const colors=['#58efc5','#ffbf57','#ff668b']
export function Meter({n,label='Risk'}){
 return <div className="gauge" style={{'--tone':colors[n>69?2:n>39?1:0]}}><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="43" stroke="#243451"/><circle cx="50" cy="50" r="43" stroke="var(--tone)" pathLength="100" strokeDasharray={n+' 100'}/></svg><b>{n}<small>{label}</small></b></div>
}
function Scene({mode,value,status,select,chosen}){
 const ref=useRef()
 useEffect(()=>{
 const el=ref.current,c=el.getContext('2d')
 if(!c)return
 let frame,points=[],hover=0
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
 function draw(ms){
 const t=reduce?0:ms/1000,w=el.clientWidth||600,h=el.clientHeight||260,d=Math.min(devicePixelRatio||1,2)
 if(el.width!==Math.round(w*d)||el.height!==Math.round(h*d)){el.width=Math.round(w*d);el.height=Math.round(h*d)}
 c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,w,h)
 const s=Math.min(w/560,h/245);c.translate(w/2,h/2);c.scale(s,s)
 const tilt=.16*Math.sin(t*.65)+hover
 function project(x,y,z){const k=690/(690-z*Math.cos(tilt)-x*Math.sin(tilt));return [(x*Math.cos(tilt)-z*Math.sin(tilt))*k,(y+z*.35)*k,k]}
 function line(a,b,color,width=1){c.beginPath();c.moveTo(...a.slice(0,2));c.lineTo(...b.slice(0,2));c.strokeStyle=color;c.lineWidth=width;c.stroke()}
 function ring(x,y,r,col,fill){c.beginPath();c.ellipse(x,y,r,r*.29,0,0,7);c.strokeStyle=col;c.lineWidth=1.5;if(fill){c.fillStyle=fill;c.fill()}c.stroke()}
 function ball([x,y,k],r,col){r*=k;let g=c.createRadialGradient(x-r*.32,y-r*.4,0,x,y,r);g.addColorStop(0,'white');g.addColorStop(.35,col);g.addColorStop(1,'#132c65');c.fillStyle=g;c.beginPath();c.arc(x,y,r,0,7);c.shadowColor=col;c.shadowBlur=17;c.fill();c.shadowBlur=0;c.strokeStyle=col;c.stroke()}
 function label(x,y,str){c.font='600 16px system-ui';c.fillStyle='#e1edff';c.textAlign='center';c.fillText(str,x,y)}
 function flow(a,b,col){c.shadowColor=col;c.shadowBlur=12;line(a,b,col,2);c.shadowBlur=0;for(let i=0;i<3;i++){const u=(t*.45+i/3)%1;ball(a.map((v,j)=>v+(b[j]-v)*u),3,col)}}
 for(let i=-9;i<=9;i++){line(project(i*44,81,-310),project(i*44,81,150),'#3764af38');line(project(-400,81,i*32),project(400,81,i*32),'#3764af38')}
 if(mode===0){
 const pts=[-200,-100,0,100,200].map((x,i)=>project(x,-24+Math.sin(t+i)*5,-40+i*9))
 pts.forEach((p,i)=>{if(i)flow(pts[i-1],p,i<=Math.min(value,2)?colors[0]:'#3867af');ball(p,12,i<=Math.min(value,2)?colors[0]:'#739fff')})
 label(-155,-72,'Research');label(155,-72,'Original goal')
 if(value>=3){let end=project(104,42,36);flow(pts[2],end,colors[1]);ball(end,15,colors[1]);if(value===4){let b=project(197,57,52);flow(end,b,colors[2]);ball(b,16,colors[2])}label(98,109,value===4?'Purchase blocked':'Confirm cart')}
 }else if(mode===1){
 for(let i=0;i<2;i++){const x=i?129:-129,y=56+5*Math.sin(t*1.6),n=i?value:1,col=i?colors[status]:'#729fff'
 ring(x,y,93,col,'#102247');for(let j=0;j<16*n;j++){ring(x,y-7-j*6,69,col,'#12285c')}
 ring(x+Math.sin(t)*6,y-99,77,'#90baff77');label(x,110,i?'Projected':'Current')}
 flow([-52,0,1],[52,0,1],'#81baff')
 }else if(mode===2){
 const y=5*Math.sin(t),r=89,fill=y+r-2*r*value
 c.save();c.beginPath();c.arc(0,y,r,0,7);c.clip();let g=c.createLinearGradient(0,-90,0,90);g.addColorStop(0,'#55f4ff');g.addColorStop(1,'#265cf4');c.fillStyle=g;c.fillRect(-95,fill,190,190)
 ring(0,fill,Math.sqrt(Math.max(0,r*r-(fill-y)**2)),'#a1fbff','#5fe9ff');c.restore()
 const shine=c.createRadialGradient(-34,-39,0,0,0,90);shine.addColorStop(0,'#ffffff80');shine.addColorStop(.35,'#74c7ff10');shine.addColorStop(.9,'#407bff33');shine.addColorStop(1,'#b7f8ff');c.beginPath();c.arc(0,y,r,0,7);c.fillStyle=shine;c.fill();ring(0,97,75,'#509cff');label(0,y+5,Math.round(value*100)+'% left')
 }else{
 const pts=[project(-175,20,30),project(0,-61,-55),project(175,20,30)]
 flow(pts[0],pts[1],colors[0]);flow(pts[1],pts[2],colors[status]);line(pts[0],pts[2],'#5278c0')
 points=pts.map(([x,y,k],i)=>{y+=Math.sin(t*1.7+i)*5;ball([x,y,k],chosen===i?31:23,i===2?colors[status]:'#69b4ff');ring(x,y,42,chosen===i?'white':'#87baff');label(x,y+58,['Atlas','Nova','Orion'][i]);return [x*s+w/2,y*s+h/2]})
 }
 if(!reduce)frame=requestAnimationFrame(draw)
 }
 el.onpointermove=e=>{if(!reduce)hover=(e.offsetX/el.clientWidth-.5)*.22}
 el.onclick=e=>{if(mode===3){let i=points.findIndex(([x,y])=>Math.hypot(e.offsetX-x,e.offsetY-y)<47);if(i>=0)select(i)}}
 draw(0);window.addEventListener('resize',resize)
 function resize(){cancelAnimationFrame(frame);draw(0)}
 return()=>{cancelAnimationFrame(frame);window.removeEventListener('resize',resize);el.onclick=el.onpointermove=null}
 },[mode,value,status,chosen])
 return <canvas ref={ref} className="missionScene" aria-label={tabs[mode]+' visualization'}/>
}
export function Recommend({onApply,register=false}){
 const [role,setRole]=useState(0),[checked,check]=useState([0,1,2,3,4,5]),[applied,apply]=useState(false)
 const need=[[0,1,2],[0,1,2,4],[0,1,2,6]][role]
 const extra=checked.filter(i=>!need.includes(i))
 return <section className="panel stack"><h2>Permission reduction report</h2><label>Assigned task<select value={role} onChange={e=>{setRole(+e.target.value);apply(false)}}>{['Compare five laptops','Compare and request a purchase','Compare and export results'].map((a,i)=><option key={i} value={i}>{a}</option>)}</select></label>
 {access.map((a,i)=><div className="line" key={a}><label><span><input type="checkbox" checked={checked.includes(i)} onChange={()=>{apply(false);check(checked.includes(i)?checked.filter(j=>j!==i):[...checked,i])}}/> {a}</span></label><b style={{color:need.includes(i)?colors[0]:colors[1]}}>{need.includes(i)?checked.includes(i)?'Keep':'Required':checked.includes(i)?'Remove':'Off'}</b></div>)}
 <p>{extra.length} unnecessary permissions · {need.length} needed. Personal data and settings are unavailable to registered agents.</p>
 <button type="button" onClick={()=>{check(need);apply(true);onApply?.(role)}}>{register?'Apply to passport':'Apply minimum access'}</button>{applied&&<p role="status">{register?'Form updated. Check the limits above before registration.':'Preview updated. Issue a passport in AI agents to activate.'}</p>}</section>
}
const fresh={history:[],remaining:100,usage:[],transfers:[],budget:50000,price:45000,approved:false}
export default function Mission({stop,go}){
 const [mode,tab]=useState(0),[node,choose]=useState(0),[m,set]=useState(()=>{try{return JSON.parse(sessionStorage.mission3)||fresh}catch{return fresh}})
 const [play,run]=useState(false)
 function update(p){const n={...m,...p};set(n);try{sessionStorage.mission3=JSON.stringify(n)}catch{}}
 const {history,remaining,usage,transfers,budget,price,approved}=m
 const last=history[0]??0,alignment=[100,100,100,55,0][last]
 function step(i){update({history:[i,...history].slice(0,30)})}
 useEffect(()=>{if(!play)return;if(last===4){run(false);return}let timer=setTimeout(()=>step(last+1),1050);return()=>clearTimeout(timer)},[play,m])
 const cash=budget-price,invalid=price<=0||budget<=0||!Number.isInteger(price)||!Number.isInteger(budget)
 const result=invalid?'Enter positive whole rupee amounts':stop?'Blocked · emergency pause':cash<0?'Blocked · insufficient funds':price>=60000?'Blocked · outside task budget':!approved?'Request approval':'Payment permission verified · research task still blocks purchase'
 const risk=[12,Math.min(100,18+transfers.filter(t=>t.denied).length*15),stop||last===4?95:last===3?60:25]
 const total=Math.round(risk.reduce((a,b)=>a+b)/3)
 function spend(i,allow=false){
 const [name,cost]=costs[i],over=cost>remaining
 if(over&&!allow){update({pending:i});return}
 update({remaining:over?remaining:remaining-cost,pending:null,usage:[name+' · '+(over?'One-time exception approved':cost+' points'),...usage].slice(0,20)})
 }
 function send(i){
 let denied=i===2||i===1&&(stop||!approved||invalid||cash<0||price>=60000)
 update({transfers:[{denied,text:['Atlas → Nova · Product list','Nova → Orion · Quote only','Atlas → Orion · Contact details'][i]},...transfers].slice(0,20)})
 }
 return <div className="stack mission">
 <div className="flex gap-2 flex-wrap">{tabs.map((a,i)=><button key={a} aria-pressed={mode===i} onClick={()=>{run(false);tab(i)}}>{a}</button>)}</div>
 <div className="flex gap-2 flex-wrap items-center justify-between"><p>Research only · Find the best laptop under ₹60,000.</p><button onClick={()=>{run(false);update({...fresh,pending:null});choose(0)}}>Reset session</button></div>
 {mode===0&&<><section className="panel stack"><div className="flex items-center justify-between gap-3"><div><p>Estimated intent</p><h2>{meanings[last]}</h2><p>{alignment}% aligned · Rule-based estimate</p></div><Meter n={100-alignment} label="Drift"/></div>
 <Scene mode={0} value={last}/><h2 style={{color:colors[last<3?0:last-2]}}>{['Allowed','Allowed','Allowed','Confirmation required','Blocked'][last]}</h2><p>{reasons[last]}</p>
 <div className="flex gap-2 flex-wrap"><button className="primary" onClick={()=>{if(!play)step(0);run(!play)}}>{play?'Pause demo':'Play full task'}</button><button onClick={()=>{run(false);tab(1)}}>Preview purchase →</button></div></section>
 <section className="panel stack"><h2>Test an action</h2><div className="flex gap-2 flex-wrap">{tasks.map((a,i)=><button key={a} aria-pressed={last===i} onClick={()=>{run(false);step(i)}}>{a}</button>)}</div><h2>Deviation timeline</h2>{!history.length&&<p>Ready to record the first action.</p>}{history.map((i,j)=><div className="line" key={j}><span>{history.length-j} · {tasks[i]}</span><b style={{color:colors[i<3?0:i-2]}}>{['Allow','Allow','Allow','Confirm','Block'][i]}</b></div>)}</section></>}
 {mode===1&&<section className="panel stack"><h2>Purchase simulation</h2><Scene mode={1} value={Math.min(1,Math.max(0,cash/(budget||1)))} status={cash<0||stop?2:approved?0:1}/>
 <div className="fields">{[['Available budget','budget'],['Requested amount','price']].map(([a,k])=><label key={k}>{a} (₹)<input type="number" min="1" value={m[k]||''} onChange={e=>update({[k]:Number(e.target.value),approved:false})}/></label>)}</div>
 <label><span><input type="checkbox" checked={approved} onChange={e=>update({approved:e.target.checked})}/> Simulate payment authorization for this amount</span></label>
 <div className="line">Projected balance <b>{invalid?'—':money(cash)}</b></div><div className="line">Financial impact <b>{invalid?'—':price/budget>=.75?'High':price/budget>=.3?'Medium':'Low'}</b></div><h2>{result}</h2><p>The model copies the session budget. No money moves. Payment consent alone cannot expand a research task.</p></section>}
 {mode===2&&<section className="panel stack"><h2>{remaining} / 100 privacy points</h2><Scene mode={2} value={remaining/100}/><p>Choose a fictional data request. Each access uses the listed points. Exceptions apply to one request only.</p>
 {costs.map(([name,c],i)=><button key={name} disabled={m.pending!=null} onClick={()=>spend(i)}>{name} · {c} pts</button>)}
 {m.pending!=null&&<><h2>Approval required · {costs[m.pending][0]}</h2><div className="flex gap-2"><button disabled={stop} onClick={()=>spend(m.pending,true)}>Approve once</button><button onClick={()=>update({pending:null,usage:['Denied · '+costs[m.pending][0],...usage]})}>Deny</button></div></>}
 {usage.map((a,i)=><p key={i}>{a}</p>)}</section>}
 {mode===3&&<section className="panel stack"><div className="flex items-center justify-between"><div><h2>Delegation map</h2><p>Session risk · Mean of three illustrative scores</p></div><Meter n={total}/></div><Scene mode={3} status={stop||last===4?2:approved?0:1} chosen={node} select={choose}/>
 <div className="flex gap-2 flex-wrap">{agents.map((a,i)=><button key={a} aria-pressed={node===i} onClick={()=>choose(i)}>{a} · {risk[i]}</button>)}</div><p>{['Atlas may share product lists with Nova. Personal information is restricted.','Nova may forward a quote after payment consent in Digital twin. Rejected transfers raise its score.','Orion may receive approved quotes. Research-only tasks cannot release payments.'][node]}</p><h2>Test a transfer</h2><div className="flex gap-2 flex-wrap">{['Send product list','Forward quote','Share contact details'].map((a,i)=><button key={a} onClick={()=>send(i)}>{a}</button>)}</div>{transfers.map((t,i)=><div className="line" key={i}>{t.text}<b style={{color:colors[t.denied?2:0]}}>{t.denied?'Blocked':'Allowed'}</b></div>)}</section>}
 {mode===4&&<><Recommend/><button className="primary" onClick={()=>go(3)}>Open agent registration →</button></>}
 <p>Isolated browser simulation · Fictional agents and data · No external actions</p></div>
}
