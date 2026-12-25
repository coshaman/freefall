import {vehicles} from './vehicles'
import {operations} from './operations'
import * as T from 'three'
import {batch,interiors} from './interiors'
import {navigation} from './routes'
import {mission} from './mission'
export function streets(group,p,chase,sound,notice){
 const rooms=interiors(group,p,sound,notice),routes=navigation(p,rooms)
 const land=batch(group,49000),neon=batch(group,9000,new T.MeshBasicMaterial())
 const moving=batch(group,12500),lights=batch(group,1100,new T.MeshBasicMaterial())
 const detail=vehicles(group),cars=[],walkers=[],falling=[],patrol=[]
 const task=mission(group,p,chase,notice,sound)
 const white=0xe7e5d7
 // Road and pavement are textured surfaces in materials.js.
 for(const r of p.roofs.values()){
  for(const s of [-1,1]){
   land(r.x+s*13.22,.014,r.z,.16,.024,26,white)
   land(r.x,.014,r.z+s*13.22,26,.024,.16,white)
   for(let j=-2;j<=2;j++){
    if(s<0)continue
    land(r.x+j*5,.012,r.z+16,2,.023,.115,0xf3b15f)
    land(r.x+16,.012,r.z+j*5,.115,.023,2,0xf3b15f)
    if(s>0){
     land(r.x+16+j,.016,r.z+11,.52,.026,2,white)
     land(r.x+11,.016,r.z+16+j,2,.026,.52,white)
    }
   }
  }
  const x=r.x-12.65,z=r.z-11
  land(x,2.65,z,.13,5.3,.13,0x213549)
  land(x-1,5.25,z,2.14,.14,.24,0x253445)
  neon(x-1.77,5.16,z,.72,.08,.3,0xffd796)
  if(!r.round&&!r.open&&r.base>5){
   for(let s of [-1,1]){
    land(r.x,1.93,r.z+s*11.82,21,3.83,.2,0x203849)
    land(r.x,3.73,r.z+s*12.2,21,.32,1.36,r.style%2?0xaa5236:0x1d7a78)
   }
  }
 }
 // Perimeter towers give street-level sightlines a continuous skyline.
 for(let i=-17;i<=17;i++)for(let j=-17;j<=17;j++){
  if(Math.max(Math.abs(i),Math.abs(j))<14)continue
  const seed=Math.abs(i*31+j*19+i*j*7)
  const h=26+seed%105+(seed%5===1?112:0)
  if(h>138){
   const ink=seed%2?0x506480:0x3b5162
   land(i*32,h+6,j*32,20,12,21,ink)
   land(i*32,h+15,j*32,13,6,14,ink)
   land(i*32,h+28,j*32,.85,21,.85,0x37485b)
   neon(i*32,h+39,j*32,1.12,1.42,1.12,0xff7047)
   for(let k=-10;k<=10;k+=5)for(let s of [-1,1]){
    land(i*32+s*13.8,h/2,j*32+k,.6,h,1,ink)
    land(i*32+k,h/2,j*32+s*13.8,1,h,.6,ink)
   }
  }
  land(i*32,h/2,j*32,27,h,27,0x52647a)
  if(h>138||Math.abs(i)===14||Math.abs(j)===14){
   for(let y=5;y<h;y+=7)land(i*32,y,j*32,27.3,3.6,27.3,0x29435a)
  }
 }
 land.partition();neon.partition()
 for(let i=-9;i<9;i++)for(let axis=0;axis<2;axis++)for(let j=0;j<3;j++){
  const dir=(j+i)%2?1:-1
  cars.push({axis,dir,lane:i*32+16+1.32*dir,start:(i*71+axis*43+j*98+600)%296-148,speed:9+(i+4)%4,color:[0xede6d6,0xdd704e,0x537e91,0x222b38,0xe4af4e][cars.length%5]})
 }
 for(let j=0;j<690;j++){
  const r=p.roofs.get(((j*17)%19-9)*100+(Math.floor(j/19)*5)%19-9)
  walkers.push({r,k:j,fall:-Infinity,phase:j*2.72,speed:.76+(j%7)*.12})
 }
 const api={rooms,task,...routes,cars,walkers,patrol,falling,reset,draw,step,push,incident,hour:16,population:0}
 p.city=api
 api.ops=operations(group,p,api,sound,notice)
 function reset(){
  task.reset();rooms.reset();api.ops.reset();falling.length=patrol.length=0
  for(const c of cars)c.offset=0
  for(const w of walkers){w.fall=-Infinity;w.active=undefined;w.pause=0}
  chase.configure(52,p.hard?2:1)
  for(const a of chase.actors){
   const i=a.slot
   a.roadTime=0;a.exitCar=0;a.guard=false;a.nav=null;a.police=i>=4
   if(i<4){a.delay=3+i*3;continue}
   a.state='standby'
   if(i<6)dispatch(i===4?-48:48,16,a,false)
   else if(i<=10){
    dispatch(i%2?38:26,-32+[-7,-8,0,5,7][i-6],a,false)
    Object.assign(a,{guard:true,roof:p.roofs.get(99),speed:p.hard?6.7:4.4})
   }
  }
  chase.deploy()
  api.responseAt=0;api.interceptAt=0;api.wave=0;api.sent=false;api.alert=0;api.calls=0;api.population=0
 }
 function dispatch(x,z,a,car){
  const lane=Math.max(-272,Math.min(272,Math.round((z-16)/32)*32+16))
  const dir=x>0?1:-1
  Object.assign(a,{state:car?'drive':'run',x:car?x-dir*46:x,z:car?lane+dir*1.25:z,y:0,phase:0,heading:0,speed:p.hard?7.6:5.3,roof:p.checkpoint,nav:null,grip:0,strike:0,police:true,direct:false,predictAt:0,plan:null})
  if(car&&p.onScreen?.(a.x,0,a.z)){
   const other=x+dir*46
   if(!p.onScreen(other,0,lane-dir*1.25)){a.x=other;a.z=lane-dir*1.25}
   else a.x=x-dir*310
  }
  if(car)patrol.push({x:a.x,z:a.z,axis:0,dir:Math.sign(x-a.x),goal:x,a,color:white,emergency:true})
 }
 function incident(a){
  api.calls++;api.alert=p.time+10
  if(Math.hypot(a.x-p.x,a.z-p.z)<45||(!p.under&&p.onScreen?.(a.x,a.y||0,a.z)))notice('추락 사고 · 순찰차 출동')
  let officer=chase.actors.find(b=>b.state==='standby')
  if(!officer){
   officer=chase.actors.find(b=>!b.guard&&!p.onScreen?.(b.x,b.y,b.z)&&b.police&&b.state==='run'&&Math.hypot(b.x-p.x,b.z-p.z)>100&&
    (b.x-p.x)*Math.sin(p.yaw||0)+(b.z-p.z)*Math.cos(p.yaw||0)>0)
   if(!officer)return
   const i=patrol.findIndex(c=>c.a===officer);if(i>=0){if(patrol[i]===p.car||patrol[i].broken||p.onScreen?.(patrol[i].x,0,patrol[i].z))return;patrol.splice(i,1)}
  }
  dispatch(a.x,a.z,officer,true)
  const car=patrol.at(-1)
  if(Math.abs(a.z-car.z)>5){
   car.axis=1;car.x=Math.round((a.x-16)/32)*32+16+car.dir*1.25;car.z=a.z-car.dir*46;car.goal=a.z
  }
 }
 function roadContact(car,a,c,s,walker){
  if(Math.abs(a.x-car.x)>2.8||Math.abs(a.z-car.z)>2.8||Math.abs(a.y)>.95)return false
  const dx=a.x-car.x,dz=a.z-car.z
  if(Math.abs(dx*c-dz*s)>1.19||Math.abs(dx*s+dz*c)>2.32)return false
  if(walker){
   if(p.time-a.fall<3.1)return false
   a.fall=p.time;a.angle=car.angle+(car.speed>0?Math.PI:0)
  }else{
   if(a.state!=='run'||a.roadTime>0)return false
   a.roadTime=4.2;a.grip=a.strike=0;a.moving=false
   a.heading=car.angle+(car.speed>0?Math.PI:0)
  }
  return true
 }
 function strikePeople(){
  const car=p.car
  if(!car||Math.abs(car.speed)<2.6)return
  const c=Math.cos(car.angle),s=Math.sin(car.angle)
  let hit=false
  for(const a of walkers)if(a.active&&roadContact(car,a,c,s,true))hit=true
  for(const a of chase.actors)if(roadContact(car,a,c,s,false))hit=true
  if(!hit)return
  car.speed*=.78;p.crash=Math.max(.23,p.crash);sound(114,53,.18)
  api.calls++;api.alert=p.time+24
  if(p.time<api.responseAt)return
  api.responseAt=p.time+4
  let sent=0
  for(const k of [-12,12,-26,26]){
   const unit=chase.actors.find(a=>a.state==='standby')
   if(!unit)break
   dispatch(Math.max(-290,Math.min(290,car.x+k)),car.z+(Math.abs(k)>20?Math.sign(k)*24:0),unit,true)
   sent++
  }
  notice(sent?'인명 사고 · 순찰차 '+sent+'대 긴급 출동':'인명 사고 · 경찰 추격 중')
 }
 function push(a,nx,nz,force){
  if(a.r||force<8)return
  const r=p.checkpoint
  const reach=force*.45
  if(Math.max(Math.abs(a.x+nx*reach-r.x),Math.abs(a.z+nz*reach-r.z))<12.4)return
  a.out=true
  falling.push({x:a.x,z:a.z,y:a.y,v:-1,vx:nx*force*.64,vz:nz*force*.64,r,angle:a.angle})
 }
 function step(dt){
  if(dt>0&&!p.dead){api.ops.update(dt);task.step(dt)}
  if(p.training)return
  const t=p.time
  // Assign a reserve officer to a crossing ahead of a stolen vehicle.
  if(p.car&&Math.abs(p.car.speed)>9&&t>=api.interceptAt&&(!api.sent||api.wave===6)){
   const unit=chase.actors.find(a=>a.state==='standby')
   const x=16+32*Math.round((p.x+p.vx*3-16)/32)
   const z=16+32*Math.round((p.z+p.vz*3-16)/32)
   if(unit&&Math.max(Math.abs(x),Math.abs(z))<280){
    dispatch(x,z,unit,true)
    api.interceptAt=t+14
   }
  }
  if(task.type==="sewer"&&!api.sent){
   api.sent=true;api.raid=t;p.protection=Math.max(p.protection,3)
   notice('순찰차 출동')
  }
  if(api.sent&&api.wave<6&&t-api.raid>=api.wave*.68){
   const unit=chase.actors.find(a=>a.state==='standby'),k=api.wave++
   if(unit)dispatch([20,45,52,76,103,138][k],k%2?-48:-16,unit,true)
  }
  for(let j=falling.length-1;j>=0;j--){
   const a=falling[j]
   if(a.until){if(a.until<t&&!p.onScreen?.(a.x,a.y,a.z))falling.splice(j,1);continue}
   if(Math.max(Math.abs(a.x-a.r.x),Math.abs(a.z-a.r.z))<12.54){
    a.x+=a.vx*dt;a.z+=a.vz*dt
   }else{
    a.v+=21*dt;a.y-=a.v*dt
    if(a.y<=0){a.y=0;a.until=t+9;incident(a)}
   }
  }
  for(const c of cars){
   let u=c.start+c.dir*t*c.speed-(c.offset||0)
   if(t<(c.last||0)){c.offset=0;u=c.start+c.dir*t*c.speed}
   c.last=t
   if(u*c.dir>340){
    const end=-340*c.dir
    if(!p.onScreen?.(c.x,0,c.z)&&!p.onScreen?.(c.axis?c.lane:end,0,c.axis?end:c.lane)){
     c.offset=(c.offset||0)+u-end;u=end
    }else u=340*c.dir
   }
   c.x=c.axis?c.lane:u;c.z=c.axis?u:c.lane
   crash(c)
  }
  for(const c of patrol){
   if(c.parked)continue
   if(c.axis)c.z+=c.dir*16*dt;else c.x+=c.dir*16*dt
   if(!p.dead)crash(c)
   if(((c.axis?c.z:c.x)-c.goal)*c.dir>=0){
    c.parked=true
    Object.assign(c.a,{x:c.x,z:c.z,state:'run',exitCar:t,speed:p.hard?7.6:6.7})
   }
  }
  const day=Math.max(0,Math.sin((api.hour-6)*Math.PI/12))
  api.population=Math.floor(180+day*440+48*Math.cos((api.hour-18)*Math.PI/6))
  if(p.y>95)return
  for(let i=0;i<walkers.length;i++){
   const a=walkers[i],r=a.r
   if(t-a.fall<3.1){a.pause+=dt;continue}
   const phase=(a.phase+(t-a.pause)*a.speed)%50.8,u=12.7-Math.abs(phase-25.4)
   a.angle=(i%2?0:Math.PI/2)+(phase>25.4?Math.PI:0)
   a.x=r.x+(i%2?(i%4===1?12.82:-12.82):u)
   a.z=r.z+(i%2?u:(i%4?12.82:-12.82));a.y=0
   const wanted=i<api.population
   if(a.active===undefined||a.active!==wanted&&!p.onScreen?.(a.x,0,a.z))a.active=wanted
   if(!p.car&&!p.under&&a.active&&p.y<.5&&p.ground&&!p.inside&&Math.abs(a.x-p.x)<.8&&Math.abs(a.z-p.z)<.8)p.bumpActor(a)
  }
  strikePeople()
 }
 function crash(c){
  if(!p.under&&!p.car&&!p.safeRoad&&!p.dead&&p.y<1.39&&!p.inside&&Math.abs(c.x-p.x)<(c.axis?1.1:2.29)&&Math.abs(c.z-p.z)<(c.axis?2.29:1.1)){
   p.dead='차량 충돌';p.landedFatal=true;sound(181,30,.42)
  }
 }
 function vehicle(c){
  const {x,z,dir,axis,color}=c
  if(!Number.isFinite(x))return
  if(p.onScreen&&!p.onScreen(x,0,z,3.3))return
  detail.model(c,axis?(dir>0?Math.PI:0):-Math.PI/2*dir,c.emergency)
  moving(x,.59,z,axis?1.72:4.12,.72,axis?4.12:1.72,color)
  moving(x,1.14,z,axis?1.6:2.34,.59,axis?2.34:1.6,0x203343)
  moving(x,1.46,z,axis?1.57:2.2,.1,axis?2.2:1.57,color)
  for(let s of [-1,1]){
   if(c.emergency)lights(x+(axis?s*.36:0),1.62,z+(axis?0:s*.36),axis?.68:.32,.24,axis?.32:.68,(Math.floor(p.time*6)%2===0)===(s>0)?0xff2440:0x188aff)

  }
 }
 function person(a,fall){
  const {x,y,z,angle}=a,c=Math.cos(angle),s=Math.sin(angle),color=[0xe26d43,0x4cbcb4,0xffbb6f,0x7990c7][a.k%4]||0xffbb52
  const f=1.54*fall,walk=Math.sin(p.time*6+a.k)*.34*(1-fall)
  function limb(dx,h,w,len,tint,tilt=0){
   moving(x+c*dx+s*h*Math.sin(f),y+h*Math.cos(f)+.21*fall,z-s*dx+c*h*Math.sin(f),w,len,.25,tint,angle,f+tilt)
  }
  const skin=[0xe4ad86,0xac7257,0xd99469,0xf1c4a2][a.k%4]||0xe4ad86
  limb(0,1.13,.5,.68,color);limb(0,1.63,.315,.32,skin)
  limb(0,1.8,.35,.14,a.k%3?0x292430:0x6b4838)
  limb(0,1.47,.39,.087,0x263643);limb(0,.84,.46,.085,0x1c2333)
  if(!fall&&a.k%3===1)moving(x-.2*s,1.21,z-.2*c,.38,.51,.2,0x3b4256,angle)
  for(let d of [-1,1]){
   limb(.13*d,.43,.2,.84,0x293852,d*walk)
   limb(.32*d,1.14,.13,.58,color,-d*walk)
   limb(.32*d,.806,.12,.13,skin);limb(.13*d,.09,.218,.15,0x1e202d)
  }
 }
 function draw(dt,low,yaw,menu){
  if(p.under){task.draw(yaw,menu);return}
  detail.clear();api.ops.draw(detail);rooms.draw(dt,chase.actors);moving.clear();lights.clear()
  if(!p.training&&p.y<95){
  for(const c of cars)vehicle(c)
  for(const c of patrol)if(!c.parked)vehicle(c)
  for(const a of falling)person(a,1)
  for(let i=0;i<walkers.length;i++){
   const a=walkers[i]
   if(!a.active||(!menu&&p.onScreen&&!p.onScreen(a.x,0,a.z)))continue
   const age=p.time-a.fall
   person(a,T.MathUtils.smoothstep(age,0,.38)*(1-T.MathUtils.smoothstep(age,2.16,3.1)))
  }
  }
  moving.send();lights.send();detail.send()
  task.draw(yaw,menu)
 }
 reset()
 return api
}
