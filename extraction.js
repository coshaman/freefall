import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

export function extraction(town,task){
 const pad=task.steps.at(-1),root=new T.Group(),heli=new T.Group()
 town.add(root);root.add(heli);root.position.set(pad.x,pad.y,pad.z)
 const coal=0x152431,red=0xe34621,cream=0xefeedf,glass=0x163349,steel=0x78868a
 const unit=new T.BoxGeometry(),palette=new Map()
 function shape(g,geo,x,y,z,color,lit=false){
  if(!palette.has(color))palette.set(color,lit?new T.MeshBasicMaterial({color}):new T.MeshStandardMaterial({color,metalness:color===glass?.58:.22,roughness:color===glass?.18:.48}))
  const m=new T.Mesh(geo,palette.get(color));g.add(m);m.position.set(x,y,z);return m
 }
 function box(g,x,y,z,w,h,l,c,r=0,lit=false){
  const o=shape(g,r?new RoundedBoxGeometry(w,h,l,3,r):unit,x,y,z,c,lit)
  if(!r)o.scale.set(w,h,l)
  return o
 }
 function rod(g,from,to,r,color,r2=r){
  const a=new T.Vector3(...from),b=new T.Vector3(...to),mid=a.clone().lerp(b,.5)
  const m=shape(g,new T.CylinderGeometry(r2,r,b.distanceTo(a),12),mid.x,mid.y,mid.z,color)
  m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.sub(a).normalize());return m
 }
 // Twin turboshafts, skids, tail boom and high visibility rescue paint.
 box(heli,0,1.57,0,2.39,2.14,4.56,cream,.68)
 box(heli,0,.94,-.48,2.24,.95,4.92,red,.41)
 box(heli,0,1.74,-1.6,2.27,1.68,2.88,glass,.76)
 box(heli,0,1.22,-2.32,2.1,.91,1.79,cream,.43)
 box(heli,0,1.08,-3.17,.45,.21,.14,0xffedc1,.064,true)
 rod(heli,[0,1.59,-3.11],[0,2.56,-2.57],.047,cream)
 rod(heli,[0,1.62,1.5],[0,2.42,7.9],.76,cream,.155)
 box(heli,0,2.79,7.64,.16,2.49,.93,red,.07).rotation.x=.38
 box(heli,0,3.18,7.8,.19,.26,.97,cream).rotation.x=.38
 box(heli,0,2.47,6.33,3.34,.105,.64,red,.05)
 for(const s of [-1,1]){
  box(heli,s*.51,2.59,.56,.93,.79,2.93,red,.37)
  rod(heli,[s*.54,2.65,1.4],[s*.54,2.76,2.33],.265,steel,.209)
  rod(heli,[s*.54,2.76,2.32],[s*.54,2.775,2.36],.177,coal)
  for(let i=0;i<7;i++)box(heli,s*.966,2.62,.6+i*.119,.03,.31,.064,coal).rotation.x=.26
  rod(heli,[s*1.27,.093,-2.2],[s*1.27,.093,1.88],.078,coal)
  rod(heli,[s*1.27,.093,-2.2],[s*1.27,.27,-2.55],.078,coal)
  for(let z of [-1.1,1.19])rod(heli,[s*1.27,.11,z],[s*.77,.79,z],.067,steel)
  rod(heli,[s*1.08,1.4,-2.36],[s*1.07,2.49,-1.94],.052,cream)
  box(heli,s*1.162,1.96,-1.31,.052,.97,1.06,glass,.026)
  box(heli,s*1.191,1.56,.29,.04,1.67,1.65,0x09131d)
  box(heli,s*1.219,1.05,.29,.05,.16,1.61,steel)
  box(heli,s*1.67,2.5,6.34,.094,.12,.28,s>0?0x58ffb4:0xff3535,0,true)
  for(let z of [-6,6])box(root,s*6,.073,z,.32,.136,.32,0xffbe54,0,true)
 }
 const door=new T.Group();heli.add(door)
 box(door,1.26,1.57,.29,.084,1.75,1.68,cream,.035)
 box(door,1.31,1.94,.29,.085,.77,1.36,glass,.04)
 box(door,1.31,1.23,.29,.03,.21,1.67,red)
 box(door,1.36,1.45,-.29,.062,.06,.28,coal)
 const beacon=box(heli,0,4,8.08,.18,.16,.2,0xff2e1d,0,true)
 rod(heli,[0,2.56,0],[0,3.39,0],.136,steel)
 const rotor=new T.Group(),tail=new T.Group()
 rotor.position.y=3.35;tail.position.set(.23,2.5,7.84);heli.add(rotor,tail)
 for(let i=0;i<4;i++){
  const hub=new T.Group();hub.rotation.y=i*Math.PI/2;rotor.add(hub)
  box(hub,3.24,0,0,6.02,.046,.21,coal)
  box(hub,6.11,0,0,.39,.05,.22,0xf6bf3b)
 }
 box(tail,0,0,0,.052,2.21,.13,coal);box(tail,0,0,0,.052,.13,2.21,coal)
 const blur=new T.Mesh(new T.RingGeometry(.6,6.27,56),new T.MeshBasicMaterial({color:0x293742,transparent:true,opacity:.115,depthWrite:false,side:T.DoubleSide}))
 blur.rotation.x=-1.57;rotor.add(blur)
 const shadow=new T.Mesh(new T.CircleGeometry(1,32),new T.MeshBasicMaterial({color:0x13222e,transparent:true,opacity:.38,depthWrite:false}))
 root.add(shadow);shadow.rotation.x=-1.57;shadow.scale.set(1.64,3.22,1);shadow.position.set(-1.87,.055,0)
 const person=new T.Group(),limbs=[]
 root.add(person)
 box(person,0,1.14,0,.43,.68,.53,0x334859,.09)
 box(person,0,1.67,0,.38,.44,.4,coal,.15)
 box(person,-.17,1.68,0,.11,.15,.32,0xce976e,.05)
 box(person,.24,1.21,0,.29,.58,.43,red,.064)
 for(const s of [-1,1]){
  for(const leg of [true,false]){
   const joint=new T.Group();person.add(joint);limbs.push(joint);joint.position.set(0,leg?.86:1.39,s*(leg?.141:.326))
   box(joint,0,leg?-.38:-.3,0,.19,leg?.79:.62,.183,leg?coal:0x334859,.038)
   box(joint,leg?-.071:0,leg?-.79:-.62,0,leg?.33:.16,.14,.175,coal,.028)
  }
 }
 // Bake the airframe once, leaving animated doors, lights and rotors independent.
 for(const group of [heli,door]){
  const batches=new Map()
  for(const o of group.children.slice()){
   if(!o.isMesh||o===beacon)continue
   o.updateMatrix()
   const geo=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()
   geo.applyMatrix4(o.matrix)
   if(!batches.has(o.material))batches.set(o.material,[])
   batches.get(o.material).push(geo);group.remove(o)
  }
  for(const [material,geos] of batches)group.add(new T.Mesh(mergeGeometries(geos),material))
 }
 const smooth=(t,a,b)=>T.MathUtils.smoothstep(t,a,b)
 let time=0,playing=false,proximity=0
 const startPos=new T.Vector3(),origin=new T.Vector3(),initial=new T.Quaternion(),focus=new T.Vector3()
 function start(cam){
  playing=true;time=0;startPos.copy(cam.position);initial.copy(cam.quaternion)
  origin.copy(startPos).sub(root.position);origin.y=0
 }
 function reset(){time=0;proximity=0;playing=false;root.visible=false;document.body.style.removeProperty('--fade')}
 function tick(dt){
  time+=dt
  if(time>9)document.body.style.setProperty('--fade',smooth(time,9,10.18))
  return time>=10.25
 }
 function view(cam,p,menu){
  proximity=0
  const inbound=task.radioAt===null||playing?30:p.time-task.radioAt
  root.visible=!menu&&!p.training&&task.skyActive&&(inbound<26||playing||root.position.distanceToSquared(p)<210*210)
  if(!root.visible)return
  const t=time,spin=p.time+t,lift=Math.max(0,t-2.62),bank=smooth(t,4,7),fly=Math.max(0,t-4)
  rotor.rotation.y=spin*20;tail.rotation.x=spin*36;beacon.visible=spin%1.08<.33
  heli.position.set(-1.87-1.57*fly*fly,Math.min(1.24*lift*lift,9*lift)+.04*Math.sin(spin*9)*bank,-.71*fly*fly)
  heli.rotation.set(-.117*bank,1.2*bank,.15*bank*(1-smooth(t,7,9)))
  shadow.material.opacity=.38*(1-smooth(t,2.6,5.1))
  door.position.z=1.65*(1-smooth(t,1.83,2.51))
  person.visible=playing&&t>.26&&t<1.92
  if(!playing){
   // A fly-by answers the call. The same aircraft crosses the city, flares and lands.
   if(inbound<26){
    const cruise=smooth(inbound,2,24),land=smooth(inbound,19,26)
    const z=197-25*inbound
    heli.position.set(-1.87+142*(1-cruise), (48+24*smooth(inbound,3,11))*(1-land), (z-pad.z)*(1-smooth(inbound,18,24)))
    heli.rotation.set(-.085*(1-land),.4*Math.sin(cruise*Math.PI),.11*Math.cos(cruise*Math.PI)*(1-land))
    shadow.material.opacity=.38*land
    door.position.z=1.65*smooth(inbound,24,26)
   }
   proximity=1/(1+focus.copy(root.position).add(heli.position).distanceToSquared(p)/1200)
   return
  }
  const walk=smooth(t,0,1.43),step=smooth(t,1.34,1.95)
  person.position.set(T.MathUtils.lerp(origin.x,-.15,walk)-step*.79,step*.62+.048*Math.abs(Math.sin(t*10)),T.MathUtils.lerp(origin.z,.29,walk))
  person.rotation.y=Math.atan2(.29-origin.z,origin.x+.15)*(1-walk)
  person.rotation.z=step*.47
  limbs.forEach((o,i)=>o.rotation.z=(i===0||i===3?1:-1)*(.53*Math.sin(10*t)*(1-step)+step*.66))
  const dolly=smooth(t,0,1.31),pull=smooth(t,1.35,6.3)
  cam.position.copy(root.position).add(focus.set(4.4+pull*9,2.1+pull*4+heli.position.y*.63,-3.1-5.6*pull+fly*2)).lerp(startPos,1-dolly)
  focus.copy(root.position).add(heli.position);focus.y+=1.65;focus.z+=.23+pull
  cam.lookAt(focus);cam.quaternion.slerp(initial,1-smooth(t,0,.86))
 }
 return {reset,tick,start,view,get playing(){return playing},get fov(){return 74-19*smooth(time,0,2)-14*smooth(time,6,10)},get volume(){return playing?1-smooth(time,6,10):proximity}}
}
