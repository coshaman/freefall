import * as T from 'three'

// One draw per shared material and shape. Keep the silhouette of the city at
// all distances. Fine trim is selected in 3D so a rooftop doesn't submit
// thousands of kerb markings, crosswalks and ground floor interiors.
export function streetVisibility(group){
 const lists=[],byMaterial=new Map(),mat=new T.Matrix4(),box=new T.Box3()
 for(const mesh of group.children.slice()){
  if(!mesh.userData.streetStatic)continue
  const m=mesh.material
  let shapes=byMaterial.get(m)
  if(!shapes)byMaterial.set(m,shapes=new Map())
  const key=mesh.geometry.type+JSON.stringify(mesh.geometry.parameters)
  if(!shapes.has(key))shapes.set(key,[])
  shapes.get(key).push(mesh);group.remove(mesh)
 }
 for(const shapes of byMaterial.values())for(const sources of shapes.values()){
  const first=sources[0],g=first.geometry,cells=new Map()
  if(!g.boundingBox)g.computeBoundingBox()
  const mesh=new T.InstancedMesh(g,first.material,sources.reduce((s,o)=>s+o.count,0))
  mesh.frustumCulled=false;mesh.setColorAt(0,new T.Color());group.add(mesh)
  for(const source of sources)for(let i=0;i<source.count;i++){
   source.getMatrixAt(i,mat)
   box.copy(g.boundingBox).applyMatrix4(mat)
   const v=box.min,w=box.max,dx=w.x-v.x,dy=w.y-v.y,dz=w.z-v.z
   const longest=Math.max(dx,dy,dz),slim=Math.min(dx,dy,dz)
   const limit=longest>28||longest>10&&slim>1.2||longest>17&&slim>.4?Infinity:
    w.y<7?85:longest<2?85:longest<8?115:188
   const key=Math.floor(v.x/56)+','+Math.floor(v.z/56)+','+Math.floor(v.y/64)+','+limit
   let cell=cells.get(key)
   if(!cell)cells.set(key,cell={bounds:new T.Box3(),ids:[],limit,shown:false})
   cell.bounds.union(box);cell.ids.push([source,i])
  }
  const pieces=[]
  for(const cell of cells.values()){
   const ms=new Float32Array(cell.ids.length*16),cs=new Float32Array(cell.ids.length*3)
   cell.ids.forEach(([o,id],j)=>{
    ms.set(o.instanceMatrix.array.subarray(id*16,id*16+16),j*16)
    cs.set(o.instanceColor.array.subarray(id*3,id*3+3),j*3)
   })
   pieces.push({ms,cs,bounds:cell.bounds.expandByScalar(3),limit:cell.limit,shown:false})
  }
  const m=mesh.instanceMatrix,c=mesh.instanceColor
  mesh.count=0;m.setUsage(T.DynamicDrawUsage);c.setUsage(T.DynamicDrawUsage)
  lists.push({mesh,m,c,pieces})
 }
 // Keep a small safety margin around the camera. A head bob or a small
 // change in pitch shouldn't cause a wholesale GPU buffer upload.
 const previous=new T.Vector3(Infinity,0,0),wide=new T.Frustum()
 return (frustum,pos)=>{
  let changed=previous.distanceToSquared(pos)>5.76
  if(!changed)for(let i=0;i<4;i++){
   if(frustum.planes[i].normal.dot(wide.planes[i].normal)<.9999){changed=true;break}
  }
  if(!changed)return
  previous.copy(pos);wide.copy(frustum)
  for(const plane of wide.planes)plane.constant+=11
  for(const {mesh,m,c,pieces} of lists){
   let dirty=false
   for(const part of pieces){
    const show=wide.intersectsBox(part.bounds)&&(part.limit===Infinity||part.bounds.distanceToPoint(pos)<part.limit+(part.shown?8:0))
    if(show!==part.shown){dirty=true;part.shown=show}
   }
   if(!dirty)continue
   let count=0
   for(const part of pieces)if(part.shown){
    m.array.set(part.ms,count*16);c.array.set(part.cs,count*3);count+=part.cs.length/3
   }
   mesh.count=count
   if(!count)continue
   m.clearUpdateRanges();m.addUpdateRange(0,count*16);m.needsUpdate=true
   c.clearUpdateRanges();c.addUpdateRange(0,count*3);c.needsUpdate=true
  }
 }
}
