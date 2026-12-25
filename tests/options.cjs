const { T, assert, createPark, p, c, town, noop } = require('./fixture.cjs')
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

for(const n of ops.drain.holes){
 reset(n.x,0,n.z,12);step(1,0,0,Q)
 assert.deepEqual([p.under,p.x,p.y,p.z],[true,n.x,-7,n.z])
 step(1);step(1,0,0,Q)
 assert.deepEqual([p.under,p.x,p.y,p.z],[false,n.x,0,n.z])
}
const roofs=[...p.roofs.values()]
console.log({holes:ops.drain.holes.length,open:roofs.filter(r=>r.open).length,round:roofs.filter(r=>r.round).length})
for(const r of roofs.filter(r=>r.open)){
 reset(r.x+6,0,r.z+13.5,15)
 step(30,0,-1)
 assert.equal(p.inside?.id,r.id,'door '+r.id)
}
for(const [x,z] of [[160,96],[160,97],[161,96]]){
 reset(x,148,z,11);step(111);assert.equal(m.stage,12);assert(m.skyActive)
}
p.hard=true
reset(16,17,16,15);Object.assign(p,{anchor:30,pack:true,ground:false,v:9})
step(1);assert(!p.canopy);step(1,0,0,{KeyB:true});assert(p.canopy)
reset(16,0,16,15)
const a=c.actors[4]
for(const b of c.actors)if(b!==a)b.state='standby'
Object.assign(a,{x:28,y:0,z:16,nav:null,strike:0,state:'run',police:true})
c.step(dt);assert(a.x<28&&Math.abs(a.z-16)<.001)
for(let i=1;i<=3;i++){
 Object.assign(a,{x:16.5,z:16,y:0,strike:0})
 Object.assign(p,{down:0,rising:0,protection:0,ground:true,x:16,y:0,z:16})
 c.step(dt);assert.equal(p.catches,i);assert.equal(!!p.dead,i===3)
 c.step(dt);assert.equal(p.catches,i)
}
reset(0,5,13.41,15);p.pipe=p.roofs.get(0).pipes[0];p.grab=1;p.ground=false;p.jump();step(1);assert(!p.kick&&p.pipe)
console.log('entrances, contact, canopy, direct pursuit, catches and pipe lock OK')
for(const actor of [p,createPark(new T.Group(),null,{value:0},noop,noop)]){
 for(const mode of [true,false])for(const low of [false,true]){
  actor.realistic=mode
  for(let i=-9;i<=9;i+=2)for(let j=-9;j<=9;j+=2){
   actor.x=i*32;actor.z=j*32;actor.update(low)
  }
 }
}
console.log('city buffers OK')
