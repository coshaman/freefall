import * as T from 'three'
import {batch} from './interiors'

// Vehicle-space +Z is the trunk. Both traffic and player cars use the same trim.
export function vehicles(group){
 const rubber=batch(group,2300,new T.MeshLambertMaterial(),new T.CylinderGeometry(.5,.5,1,12).rotateZ(Math.PI/2))
 const trim=batch(group,5400)
 const glow=batch(group,920,new T.MeshBasicMaterial())
 const shade=batch(group,190,new T.MeshBasicMaterial({transparent:true,opacity:.28,depthWrite:false}),new T.CircleGeometry(.5,12))
 const pools=[rubber,trim,glow,shade]
 function model(o,h,police){
  const c=Math.cos(h),s=Math.sin(h),ink=0x19212c,chrome=0x95a7ae
  const paint=o.broken?0x514336:police?0xdce8ed:o.color
  function part(u,y,z,w,t,d,color,mesh=trim,tilt=0){
   mesh(o.x+c*u+s*z,y,o.z-s*u+c*z,w,t,d,color,h,tilt)
  }
  part(0,.048,0,2.37,4.93,1,0x090d17,shade,-Math.PI/2)
  part(0,.88,-1.59,1.7,.18,.82,paint,trim,-.09)
  part(0,1.17,-1.265,1.51,.69,.12,0x385261,trim,.48)
  part(0,1.16,1.25,1.5,.66,.1,0x263c4a,trim,-.46)
  part(0,.56,-2.064,.84,.29,.075,ink)
  for(const d of [-1,1]){
   part(0,.32,d*2.018,1.8,.16,.15,ink)
   part(0,.38,d*2.102,.48,.13,.022,0xdacfb3)
   part(d*.78,1.17,-1.26,.067,.7,.093,paint,trim,.48)
   part(d*.78,1.17,1.26,.067,.7,.093,paint,trim,-.48)
   part(d*.83,1.18,0,.06,.6,.11,ink)
   part(d*.89,.83,0,.04,.055,3.62,chrome)
   part(d*.979,1.03,-.98,.23,.14,.18,ink)
   for(const k of [-1,1]){
    part(d*.83,.319,k*1.37,.24,.65,.65,0x10141c,rubber)
    part(d*.958,.319,k*1.37,.03,.4,.4,chrome,rubber)
    part(d*.981,.319,k*1.37,.028,.149,.149,ink,rubber)
    part(d*.912,.78,k*.54,.045,.044,.23,ink)
    part(d*.633,.708,k*2.063,.39,.134,.082,o.broken?0x3f3936:k<0?0xffffcc:0xfe4029,glow)
   }
   if(police)part(d*.919,.617,0,.052,.28,.28,0xffc752)
  }
 }
 return {model,clear(){for(const b of pools)b.clear()},send(){for(const b of pools)b.send()}}
}
