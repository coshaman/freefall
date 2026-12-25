const { assert, p, c, town, save } = require('./fixture.cjs')
p.normal=true
function pos(){return [p.x,p.y,p.z,p.kind,town.task.stage,p.time].join(',')}
const m=town.task
function frame(x=0,z=0,keys={},sprint=true){
 p.step(1/120,x,z,sprint,keys,0);town.step(1/120);c.step(1/120);if(p.down)p.jump()
 assert(!p.dead,p.dead+' '+pos())
}
function walk(x,z,sprint=true,keys={}){
 for(let i=0;i<5000;i++){
  if(Math.hypot(x-p.x,z-p.z)<.21)return
  frame(Math.max(-1,Math.min(1,(x-p.x)*2)),Math.max(-1,Math.min(1,(z-p.z)*2)),keys,sprint)
 }
 throw Error('blocked '+x+','+z+' at '+pos())
}
const hold=(n,keys={})=>{for(let i=0;i<n;i++)frame(0,0,keys)}
function climb(x,z){
 walk(x,z);hold(16)
 for(let i=0;i<2200&&(!p.ground||p.y<10);i++)frame(0,-1,{KeyE:true,KeyW:true})
 assert(p.ground&&p.y>10,pos())
}

for(const x of [64,96,128]){
 while(p.x<x+9.25)frame(1,0)
 p.jump()
 for(let i=0;i<126;i++)frame(1,0)
 walk(x+32,-64)
}
assert.equal(m.stage,3,pos());assert(p.pack)
walk(160,-53);p.jump()
walk(160,-32,true,{KeyB:true})
walk(174,-32,true,{KeyB:true})
walk(174,13.1,true,{KeyB:true})
for(let i=0;i<2200&&p.y>0;i++)frame(0,0,{KeyB:true})
walk(166,13.1);walk(166,7)
assert.equal(m.stage,4,pos());console.log('opening',pos())
walk(166,13.25);walk(160,13.25)
hold(16);hold(1,{KeyQ:true});assert(p.under,pos())
walk(160,22.25);walk(163.4,22.25);hold(318,{KeyZ:true});assert(town.ops.concealed&&!town.ops.escaped,pos())
walk(160,22.25);walk(160,50.9);hold(1,{KeyQ:true});assert(!p.under,pos())
assert(town.ops.escaped,pos())

walk(96,50.9);assert.equal(m.stage,5,pos())
walk(88,50.45);hold(10);hold(1,{KeyQ:true})
assert(p.car,pos())
for(let i=0;i<2800&&p.x>-147&&p.car;i++)frame(0,-1)
assert(town.ops.driven,pos())
if(p.car){hold(90,{Space:true});hold(1,{KeyQ:true})}
console.log('drive',pos())
walk(p.x,50.9);walk(-160,50.9);walk(-160,45.4)
assert.equal(m.stage,6,pos())
climb(-160,45.4);walk(-160,32)
for(let z of [32,64,96]){
 while(p.z<z+9)frame(0,1)
 p.jump()
 for(let i=0;i<134;i++)frame(0,1)
 walk(-160,z+32)
}

hold(125);assert(m.jammed,pos())
walk(-160,139.34);hold(12)
for(let i=0;i<680&&p.y>0;i++)frame(0,1,{KeyE:true,KeyS:true})
hold(20);console.log('jammer',pos())
walk(-160,141);walk(144,141);walk(144,109.3);walk(160,109.3)
assert.equal(m.stage,11,pos())
climb(160,109.3);walk(160,96);hold(125)
console.log('tower',pos());assert(m.skyActive,pos())
require('./finish-course.cjs')({p,m,frame,walk,assert,pos})
assert.equal(JSON.parse([...save.values()][0]).stage,m.steps.length)
console.log('completed',pos(),m.elapsed)
