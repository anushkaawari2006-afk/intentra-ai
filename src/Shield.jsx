import React,{useEffect,useRef} from 'react'
import * as T from 'three'
import {ShieldCheck} from 'lucide-react'

export default function Shield(){
 const ref=useRef()
 useEffect(()=>{
  const host=ref.current
  let renderer
  try{renderer=new T.WebGLRenderer({antialias:true,alpha:true})}catch{return}
  host.appendChild(renderer.domElement)
  host.classList.add('webgl')
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(35,1,.1,50)
  camera.position.z=8
  const group=new T.Group()
  scene.add(group)
  const shape=new T.Shape()
  shape.moveTo(0,1.65)
  shape.bezierCurveTo(.44,1.4,.94,1.24,1.4,1.18)
  shape.lineTo(1.34,.06)
  shape.bezierCurveTo(1.27,-.87,.68,-1.42,0,-1.78)
  shape.bezierCurveTo(-.68,-1.42,-1.27,-.87,-1.34,.06)
  shape.lineTo(-1.4,1.18)
  shape.bezierCurveTo(-.94,1.24,-.44,1.4,0,1.65)
  const layer=(scale,z,color,depth,glow,metal=.5)=>{
   const geo=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelThickness:.065,bevelSize:.055,bevelSegments:5,curveSegments:32})
   const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({color,metalness:metal,roughness:.24,emissive:glow}))
   mesh.scale.set(scale,scale,1);mesh.position.z=z;group.add(mesh)
  }
  layer(1,-.25,0x4361fb,.33,0x071050)
  layer(.971,.095,0x98dbff,.03,0x4282eb)
  layer(.934,.16,0x1c49de,.05,0x111f84)
  layer(.865,.208,0x60bcff,.03,0x3151c2)
  layer(.846,.245,0x182fc0,.05,0x0a135c)
  const contour=shape.getPoints(80)
  for(let i=0;i<22;i++){
   const scale=.81-i*.026
   const curve=contour.map(p=>new T.Vector3(p.x*scale,p.y*scale,.37))
   group.add(new T.LineLoop(new T.BufferGeometry().setFromPoints(curve),new T.LineBasicMaterial({color:0x70aaff,transparent:true,opacity:.18})))
  }
  const tick=new T.Shape()
  const pts=[[-.68,.04],[-.49,.23],[-.16,-.1],[.52,.58],[.71,.38],[-.16,-.51]]
  pts.forEach(([x,y],i)=>i?tick.lineTo(x,y):tick.moveTo(x,y));tick.closePath()
  const check=new T.Mesh(new T.ExtrudeGeometry(tick,{depth:.085,bevelSize:.035,bevelThickness:.03,bevelSegments:5}),new T.MeshStandardMaterial({color:0xffffff,emissive:0x9cdaff}))
  check.position.z=.4;group.add(check)
  const key=new T.DirectionalLight(0xcceeff,4);key.position.set(-3,4,5)
  const rim=new T.PointLight(0x9175ff,37);rim.position.set(3,-2,2)
  scene.add(key,rim,new T.AmbientLight(0x718aff,1.6))
  const field=new T.Group();scene.add(field)
  const stars=[]
  for(let i=0;i<1300;i++){
   const a=Math.random()*Math.PI*2,r=1.9+Math.random()*3.6
   stars.push(r*Math.cos(a),r*Math.sin(a)*.68,(Math.random()-.6)*2)
  }
  field.add(new T.Points(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(stars,3)),new T.PointsMaterial({size:.019,color:0x75baff,transparent:true,opacity:.84})))
  const rings=[]
  for(let j=0;j<3;j++){
   const path=new T.EllipseCurve(0,0,2.66+j*.37,2.66+j*.37)
   const line=new T.LineLoop(new T.BufferGeometry().setFromPoints(path.getPoints(180)),new T.LineBasicMaterial({color:0x739bff,opacity:.36,transparent:true}))
   line.rotation.x=1.27-j*.13;line.rotation.z=j;line.rotation.order='ZXY';line.rotation.z=-.26+j*.23
   const spark=new T.Mesh(new T.SphereGeometry(.041,12,12),new T.MeshBasicMaterial({color:0xbdefff}))
   line.add(spark);rings.push([path,spark]);scene.add(line)
  }
  const resize=new ResizeObserver(()=>{
   const w=host.clientWidth,h=host.clientHeight
   if(!w||!h)return
   camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(w,h)
  })
  resize.observe(host)
  let pointer=0
  const move=e=>pointer=(e.clientX-host.getBoundingClientRect().left)/host.clientWidth-.5
  host.addEventListener('pointermove',move)
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  renderer.setAnimationLoop(ms=>{
   const t=reduced?0:ms/1000
   group.rotation.y=-.32+Math.sin(t*.74)*.23+(reduced?0:pointer*.55)
   group.rotation.x=.05+Math.sin(t*.9)*.07;group.rotation.z=-.07
   group.position.y=.09*Math.sin(t*1.5)
   field.rotation.z=t*.028
   rings.forEach(([path,spark],j)=>{const p=path.getPoint((.1+j*.35+t*.06)%1);spark.position.set(p.x,p.y,0)})
   renderer.render(scene,camera)
  })
  return ()=>{resize.disconnect();renderer.setAnimationLoop(null);scene.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});renderer.dispose();host.removeEventListener('pointermove',move);renderer.domElement.remove()}
 },[])
 return <div ref={ref} className="shield" aria-hidden="true"><ShieldCheck size={158} strokeWidth={1.25}/></div>
}
