import * as T from 'three'
import {sewer} from './sewer'
import {batch} from './interiors'
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const clamp=T.MathUtils.clamp
export function operations(group,p,city,sound,notice){
 const drain=sewer(group,p,notice),task=city.task
 const fleet=[],body=batch(group,1800),light=batch(group,650,new T.MeshBasicMaterial())

 let entrance=null,concealed=false
 let carTrip=0,hiddenTime=0,escaped=false,pressed=false
 function reset(){
  Object.assign(p,{car:null,under:false,hidden:false,crash:0,safeRoad:0,noise:0})
  entrance=null;pressed=escaped=concealed=false;carTrip=hiddenTime=0
  fleet.length=0
  for(const [x,z] of [[154,14],[24,-18],[6,14],[88,50.45],[138,-18],[-50,50],[-103,14],[-170,142],[113,142],[-203,-82],[216,78]]){
   fleet.push({x,z,parked:true,angle:Math.PI/2})
  }
 }
 const cars=()=>fleet.concat(city.patrol.filter(c=>c.parked))
 function parked(){return cars().filter(c=>!c.broken&&c!==p.car)}
 function nearby(){return parked().find(c=>dist(p,c)<3.25)}
 function hole(){return drain.nearest(p,drain.holes)}
 function parcel(x,z){return p.roofs.get(Math.round(x/32)*100+Math.round(z/32))}
 function blocked(x,z){
  const r=parcel(x,z)
  if(!r||Math.max(Math.abs(x),Math.abs(z))>429)return true
  if(!r.parkland&&(r.round?Math.hypot(x-r.x,z-r.z):Math.max(Math.abs(x-r.x),Math.abs(z-r.z)))<12.34)return true
  return r.props.some(o=>o.bottom<1.5&&Math.abs(x-o.x)<o.w&&Math.abs(z-o.z)<o.d)
 }
 function place(x,z){
  Object.assign(p,{x,z,ground:true,y:0,v:0,vx:0,vz:0,inside:null,pipe:null,anchor:0,checkpoint:parcel(x,z),kind:'거리',slide:false,canopy:false,crouch:0,vault:0,roll:0,wall:0,kick:0,buffer:0,protection:2.6,safeRoad:2})
 }
 function leave(broken){
  const car=p.car
  if(!car)return
  const c=Math.cos(car.angle),s=Math.sin(car.angle)
  let x=car.x,z=car.z
  for(const [u,w] of [[1.65,0],[-1.65,0],[0,2.85],[0,-2.85]]){
   const tx=car.x+u*c+w*s,tz=car.z-u*s+w*c
   if(!blocked(tx,tz)){x=tx;z=tz;break}
  }
  p.car=null;car.speed=0;car.broken=broken
  place(x,z)
  if(broken){p.crash=.75;sound(121,29,.48);notice('충돌 · 엔진 파손 · 도보로 탈출하세요')}
  else notice('하차')
 }
 function interact(){
  if(p.car){leave(false);return}
  const n=hole()
  if(p.under){
   if(dist(n,p)>2.1){notice('초록 사다리 옆에서 Q');return}
   if((p.training||task.type==='sewer')&&concealed&&n!==entrance)escaped=true
   p.under=p.hidden=false;place(n.x,n.z);notice('지상 복귀');return
  }
  if(p.pipe||p.down||p.inside||!p.ground||p.y>.4)return
  const car=nearby()
  if(dist(n,p)<1.9&&(!car||dist(p,n)<dist(p,car))){
   entrance=n;concealed=false;hiddenTime=0
   place(n.x,n.z);drain.enter(n);return
  }
  if(!car)return
  car.angle??=car.axis?(car.dir>0?Math.PI:0):(-Math.PI/2*car.dir)
  car.damage??=0;car.speed=0;place(car.x,car.z);p.car=car;city.alert=p.time+18
  notice('순찰차 탑승')
 }
 function drive(dt,dx,dz,keys){
  const car=p.car
  car.speed=clamp((car.speed-dz*dt*13)*Math.exp(-dt*(keys.Space?7:dz?.14:1.55)),-10,29)
  const previousAngle=car.angle
  car.angle-=dx*Math.sign(car.speed)*dt*1.72*Math.min(1,Math.abs(car.speed)/4)
  const c=Math.cos(car.angle),s=Math.sin(car.angle),t=car.speed*dt
  const x=car.x-s*t,z=car.z-c*t
  let hit=false,normalSpeed=0,other=null
  for(const u of [-.84,.84])for(const w of [-1.84,0,1.84]){
   const tx=x+u*c+w*s,tz=z-u*s+w*c
   if(blocked(tx,tz)){
    hit=true
    const alongX=blocked(tx,tz+c*t),alongZ=blocked(tx+s*t,tz)
    normalSpeed=Math.max(normalSpeed,Math.abs(car.speed)*(alongX===alongZ?1:Math.abs(alongX?s:c)))
   }
  }
  function contact(o){
   const dx=o.x-x,dz=o.z-z
   if(Math.abs(dx)>5||Math.abs(dz)>5)return false
   const diff=car.angle-(o.angle??(o.axis?0:Math.PI/2))
   const a=Math.abs(Math.sin(diff)),b=Math.abs(Math.cos(diff))
   const across=Math.abs(dx*c-dz*s),along=Math.abs(dx*s+dz*c)
   if(across>=.85+2*a+.85*b||along>=2+2*b+.85*a)return false
   // A parked vehicle may already touch another vehicle when boarded.
   if(Math.hypot(dx,dz)>Math.hypot(o.x-car.x,o.z-car.z)+.00001)return false
   other=o
   return true
  }
  if(hit||!p.training&&city.cars.some(contact)||city.patrol.some(o=>o!==car&&contact(o))||fleet.some(o=>o!==car&&contact(o))){
   if(other){
    const speed=other.parked?0:(other.speed??16)*other.dir
    const vx=-s*car.speed-(other.axis?0:speed),vz=-c*car.speed-(other.axis?speed:0)
    normalSpeed=Math.max(0,(vx*(other.x-x)+vz*(other.z-z))/Math.max(.1,dist(other,{x,z})))
   }
   car.angle=previousAngle
   p.vx=p.vz=0
   car.speed*=-.24
   if(p.time>=(car.nextImpact||0)){
    car.nextImpact=p.time+.42
    p.crash=clamp(.07+normalSpeed*.021,.07,.69)
    if(normalSpeed>2)sound(126,45,.14)
    const loss=Math.max(0,normalSpeed-7)
    car.damage=Math.min(100,(car.damage||0)+loss*loss*.27)
    if(car.damage>=100){leave(true);return}
    if(normalSpeed>7)notice('차량 충격 · 내구도 '+Math.ceil(100-car.damage)+'%')
   }
   return
  }
  p.vx=-s*car.speed;p.vz=-c*car.speed
  p.x=car.x=x;p.z=car.z=z;p.training?.driveAssist(car);p.checkpoint=parcel(x,z)
  if((p.training||task.type==='car'))carTrip=Math.min(30,carTrip+Math.abs(t))
 }
 function control(dt,dx,dz,keys,yaw){
  p.crash=Math.max(0,p.crash-dt);p.safeRoad=Math.max(0,p.safeRoad-dt)
  const trigger=keys.KeyQ&&!pressed;pressed=!!keys.KeyQ
  if(trigger&&!p.pipe&&(!p.training||p.training.allowQ()))interact()
  if(!p.car&&!p.under)return false
  p.time+=dt;p.keys=keys;p.yaw=yaw;p.protection=Math.max(0,p.protection-dt);p.sprint=false;p.buffer=0
  if(p.car)drive(dt,dx,dz,keys)
  else drain.step(dt,dx,dz,keys,yaw)
  return true
 }
 function update(dt){
  if(p.dead)return
  if((p.training||task.type==='sewer')&&p.under&&!concealed){
   hiddenTime=p.hidden?hiddenTime+dt:0
   if(hiddenTime>=2.5){concealed=true;sound(460,760,.14)}
  }
 }
 function side(q){
  if(!q||p.training)return q
  const goal=(a,job)=>({...q,x:a.x,z:a.z,y:p.under?-7:0,side:true,type:'operation',building:null,job})
  if(p.under){
   if((p.training||task.type==='sewer')&&!escaped){
    if(!concealed)return goal(drain.nearest(p,drain.cover),'은신 '+Math.min(2.5,hiddenTime).toFixed(1)+' / 2.5초')
    const exit=entrance.adj.reduce((best,n)=>dist(n,q)<dist(best,q)?n:best)
    return goal(exit,'다른 맨홀로 탈출')
   }
   return goal(drain.nearest(q,drain.holes),'지상 복귀')
  }
  if((p.training||task.type==='sewer')&&!escaped)return goal(hole(),p.car?'하차 · 맨홀':'맨홀 진입')
  if(task.type==='car'&&carTrip<30){
   if(p.car)return goal(q,'순찰차 '+Math.floor(carTrip)+' / 30m')
   const available=parked()
   if(!available.length){
    // There must always be a usable car for the compulsory drive.
    const spare=fleet[3]
    Object.assign(spare,{broken:false,damage:0,speed:0,x:88,z:50.45,angle:Math.PI/2})
    available.push(spare)
   }
   const vehicle=drain.nearest(p,available)
   return goal(vehicle,'순찰차 탑승')
  }
  if(p.car)return goal(q,dist(p,q)>7?q.job:'하차 · '+q.job)
  return q
 }
 function prompt(){
  if(p.car)return 'W/S 가감속 · A/D 조향 · Space 제동 · Q 하차'
  if(p.under&&p.capture>0)return 'Space 뿌리치기'
  if(p.under)return p.hideSpot?'Z 은신':dist(p,hole())<2.1?'Q 지상 복귀':'Z 조용히 이동'
  if(!p.inside&&p.y<.5&&p.ground){
   const n=hole(),car=nearby()
   if(dist(p,n)<1.9&&(!car||dist(p,n)<dist(p,car)))return 'Q 맨홀 진입'
   if(car)return 'Q 순찰차 탑승'
  }
  return ''
 }
 function draw(detail){
  body.clear();light.clear()
  if(p.y<90)for(const o of cars()){
   if(o===p.car||p.onScreen&&!p.onScreen(o.x,0,o.z,3.3))continue
   const h=o.angle??(o.axis?(o.dir>0?Math.PI:0):-Math.PI/2*o.dir)
   detail?.model(o,h,true)
   const c=Math.cos(h),s=Math.sin(h)
   function part(u,y,w,width,height,len,color,lit=false){
    ;(lit?light:body)(o.x+c*u+s*w,y,o.z-s*u+c*w,width,height,len,color,h)
   }
   part(0,.63,0,1.79,.78,4.06,o.broken?0x423937:0xe5ecf2)
   part(0,1.2,0,1.62,.57,2.27,0x102639)
   part(0,1.51,0,1.68,.09,2.24,0x25436a)
   for(const sign of [-1,1]){
    part(sign*.9,.72,0,.04,.38,3.9,0x155fd2)
    part(sign*.36,1.66,0,.69,.21,.35,o.broken?0x38312f:sign>0?0xff3426:0x2bbeff,!o.broken)
    part(sign*.84,1.37,-.1,.09,.12,2.22,0x263c59)
    part(sign*.702,.809,-1.79,.32,.084,.5,0x385478)
    part(sign*.84,.655,1.71,.13,.22,.23,0xffbc46)
   }
   if(o.broken)part(0,1.07,-1.64,1.55,.25,.8,0x151415)
  }
  body.send();light.send()
 }
 function markers(dot){
  for(const h of drain.holes)dot(h,'#49f5bc',5)
  if(p.under){
   for(const b of drain.cover)dot(b,'#58c2ff',4)
   for(const a of drain.hunters)if(dist(a,p)<12)dot(a,'#ff5045',5)
  }else for(const c of parked())dot(c,'#49aaff',7)
 }
 return {drain,control,reset,side,update,prompt,draw,markers,map:drain.map,fleet,get escaped(){return escaped},get distance(){return carTrip},get driven(){return carTrip>=30},get concealed(){return concealed}}
}
