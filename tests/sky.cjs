const { assert, p, c, town } = require('./fixture.cjs')
const ops=town.ops,m=town.task,dt=1/120
function reset(x,y,z,stage){
 p.reset();town.reset();m.stage=stage
 Object.assign(p,{x,y,z,anchor:y,checkpoint:p.roofs.get(Math.round(x/32)*100+Math.round(z/32)),protection:0})
}
function step(n,dx=0,dz=0,keys={},yaw=0){
 for(let i=0;i<n;i++){
  p.step(dt,dx,dz,true,keys,yaw);town.step(dt)
  assert(!p.dead,[p.x,p.y,p.z,p.dead])
 }
}
const Q={KeyQ:true},Z={KeyZ:true}

reset(160,148,96,11);for(let i=0;i<110;i++)m.step(dt);assert.equal(m.stage,12)
p.reset();town.reset();m.restore();assert.equal(m.stage,12)
assert.equal(p.y,148);assert.equal(p.roofs.size,729)
const patrol=c.actors.filter(a=>a.wave)
assert.equal(patrol.length,24)
assert(patrol.every(a=>a.state==='patrol'))
const pos=()=>[p.x,p.y,p.z,p.dead,m.stage].join(',')
let active=0,slides=0,fallen=0
function frame(x,z,keys={}){
 p.step(dt,x,z,true,keys,0);town.step(dt);c.step(dt)
 if(p.down)p.jump()
 active=Math.max(active,patrol.filter(a=>a.state==='run'||a.state==='leap').length)
 if(p.slide)slides++
 assert(!p.dead,pos())
}
function walk(x,z){
 for(let i=0;i<500;i++){
  if(Math.hypot(x-p.x,z-p.z)<.21)return
  frame(Math.max(-1,Math.min(1,(x-p.x)*2)),Math.max(-1,Math.min(1,(z-p.z)*2)))
 }
 throw Error('blocked '+x+','+z+' at '+pos())
}
require('./finish-course.cjs')({p,m,frame,walk,assert,pos})
const bodies=patrol.filter(a=>a.state==='fallen')
assert(bodies.length&&slides&&active>=4)
for(let i=0;i<1200;i++){p.time+=dt;c.step(dt)}
assert(bodies.every(a=>a.state==='fallen'&&a.y===0))
console.log({active,slides,bodies:bodies.length,misses:c.misses,stage:m.stage,roofs:p.roofs.size})
