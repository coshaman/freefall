import * as T from 'three'

// All lettering is baked once. The signs share one atlas and one draw call.
function marquees(){
 const tile=document.createElement('canvas')
 tile.width=1024;tile.height=1024
 const g=tile.getContext('2d')
 const words=['심야 식당','SKY • 09','해 달 약 국','NOVA FM','별빛 극장','WEST  42','옥상 정원','AIR TAXI']
 for(let i=0;i<8;i++){
  const hue=['#ff6198','#60ebff','#64ffba','#f7b449','#bd8dff','#6a9fff','#c1ff57','#ff875b'][i]
  g.save();g.translate(i%2*512,Math.floor(i/2)*256)
  g.fillStyle='#080c21';g.fillRect(0,0,512,256)
  g.strokeStyle=g.shadowColor=g.fillStyle=hue;g.shadowBlur=14;g.lineWidth=6
  g.strokeRect(13,13,486,230)
  g.font='bold 74px "Malgun Gothic",Arial';g.textAlign='center'
  g.fillText(words[i],256,136,451);g.shadowBlur=5;g.fillStyle='#fff5ff';g.fillText(words[i],256,136,451)
  g.fillStyle=hue;g.font='bold 24px Arial';g.fillText('◆    S E C T O R   0'+(i+1)+'    ◆',256,201)
  g.restore()
 }
 let map=new T.CanvasTexture(tile);map.colorSpace=T.SRGBColorSpace;map.anisotropy=2
 const plane=new T.PlaneGeometry(),mat=new T.MeshBasicMaterial({map})
 const ids=new T.InstancedBufferAttribute(new Float32Array(800),1)
 plane.setAttribute('tileId',ids)
 mat.onBeforeCompile=s=>{
  s.vertexShader='attribute float tileId;\n'+s.vertexShader.replace('#include <uv_vertex>',`
   #include <uv_vertex>
   vMapUv=(vMapUv*.98+.01+vec2(mod(tileId,2.),3.-floor(tileId*.5)))*vec2(.5,.25);`)
 }
 return {plane,mat,ids}
}
export function cityLife(group,runner){
 const dummy=new T.Object3D(),tint=new T.Color(),signs=marquees()
 const box=new T.BoxGeometry(),paint=new T.MeshLambertMaterial(),light=new T.MeshBasicMaterial()
 function pool(shape,mat,n){
  const mesh=new T.InstancedMesh(shape,mat,n)
  mesh.frustumCulled=false;mesh.count=0;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.setColorAt(0,tint.set(0xffffff));group.add(mesh);return mesh
 }
 const props=pool(box,paint,runner.story?4800:670),led=pool(box,light,runner.story?3400:580),cyl=pool(new T.CylinderGeometry(.5,.5,1,10),paint,runner.story?1500:112)
 const boards=pool(signs.plane,signs.mat,runner.story?800:128),people=pool(box,paint,runner.story?4700:20500)
 const wings=pool(box,light,48),trees=pool(new T.DodecahedronGeometry(.5),paint,runner.story?800:108)
 const statics=[props,led,cyl,boards,trees],locals=[...runner.roofs.values()].map(r=>r.walker).filter(Boolean)
 function put(m,x,y,z,w,h,d,color,rx=0,ry=0,rz=0){
  dummy.position.set(x,y,z);dummy.rotation.set(rx,ry,rz);dummy.scale.set(w,h,d);dummy.updateMatrix()
  m.setMatrixAt(m.count,dummy.matrix);m.setColorAt(m.count++,tint.set(color))
 }
 function display(x,y,z,index,angle=0){
  const c=Math.cos(angle),s=Math.sin(angle)
  for(let f of [1,-1]){
   signs.ids.setX(boards.count,index)
   put(boards,x+s*f*.108,y,z+c*f*.108,4.5,2.25,1,0xffffff,0,angle+(f<0?Math.PI:0))
  }
  put(props,x,y,z,4.6,2.35,.2,0x22304b,0,angle)
  for(let f of [-1,1])put(props,x+f*c*1.54,y-1.6,z-f*s*1.54,.13,1.25,.13,0x44566a)
 }
 function resident(a){
  if(a.out)return
  runner.walk(a)
  const age=runner.time-a.fall
  const fall=T.MathUtils.smoothstep(age,0,.38)*(1-T.MathUtils.smoothstep(age,2.16,3.1))
  const pitch=fall*1.53,heading=fall?a.angle:Math.cos(a.phase)<0?Math.PI:0
  const stride=fall?0:Math.sin(a.phase*16)*Math.cos(a.phase)*.48
  const jacket=[0x34dfdc,0xffbc44,0x9668ec][a.k%3],skin=0xe1aa85
  function part(x,y,z,w,h,d,color,bend=0){
   const f=z*Math.cos(pitch)+y*Math.sin(pitch)
   dummy.position.set(a.x+x*Math.cos(heading)+f*Math.sin(heading),a.y+.21*fall+y*Math.cos(pitch)-z*Math.sin(pitch),a.z+f*Math.cos(heading)-x*Math.sin(heading))
   dummy.rotation.set(pitch+bend,heading,0,'YXZ')
   dummy.scale.set(w,h,d);dummy.updateMatrix()
   people.setMatrixAt(people.count,dummy.matrix);people.setColorAt(people.count++,tint.set(color))
  }
  for(let side of [-1,1]){
   let u=side*stride
   part(.115*side,.44,-.4*u,.17,.82,.21,0x27375c,u)
   part(.115*side,.08,.04-.76*u,.19,.14,.32,0xddddda,u)
   part(.293*side,1.15,.3*u,.13,.55,.17,jacket,-u)
   part(.29*side,.91,.53*u,.14,.14,.19,skin)
  }
  part(0,1.13,0,.46,.69,.28,jacket)
  part(0,1.65,0,.31,.36,.3,skin)
  part(0,1.81,0,.36,.14,.35,0x302336)
  part(0,1.19,-.17,.33,.42,.16,0x24304b)
 }
 let px=999,pz=999,prev=-1
 function rebuild(i,j,quality){

  for(let m of statics)m.count=0
  const radius=runner.story?9:quality?2:3
  for(let a=-radius;a<=radius;a++)for(let b=-radius;b<=radius;b++){
   let r=runner.roofs.get((i+a)*100+j+b)
   if(!r||!r.decor)continue
   const detail=runner.story||Math.abs(a)<=1&&Math.abs(b)<=1
   const {k,x,z,base:h,signX,signZ,signBase}=r.decor,s=r.size
   let hue=[0xff5188,0x36eaff,0x43ffc4,0xffb848,0xc57aff,0x5999ff,0xbdff57,0xff7754][k]
   if(k%2===0||detail)display(signX,signBase+2.18,signZ,k)

   const bench=r.decor.bench
   if(bench){
    const {x,y,z}=bench
    for(let side of [-1,1])put(props,x+side*1.31,y+.22,z,.14,.44,.62,0x344456)
    put(props,x,y+.46,z,3.3,.13,.74,0xc58250)
    put(props,x,y+.72,z+.31,3.3,.47,.12,0x925936)
    put(led,x,y+.96,z+.31,3.3,.04,.13,0xffbb48)
   }
   if(k===0||k===5){
    // Radio mast with aviation lights.
    put(props,x,h+5,z,.25,10,.25,0x9faebe)
    for(let q=0;q<4;q++){
     put(led,x,h+5.2+q*1.5,z,.29,.62,.29,hue)
     put(props,x,h+3+q*1.5,z,3-q*.6,.12,.15,0xe2e1c8)
    }
    put(led,x,h+10.2,z,.37,.38,.37,0xff3154)
   }else if(k===1||k===7){
    // Cylindrical water tanks on steel trestles.
    for(let t of [-1,1])for(let u of [-1,1])put(props,x+t*.84,h+1,z+u*.84,.15,2,.15,0x344456)
    put(cyl,x,h+3.25,z,2.95,3.1,2.95,0x9b6957)
    for(let q=0;q<3;q++)put(cyl,x,h+2.05+q*1.22,z,3,.15,3,0x35475d)
    put(led,x,h+4.86,z,2.38,.09,2.38,hue)
   }else if(k===2||k===6){
    for(let u of [-1,1]){
     put(props,x,h+.43,z+u*1.28,2.25,.86,2.22,0x45626c)
     put(cyl,x,h+1.58,z+u*1.28,.24,1.7,.24,0x805539)
     put(trees,x,h+2.64,z+u*1.28,2.38,2.7,2.3,u<0?0x64b981:0x84b861)
     put(led,x,h+.86,z+u*1.28,2.32,.08,2.25,hue)
    }
   }else{
    // Light sculpture above a low plinth.
    put(props,x,h+.5,z,2.8,1,2.8,0x2c3751)
    for(let q=0;q<5;q++){
     put(led,x,h+1.3+q*.53,z,2.5,.13,2.5,hue,0,q*.29)
     put(props,x,h+1.14+q*.53,z,2.52,.25,2.52,0x293957,0,q*.29)
    }
   }
   if(detail&&!r.open&&!r.wings.length)for(let d of [-1,1]){
    put(led,r.x+d*(s-.2),h+.05,r.z-6,.1,.1,5,hue)
    put(led,r.x+d*(s-.2),h+.05,r.z+6,.1,.1,5,hue)
   }
  }
  for(let m of statics){m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true}
  signs.ids.needsUpdate=true
 }
 if(runner.story){
  prev=false;rebuild(0,0,false)
  for(const o of [props,led,cyl,trees])o.userData.streetStatic=true
 }
 return (t,low,midnight)=>{
  const i=Math.round(runner.x/32),j=Math.round(runner.z/32)
  if(runner.story&&prev===-1){prev=low;rebuild(0,0,low)}else if(!runner.story&&(i!==px||j!==pz||prev!==low)){px=i;pz=j;prev=low;rebuild(i,j,low)}
  paint.emissive.setHex(midnight?0x131c30:0x000000)
  people.count=0
  if(!runner.story||runner.y<100)for(const a of locals)if(Math.abs(a.x-runner.x)<65&&Math.abs(a.z-runner.z)<65||runner.onScreen?.(a.x,a.y,a.z))resident(a)
  for(const attr of [people.instanceMatrix,people.instanceColor]){attr.clearUpdateRanges();attr.addUpdateRange(0,attr.itemSize*people.count)}
  people.instanceMatrix.needsUpdate=true;people.instanceColor.needsUpdate=true
  wings.count=0
  for(let i=0;i<11;i++){
   const a=t*.129+.031*i,x=runner.x+Math.sin(a)*41+Math.cos(i*44)*3,z=runner.z-Math.cos(a)*32+i*.74
   let y=runner.y+8+Math.sin(a*4+i)*1.2+i*.34
   let flap=.63*Math.sin(t*8.6+i*3)
   for(let d of [-1,1])put(wings,x-d*Math.sin(a)*.32,y+Math.sin(flap)*.27,z+d*Math.cos(a)*.32,.24,.055,.69,midnight?0x7687a9:0x283852,-d*flap,-a)
   put(wings,x,y,z,.42,.13,.13,midnight?0x687494:0x233145,0,-a)
  }
  wings.instanceMatrix.needsUpdate=true;wings.instanceColor.needsUpdate=true
 }
}
