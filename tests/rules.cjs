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

// Touching the old goals cannot bypass either required action.
for(const stage of [4,5]){
 const q=m.steps[stage]
 reset(q.x,q.y,q.z,stage);step(3)
 assert.equal(m.stage,stage);assert(m.target().side)
}
reset(160,0,13.25,4);step(1,0,0,Q);step(1)
Object.assign(p,{x:96,z:50.9})
step(1,0,0,Q);assert(!p.under&&!ops.escaped);assert.equal(m.stage,4)
reset(88,0,50.45,5);step(1,0,0,Q);assert(p.car);step(30,0,-1)
step(1,0,0,Q);assert(!p.car&&!ops.driven);p.x=-160;p.z=45.4;m.step(dt);assert.equal(m.stage,5)
console.log('no bypass: foot, immediate exit and short drive')
for(const level of ['easy','normal','hard']){
 p.normal=level==='normal';p.hard=level==='hard'
 reset(16,17,16,15);Object.assign(p,{anchor:30,pack:true,ground:false,v:9})
 step(1);assert.equal(p.canopy,level==='easy')
 step(1,0,0,{KeyB:true});assert(p.canopy)
 reset(16,10,16,15);Object.assign(p,{ground:false,wall:.15,nx:1,nz:0})
 p.jump();step(1);assert.equal(p.kick>0,level==='easy')
 reset(16,0,16,15)
 const a=c.actors[4]
 for(const b of c.actors)b.state='standby'
 for(let k=1;k<=3;k++){
  Object.assign(a,{state:'run',strike:0,x:16.55,z:16,y:0})
  Object.assign(p,{x:16,z:16,y:0,protection:0,down:0,rising:0,ground:true})
  c.step(dt)
  assert.equal(!!p.dead,level==='hard'&&k===3)
  assert.equal(p.catches,level==='hard'?k:0)
 }
 console.log(level,'OK')
}
p.hard=false;p.normal=true
reset(16,0,16,15)
Object.assign(p,{vx:15,vz:0,protection:90})
const [tail,block,flank]=[4,5,11].map(i=>c.actors[i])
for(const a of c.actors)a.state='standby'
for(const a of [tail,block,flank])Object.assign(a,{police:true,x:16,z:-16,y:0,state:'run',speed:6})
const roof=c.actors[1],r=p.roofs.get(0)
Object.assign(roof,{state:'run',roof:r,x:6,z:6,y:r.h,speed:7,rethink:0,wait:0,phase:0})
c.step(dt)
assert.equal(block.role,'block');assert(block.plan.x>p.x)
assert.equal(flank.role,'flank');assert.notEqual(flank.plan.z,block.plan.z)
for(let i=0;i<180;i++){p.time+=dt;c.step(dt)}
assert(tail.z>-10);assert(!roof.nav&&roof.state!=='descend'&&roof.y>0)
p.vx=-15;p.time+=.5;c.step(dt);assert(block.plan.x<p.x)
console.log('roles and turn prediction OK')
