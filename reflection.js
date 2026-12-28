import * as T from 'three'
import {installSurfaces} from './surfaces'

// Mirror a single nearby plane, including the sloped glass roofs. A second
// camera clips geometry below it, without moving the main camera or player.
export function planar(scene,renderer){
 const target=new T.WebGLRenderTarget(384,216)
 const camera=new T.PerspectiveCamera(),matrix=new T.Matrix4()
 const state={mirrorMap:{value:target.texture},mirrorOn:{value:0},mirrorPlane:{value:new T.Vector4()},
  mirrorMatrix:{value:matrix},rainAmount:{value:0}}
 installSurfaces(scene,state)
 const plane=new T.Plane(),normal=new T.Vector3(),forward=new T.Vector3(),look=new T.Vector3()
 const clip=new T.Vector4(),q=new T.Vector4(),localPlane=new T.Plane()
 let last=-Infinity,lastRoof=null,lastGroup=null
 // Leave rain particles, hands, UI markers and reflective receivers out.
 camera.layers.set(1)
 scene.traverse(o=>{
  const skyline=o.isMesh&&o.geometry.type==='SphereGeometry'&&o.material.isShaderMaterial
  const solid=o.isInstancedMesh&&!o.material.transparent&&!o.material.userData.finish
  if(o.isLight||skyline||solid)o.layers.enable(1)
 })
 return function update(cam,runner,rain,now,active){
  state.rainAmount.value=rain
  state.mirrorOn.value=0
  if(!active||!runner||runner.under||runner.inside)return
  const eye=cam.position
  cam.getWorldDirection(forward)
  // Select a roof in front of the camera as well as directly underfoot.
  let best=null,score=Infinity
  const i=Math.round(eye.x/32),j=Math.round(eye.z/32)
  for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j+1;b++){
   const r=runner.roofs.get(a*100+b)
   if(!r||r.parkland||r.open||r.round)continue
   if(rain<.08&&!r.atrium&&(runner.story||!r.slope))continue
   const dy=eye.y-r.base-(eye.z-r.z)*r.slope
   if(dy<.16||dy>30)continue
   const dx=r.x-eye.x,dz=r.z-eye.z
   const dist=Math.max(0,Math.abs(dx)-r.size)**2+Math.max(0,Math.abs(dz)-r.size)**2
   if(dist>1&&dx*forward.x+dz*forward.z<0)continue
   const priority=dist+dy*dy*.28+(r===lastRoof?-4:0)
   if(priority<score){score=priority;best=r}
  }
  if(!best&&(!runner.story||eye.y>15||eye.y<.08||rain<.08))return
  const slope=best?.slope||0
  normal.set(0,1,-slope).normalize()
  const height=best?best.base-slope*best.z:-.032
  plane.set(normal,-height*normal.y)
  state.mirrorPlane.value.set(normal.x,normal.y,normal.z,plane.constant)
  const elapsed=now-last
  if(best!==lastRoof||lastGroup!==runner||elapsed>=42){
   camera.position.copy(eye).addScaledVector(normal,-2*plane.distanceToPoint(eye))
   camera.up.set(0,1,0).applyQuaternion(cam.quaternion).reflect(normal)
   look.copy(forward).reflect(normal).add(camera.position)
   camera.lookAt(look);camera.updateMatrixWorld()
   camera.projectionMatrix.copy(cam.projectionMatrix)
   const p=camera.projectionMatrix.elements
   p[0]*=.88;p[5]*=.88
   matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
   localPlane.copy(plane).applyMatrix4(camera.matrixWorldInverse)
   clip.set(localPlane.normal.x,localPlane.normal.y,localPlane.normal.z,localPlane.constant)
   q.set((Math.sign(clip.x)+p[8])/p[0],(Math.sign(clip.y)+p[9])/p[5],-1,(1+p[10])/p[14])
   const denominator=clip.dot(q)
   if(denominator<.001){last=-Infinity;return}
   clip.multiplyScalar(2/denominator)
   p[2]=clip.x;p[6]=clip.y;p[10]=clip.z+1;p[14]=clip.w
   camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
   const oldTarget=renderer.getRenderTarget()
   renderer.setRenderTarget(target)
   try{renderer.render(scene,camera)}finally{renderer.setRenderTarget(oldTarget)}
   last=now;lastRoof=best;lastGroup=runner
  }
  state.mirrorOn.value=1
 }
}
