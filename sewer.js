import * as T from 'three'
import {batch} from './interiors'
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export function sewer(surface,p,notice){
 const scene=new T.Scene(),base=-7,holes=[],rooms=[],cover=[],links=[]
 scene.background=new T.Color(0x010508);scene.fog=new T.FogExp2(0x020809,.076)
 const concrete=batch(scene,5400),paint=batch(scene,2800,new T.MeshBasicMaterial())
 const tube=batch(scene,1200,new T.MeshLambertMaterial(),new T.CylinderGeometry(.5,.5,1,10))
 const hatch=batch(surface,60,new T.MeshBasicMaterial(),new T.CylinderGeometry(.5,.5,1,24))
 const rungs=batch(surface,300)
 const torch=new T.SpotLight(0xd8faff,40,21,.62,.62,1.35)
 scene.add(torch,torch.target,new T.HemisphereLight(0x49677a,0x13201d,.48))
 const xs=[-176,-80,48,96,160],zs=[-19,13.25,50.9,141.3]
 const grid=[]
 for(const x of xs){
  const row=[];grid.push(row)
  for(const z of zs){
   const n={x,z,adj:[]};holes.push(n);row.push(n)
   rooms.push({x,z,w:2,d:2})
   hatch(x,.043,z,2.5,.042,2.5,0x2df6ad);hatch(x,.072,z,2.18,.05,2.18,0x202c37)
   for(let i=-3;i<=3;i++)rungs(x,.11,z+i*.23,1.63,.05,.09,0x637e85)
   concrete(x,base+3.3,z,4,.2,4,0x324750)
   paint(x,base+.04,z,2,.015,2,0x147862)
   for(let j=0;j<10;j++)paint(x+1.39,base+.25+.31*j,z+1.39,1.1,.045,.07,0x51bd93,.785)
   for(const s of [-1,1]){
    concrete(x+1.39+s*.39,base+1.6,z+1.39-s*.39,.08,3.2,.08,0x84b5a3)
    if(x===(s<0?xs[0]:xs.at(-1)))concrete(x+s*2,base+1.6,z,.2,3.3,4,0x29444b)
    if(z===(s<0?zs[0]:zs.at(-1)))concrete(x,base+1.6,z+s*2,4,3.3,.2,0x29444b)
   }
  }
 }
 function connect(a,b){
  a.adj.push(b);b.adj.push(a)
  const l=dist(a,b),horizontal=a.z===b.z
  const point=(u,v)=>({x:a.x+(horizontal?u:v),z:a.z+(horizontal?v:u)})
  function slab(u,v,y,len,width,h,c,lit=false){
   const {x,z}=point(u,v)
   ;(lit?paint:concrete)(x,base+y,z,horizontal?len:width,h,horizontal?width:len,c)
  }
  const mid=point(l/2,0)
  links.push({a,b,horizontal})
  rooms.push({...mid,w:horizontal?l/2:2,d:horizontal?2:l/2})
  slab(l/2,0,3.32,l-4,4.2,.24,0x34464f)
  slab(l/2,-2,1.6,l-4,.22,3.2,0x516064)
  const at=9
  slab((at+.5)/2,2,1.6,at-3.5,.22,3.2,0x47595c)
  slab((l+at-.5)/2,2,1.6,l-at-3.5,.22,3.2,0x47595c)
  const niche=point(at,3.4)
  cover.push(niche);rooms.push({...point(at,3),w:horizontal?1.5:1.7,d:horizontal?1.7:1.5})
  slab(at,4.7,1.6,3.2,.2,3.2,0x395261)
  slab(at,3.35,3.27,3.2,2.7,.13,0x354450)
  for(const s of [-1,1])slab(at+s*1.5,3.35,1.6,.2,2.7,3.2,0x314356)
  slab(at,1.91,2.84,2.8,.14,.11,0x35b6ef,true)
  slab(at,3.3,.04,2.7,2.6,.03,0x10374c,true)
  for(let j=0;j<3;j++){
   const {x,z}=point(l/2,-1.71)
   tube(x,base+2+j*.39,z,j===0?.32:.21,l-4,j===0?.32:.21,j?0x6c7469:0xb45223,0,horizontal?0:1.57,horizontal?1.57:0)
  }
  slab(l/2,0,.015,l,1.24,.025,0x132c37)
  for(let u=3;u<l-2;u+=6){
   slab(u,0,3.07,.27,4,.24,0x23343c)
   slab(u,-1.87,1.5,.28,.24,3,0x28373c)
   slab(u,0,2.91,.21,1.08,.05,0x518785,true)
   slab(u,-.76,.05,1,.07,.04,0xae6425,true)
  }
 }
 for(let i=0;i<xs.length;i++)for(let j=0;j<zs.length;j++){
  if(i)connect(grid[i-1][j],grid[i][j])
  if(j)connect(grid[i][j-1],grid[i][j])
 }
 concrete(0,base-.13,60,400,.26,210,0x46555b)
 for(const b of [hatch,rungs,concrete,paint,tube])b.send()
 const bodies=batch(scene,80),eyes=batch(scene,25,new T.MeshBasicMaterial())
 const hunters=[]
 function enter(n){
  Object.assign(p,{under:true,x:n.x,z:n.z,y:base,anchor:base,hidden:false,noise:0,alarmTime:0,capture:0,escapeKey:false,protection:4})
  hunters.length=0
  for(const b of n.adj.slice(0,2)){
   const k=Math.min(1,19/dist(b,n))
   hunters.push({x:n.x+(b.x-n.x)*k,z:n.z+(b.z-n.z)*k,goal:n,prev:b,memory:0,phase:0})
  }
  notice('배수로 진입')
 }
 const nearest=(a,list)=>list.reduce((best,b)=>dist(a,b)<dist(a,best)?b:best)
 function legal(x,z){
  return rooms.some(r=>Math.abs(x-r.x)<=r.w-.26&&Math.abs(z-r.z)<=r.d-.26)
 }
 function clear(a,b){
  const steps=Math.ceil(dist(a,b)/.65)
  for(let i=1;i<steps;i++)if(!legal(a.x+(b.x-a.x)*i/steps,a.z+(b.z-a.z)*i/steps))return false
  return true
 }
 function step(dt,dx,dz,keys,yaw){
  const speed=(keys.KeyZ?1.6:4.15)/Math.max(1,Math.hypot(dx,dz)),c=Math.cos(yaw),s=Math.sin(yaw)
  const x=p.x,z=p.z
  const nx=x+(dx*c+dz*s)*speed*dt,nz=z+(dz*c-dx*s)*speed*dt
  if(legal(nx,z))p.x=nx
  if(legal(p.x,nz))p.z=nz
  p.vx=(p.x-x)/dt;p.vz=(p.z-z)/dt;p.bob+=dist(p,{x,z})*2
  p.hideSpot=dist(p,nearest(p,cover))<1.22
  p.hidden=!!(keys.KeyZ&&p.hideSpot)
  p.noise=p.hidden?0:Math.hypot(p.vx,p.vz)>.1?keys.KeyZ?2:17:0
  p.alarmTime=0
  p.still=p.hidden?(p.still||0)+dt:0
  if(p.still>1.4)p.protection=Math.max(p.protection,4.5)
  let grabbing=false
  for(const a of hunters){
   const d=dist(a,p),seen=!p.hidden&&d<(p.hard?16:6.5)&&clear(a,p)
   if(p.still>1.4&&a.memory){
    a.memory=0;a.goal=nearest(a,holes);a.prev=null;a.plan=0
   }
   if(seen||d<p.noise){
    a.memory=3.5;a.last={x:p.x,z:p.z}
   }else a.memory=Math.max(0,a.memory-dt)
   if(a.memory)p.alarmTime=Math.max(a.memory,p.alarmTime)
   let target=a.goal
   if(a.memory&&clear(a,a.last))target=a.last
   else {
    if(a.memory&&(!a.plan||p.time>a.plan)){
     a.plan=p.time+.35
     const candidates=holes.filter(b=>dist(b,a)<130&&clear(a,b))
     if(candidates.length)a.goal=target=candidates.reduce((v,b)=>dist(a,b)+dist(b,a.last)<dist(a,v)+dist(v,a.last)?b:v)
    }
    if(dist(a,target)<.27){
     const choices=target.adj.filter(b=>b!==a.prev)
     a.prev=target
     a.goal=a.memory?nearest(a.last,target.adj):choices[(Math.floor(p.time)+hunters.indexOf(a))%choices.length]
     target=a.goal
    }
   }
   const f=Math.min(1,dt*(a.memory?2.85:1.05)/Math.max(.001,dist(a,target)))
   const ax=a.x+(target.x-a.x)*f,az=a.z+(target.z-a.z)*f
   if(legal(ax,az)){a.x=ax;a.z=az}else a.goal=nearest(a,holes)
   a.phase+=dt*(a.memory?9:4)
   if(d<.95&&!p.hidden&&p.protection<=0&&clear(a,p))grabbing=true
  }
  p.capture=T.MathUtils.clamp((p.capture||0)+dt*(grabbing?.45:-1.25),0,1)
  if(grabbing&&keys.Space&&!p.escapeKey){
   p.protection=3.5;p.capture=0
   for(const a of hunters){a.memory=0;a.plan=0}
   notice('붙잡힌 손을 뿌리쳤습니다 · 이동하세요')
  }
  p.escapeKey=!!keys.Space
  if(p.capture>=1){
    if(!p.hard||++p.catches>=3)p.dead='하수도 수색대에 체포됨'
    else{p.capture=0;p.protection=3.5}
   }
 }
 function draw(yaw,pitch){
  torch.position.set(p.x,base+1.6,p.z)
  torch.target.position.set(p.x-Math.sin(yaw),base+1.46+Math.sin(pitch),p.z-Math.cos(yaw))
  torch.intensity=p.hidden?2:40
  bodies.clear();eyes.clear()
  for(const a of hunters){
   const {x,z}=a
   bodies(x,base+1.13,z,.56,.74,.43,0x333d49)
   bodies(x,base+1.66,z,.41,.38,.41,0x1b2635)
   eyes(x,base+1.68,z,.44,.06,.44,a.memory?0xff351b:0xe7aa4c)
   for(const s of [-1,1]){
    bodies(x+s*.15,base+.43,z,.22,.91,.23,0x28333b,0,s*Math.sin(a.phase)*.4)
    bodies(x+s*.34,base+1.09,z,.15,.73,.22,0x485153,0,-s*Math.sin(a.phase)*.34)
   }
  }
  bodies.send();eyes.send()
 }
 function map(g){
  g.fillStyle='#466279'
  for(const r of rooms)g.fillRect(r.x-r.w,r.z-r.d,2*r.w,2*r.d)
 }
 function setRealistic(value){
  const color=new T.Color(value?0x41484d:0x2df6ad)
  for(let i=0;i<holes.length;i++)hatch.mesh.setColorAt(i*2,color)
  hatch.mesh.instanceColor.needsUpdate=true
  paint.mesh.material.color.set(value?0x96928a:0xffffff)
 }
 return {setRealistic,scene,holes,cover,enter,step,draw,map,hunters,legal,nearest}
}
