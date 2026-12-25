// Indoor routes meet the pavement at the actual sliding doors. The only
// upward links used by officers are stairs, never roof jumps or drainpipes.
export function navigation(p,rooms){
 const graph=[],street=[]
 function node(x,y,z,r=null){
  let n={x,y,z,r,links:[],idx:graph.length}
  graph.push(n)
  if(!r)street.push(n)
  return n
 }
 function link(a,b){a.links.push(b);b.links.push(a)}
 const grid={}
 for(let i=-14;i<=13;i++)for(let j=-14;j<=13;j++){
  const k=i*100+j,n=grid[k]=node(i*32+16,0,j*32+16)
  if(grid[k-1])link(n,grid[k-1])
  if(grid[k-100])link(n,grid[k-100])
 }
 for(const r of rooms.buildings){
  const {x,z,h}=r
  const entry=node(x+6,0,z+16)
  link(entry,grid[r.id]);link(entry,grid[r.id-100])
  let stair
  for(let y=0;y<h;y+=4){
   const north=node(x,y,z-6.7,r),south=node(x,y,z+6.7,r)
   const ne=node(x+6,y,z-6.7,r),se=node(x+6,y,z+6.7,r)
   const nw=node(x-6,y,z-6.7,r),sw=node(x-6,y,z+6.7,r)
   link(north,ne);link(north,nw);link(south,se);link(south,sw)
   link(ne,se);link(nw,sw)
   if(!y)link(se,entry)
   if(stair)link(stair,south)
   const bottom=node(x,y,z-5,r)
   link(north,bottom);stair=node(x,y+4,z+5,r);link(bottom,stair)
  }
  r.exit=node(x,h,z+6.8,r);link(stair,r.exit)
 }
 function closest(a,room){
  let best=null,cost=Infinity
  for(const b of (room?graph:street)){
   if(b.r!==room)continue
   const d=(b.x-a.x)**2+(b.z-a.z)**2+16*(b.y-a.y)**2
   if(d<cost){best=b;cost=d}
  }
  return best
 }
 const queue=new Array(graph.length)
 // Reverse paths are shared by the squad. Changing assignments does not
 // rebuild the graph, and simultaneous interceptors reuse the same search.
 let refresh=0,serial=0
 const fields=Array.from({length:6},()=>({goal:null,used:0,next:new Array(graph.length)}))
 function find(goal){
  let field=fields[0]
  for(const f of fields){
   if(f.goal===goal){f.used=++serial;return f.next}
   if(f.used<field.used)field=f
  }
  field.goal=goal;field.used=++serial
  const next=field.next
  next.fill(null)
  let end=1;queue[0]=goal;next[goal.idx]=goal
  for(let j=0;j<end;j++)for(const b of queue[j].links)if(!next[b.idx]){next[b.idx]=queue[j];queue[end++]=b}
  return next
 }
 function assignment(a,room,streetTarget){
  if(!a.police||(!streetTarget&&!room)||a.role==='pursuit')return null
  if(room){
   // One officer covers the outside of the entrance, others take the stairs.
   return a.role==='block'&&!a.nav?.r&&!a.guard?grid[room.id]?.links.find(n=>n.x===room.x+6&&n.z===room.z+16):null
  }
  const speed=Math.hypot(p.vx,p.vz)
  if(speed<3||Math.hypot(a.x-p.x,a.z-p.z)<7)return null
  if(p.time<a.predictAt&&p.time>a.predictAt-.4&&a.plan&&!a.plan.r)return a.plan
  a.predictAt=p.time+(p.hard?.18:.32)
  const ux=p.vx/speed,uz=p.vz/speed,flank=a.role==='flank'
  const lead=flank?14:Math.min(58,Math.max(22,speed*(p.hard?2.8:2.2)))
  const side=flank?(a.slot%2?27:-27):0
  const cell=v=>Math.max(-13,Math.min(12,Math.round((v-16)/32)))
  const i=cell(p.x+ux*lead-uz*side),j=cell(p.z+uz*lead+ux*side)
  return a.plan=grid[i*100+j]
 }
 function move(a,b,dt,stop=0){
  const dx=b.x-a.x,dz=b.z-a.z,dy=b.y-a.y,dist=Math.hypot(dx,dz,dy)
  const t=Math.min(Math.max(0,dist-stop),a.speed*dt)
  a.moving=t>.0001
  if(t){
   a.heading=Math.atan2(dx,dz)
   a.x+=dx*t/dist;a.z+=dz*t/dist;a.y+=dy*t/dist;a.phase+=t*1.43
  }
  return dist-t<.02
 }
 function canTouch(a){
  if(a.police&&!p.checkpoint.parkland&&p.y>=p.checkpoint.h)return false
  if(p.inside){
   const x=a.x-p.inside.x,z=a.z-p.inside.z
   if(Math.max(Math.abs(x),Math.abs(z))>12)return false
   if(Math.abs(z)<5&&(Math.abs(x)<2)!==(Math.abs(p.x-p.inside.x)<2))return false
  }else if(a.nav&&a.roof.open&&a.y<a.roof.h&&Math.max(Math.abs(a.x-a.roof.x),Math.abs(a.z-a.roof.z))<12)return false
  return true
 }
 // Trace along the pavement or around the stair core. The short range
 // bounds work even in a crowded chase and prevents shortcuts through walls.
 function clearPath(a,b,room){
  const dx=b.x-a.x,dz=b.z-a.z,steps=Math.ceil(Math.hypot(dx,dz)*1.6)
  if(steps>58||Math.abs(b.y-a.y)>.48)return false
  for(let k=0;k<=steps;k++){
   const t=k/(steps||1),x=a.x+dx*t,z=a.z+dz*t
   if(room){
    const u=Math.abs(x-room.x),v=Math.abs(z-room.z)
    if(u>11.8||v>11.8||u<2.24&&v<5.3)return false
   }else{
    const r=p.roofs.get(Math.round(x/32)*100+Math.round(z/32))
    if(r&&!r.parkland&&(r.round?Math.hypot(x-r.x,z-r.z):Math.max(Math.abs(x-r.x),Math.abs(z-r.z)))<12.2)return false
   }
  }
  return true
 }
 function pursue(a,dt,target){
  if(a.state==='descend'){
   a.y=Math.max(0,a.y-dt*8)
   if(!a.y){a.state='run';a.nav=closest(a,null)}
   return true
  }
  if(a.state!=='run')return false
  const room=p.inside,streetTarget=p.y<2&&!room
  const intercept=assignment(a,room,streetTarget)
  const distance=Math.hypot(a.x-p.x,a.z-p.z)
  const sight=p.hard?36:p.normal?27:20
  if(!(a.strike>0)&&(streetTarget||room)&&distance<sight&&Math.abs(p.y-a.y)<.48&&clearPath(a,p,room)&&(!intercept||distance<11||a.role==='block'&&distance<18)){

   if(!a.direct){a.nav=closest(a,room||null);a.direct=true}
   const d=Math.hypot(a.x-p.x,a.z-p.z)
   if(d>3&&a.role!=='pursuit'){
    const lead=Math.min(a.role==='block'?1.35:.48,(d-3)/10)
    const side=a.role==='flank'?(a.slot%2?1:-1)*Math.min(2.1,(d-3)*.36)/Math.max(1,Math.hypot(p.vx,p.vz)):0
    const b={x:p.x+p.vx*lead-p.vz*side,z:p.z+p.vz*lead+p.vx*side,y:p.y}
    if(clearPath(a,b,room)){move(a,b,dt);return true}
   }
   move(a,p,dt,.68);return true
  }
  if(a.direct){a.direct=false;a.nav=closest(a,a.nav?.r||null)}
  if(a.guard&&!a.nav){
   const r=a.roof
   if(p.city.task.stage<3&&!(room===r&&p.y<2&&Math.hypot(a.x-p.x,a.z-p.z)<(p.keys?.KeyZ?2.3:5))){
    const beat=a.slot-6
    move(a,{x:r.x+(beat%2?6:-6),y:0,z:r.z+[-7,-8,0,5,7][beat]+2.4*Math.sin(p.time*.75+beat)},dt)
    return true
   }
   a.nav=closest(a,r)
  }
  if(!a.nav&&!a.police){
   const r=a.roof
   if((p.hard||p.normal)&&!r.open&&(streetTarget||room)&&r.pipes.length){
    const pipe=r.pipes.reduce((b,q)=>Math.hypot(q.x-p.x,q.z-p.z)<Math.hypot(b.x-p.x,b.z-p.z)?q:b)
    if(a.strike>0){a.strike-=dt;return true}
    if(move(a,{x:pipe.x+pipe.u*.55,y:r.h,z:pipe.z+pipe.w*.55},dt)){
     Object.assign(a,{state:'descend',time:0,ay:a.y})
    }
    return true
   }
   if(!r.open||!(streetTarget||room&&r===room))return false
   if(a.strike>0){a.strike-=dt;return true}
   if(Math.abs(a.z-r.z)<5.5&&Math.abs(a.x-r.x)<2.6){move(a,{x:r.x+(a.x>=r.x?3:-3),z:a.z,y:r.h},dt);return true}
   if(a.z<r.z+5.5){
    const sign=a.x>=r.x?1:-1
    move(a,{x:r.x+sign*4,y:r.h,z:r.z+6.8},dt);return true
   }
   a.nav=r.exit
  }
  if(a.strike>0){a.strike-=dt;return true}
  if(!a.nav)a.nav=closest(a,null)
  const wantRoof=!streetTarget&&!room&&target.open
  // A runner returning from the streets can use the nearest exterior pipe.
  if(!a.police&&!room&&!streetTarget&&!target.open&&target.pipes.length&&!a.nav.r){
   const pipe=target.pipes.reduce((best,b)=>Math.hypot(a.x-b.x,a.z-b.z)<Math.hypot(a.x-best.x,a.z-best.z)?b:best)
   if(Math.hypot(a.x-pipe.x,a.z-pipe.z)<18&&(Math.abs(a.x-target.x)>12||Math.abs(a.z-target.z)>12)){
    if(move(a,{x:pipe.x+pipe.u*.6,z:pipe.z+pipe.w*.6,y:0},dt)){
     Object.assign(a,{nav:null,state:'climb',time:0,next:target,ax:a.x,az:a.z,ay:0,bx:pipe.x-pipe.u*1.6,bz:pipe.z-pipe.w*1.6,by:pipe.h,duration:pipe.h/5.5+.45})
    }
    return true
   }
  }
  const goal=intercept||(room?closestPlayer(room):wantRoof?target.exit:closestPlayer(null))
  const path=find(goal)
  let n=a.nav
  if(n===goal&&a.police&&n===n.r?.exit)n=a.nav=n.links[0].links[0]
  if(n===goal&&Math.hypot(a.x-n.x,a.z-n.z)<.5&&wantRoof&&!a.police){
   a.nav=null;a.roof=target;a.rethink=0;return true
  }
  if(move(a,n,dt)){
   const next=path[n.idx]
   a.roof=n.r||target
   if(a.police&&next?.r&&next.y>=next.r.h)return true
   a.nav=next||n
  }
  return true
 }
 let lastRoom,lastNode
 function closestPlayer(room){
  if(p.time<refresh&&room===lastRoom&&p.time>refresh-.21)return lastNode
  refresh=p.time+(p.hard?.08:.2);lastRoom=room;return lastNode=closest(p,room)
 }
 return {pursue,canTouch,street}
}
