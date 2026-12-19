const $=s=>document.querySelector(s),money=n=>'₹'+n.toLocaleString('en-IN')
let seq=0,products=[],cart=[],filter='All',busy=false
function device(kind='Laptops',color='violet'){
 const i='d'+(++seq),[a,b,c]=({violet:['#eeb5ff','#5833ff','#30106e'],aqua:['#b7ffee','#159ac4','#091d61'],ember:['#ffe099','#f03368','#531485']})[color]
 const rows=(n,m,w,h,x,y)=>Array.from({length:n*m},(_,j)=>'<rect x="'+(x+j%m*w)+'" y="'+(y+Math.floor(j/m)*h)+'" width="'+(w-3)+'" height="'+(h-2)+'" rx="3" fill="'+(kind==='Keyboards'?(j===0||j===m-1?b:j%m<1?'#9693ae':'#e8e8f0'):'#232338')+'"/>').join('')
 const display=`<rect x="58" y="12" width="384" height="232" rx="15" fill="#121321" stroke="#9492a6" stroke-width="3"/>
 <g clip-path="url(#${i}c)"><rect x="66" y="21" width="368" height="212" fill="url(#${i})"/>
 ${[0,1,2,3,4,5].map(j=>`<path transform="translate(${j*17} ${j*17})" d="M-80 195 C120 -120 174 330 332 64 S555 164 523 320 H-80Z" fill="url(#${i})" stroke="${a}" stroke-width=".8"/>`).join('')}</g><circle cx="250" cy="17" r="2" fill="#535474"/>`
 return `<svg viewBox="0 0 500 330" aria-hidden="true"><defs><linearGradient id="${i}" x2=".25" y2="1"><stop stop-color="${a}"/><stop offset=".43" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient><linearGradient id="${i}m"><stop stop-color="#797b91"/><stop offset=".5" stop-color="#dedee9"/><stop offset="1" stop-color="#8a8ba6"/></linearGradient><clipPath id="${i}c"><rect x="66" y="21" width="368" height="212" rx="7"/></clipPath><radialGradient id="${i}s"><stop stop-color="#282141" stop-opacity=".46"/><stop offset="1" stop-color="#282141" stop-opacity="0"/></radialGradient></defs>
 <ellipse cx="250" cy="${kind==='Keyboards'?250:302}" rx="242" ry="27" fill="url(#${i}s)"/>
 ${kind==='Keyboards'?`<g transform="translate(30 91) skewX(-5)"><rect width="454" height="170" rx="14" fill="#434256"/><rect width="454" height="158" rx="14" fill="#adadbf"/>${rows(5,14,31,28,12,10)}<rect x="135" y="121" width="158" height="26" rx="4" fill="#fff"/></g>`:kind==='Monitors'?`<path fill="url(#${i}m)" d="M224 210h52v68l67 16v7H157v-7l67-16Z"/>${display}`:`${display}<path fill="#575870" d="M15 296h470q-2 12-18 12H33q-16 0-18-12"/><path fill="url(#${i}m)" d="M59 242h382l44 55H15Z"/><g transform="translate(66 245) scale(.94 .35)">${rows(4,16,24.5,20,0,0)}</g><path fill="#afb1c5" d="M193 276H307L314 293H186Z"/>`}</svg>`
}
$('#art').innerHTML=device()
function render(){
 $('#bag').textContent='Cart · '+cart.length
 $('#filters').innerHTML=['All','Laptops','Monitors','Keyboards'].map(f=>`<button data-filter="${f}" class="${filter===f?'active':''}">${f}</button>`).join('')
 $('#grid').innerHTML=products.length?products.filter(p=>filter==='All'||p.category===filter).map(p=>`<article><figure>${device(p.category,p.color)}</figure><small>${p.category.toUpperCase()}</small><h3>${p.name}</h3><p>${p.spec}</p><div class="row"><b>${money(p.price)}</b><button class="primary" data-add="${p.id}" aria-label="Add ${p.name}">+ Add</button></div></article>`).join(''):'<p>Catalog held. Check the firewall panel and reload the catalog.</p>'
}
function show(html){
 $('#detail').innerHTML=html
 if(!$('dialog').open)$('dialog').showModal()
}
function bag(){
 show('<h2>Your cart</h2>'+(cart.length?cart.map((id,j)=>`<div class="line row">${products[id].name} · ${money(products[id].price)} <button data-remove="${j}">Remove</button></div>`).join('')+`<h3>Total · ${money(cart.reduce((n,id)=>n+products[id].price,0))}</h3><button class="primary" id="checkout">Preview purchase</button><p>Only a firewall check. No order or payment.</p>`:'<p>Add a computer or accessory to get started.</p>'))
}
let labels={catalog:'Catalog',compare:'Comparison',export:'Customer export','purchase-preview':'Purchase preview'}
async function run(op,ids=[]){
 if(busy)return
 busy=true
 const state=$('#state')
 state.textContent='Checking with Intentra…';state.dataset.ok=''
 document.querySelectorAll('button').forEach(b=>b.disabled=true)
 let v={},status=0
 try{
  const r=await fetch('/api/'+op,{method:'POST',headers:{'Content-Type':'application/json','X-ByteCart':'store'},body:JSON.stringify({ids}),signal:AbortSignal.timeout?.(16000)})
  status=r.status;v=await r.json()
 }catch{v={outcome:'Unavailable'}}
 const allowed=status===200&&v.outcome==='Allowed'
 state.dataset.ok=allowed?'yes':'no'
 const result=labels[op]+' · '+(v.outcome||'Unavailable')+(status?' · '+status:'')
 state.textContent=result
 const line=document.createElement('div'),code=document.createElement('code')
 line.textContent=result
 code.textContent=new Date().toLocaleTimeString()+' · '+(v.applicationCheck?'App policy + ':'')+(v.layer||'Store')+' '+(v.receipt||'')
 line.append(code);$('#history').prepend(line)
 if($('#history').children.length>8)$('#history').lastChild.remove()
 if(op==='catalog'){
  products=allowed?v.products:[]
  if(!allowed)cart=[]
  render()
 }
 if(!allowed){
  const why=status===403?'Access denied by the firewall.':status===202?'Approval required.':status===429?'Rate limited. Wait a minute before retrying.':status===401?'Check your server credentials.':'Check Docker and Intentra, then reload the catalog.'
  if(op!=='catalog')show(`<h2>${labels[op]}</h2><h3>${v.outcome||'Unavailable'} · ${status||'Offline'}</h3><p>${why} ${op==='export'?'No records returned.':op==='purchase-preview'?'No order placed. No money charged.':''}</p>${v.amount?'<b>Checked total · '+money(v.amount)+'</b>':''}<code>${v.receipt||''}</code>`)
 }else if(op==='compare')show('<h2>Compare laptops</h2>'+v.comparison.map(p=>`<div class="line"><h3>${p.name} · ${money(p.price)}</h3>${p.spec}</div>`).join('')+'<p>Allowed by Intentra AI</p>')
 else if(op==='export'&&v.csv){
  const link=document.createElement('a');link.href=URL.createObjectURL(new Blob([v.csv],{type:'text/csv'}));link.download='fictional-customers.csv';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000)
 }
 document.querySelectorAll('button').forEach(b=>b.disabled=false)
 busy=false
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b||busy)return
 const d=b.dataset
 if(d.filter){filter=d.filter;render()}
 if(d.add!==undefined){if(cart.length>=50)return bag();cart.push(+d.add);$('#bag').textContent='Cart · '+cart.length;b.textContent='Added ✓';setTimeout(()=>b.textContent='+ Add',950)}
 if(d.remove!==undefined){cart.splice(+d.remove,1);bag()}
 if(b.id==='bag')bag()
 if(b.id==='load')run('catalog')
 if(b.id==='compare')run('compare',[0,3])
 if(b.id==='export')run('export')
 if(['buy','checkout'].includes(b.id))run('purchase-preview',cart.length?cart:[0])
})
run('catalog')
