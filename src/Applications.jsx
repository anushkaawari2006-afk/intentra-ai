import React,{useState,useEffect} from 'react'
import {Globe,Plus,KeyRound,ShieldCheck,RefreshCw,Activity,FlaskConical} from 'lucide-react'


const format=t=>t?new Date(t).toLocaleString():'Never'
const hostOf=value=>{
 const raw=value.trim()
 let u
 try{u=new URL(raw.includes('://')?raw:'https://'+raw)}catch{throw Error('Enter a hostname such as shop.example.com.')}
 if(!['https:','http:'].includes(u.protocol)||u.password||u.username||u.port||u.pathname!=='/'||u.search||u.hash||u.hostname.length>230||!/^([a-z0-9][a-z0-9-]{0,62}\.)+[a-z][a-z0-9-]{1,62}$/.test(u.hostname))throw Error('Use a domain name without a port, path or credentials.')
 return u.hostname
}
const status=a=>!a.verifiedAt?'Pending DNS':!a.suffix?'Needs key':a.seenAt>Date.now()-900000?'Connected':a.seenAt?'Inactive':a.testedAt?'Tested':'Ready to test'
const blank=(name,id,domain='')=>({name,id,domain,challenge:'intentra=demo-'+crypto.randomUUID(),strictness:50,allowExport:false,checks:0})
async function request(path,data,key){
 const r=await fetch(path,{cache:'no-store',...(data?{method:'POST',headers:{'Content-Type':'application/json',...(key?{'X-Intentra-Key':key}:{'X-Aithon':'console'})},body:JSON.stringify(data)}:{})})
 if(!r.ok)throw Error(({400:'Check the domain, name and policy fields.',401:'Check your login or the key for this application.',403:'Operator access and domain verification are required.',409:'That domain is already registered.',422:'TXT record not found. Check its name and value, then retry after DNS updates.',503:'The counter service is unavailable. Retry shortly.'})[r.status]||'Could not reach the application service. Check the backend update.')
 return r.json()
}
export default function Applications({server,state,save,go}){
 const existing=React.useRef(null)
 const [rows,put]=useState([]),[id,pick]=useState(''),[form,open]=useState(false),[busy,wait]=useState(false),[error,fail]=useState(''),[key,setKey]=useState(''),[test,report]=useState(null),[op,change]=useState('catalog'),[notice,tell]=useState(''),[confirm,ask]=useState('')
 const demo=server?[]:state.apps.map((name,i)=>({...blankDefaults,name,id:String(i),domain:i?'':'store.example.com',challenge:'intentra=demo-'+i,...state.websites?.[i],strictness:state.policies[i]??(state.app===i?state.level:50)}))
 const list=server?rows:demo,a=list.find(x=>x.id===id)||list[server?0:state.app]||list[0]
 const [level,adjust]=useState(50),[exports,allow]=useState(false)
 useEffect(()=>{adjust(a?.strictness??50);allow(!!a?.allowExport)},[a?.id,a?.strictness,a?.allowExport])
 function reset(){if(existing.current)existing.current.value='';setKey('');report(null);ask('');tell('');fail('');change('catalog')}
 async function work(fn){if(busy)return;wait(true);fail('');tell('');try{await fn()}catch(e){fail(e.message);document.querySelector('.connections')?.scrollIntoView?.({block:'start'})}finally{wait(false)}}
 const [store,setStore]=useState(null),[offline,stale]=useState(false)
 const version=React.useRef(0)
 async function local(){
  const current=++version.current
  try{
   const data=await request('/api/bytecart')
   if(current===version.current){setStore(data);stale(false)}
  }catch{if(current===version.current)stale(true)}
 }
 useEffect(()=>{if(!server)return
  const timer=setInterval(()=>{if(!document.hidden)local()},5000)
  const visible=()=>{if(!document.hidden)local()}
  document.addEventListener('visibilitychange',visible)
  return ()=>{clearInterval(timer);document.removeEventListener('visibilitychange',visible);version.current++}
 },[server])
 const paired=!!store?.paired
 const hasStore=paired||!!store?.recent?.length
 const appCount=list.length+Number(hasStore)
 async function refresh(){if(server){await Promise.all([local(),request('/api/apps').then(put)])}}
 useEffect(()=>{if(server)work(refresh)},[])
 function select(app){
  reset();open(false);pick(app.id)
  if(!server)save({app:+app.id,level:app.strictness,previous:null})
 }
 function update(command,fields={}){
  return work(async()=>{
   let next,secret='',adding=command==='register'
   if(server){
    const result=await request('/api/apps',{command,id:adding?null:a.id,...fields})
    next=result.app;secret=result.key||''
    put(old=>[next,...old.filter(x=>x.id!==next.id)])
   }else{
    if(adding&&list.some(x=>x.domain===fields.domain||x.name.toLowerCase()===fields.name.toLowerCase()))throw Error('Choose a unique application name and domain.')
    next=adding?blank(fields.name,String(list.length),fields.domain):{...a,...fields}
    if(command==='verify')next.verifiedAt=Date.now()
    if(command==='issue'||command==='revoke'){
     secret=command==='issue'?'demo_'+crypto.randomUUID():''
     next.suffix=secret.slice(-6);next.testedAt=0;next.sampleRate=0
    }
    if(command==='policy')next.testedAt=0
    if(!save({apps:adding?[...state.apps,next.name]:state.apps,websites:{...state.websites,[next.id]:next},app:+next.id,level:next.strictness,policies:{...state.policies,[next.id]:next.strictness},previous:adding?null:state.previous},next.name+' · '+command))return
   }
   reset();pick(next.id);setKey(command==='policy'?key:secret);open(false)
   tell(({register:'Application registered.',policy:'Policy saved.',verify:server?'Domain verified.':'Simulated verification complete.',issue:'Copy the new key now. It will only appear once.',revoke:'API key revoked.'})[command])
  })
 }
 function run(){
  work(async()=>{
   report(null)
   const body={appId:a.id,operation:op,test:true}
   if(server){
    const credential=(key||existing.current?.value||'').trim()
    if(!credential)throw Error('Enter the current key for this application.')
    const verdict=await request('/api/v1/check',body,credential)
    report(verdict);await refresh()
   }else{
    const minute=Math.floor(Date.now()/60000),n=a.minute===minute?a.sampleRate+1:1
    const outcome=op==='export'&&!a.allowExport?'Blocked':n>120-a.strictness?'Limited':'Allowed'
    report({outcome,reason:outcome==='Blocked'?'Exports are disabled for this application.':outcome==='Limited'?'Test rate limit reached.':'The operation is permitted by this policy.'})
    save({websites:{...state.websites,[a.id]:{...a,testedAt:Date.now(),sampleRate:n,minute}}})
   }
  })
 }
 return <div className="stack connections">
 <div className="connectHead"><div><p>{server?'Local gateway · MySQL':'Browser demo · Simulated verification and keys'}</p><h2>{appCount} {appCount===1?'application':'applications'}{paired?' · 1 locally paired':''} · {list.filter(x=>x.verifiedAt).length} DNS verified</h2></div>
 <div className="flex gap-2">{server&&<button aria-label="Refresh connections" disabled={busy} onClick={()=>work(refresh)}><RefreshCw size={16}/></button>}<button disabled={busy} className="primary" onClick={()=>{reset();open(!form)}}><Plus size={16}/>{form?'Cancel':'Register application'}</button></div></div>
 {form&&<form className="panel stack" onSubmit={e=>{e.preventDefault();let f=new FormData(e.currentTarget);try{const name=f.get('name').trim();if(!name)throw Error('Enter an application name.');update('register',{name,domain:hostOf(f.get('domain'))})}catch(e){fail(e.message)}}}>
 <div className="fields"><label>Application name<input required maxLength={48} name="name" placeholder="Acme Market"/></label><label>Website domain<input required name="domain" placeholder="shop.example.com"/></label></div>
 <p>{server?'Use a domain whose DNS records you manage.':'Use a fictional hostname. This demo makes no external DNS requests.'}</p>
 <button className="primary" disabled={busy}>Save application</button></form>}
 {error&&<p role="alert" className="notice">{error}</p>}{notice&&<p className="success" role="status">{notice}</p>}
 {offline&&<p className="notice" role="alert">Local statistics unavailable. Check the firewall and refresh. Any displayed figures are from the last update.</p>}
 {hasStore&&<StoreCard data={store} offline={offline} go={go}/>}
 {server&&store&&!hasStore&&<p className="panel">ByteCart is unpaired. Run bytecart\start.cmd from your Intentra project to pair it with Atlas AI.</p>}
 {!list.length&&!busy&&!form&&!hasStore&&<section className="panel stack"><h2>Connect your first website</h2><p>Register a domain, verify ownership and issue a key for your backend.</p></section>}
 {a&&<div className="connectGrid">
 <div className="stack"><section className="panel stack"><h2>Websites</h2>{list.map(x=><button className="siteRow" disabled={busy} aria-pressed={x.id===a.id} key={x.id} onClick={()=>select(x)}><Globe size={19}/><span><strong>{x.name}</strong><small>{x.domain||'Legacy demo'}</small><small className="siteState">{status(x)}</small></span></button>)}</section>
 <section className="panel stack"><h2><Activity size={18}/>Activity</h2><p>{server?'Authenticated checks':'Simulated test status'}</p><strong>{server?a.checks:status(a)}</strong><p>Last test · {format(a.testedAt)}</p>{server&&<><p>Last live check · {format(a.seenAt)}</p><p>Latest decision · {a.lastOutcome||'None'}</p><p>Connected means a live check arrived within 15 minutes. Refresh to update.</p></>}</section>
 </div>
 <div className="stack" key={a.id}>
 <section className="panel stack"><div className="connectHead"><h2>{a.name}</h2><span className={'badge '+(a.verifiedAt?'green':'amber')}><i/>{status(a)}</span></div>
 <p>{a.domain||'Browser workspace'} · {server?'Application ID '+a.id:'Active in Scenario lab'}</p>
 <h2><ShieldCheck size={19}/>Website ownership</h2>
 {a.verifiedAt?<p>{server?'Verified by DNS':'Demo verification'} · {format(a.verifiedAt)}</p>:<>{server?<p>Add this TXT record in your domain’s DNS settings. Keep the record for future verification.</p>:<p>Preview the DNS challenge. Verification is simulated on this public site.</p>}
 <div className="dns"><small>TXT host</small><code>_intentra.{a.domain||'demo.example.com'}</code><small>TXT value</small><code>{a.challenge}</code></div>
 <button disabled={busy} onClick={()=>update('verify')}>{server?'Verify DNS record':'Simulate verification'}</button></>}</section>
 <section className="panel stack"><h2><KeyRound size={18}/>API key</h2>
 {!a.verifiedAt?<p>Verify ownership to issue a key.</p>:<><p>{a.suffix?'Active · ••••••'+a.suffix:'No active key'} · {server?'Store the key on your backend only.':'Demo keys have no API access.'}</p>
 {key&&<label>New key<input readOnly value={key} onFocus={e=>e.target.select()}/></label>}
 {key&&<div className="flex gap-2"><button onClick={()=>work(async()=>{await navigator.clipboard.writeText(key);tell('Key copied. Store it privately.')})}>Copy key</button><button onClick={()=>{setKey('');tell('')}}>Dismiss key</button></div>}
 {confirm?<><p>The current key will immediately stop working.</p><div className="flex gap-2"><button disabled={busy} onClick={()=>update(confirm)}>Confirm {confirm==='issue'?'rotation':'revocation'}</button><button onClick={()=>ask('')}>Cancel</button></div></>:<div className="flex gap-2 flex-wrap"><button disabled={busy} onClick={()=>a.suffix?ask('issue'):update('issue')}>{a.suffix?'Rotate key':'Generate API key'}</button>{a.suffix&&<button disabled={busy} onClick={()=>ask('revoke')}>Revoke key</button>}</div>}</>}
 </section>
 <section className="panel stack"><h2>Application policy</h2><label>Strictness · {level}%<input type="range" min="0" max="100" value={level} onChange={e=>adjust(+e.target.value)}/></label><p>{120-level} checks per minute across this app. Catalog and comparison are enabled.</p>
 <label><span><input type="checkbox" checked={exports} onChange={e=>allow(e.target.checked)}/> Allow record exports</span></label><button disabled={busy||level===a.strictness&&exports===a.allowExport} onClick={()=>update('policy',{strictness:level,allowExport:exports})}>Save application policy</button></section>
 <section className="panel stack"><h2><FlaskConical size={18}/>Integration test</h2><p>Checks the saved policy without running the operation. Test traffic uses a separate counter.</p>
 {server&&a.suffix&&!key&&<label>Existing API key<input type="password" autoComplete="off" ref={existing} /></label>}
 <label>Operation<select value={op} onChange={e=>{change(e.target.value);report(null)}}><option value="catalog">Read catalog</option><option value="compare">Compare products</option><option value="export">Export records</option></select></label>
 {!a.suffix&&<p>Generate an API key to enable testing.</p>}<button className="primary" disabled={busy||!a.suffix} onClick={run}>Test integration</button>
 {test&&<p role="status" className="success">{server?'API responded':'Simulated response'} · {test.outcome} — {test.reason}</p>}
 </section></div></div>}</div>
}
const blankDefaults={verifiedAt:0,seenAt:0,checks:0,allowExport:false}

function StoreCard({data,offline,go}){
 const {totals,recent,paired,active,revoked}=data
 const total=Object.values(totals).reduce((a,b)=>a+b,0)
 const status=offline?'Stale':!paired?'Unpaired':active?'Connected':recent.length?'Idle':'Awaiting activity'
 const labels=['Read catalog','Customer export','Change settings','Purchase preview','Compare products']
 return <section className="panel stack storeCard">
 <div className="connectHead"><div><p className="storeLabel">LOCAL APPLICATION</p><h2>ByteCart</h2><a href="http://localhost:18181/" target="_blank" rel="noopener noreferrer">localhost:18181 ↗</a></div>
 <div className="stack"><span className={'badge '+(status==='Connected'?'green':'amber')}><i/>{status}</span><strong>Atlas AI · {revoked?'Revoked':'Enabled'}</strong></div></div>
 <div className="storeTotals">{[['Total',total],...['Allowed','Blocked','Review','Limited'].map(x=>[x,totals[x]||0])].map(([label,count])=><div key={label}><span>{label}</span><strong>{count.toLocaleString()}</strong></div>)}</div>
 <p>Latest request · {format(recent[0]?.at)} &nbsp; · &nbsp; {offline?'Updates paused':'Refreshes every 5 seconds'}</p>
 {recent.length>0&&<details open><summary>Recent decisions</summary>
 {recent.map(d=><div className="storeEvent" key={d.id}><span>{new Date(d.at).toLocaleTimeString()}</span><b>{labels[d.operation]}</b><span className={'badge '+({Allowed:'green',Blocked:'red'}[d.outcome]||'amber')}>{d.outcome}</span><code>{d.id}</code></div>)}</details>}
 <p>Totals include saved ByteCart decisions since pairing. Connected means a request arrived within the last 15 minutes. Revoked agents can still send requests that the firewall blocks.</p>
 <div className="flex flex-wrap gap-2"><button onClick={()=>go(3)}>Manage Atlas AI</button><button onClick={()=>go(1)}>Decision log</button></div>
 </section>
}
