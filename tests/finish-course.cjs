// Sprint each gap using the same per-frame input as the live game.
module.exports=function run({p,m,frame,walk,assert,pos}){
 const points=[]
 for(let i=5;i<=12;i++)points.push([i*32,96])
 for(let j=2;j>=-12;j--)points.push([384,j*32])
 for(let i=11;i>=2;i--)points.push([i*32,-384])
 for(let k=1;k<points.length;k++){
  if(k===1&&m.stage>m.steps.findIndex(q=>q.type==='sky'))k=1+points.findIndex(([x,z])=>x===p.x&&z===p.z)
  const [x,z]=points[k-1],[u,w]=points[k],dx=(u-x)/32,dz=(w-z)/32
  let t=0
  while((p.x-x)*dx+(p.z-z)*dz<9.25&&++t<480){
   const laneX=dx||Math.max(-1,Math.min(1,(x-p.x)*2))
   const laneZ=dz||Math.max(-1,Math.min(1,(z-p.z)*2))
   frame(laneX,laneZ,p.slope?{KeyF:true}:{})
  }
  assert(t<480,'launch '+k+' '+pos())
  if(p.down){
   for(let i=0;p.down&&i<180;i++)frame(0,0)
   walk(x,z);k--;continue
  }
  p.jump()
  for(let i=0;i<280;i++){
   frame(dx,dz)
   if(i>30&&p.ground)break
  }
  assert(p.ground&&p.y>100,'gap '+k+' '+pos())
  walk(u,w)
 }
 assert.equal(m.stage,m.steps.length,pos());assert(m.done)
}
