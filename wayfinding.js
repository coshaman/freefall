// A sidewalk grid at the four corners of each block. Build a shortest-path
// tree only when the destination changes, then skip corners in direct view.
export function sidewalks(roofs){
 const axis=[]
 for(let i=-13;i<=13;i++)axis.push(i*32-13,i*32+13)
 const size=axis.length
 const nodes=axis.flatMap((z,j)=>axis.map((x,i)=>({x,z,i,j,dist:Infinity,next:null})))
 let endX,endZ
 function visible(a,b){
  const dx=b.x-a.x,dz=b.z-a.z,n=Math.ceil(Math.max(Math.abs(dx),Math.abs(dz)))
  for(let i=1;i<n;i++){
   const x=a.x+dx*i/n,z=a.z+dz*i/n
   const col=Math.round(x/32),row=Math.round(z/32)
   if(Math.abs(x-col*32)<12.45&&Math.abs(z-row*32)<12.45&&!roofs.get(col*100+row)?.parkland)return false
  }
  return true
 }
 function plan(to){
  endX=to.x;endZ=to.z
  const queue=[]
  for(const b of nodes){
   b.next=null;b.dist=Infinity;b.queued=false
   const d=Math.hypot(to.x-b.x,to.z-b.z)
   if(d<38&&visible(to,b)){b.next=to;b.dist=d;queue.push(b);b.queued=true}
  }
  for(let i=0;i<queue.length;i++){
   const n=queue[i];n.queued=false
   for(const k of [-1,1,-size,size]){
    const a=nodes[n.j*size+n.i+k]
    if(!a||Math.abs(a.i-n.i)>1)continue
    const dist=n.dist+Math.abs(n.x-a.x)+Math.abs(n.z-a.z)
    if(a.dist<=dist)continue
    a.next=n;a.dist=dist
    if(!a.queued){a.queued=true;queue.push(a)}
   }
  }
 }
 return (p,to)=>{
  if(visible(p,to))return to
  if(to.x!==endX||to.z!==endZ)plan(to)
  let best=null,cost=Infinity
  for(const b of nodes){
   if(Math.abs(p.x-b.x)>34||Math.abs(p.z-b.z)>34)continue
   const d=Math.hypot(p.x-b.x,p.z-b.z)+b.dist
   if(d<cost&&visible(p,b)){best=b;cost=d}
  }
  if(!best)return to
  while(best.next&&visible(p,best.next))best=best.next
  return {x:best.x,z:best.z,text:'교차로에서 방향 전환 · 차량 주의'}
 }
}
