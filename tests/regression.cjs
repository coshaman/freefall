const { assert, p, c, town, save } = require('./fixture.cjs')
const m=town.task
function place(stage){
 p.reset();m.reset();m.stage=stage
 const q=m.target(),b=p.roofs.get(Math.round(q.x/32)*100+Math.round(q.z/32))
 Object.assign(p,{x:q.x,y:q.y,z:q.z,checkpoint:b,inside:b.open&&q.y<b.h?b:null,keys:{}})
}
place(0);m.step(.01);assert(p.pack);assert.equal(m.stage,1)
place(3);p.inside=null;m.step(.1);assert.equal(m.stage,3)
p.inside=p.roofs.get(500);m.step(.01);assert.equal(m.stage,4)
p.reset();town.reset();m.restore();assert.equal(p.inside.id,500)
place(9);p.keys.KeyX=true;p.z-=5;m.step(1);assert(!m.jammed)
p.z+=5;m.step(.15);assert(!m.jammed);m.step(.71);assert(m.jammed)
p.reset();town.reset();m.restore();assert.equal(m.stage,10);assert(m.jammed)
const officer=c.actors[4],x=officer.x,z=officer.z
c.step(.01);assert.equal(officer.x,x);assert.equal(officer.z,z)
m.step(21);assert(!m.jammed)
place(11);m.step(.1);assert(!m.skyActive);m.step(.8);assert(m.skyActive)
p.reset();town.reset();m.restore();assert.equal(p.y,148)
for(let i=12;i<m.steps.length;i++){place(i);m.step(.01);assert.equal(m.stage,i+1)}
assert(m.done)
for(let r of p.roofs.values())if(r.open)for(let q of r.panes)if(q.weak){
 Object.assign(p,{x:r.x+q.s*10,z:r.z+q.z,y:q.y,v:0,vx:0,vz:0,ground:true,dead:'',inside:r,anchor:q.y,checkpoint:r})
 for(let i=0;i<32;i++)p.step(1/120,q.s,0,true,{},0)
 assert(q.broken&&Math.abs(p.x-r.x)>12.4,[r.id,q.s,q.y,q.z,p.x])
}
console.log('campaign equipment, jamming, broadcast, save and all weak panes passed')
const actors=c.actors
c.configure(1,1);p.reset();let a=actors[0],r=p.roofs.get(99)
Object.assign(a,{state:'run',x:135,z:0,y:16,roof:r,rethink:1,phase:0,speed:7,nav:null,police:false})
p.onScreen=()=>true
a.x=190;c.step(.01);assert(a.state==='run')
a.state='fallen';a.time=10;c.step(.01);assert.equal(a.state,'fallen')
a.state='wait';a.delay=0;c.step(.01);assert.equal(a.state,'wait')
console.log('camera visibility guard passed')
