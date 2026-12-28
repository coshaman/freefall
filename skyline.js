import * as T from 'three'
import {batch} from './interiors'
import {deckAt} from './blocks'
import {finishMaterial} from './surfaces'

export const edge=13
// Main spine and two parallel lanes share the elevation at each jump lip.
export const route=[]
for(let i=5;i<=12;i++)route.push(i*100+3)
for(let j=2;j>=-12;j--)route.push(1200+j)
for(let i=11;i>=2;i--)route.push(i*100-12)
const ramps=[1,-3,-7,-10]
export function profile(j){
 let h=148
 for(const start of ramps){
  if(j===start)return {h:h-4.2,slope:.35}
  if(j<start)h-=8.4
 }
 return {h,slope:0}
}
export function extendCity(roofs){
 for(let i=-edge;i<=edge;i++)for(let j=-edge;j<=edge;j++){
  const id=i*100+j,old=roofs.get(id),seed=Math.abs(73*i+51*j+13*i*j)
  const spine=i>=11&&j<=4||j<=-11&&i>=1||i>=6&&i<=10&&j===3
  const west=id===-498||id===-497||id===-496
  const bypass=j===-2&&i>=2&&i<=5
  if(old&&!spine&&!west&&!bypass)continue
  const x=i*32,z=j*32
  let {h,slope}=profile(j)
  if(j===-11&&i<11)h=profile(-12).h
  if(bypass){h=84;slope=0}
  else if(west){slope=id===-498?-.3:0;h=slope?44.4:40.8}
  else if(!spine){
   // Neighbourhood terraces, with occasional tall landmarks away from the route.
   h=60+Math.floor((i+13)/4)*6+Math.floor((j+13)/4)*4+seed%3
   if(seed%17===2)h+=58
   if(seed%6===1)slope=i%2?.27:-.27
  }
  const glass=id!==188&&(bypass&&i===3||west||!!slope&&(j!==-3||i!==12)&&!!(spine||seed%2)||!slope&&seed%7===0)
  const type=id===188?'pad':slope?'ramp':glass?'glass':['cross','terrace','garden','solar','pad'][seed%5]
  const r={id,x,z,h,slope,base:h,size:12,sky:true,spine,atrium:glass,style:seed%5,type,zone:'고층 지구',form:glass?'유리 지붕':slope?'경사 지붕':'테라스',props:[],items:[],wings:[],pipes:[],ledges:[]}
  roofs.set(id,r)
  if(type==='cross'||type==='terrace'){
   r.base=h-(type==='cross'?4:2.4)
   const arm=type==='cross'?4.6:7.8
   r.wings.push({x,z,w:arm,d:12,h},{x:x-(12+arm)/2,z,w:(12-arm)/2,d:arm,h},{x:x+(12+arm)/2,z,w:(12-arm)/2,d:arm,h})
   if(type==='terrace')for(const a of [-1,1])for(const b of [-1,1])r.wings.push({x:x+9.9*a,z:z+9.9*b,w:2.1,d:2.1,h:h-1.15})
  }
  for(const [u,w] of [[0,1],[1,0],[0,-1],[-1,0]]){
   r.pipes.push({x:x+u*12.48,z:z+w*12.48,u,w,roof:r,h:deckAt(r,x+12*u,z+12*w)})
  }
 }
 // Alternate crossings let a runner break contact without dropping to the street.
 for(const id of [703,1003,1198,1191,888,488]){
  const r=roofs.get(id),b=roofs.get(id+100)
  if(r&&b&&r.h===b.h&&!r.slope){
   r.bridge=b.incoming={x:r.x+16,z:r.z,w:4.2,d:.74,h:r.h+.06}
  }
 }
}
export function drawSky(group,runner,facade){
 const shell=batch(group,18000),trim=batch(group,24000)
 const glass=batch(group,600,finishMaterial('glass',{color:0xb4ebff,transparent:true,opacity:.68,depthWrite:false}))
 const rooftop=batch(group,2200,finishMaterial('concrete'))
 const helipad=batch(group,180,new T.MeshLambertMaterial(),new T.RingGeometry(7.5,7.8,40).rotateX(-Math.PI/2))
 const matrix=new T.Matrix4()
 function skew(pool,x,y,z,w,h,d,col,slope=0){
  pool(x,y,z,w,h,d,col)
  if(!slope)return
  matrix.makeScale(w,h,d).setPosition(x,y,z);matrix.elements[9]=d*slope
  pool.mesh.setMatrixAt(pool.mesh.count-1,matrix)
 }
 for(const r of runner.roofs.values()){
  if(!r.sky)continue
  const {x,z,h,base,slope,type,style}=r
  const top=base-(r.atrium?10:Math.abs(slope)*12+.5)
  const edgeColor=[0x9f604c,0xc6c1a8,0x659398,0x385167,0x836650][style]
  facade(x,top/2,z,23.94,top,23.94,0xffffff)
  const cap=[0x8c9dac,0xb5ad9d,0x6c8588,0x778896,0xb5bfc5][style]
  for(const s of [-1,1]){
   for(const k of [-10,10]){
    shell(x+s*11.98,top/2,z+k,.27,top,.48,edgeColor)
    shell(x+k,top/2,z+s*11.98,.48,top,.27,edgeColor)
   }
   for(let y=top-6;y>6;y-=26+style*3){
    shell(x,y,z+s*12,24,.46,.23,edgeColor)
    shell(x+s*12,y,z,.23,.46,24,edgeColor)
   }
  }
  if(r.atrium){
   shell(x,top,z,24,.22,24,0x194051)
   skew(glass,x,h-.065,z,24,.12,24,0x80dcec,slope)
   for(let k=-12;k<=12;k+=3){
    skew(trim,x+k,h-.11,z,.105,.215,24,0x183146,slope)
    trim(x,h+k*slope-.12,z+k,24,.22,.1,0x223446)
    if(k%6===0){
     const height=h+k*slope-top
     for(let s of [-1,1]){
      shell(x+s*11.87,top+height/2,z+k,.22,height,.22,0xa6d1d5)
      trim(x+s*6,top+.16,z+k,8,.08,.39,0xf4bf79)
     }
    }
   }
   for(const s of [-1,1])skew(trim,x+s*4,h-.26,z,.32,.48,24,0xe0e5dc,slope)
  }else{
   // Fill the wedge down to the level facade, keeping the bottom inside the tower.
   const depth=2*(base-top)+.1
   skew(rooftop,x,base-depth/2,z,24,depth,24,cap,slope)
   for(const w of r.wings)rooftop(w.x,(w.h+base)/2,w.z,w.w*2,w.h-base,w.d*2,cap)
   if(type==='pad'){
    helipad(x,h+.028,z,1,1,1,0xf2dfb0)
    for(const s of [-1,1])trim(x+s*2,h+.018,z,.78,.026,8,0xf3ecdf)
    trim(x,h+.021,z,4,.026,.86,0xf3ecdf)
   }
   if(type==='garden'||type==='solar')for(const a of [-1,1])for(const b of [-1,1]){
    const green=type==='garden',px=x+a*8,pz=z+b*8
    shell(px,h+.31,pz,5,.62,5,edgeColor)
    shell(px,h+.69,pz,4.8,.16,4.8,green?0x568855:0x1b3858)
    for(let k=-2;k<=2;k++)trim(px+k*.94,h+.8,pz,green?.78:.055,.08,4.76,green?k%2?0x729245:0x4a7239:0x92a6ac)
    r.props.push({x:px,z:pz,w:2.75,d:2.75,h:h+.82,bottom:h,kind:green?'정원':'태양광'})
   }
  }
  if([1203,1188].includes(r.id)){
   // Open trusses above the two turns and the finish, clear of the jump arc.
   const along=r.id!==1203
   for(let s of [-1,1]){
    const dx=along?0:s*9,dz=along?s*9:0
    shell(x+dx,h+5,z+dz,.56,10,.56,0xb75334)
    shell(x+dx,h+1,z+dz,1.14,2,1.14,0x263e52)
    r.props.push({x:x+dx,z:z+dz,w:.82,d:.82,h:h+10,bottom:h,kind:'철골'})
    trim(x+dx,h+8.5,z+dz,.62,.46,.62,0xffda75)
   }
   for(let dh of [9,10])trim(x,h+dh,z,along?.42:19,.28,along?19:.42,0xc25834)
   for(let k=-8;k<=8;k++)trim(x+(along?0:k),h+9.5,z+(along?k:0),.14,1.4,.14,0x703e31,0,along?(k%2?.78:-.78):0,along?0:(k%2?.78:-.78))
  }
  if(slope||r.spine){
   for(const a of [-1,1])for(let k=-9;k<=9;k+=3){
    const across=!slope&&(z===96||z===-384)
    const dx=across?k:a*3,dz=across?a*3:k
    skew(trim,x+dx,h+slope*dz+.022,z+dz,across?1.6:.13,.025,across?.13:1.6,0xf2bd65,slope)
   }
  }
 }
 for(const pool of [shell,trim,rooftop,glass,helipad])pool.partition()
}
