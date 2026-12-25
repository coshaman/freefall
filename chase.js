import {route as spine} from './skyline'
import * as T from 'three'
import {heightAt} from './parkour'

// A small pursuit group shares a single animated instance buffer.
export function createChase(group,player,tone,random=Math.random){
 const levels=[
  {speed:5.2,spread:1.2,chance:.48,range:7.3,think:.95,interval:2.4},
  {speed:6.9,spread:1.45,chance:.72,range:8.25,think:.65,interval:1.5},
  {speed:12.1,spread:1.65,chance:.955,range:11.6,think:.23,interval:.59}
 ]
 if(player.story)Object.assign(levels[1],{range:9.35,chance:.82,think:.42})
 const capacity=player.story?52:12
 let level=levels[1]
 // Reuse the lit, instanced rooftop shader and allocate all attributes before play.
 const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial(),31*capacity)
 mesh.setColorAt(0,new T.Color(0xffffff))
 mesh.frustumCulled=false;mesh.count=0;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);group.add(mesh)
 const body=new T.Object3D(),color=new T.Color()
 let painted=0
 const actors=Array.from({length:capacity},(_,slot)=>({
  slot,role:player.story&&slot>=4?['pursuit','block','flank','pursuit','block'][ (slot-4)%5 ]:['pursuit','roof','flank','block'][slot%4]
 }))
 const api={actors,deploy,configure,count:4,difficulty:1,reset,step,draw,nearest:null,distance:Infinity,misses:0,leaps:0}
 const map=player.roofs
 // Reuse the same typed buffers for every pursuit search.
 const nodes=[...map.values()],ids=new Map(nodes.map((r,i)=>[r,i]))
 const queue=new Int16Array(nodes.length),first=new Int16Array(nodes.length),seen=new Uint32Array(nodes.length)
 let search=0
 const directions=[1,-1,100,-100]
 const near=(x,z)=>map.get(Math.round(x/32)*100+Math.round(z/32))
 let beat=0
 function configure(count,difficulty){
  api.count=T.MathUtils.clamp(Math.trunc(count),0,capacity)
  api.difficulty=T.MathUtils.clamp(Math.trunc(difficulty),0,2)
  level=levels[api.difficulty]
  reset()
 }
 function reset(){
  api.distance=Infinity;api.nearest=null;api.misses=api.leaps=0;beat=0;mesh.count=0
  for(let i=0;i<actors.length;i++){actors[i].strike=actors[i].grip=0;actors[i].direct=false;actors[i].plan=null;actors[i].predictAt=0;actors[i].state='wait';actors[i].delay=(api.difficulty===2?2.1:2.8)+i*level.interval}
 }
 // All units for the final run are stationed on real roofs before play.
 function deploy(){
  const posts=[1,2,3,4,5,6,7,8,9,10,12,13,14,15,17,18,19,21,22,23,25,27,29,31]
  for(let i=28;i<api.count;i++){
   const k=i-28,n=posts[k],side=k%4===1||k%4===3
   const id=spine[n]+(side&&n>=7&&n<=22?(k%4===1?-100:100):side&&n>22?1:0)
   const r=map.get(id),role=k%4===2?'block':side?'flank':'pursuit'
   const x=r.x+((k%3)-1)*3,z=r.z+(k%2?3:-3)
   Object.assign(actors[i],{police:false,wave:true,role,state:'patrol',roof:r,post:n,x,z,y:heightAt(r,z,x),
    heading:Math.PI,phase:k,moving:false,next:null,wait:0,rethink:0,panic:false,
    speed:(player.hard?12.55:player.normal?11.4:10.25)+(role==='pursuit'?1.3:role==='flank'?.65:0)})
  }
 }
 function outOfView(x,z,y){
  if(player.onScreen?.(x,y,z))return false
  if(player.yaw===undefined)return true
  const dx=x-player.x,dz=z-player.z
  return dx*Math.sin(player.yaw)+dz*Math.cos(player.yaw)>-.14*Math.hypot(dx,dz)
 }
 function spawn(a,index){
  const center=near(player.x,player.z)||player.checkpoint
  for(let trial=0;trial<28;trial++){
   let radius=index===0?1:2+Math.floor(random()*2)
   const cut=(a.role==="block"||a.role==="roof")&&trial<6&&Math.hypot(player.vx,player.vz)>5
   const angle=cut?Math.atan2(player.vz,player.vx)+(random()-.5)*1.25:random()*Math.PI*2+trial*2.4
   const r=map.get(center.id+Math.round(Math.cos(angle)*radius)*100+Math.round(Math.sin(angle)*radius))
   if(!r||r.parkland||!outOfView(r.x+(r.open?5:0),r.z,r.h)||(!player.story&&(r.h<center.h-3||r.h>center.h+14))||Math.hypot(r.x-player.x,r.z-player.z)<25)continue
   if(actors.some(b=>b!==a&&!b.police&&b.state!=='wait'&&b.roof===r))continue
   if(!route(r,center)&&(!player.story||radius>2))continue
   Object.assign(a,{nav:null,direct:false,plan:null,predictAt:0,roof:r,x:r.x+(r.open?5:0),z:r.z,y:r.h,state:'run',speed:level.speed+random()*level.spread,
    strike:0,grip:0,phase:0,heading:0,next:null,rethink:0,wait:0,moving:false})
   // Enter over a parapet, never materialise upright in the middle of a roof.
   if(player.story&&r.pipes.length){
    const q=r.pipes.find(p=>outOfView(p.x,p.z,p.h)&&Math.hypot(p.x-player.x,p.z-player.z)>24)
    if(!q)continue
    Object.assign(a,{state:'climb',next:r,time:0,duration:1.24,x:q.x+q.u*.6,z:q.z+q.w*.6,y:q.h-5.7,heading:Math.atan2(-q.u,-q.w)})
    Object.assign(a,{ax:a.x,ay:a.y,az:a.z,bx:q.x-1.85*q.u,by:q.h,bz:q.z-1.85*q.w})
   }
   return
  }
  a.state='wait';a.delay=1
 }
 function recycle(a){if(a.wave)return;a.state='wait';a.delay=api.difficulty===2?.7+random():1.2+random()*2.3}
 // At most a few local roofs are explored, only at route changes.
 function route(from,to){
  if(from===to)return null
  const origin=ids.get(from)
  search++;seen[origin]=search;queue[0]=origin
  let length=1,best=-1,cost=Math.hypot(from.x-to.x,from.z-to.z)
  for(let i=0;i<length&&i<28;i++){
   const ri=queue[i],r=nodes[ri]
   for(const k of directions){
    const dest=map.get(r.id+k),di=ids.get(dest)
    if(!dest||dest.parkland||seen[di]===search)continue
    const sign=Math.sign(dest.z-r.z)
    const side=Math.sign(dest.x-r.x)
    const drop=heightAt(r,r.z+sign*r.size,r.x+side*r.size)-heightAt(dest,dest.z-sign*dest.size,dest.x-side*dest.size)
    const pipeRoute=player.story&&dest===to&&drop< -8&&dest.pipes.some(q=>q.u===-side&&q.w===-sign)
    if((!pipeRoute&&drop<(api.difficulty===2?-13:player.story?-8.2:-1.3))||drop>(api.difficulty===2?24:16)||32.44-r.size-dest.size>level.range)continue
    seen[di]=search;first[di]=ri===origin?di:first[ri];queue[length++]=di
    if(dest===to)return nodes[first[di]]
    const d=Math.hypot(dest.x-to.x,dest.z-to.z)
    if(d<cost){cost=d;best=first[di]}
   }
  }
  return best<0?null:nodes[best]
 }
 function advance(a,dt,target){
  const r=a.roof
  if(a.state==='climb'){
   const f=Math.min(1,(a.time+=dt)/a.duration)
   a.y=a.ay+(a.by-a.ay)*f
   a.x=a.ax+(a.bx-a.ax)*f;a.z=a.az+(a.bz-a.az)*f
   a.phase+=dt*10
   if(f===1){a.roof=a.next;a.next=null;a.state='run';a.rethink=0}
   return
  }
  if(a.state==='miss'){
   a.time+=dt
   a.y-=dt*(3+20*a.time)
   const coast=dt*4.2*Math.exp(-3.8*a.time)
   a.x+=a.mx*coast;a.z+=a.mz*coast;a.heading+=dt*(a.slot%2?1.7:-1.35)
   if(player.story){
    if(a.y<=0){a.y=0;a.state='fallen';a.time=0;a.moving=false;if(!a.wave)player.city.incident(a)}
   }else if(a.time>Math.min(10,Math.sqrt(a.ay/11))&&outOfView(a.x,a.z,a.y))recycle(a)
   return
  }
  if(a.state==='leap'){
   a.time+=dt
   const f=Math.min(1,a.time/a.duration)
   a.x=a.ax+(a.bx-a.ax)*f;a.z=a.az+(a.bz-a.az)*f
   a.y=a.ay+(a.by-a.ay)*f+7.4*f*(1-f)
   if(a.fail&&f>.53){
    a.state='miss';a.time=0;a.mx=Math.sign(a.bx-a.ax);a.mz=Math.sign(a.bz-a.az)
    a.panic=true;a.fallId=(a.fallId||0)+1;api.misses++;return
   }
   if(f===1){
    if(a.ascend){
     a.state='climb';a.time=0;a.duration=.42+(a.top-a.y)/5.8
     a.ax=a.x;a.az=a.z;a.ay=a.y;a.bx=a.ex;a.bz=a.ez;a.by=a.top
    }else{a.roof=a.next;a.next=null;a.state='run';a.rethink=0}
   }
   return
  }
  if(a.strike>0){
   a.strike=Math.max(0,a.strike-dt);a.moving=false;return
  }
  if(a.wave&&a.role==='block'&&target!==r&&spine.indexOf(target)<a.post&&Math.hypot(player.x-a.x,player.z-a.z)>12){
   // Stand across the approaching lane, track lateral dodges and commit late.
   const prev=map.get(spine[a.post-1]),east=prev.x!==r.x
   const side=T.MathUtils.clamp(east?player.z-r.z:player.x-r.x,-5,5)
   const dx=r.x+(east?Math.sign(prev.x-r.x)*6:side)-a.x
   const dz=r.z+(east?side:Math.sign(prev.z-r.z)*6)-a.z
   const f=Math.min(1,dt*6/Math.max(.001,Math.hypot(dx,dz)))
   a.x+=dx*f;a.z+=dz*f;a.y=heightAt(r,a.z,a.x)
   a.heading=Math.atan2(player.x-a.x,player.z-a.z);a.moving=f<1;a.phase+=dt*8;return
  }
  a.rethink-=dt
  if(a.rethink<=0){
   const speed=Math.hypot(player.vx,player.vz)
   const forecast=!player.pipe&&speed>3&&a.role!=='pursuit'&&r!==target
   const lead=a.role==='block'?2.35:a.role==='roof'?1.8:.75
   const offset=a.role==='flank'?(a.slot%2?17:-17):0
   let goal=target
   if(forecast){
    const b=near(player.x+player.vx*lead-player.vz*offset/speed,player.z+player.vz*lead+player.vx*offset/speed)
    if(b&&!b.parkland)goal=b
   }
   a.plan=goal
   a.next=r===target||r===goal?null:route(r,goal)||route(r,target)
   a.rethink=player.hard?.14:Math.min(.38,level.think)
   if(!a.next&&r!==target&&r!==goal){
    a.wait+=level.think
    if(a.wait>(player.story?2:4)&&outOfView(a.x,a.z,a.y)&&Math.hypot(a.x-player.x,a.z-player.z)>38){recycle(a);return}
   }else a.wait=0
  }
  let next=a.next
  if(r===target)next=a.next=null
  let u=next?Math.sign(next.x-r.x):0,w=next?Math.sign(next.z-r.z):0
  let tx=next?r.x+u*(r.size-.22):T.MathUtils.clamp(player.x,r.x-r.size+.3,r.x+r.size-.3)
  let tz=next?r.z+w*(r.size-.22):T.MathUtils.clamp(player.z,r.z-r.size+.3,r.z+r.size-.3)
  if(r===target&&api.difficulty>0){
   const d=Math.hypot(player.x-a.x,player.z-a.z)
   const lead=Math.min(1,Math.max(0,(d-2)/9))*(a.role==="block"?1.05:a.role==="pursuit"?.1:api.difficulty===2?.64:.32)
   const flank=a.role==='flank'?Math.min(4,Math.max(0,d-3)*.5)*(a.slot%2?1:-1):0
   const len=Math.max(1,Math.hypot(player.vx,player.vz))
   tx=T.MathUtils.clamp(player.x+lead*player.vx-flank*player.vz/len,r.x-r.size+.3,r.x+r.size-.3)
   tz=T.MathUtils.clamp(player.z+lead*player.vz+flank*player.vx/len,r.z-r.size+.3,r.z+r.size-.3)
  }
  if(!next&&r!==target&&a.plan===r){
   // Watch the incoming edge from a few steps back.
   const scale=(r.size-2.8)/Math.max(1,Math.abs(player.x-r.x),Math.abs(player.z-r.z))
   tx=r.x+(player.x-r.x)*scale;tz=r.z+(player.z-r.z)*scale
  }
  // Leave the exit lane open. Hold a flank, not the player's landing point.
  const entry=player.pipe||(player.protection>1.1?player.exit:null)
  if(entry&&entry.roof===r){
   const side=(a.slot%2?1:-1)*(3.8+Math.floor(a.slot/2)*.63)
   tx=r.x+entry.u*(r.size-6)+entry.w*side
   tz=r.z+entry.w*(r.size-6)-entry.u*side
  }
  if(r.round&&!next){
   const d=Math.hypot(tx-r.x,tz-r.z)
   if(d>11.85){tx=r.x+(tx-r.x)*11.85/d;tz=r.z+(tz-r.z)*11.85/d}
  }
  // Approach jump lines through the clear middle of the rooftop.
  if(next&&((u&&Math.abs(a.z-r.z)>1.6)||(w&&Math.abs(a.x-r.x)>1.6))){
   tx=r.x;tz=r.z
  }
  if(player.story&&r.open){
   const side=(a.x<r.x?-1:1)*3.6
   if(Math.abs(a.z-r.z)<5.7&&Math.abs(a.x-r.x)<3.2){tx=r.x+side;tz=a.z}
   else if(Math.abs(a.z-r.z)>5.55&&Math.abs(tx-r.x)<3.2&&Math.abs(tz-r.z)<5.55)tx=r.x+side
   if(next&&w){tx=r.x+side;tz=Math.abs(a.x-tx)>1.25?a.z:r.z+w*(r.size-.22)}
   if(next&&u){
    const lane=r.z+(a.z<r.z?-6:6)
    tx=Math.abs(a.z-lane)>1?a.x:r.x+u*(r.size-.22);tz=lane
   }
  }
  let dx=tx-a.x,dz=tz-a.z,dist=Math.hypot(dx,dz)
  a.moving=dist>.06
  if(a.moving){
   a.heading=Math.atan2(dx,dz)
   const boost=api.difficulty===2&&r===target&&dist<11?1.065:1
   const stop=!next&&r===target&&!entry ? .78:0
   const f=Math.min(Math.max(0,1-stop/dist),dt*a.speed*boost/dist)
   a.x+=dx*f;a.z+=dz*f;a.phase+=dt*a.speed*1.44
  }
  let floor=heightAt(r,a.z,a.x)
  for(const o of r.items){
   if(Math.abs(a.x-o.x)<o.w&&Math.abs(a.z-o.z)<o.d)floor=Math.max(floor,o.h)
  }
  for(const o of r.props)if(Math.abs(a.x-o.x)<o.w&&Math.abs(a.z-o.z)<o.d&&o.bottom<a.y+1.8)floor=Math.max(floor,o.h)
  a.y+=T.MathUtils.clamp(floor-a.y,-10*dt,10*dt)
  if(next&&dist<.13&&(a.x-r.x)*u+(a.z-r.z)*w>r.size-1){
   a.ax=a.x;a.az=a.z;a.ay=a.y
   a.bx=next.x-u*(next.size-.22);a.bz=next.z-w*(next.size-.22);if(player.story){if(u)a.bz=a.z;else a.bx=a.x}a.by=heightAt(next,a.bz,a.bx)
   a.ascend=a.by-a.ay>1.5
   if(a.ascend){
    a.ex=a.bx;a.ez=a.bz;a.top=a.by
    a.bx-=u*1.32;a.bz-=w*1.32;a.by=a.ay+.8
   }
   if(player.story&&a.ascend&&a.top-a.ay>8){
    const pipe=next.pipes.find(q=>q.u===-u&&q.w===-w)
    if(pipe){
     a.bx=pipe.x-u*.6;a.bz=pipe.z-w*.6
     a.ex=pipe.x+u*1.6;a.ez=pipe.z+w*1.6
    }
   }
   const gap=Math.hypot(a.bx-a.ax,a.bz-a.az)
   const chance=a.wave?(a.role==='pursuit'?.72:a.role==='flank'?.82:.9)+(player.hard?.055:0):level.chance
   a.fail=!((r.bridge&&next.incoming===r.bridge)||(r.incoming&&next.bridge===r.incoming))&&(gap>level.range||random()>chance)
   a.time=0;a.duration=Math.max(.42,gap/a.speed);a.state='leap';api.leaps++
  }
 }
 function contact(a,d){
  if(player.car||d>1.06||!player.ground||player.pipe||player.protection>0||a.state!=='run'||a.strike>0||
     !player.story&&a.roof!==player.checkpoint||Math.abs(a.y-player.y)>.5)return false
  const r=a.roof,x=(player.x+a.x)*.5,z=(player.z+a.z)*.5,y=player.y+.53
  if(player.story&&(!player.city.canTouch(a)))return false
  if(!player.story&&heightAt(r,z,x)>y)return false
  for(const b of r.props)if(b.bottom<y&&b.h>y&&Math.abs(x-b.x)<b.w&&Math.abs(z-b.z)<b.d)return false
  for(const b of r.items)if(b.h>y&&Math.abs(x-b.x)<b.w&&Math.abs(z-b.z)<b.d)return false
  return true
 }
 function step(dt){
  if(player.dead||!api.count||player.under)return
  const target=player.pipe?.roof||near(player.x,player.z)||player.checkpoint
  player.hold=0
  let min=Infinity,nearest=null
  for(let i=0;i<api.count;i++){
   const a=actors[i]
   if(player.city?.task.jammed&&!a.wave&&a.state==='run'&&(a.police||a.nav)){
    a.moving=false;a.grip=0;a.heading+=dt*.62;continue
   }
   if(a.state==='patrol'){
    const d=Math.hypot(a.x-player.x,a.z-player.z,a.y-player.y)
    if(player.city.task.skyActive&&d<(a.role==='flank'?94:74)){a.state='run';a.rethink=0}
    else{
     if(d<140){
      const t=player.time*.68+a.slot
      a.x=a.roof.x+4*Math.sin(t);a.z=a.roof.z+3*Math.cos(t)
      a.heading=Math.atan2(4*Math.cos(t),-3*Math.sin(t));a.y=heightAt(a.roof,a.z,a.x)
      a.phase+=dt*4;a.moving=true
     }
     continue
    }
   }
   if(a.roadTime>0){a.roadTime=Math.max(0,a.roadTime-dt);continue}
   if(a.state==='fallen'){if(!a.wave&&(a.time+=dt)>45&&outOfView(a.x,a.z,a.y))recycle(a);continue}
   if(a.state==='drive'||a.state==='standby')continue
   if(a.state==='wait'){a.delay-=dt;if(a.delay<=0)spawn(a,i);continue}
   if(a.police&&player.y>80&&a.y<32&&a.state==='run'){
    a.coarse=(a.coarse||0)+dt
    if(a.coarse>=.125){player.city.pursue(a,a.coarse,target);a.coarse=0}
    continue
   }
   const roofOnly=a.wave||a.role==='roof'&&!a.police&&!a.nav
   if(!player.story||roofOnly||!player.city.pursue(a,dt,target))advance(a,dt,target)
   if(a.state==='miss'||a.state==='wait'||a.state==='fallen')continue
   const d=Math.hypot(a.x-player.x,a.z-player.z,a.y-player.y)
   if(!a.wave&&!a.police&&!a.nav&&d>150&&outOfView(a.x,a.z,a.y)){recycle(a);continue}
   if(d<min){min=d;nearest=a}
   if(!contact(a,d)){a.grip=0;continue}
   const dx=player.x-a.x,dz=player.z-a.z,len=Math.hypot(dx,dz)
   if(len>.001)a.heading=Math.atan2(dx,dz)
   if(player.story&&player.slope&&player.slide&&Math.abs(player.vz)>12){
    // A low slide ducks the lunge. The pursuer must recover before striking again.
    a.strike=.85;a.grip=0;a.moving=false;continue
   }
   if(player.hard){
    if(player.down||player.rising)continue
    if(++player.catches>=3){player.dead='세 번째 체포';player.vx=player.vz=0;tone(132,36,.35);break}
    player.protection=1.6
   }
   if(!player.down){
    a.strike=.97;a.moving=false
    player.knockDown(Math.sin(a.heading),Math.cos(a.heading))
    player.attacker=a
   }else if(player.down>.78&&!player.rising){
    a.grip+=dt;a.moving=false
    if(a.grip>player.hold){player.hold=a.grip;player.attacker=a}
    if(a.grip>=.32){
     player.dead=a.police?'경찰에 체포됨':'넘어진 뒤 추격자에게 붙잡힘';player.vx=player.vz=0
     tone(132,36,.35);break
    }
   }
  }
  api.nearest=nearest;api.distance=min
  beat-=dt
  if(min<18&&beat<=0){tone(95,38,.115);beat=.18+min*.018}
 }
 function draw(active){
  mesh.count=0;mesh.visible=active&&api.count>0
  if(!mesh.visible)return
  for(const a of actors){
   if(a.state==='wait'||a.state==='drive'||a.state==='standby')continue
   if(player.onScreen&&!player.onScreen(a.x,a.y+1,a.z,2.5))continue
   const emerging=a.police&&a.exitCar?Math.max(0,1-(player.time-a.exitCar)/.46):0

   const c=Math.cos(a.heading),s=Math.sin(a.heading),air=a.state!=='run'&&a.state!=='patrol'
   let stride=a.state==='fallen'?0:a.state==='miss'?Math.sin(a.time*11):air?.9:a.moving?Math.sin(a.phase):0
   const grab=Math.min(1,(a.grip||0)*6),punch=Math.min(1,(a.strike||0)*1.7)
   const bob=.06*Math.abs(stride)
   function part(x,y,z,w,h,d,tint,bend=0){
    y*=1-.27*grab-.38*emerging
    z+=Math.max(0,y-.64)*(.36*grab+.19*punch)
    if(a.roadTime>0||a.state==='fallen'||a.state==='miss'){
     const rot=a.roadTime>0?1.56*Math.min(1,(4.2-a.roadTime)*4,a.roadTime*2):a.state==='fallen'?1.57:Math.min(1.48,a.time*2)
     const up=y*Math.cos(rot)-z*Math.sin(rot)
     z=z*Math.cos(rot)+y*Math.sin(rot);y=up+.26;bend+=rot
    }
    body.position.set(a.x+x*c+z*s,a.y+y+bob,a.z+z*c-x*s)
    body.rotation.set(bend,a.heading,0,'YXZ')
    body.scale.set(w,h,d);body.updateMatrix()
    mesh.setMatrixAt(mesh.count,body.matrix)
    if(player.story||mesh.count>=painted)mesh.setColorAt(mesh.count,color.set(tint))
    mesh.count++
   }
   const red=a.guard?0x982336:a.police?(a.role==='block'?0x295288:a.role==='flank'?0x237480:0x2774be):a.role==='roof'?0xcf8523:a.role==='flank'?0xbf454e:0xfa3924,dark=0x182033
   if(player.story&&a.state!=='miss'&&a.state!=='fallen'&&(a.x-player.x)**2+(a.y-player.y)**2+(a.z-player.z)**2>65**2){
    part(0,1.18,0,.52,.72,.36,red,.16)
    part(0,1.73,.08,.36,.39,.38,dark)
    for(const side of [-1,1]){
     part(side*.13,.47,0,.19,.91,.22,dark,-.54*side*stride)
     part(side*.33,1.09,0,.15,.72,.16,red,.69*side*stride)
    }
    continue
   }
   if(a.wave){
    if(a.role==='block')part(0,1.42,.22,.85,.28,.11,0xf3b437,.09)
    else if(a.role==='flank')part(0,1.79,-.02,.47,.18,.45,0xf88e37)
    else part(0,1.24,-.27,.31,.52,.13,0xbd3924,.1)
   }
   part(0,1.19,0,.49,.62,.3,red,.16)
   part(0,1.25,-.18,.34,.45,.16,dark,.16)
   part(0,.91,0,.42,.17,.3,dark)
   part(0,1.39,.158,.45,.22,.095,0x27384a,.16)
   part(0,1.87,.09,.38,.095,.42,dark)
   part(0,1.81,.29,.39,.05,.17,dark)
   part(0,1.69,.09,.34,.37,.35,red)
   part(0,1.67,.208,.31,.26,.16,dark)
   part(0,1.72,.294,.29,.061,.025,a.police?0x7bffff:0xffe348)
   part(0,1.26,.165,.34,.09,.04,0xffdc82,.16)
   for(let side of [-1,1]){
    part(side*.18,1.16,.154,.085,.49,.063,0x43566a,.16)
    part(side*.15,.924,.176,.14,.162,.09,0x324251)
    part(side*.19,1.65,.066,.06,.14,.116,dark)
    let swing=stride*side
    const thigh=-.83*swing-.17,shin=thigh+.35+.62*Math.max(0,-swing)
    const ky=.91-.43*Math.cos(thigh),kz=-.43*Math.sin(thigh)
    part(side*.13,(.91+ky)/2,kz/2,.19,.47,.21,dark,thigh)
    part(side*.13,ky-.205*Math.cos(shin),kz-.205*Math.sin(shin),.16,.42,.16,0x34425b,shin)
    part(side*.13,ky-.41*Math.cos(shin),kz-.41*Math.sin(shin)+.05,.19,.13,.31,red,shin)
    const arm=a.state==='miss'?-2.2+.65*side*Math.sin(a.time*14):a.state==='fallen'?-1.36+side*.19:a.state==='climb'?-2.6+.42*swing:grab?-.98:side===1&&punch?-1.96*punch:swing*.92-.13
    const fore=a.state==='fallen'?-1.53:a.state==='miss'?arm-.3:grab?-.82:side===1&&punch?arm-1.09*(1-punch):arm-1.09
    const ey=1.42-.32*Math.cos(arm),ez=-.32*Math.sin(arm)
    part(side*.325,(1.42+ey)/2,ez/2,.165,.37,.18,red,arm)
    part(side*.325,ey-.387*Math.cos(fore),ez-.387*Math.sin(fore),.16,.15,.16,0x233345,fore)
    part(side*.325,ey-.17*Math.cos(fore),ez-.17*Math.sin(fore),.15,.36,.16,dark,fore)
   }
  }
  if(player.story)for(const attr of [mesh.instanceMatrix,mesh.instanceColor]){
   attr.clearUpdateRanges();attr.addUpdateRange(0,mesh.count*attr.itemSize)
  }
  mesh.instanceMatrix.needsUpdate=true
  if(player.story||mesh.count>painted){painted=mesh.count;mesh.instanceColor.needsUpdate=true}
 }
 reset()
 return api
}
