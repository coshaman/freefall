const { assert, training, p, c, town, save, noop } = require('./fixture.cjs')
function pos(){return [p.x,p.y,p.z,p.kind,town.task.stage,p.time].join(',')}
const m=town.task

let done=false
const l=training(p,c,noop,()=>done=true)
l.start()
function frame(x=0,z=0,keys={},sprint=true){
 p.step(1/120,x,z,sprint,keys,0);l.update(1/120,keys);town.step(1/120)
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

const check=n=>{console.log(l.text,pos());assert.equal(l.index,n)}
hold(10,{KeyQ:true});check(0)
for(let i=0;i<60;i++)frame(1,0)
check(2)
for(let i=0;i<28;i++)frame(1,0,{KeyF:true})
check(3)
p.jump();for(let i=0;i<126;i++)frame(1,0)
check(4)
for(let i=0;i<650&&!p.down;i++)frame(1,0)
check(5);hold(450);assert(p.down);p.jump();hold(130)
check(6)
walk(160,-32);walk(160,-19);hold(3);hold(1,{KeyQ:true})
check(7)
walk(160,-10);walk(163.4,-10);check(8)
hold(319,{KeyZ:true});check(9)
walk(160,-10);walk(160,13.25);hold(1,{KeyQ:true})
check(10);walk(154,14);hold(3);hold(1,{KeyQ:true});check(11)
for(let i=0;i<450;i++)frame(0,-1)
check(12);hold(55,{Space:true});hold(1,{KeyQ:true})
check(13)
walk(96,13.2);hold(12)
for(let i=0;i<1900&&p.climbs<1;i++)frame(0,-1,{KeyE:true,KeyW:true})
check(15)
walk(96,-11);p.jump()
for(let i=0;i<500&&!done;i++)frame(0,-1,{KeyB:true})
assert(done);assert(!save.size)
console.log('tutorial pass',pos())
