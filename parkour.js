import {extendCity,edge} from './skyline'
import {design,deckAt,furnish} from './blocks'
import * as T from 'three'
import {windows} from './city'
import {finishMaterial} from './surfaces'
const spacing=32,outer=20
const sides=[[0,1],[1,0],[0,-1],[-1,0]]
const clamp=T.MathUtils.clamp
function surface(){
 // One shared rooftop atlas. The collision-only tests run without a browser.
 if(typeof document==='undefined')return null
 let tile=document.createElement('canvas');tile.width=tile.height=1024
 const c=tile.getContext('2d')
 c.fillStyle='#616d78';c.fillRect(0,0,1024,1024)
 for(let i=0;i<16;i++)for(let j=0;j<16;j++){
  let k=143+(i*73+j*41+i*j)%12
  c.fillStyle='rgb('+k+','+(k+11)+','+(k+18)+')'
  c.fillRect(64*i+1,64*j+1,63,63)
 }
 // Inset service markings, drains and light wear, baked once.
 c.fillStyle='#27364552'
 for(let i of [56,875])for(let j of [56,875]){
  c.fillRect(i,j,92,92)
  c.fillStyle='#1b2935'
  for(let q=6;q<87;q+=9)c.fillRect(i+q,j+4,5,84)
  c.fillStyle='#27364552'
 }
 c.fillStyle='#ffffff42'
 for(let n=0;n<2400;n++)c.fillRect((n*373)%1024,(n*1237+n*n)%1024,1+(n%3),1)
 c.strokeStyle='#c9d3d1';c.lineWidth=4;c.strokeRect(28,28,968,968)
 for(let i=0;i<4;i++){
  c.translate(1024,0);c.rotate(Math.PI/2)
  c.fillStyle='#344353';c.fillRect(391,0,242,100)
  c.fillStyle='#e1fa46'
  for(let x=395;x<624;x+=24){
   c.beginPath();c.moveTo(x,16);c.lineTo(x+13,16);c.lineTo(x+3,36);c.lineTo(x-10,36);c.fill()
  }
  c.strokeStyle='#f4ffff';c.lineWidth=7
  c.beginPath();c.moveTo(473,84);c.lineTo(512,55);c.lineTo(551,84);c.stroke()
 }
 let map=new T.CanvasTexture(tile);map.colorSpace=T.SRGBColorSpace;map.anisotropy=2
 return map
}
export function heightAt(r,z,x=r.x){return deckAt(r,x,z)}
export function createPark(group,map,night,sound,notice,story=false){
 const limit=story?9:outer
 const roofs=new Map(),matrix=new T.Matrix4(),color=new T.Color()
 const cube=new T.BoxGeometry(),tube=new T.CylinderGeometry(.19,.19,1,6,1,true)
 const glass=new T.MeshLambertMaterial({map}),solid=new T.MeshLambertMaterial(),paint=new T.MeshBasicMaterial()
 windows(glass,night)
 // Preserve window scale on short setbacks without another material or draw call.
 const shadeWindows=glass.onBeforeCompile
 glass.onBeforeCompile=shader=>{
  shadeWindows(shader)
  shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',`
   #include <uv_vertex>
   #ifdef USE_MAP
    float height=instanceMatrix[1].y;
    if(height<40.0){
     float lengthOfWall=abs(normal.x)>.5?instanceMatrix[2].z:instanceMatrix[0].x;
     vMapUv=vec2(uv.x*max(1.,floor(lengthOfWall*.65))/16.,
      (uv.y*max(1.,floor(height/3.+.5))+2.)/128.);
    }
   #endif`)
 }
 // The physics map is permanent. Only upload a local set of visible models.
 const pools=[],offsets=[]
 const range=story?18:10
 for(let i=-range;i<=range;i++)for(let j=-range;j<=range;j++){
  const d=i*i+j*j
  if(story||d<=100)offsets.push({i,j,d})
 }
 offsets.sort((a,b)=>a.d-b.d)
 function batch(shape,material,count){
  const mesh=new T.InstancedMesh(shape,material,count)
  mesh.count=0;mesh.frustumCulled=false
  mesh.renderOrder=-10+pools.length
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  group.add(mesh);pools.push(mesh)
  return (x,y,z,w,h,d,c,slope=0)=>{
   if(real&&material===paint)return
   matrix.makeScale(w,h,d).setPosition(x,y,z)
   matrix.elements[9]=slope*d
   mesh.setMatrixAt(mesh.count,matrix);mesh.setColorAt(mesh.count++,color.set(c))
  }
 }
 const cap=batch(cube,finishMaterial('concrete',{map:surface()}),1800)
 const ramp=story?cap:batch(cube,finishMaterial('glass',{color:0x568ba7}),360)
 const detail=batch(cube,new T.MeshStandardMaterial({metalness:.36,roughness:.48}),2600)
 const beacon=batch(cube,new T.MeshBasicMaterial({color:new T.Color(3.8,3.2,2.6)}),360)
 const tower=batch(cube,glass,1800)
 const box=batch(cube,solid,story?4400:1850),stripe=batch(cube,paint,story?3400:880),pipe=batch(tube,paint,story?2250:240)
 const steel=new T.MeshStandardMaterial({metalness:.45,roughness:.34})
 const steelPipe=batch(tube,steel,story?2800:1024)
 const rail=batch(new T.CylinderGeometry(.51,.51,1,10).rotateZ(Math.PI/2),steel,100)
 const floor=new T.Mesh(new T.PlaneGeometry(4000,4000),new T.MeshLambertMaterial({color:0x4f5b68}))
 floor.position.y=story?-.35:0;floor.rotation.x=-Math.PI/2;group.add(floor)
 const yellow=0xffc21a,lime=0xd5ff39,ink=0x25394c
 let seed=93
 const random=()=> (seed=seed*16807%2147483647)/2147483647
 for(let i=-limit;i<=limit;i++)for(let j=-limit;j<=limit;j++){
  let x=i*spacing,z=j*spacing,id=i*100+j
  let r=Math.max(Math.abs(i),Math.abs(j))
  let h=1200-9*Math.floor(r/2)+((i*3+j*7)%5===0&&r>2?12:0)
  if(!i&&j===-3)h=1201
  if(r>5&&random()<.12)h+=24
  if(r>=3&&i!==0){
   const district=Math.abs(i*13+j*23+i*j*3)
   if(district%17===0)h-=75
   else if(district%11===0)h+=46
   else h+=3*(district%4)
  }
  let size=r<=3?13:12.5+random()
  let slope=id===-1?.25:r>=2&&i!==0&&(Math.abs(id)%6===1||Math.abs(id)%11===0)?(i>0?.29:-.29):0
  if(id===-1)h-=3.25
  if(r>2&&Math.abs(id)%7===3)size=10.6
  const style=Math.abs(i*5+j*3+1)%5
  let open=story&&[0,-1,99,100,-100,201,-202,202,-199,500,-405,405,397].includes(id)
  const parkland=story&&((r>6&&Math.abs(i*31+j*7)%13===0)||[199,299,399,499,-300,-400,-500,-600,-301,-401,303,403,404,504].includes(id))
  const atrium=story&&[-499,-498,-497,-496,503,302].includes(id)
  const block=Math.abs(i*71+j*43+i*j*11)
  if(story&&!parkland&&!atrium&&r>=3&&r<=6&&block%5===0&&![-604,-302,300,601,205,-105,505,-305,603,-601].includes(id))open=true
  const round=story&&!open&&!parkland&&!atrium&&r>=2&&block%5===2
  if(story){
   size=12;slope=0
   h=open?(id===0?20:16):16+4*(Math.abs(id*37+i*j)%6)
   if(id===1||id===-2||id===-101)h=20
  }
  if(story&&r>6&&!parkland){
   if(j<=-7)h=24+Math.abs(id)%4*4
   if(i>=7&&j%3===0)h=84+Math.abs(id)%97
   if(j>=7)h=16+Math.abs(i)%3*4
  }
  if(parkland)h=0
  if(atrium)h=id===503?148:id===302?32:48
  if(story&&[-604,-302,300,601,205,-105,505,-305,603,-601].includes(id))h=74+Math.abs(id*11)%121
  const roof={round:round&&h<=60,parkland,atrium,open,id,x,z,h,size,slope,style,items:[],pipes:[],ledges:[]}
  roofs.set(id,roof)
  roof.tint=[0xa8c2da,0xf5e8d5,0x8296ad,0xcad8e1][Math.floor(random()*4)]
  roof.top=[0xdbe5fa,0xfff2d9,0xcce1e5,0xf1d9c7,0xe1f1e2][style]
  if(story&&(roof.round||atrium||open||r<=1||h<=20||h>60)){
   Object.assign(roof,{wings:[],base:h,form:open?'출입 가능':'평지붕',zone:i<0?'해안 주거지':i>1?'동부 금융가':j<0?'북문 지구':'중앙 광장'})
  }else design(roof,i,j)
  if(story){
   roof.zone=j<=-7?'북항 철도단지':j>=7?'남부 물류항':i>=7?'동부 첨단지구':i<=-7?'서해 시장':parkland?'시민 정원':i<=-4?'서안 수목원':i>=3?'동부 금융가':j>=3?'남항':j<0?'북문 지구':'중앙 광장'
   if(atrium)roof.form='유리 전망대'
  }
  if(!parkland&&!atrium&&!roof.round)furnish(roof)
  else roof.props=[]
  if(story){
   const obstacle=(dx,dz,w,d,h,kind,bottom=0)=>roof.props.push({x:x+dx,z:z+dz,w:w+.26,d:d+.26,h,bottom,kind})
   obstacle(-12.65,-11,.065,.065,5.3,'가로등')
   if(parkland){
    for(const s of [-1,1])for(const t of [-1,1]){
     obstacle(9*s,9*t,.16,.16,3.25,'나무')
     obstacle(10*s,3*t,.16,.16,2.38,'나무')
     obstacle(4.65*s,4.65*t,.085,.085,.77,'정원등')
    }
    const sx=id%2?3:-3,sz=id%3?6:-6
    obstacle(sx,sz,1.5,1.5,.2,'분수대')
    const slim=id%3!==0&&id%3!==1
    obstacle(sx+(slim?.45:0),sz,slim?.93:1.65,slim?.65:1.65,5.7,'조형물')
   }
  }
  if(parkland)continue
  for(const [u,w] of sides)roof.pipes.push({x:x+u*(size+.48),z:z+w*(size+.48),u,w,roof,h:deckAt(roof,x+u*size,z+w*size)})
  if(roof.round||atrium||story&&h>60)continue
  if(open){for(const b of roof.pipes)if(b.u)b.z+=4;continue}
  // Balconies sit off the climbing line so missed jumps can become recoveries.
  const sign=i%2===0?1:-1
  if(!slope)roof.ledges.push({x:x+sign*(size+1.25),z:z+6,w:1.42,d:3.5,h:deckAt(roof,x+sign*size,z+6)-4.2})
  if(!slope&&id%3===0)roof.ledges.push({x:x-6,z:z-size-1.25,w:3.5,d:1.42,h:heightAt(roof,z-size,x-6)-5.2})
  function obstacle(dx,dz,width,depth,height,c){
   if(roof.wings.length||roof.props.some(b=>Math.abs(b.x-x-dx)<b.w+width/2&&Math.abs(b.z-z-dz)<b.d+depth/2))return
   roof.items.push({x:x+dx,z:z+dz,w:width/2+.28,d:depth/2+.28,h:h+height,width,depth,height,c})
  }
  const layout=Math.abs(i*7+j)%3
  if(!slope&&r>3&&style===4){
   obstacle(-7,-5,6,5,1.1,0x627864)
   obstacle(-7,4,5,5,2.25,0x6e9184)
   obstacle(7,0,3,16,1.3,0x426461)
  }else if(!slope&&r>3&&style===2){
   obstacle(-7,0,6,11,2.25,0x3c607c)
   obstacle(6,-6,3,3,1.4,0x365572)
   obstacle(6,4,5,5,2.7,0x718695)
  }else if(slope){
   // Leave a continuous downhill lane between the two shoulders.
  }else if(r>2&&Math.abs(id)%5===0){
   obstacle(-7,0,7,18,1.4,0x455970)
   obstacle(-8,-3,4,6,3.2,0x8797ac)
   obstacle(7,5,5,6,1.8,0xa38063)
  }else if(layout===0){
   obstacle(-7,4,3.5,3,1.15,0x526779)
   obstacle(-7,-.2,4,3.5,3.05,0xb1bec3)
   obstacle(7,-5,4,4,2.1,0x8e9fa7)
   obstacle(7,4,.65,4,1.35,0x364555)
  }else if(layout===1){
   for(let k=0;k<3;k++)obstacle(6,6-k*4,3,3,1.25+k*1.45,0x6f8c99)
   obstacle(-6,0,5,1,1.2,0xc55230)
   obstacle(-6,-7,4,1,1.65,0x415365)
  }else{
   obstacle(-8,4,2,8,1.5,0x73879a)
   obstacle(-5,-5,3,4,2.45,0xa8b1bc)
   obstacle(6,4,5,2,1.2,0x3b5069)
   obstacle(7,-5,2,6,2,0xc86a38)
  }
  if(!slope&&r>2&&(i+j)%2===0)obstacle(0,-4,6,.65,1.25,0x344758)
 }
 if(story)extendCity(roofs)
 // Shared walkable cross-pipes span two adjacent roof edges.
 for(const r of roofs.values()){
  addWalker(r)
  const other=roofs.get(r.id+100)
  if(story||!other||r.slope||other.slope||Math.abs(r.pipes[1].h-other.pipes[3].h)>.4||r.id%3!==0)continue
  const a=r.x+r.size-.4,b=other.x-other.size+.4
  const bridge={x:(a+b)/2,z:r.z,w:(b-a)/2,d:.63,h:r.pipes[1].h+.08}
  r.bridge=bridge;other.incoming=bridge
 }
 function nearby(x,z){
  return roofs.get(Math.round(x/spacing)*100+Math.round(z/spacing))
 }
 function addWalker(r){
  if(!r.decor||(!story&&r.decor.k%3&&r.id))return
  for(const lane of (story?[9,-9,7,-7]:[-3,3,-2,2,6,-6])){
   const x=r.x+lane,z=r.z-(story?1:4),y=deckAt(r,x,z)
   if(r.items.some(b=>Math.abs(x-b.x)<b.w+.42&&Math.abs(z-b.z)<b.d+3.8))continue
   let clear=true
   for(let i=-4;i<=4;i++)if(deckAt(r,x,z+i)!==y)clear=false
   if(!clear)continue
   r.walker={x,y,z,home:z,phase:r.id*1.7,fall:-Infinity,k:r.style}
   return
  }
 }
 function walk(a){
  const age=p.time-a.fall
  if(age<3.1||a.out)return
  a.phase+=Math.min(.05,p.time-a.last)*.45
  a.last=p.time;a.z=a.home+3.4*Math.sin(a.phase)
 }
 function bump(a){
  if(!a||a.out||p.down||p.time-a.fall<3.1||Math.abs(p.y-a.y)>.65)return
  const dx=a.x-p.x,dz=a.z-p.z,d=Math.hypot(dx,dz)
  if(d>.73)return
  const nx=dx/(d||1),nz=dz/(d||1),speed=Math.hypot(p.vx,p.vz)
  const force=Math.max(0,p.vx*nx+p.vz*nz)
  a.fall=p.time;a.angle=Math.atan2(dx,dz)
  p.side=p.vz*nx-p.vx*nz>0?1:-1
  p.bump=.33;p.shock=clamp(.12+force*.028+speed*.007,.13,.62)
  p.vx-=nx*(2.1+.82*force);p.vz-=nz*(2.1+.82*force)
  if(force>11){
   p.roll=.68;p.stumble=.74;p.slide=false
   p.vx=nx*5;p.vz=nz*5;notice('시민과 충돌 · 구르기')
  }else if(force>4||speed>10){
   p.stumble=.35;p.dip=.36;notice('균형 잃음')
  }
  p.city?.push(a,nx,nz,force)
  sound(84+force*5,44,.18)
 }
 // Optional equipment on the practice launch roof.
 const packBox=new T.Group()
 if(!story){
  group.add(packBox);packBox.position.set(-3,1200,4)
  for(const [y,w,h,d,c] of [[.43,1.26,.83,.68,0xff7725],[.45,1.28,.16,.71,0x233146],[.44,.52,.12,.73,0xffffff],[.44,.12,.48,.73,0xffffff],[.88,.47,.11,.12,0x243345]]){
   const piece=new T.Mesh(cube,new T.MeshBasicMaterial({color:c}))
   piece.scale.set(w,h,d);piece.position.y=y;packBox.add(piece)
  }
 }
 const p={story,walk,bumpActor:bump,visited:new Set(),reset,step,jump,release,update,roofs}
 let cx=Infinity,cz=Infinity,low=false,real=false
 function update(saver=false){
  // Hysteresis prevents rapid rebuilds when walking along a cell boundary.
  if(real===!!p.realistic&&saver===low&&Math.abs(p.x-cx*spacing)<19&&Math.abs(p.z-cz*spacing)<19)return
  real=!!p.realistic;cx=Math.round(p.x/spacing);cz=Math.round(p.z/spacing);low=saver
  for(const mesh of pools)mesh.count=0
  for(const cell of offsets){
   if(low&&!story&&cell.d>49)break
   let i=cx+cell.i,j=cz+cell.j
   if(Math.max(Math.abs(i),Math.abs(j))>(story?edge:limit))continue
   const r=roofs.get(i*100+j),{x,z,h,size}=r
   const base=r.base
   if(r.parkland)continue
   if(!r.sky){
   if(!r.round&&!r.open&&!r.atrium){
   const deck=r.slope?ramp:cap
   deck(x,base-.36,z,size*2,.72,size*2,r.top,r.slope)
   if(!story||h<=60)tower(x,base/2-.3,z,size*2-.5,base-.6,size*2-.5,r.tint,r.slope)
   }
   if(story||cell.d<=(low?25:64))for(const q of r.wings){
    const rise=q.h-base
    tower(q.x,base+rise*.5-.32,q.z,q.w*2-.06,rise-.56,q.d*2-.06,r.tint)
    cap(q.x,q.h-.36,q.z,q.w*2,.72,q.d*2,r.top)
   }
   }
   if(story?cell.d>64:cell.d>(low?10:20))continue
   const close=cell.d<=(low?2:5)
   // Seeded service hardware, generated only when entering a new city cell.
   // Attach to existing geometry so the running lanes stay unobstructed.
   if(!low&&cell.d<=10&&!r.open&&!r.round&&!r.atrium){
    const seed=Math.abs(r.id*31+r.style*17)
    const metal=seed%2?0x455669:0x657787
    for(const side of [-1,1]){
     const dx=side*(size-.48),dz=(seed%2?1:-1)*(size-.48)
     const y=base+dz*r.slope
     detail(x+dx,y+.06,z+dz,.33,.12,.33,0x26313b)
     beacon(x+dx,y+.18,z+dz,.19,.15,.19,seed%3?0xff4520:0x6bceff)
     if(close&&!r.sky){
      const length=4+seed%6
      for(let k=0;k<4;k++){
       const sx=side*(size-.55-k*.3)
       detail(x+sx,base-.8-length/2,z+size-.1,.105,length,.26,metal)
      }
     }
    }
    if(close)for(const o of r.items){
     if(o.width<1.5||o.height<1||o.depth<1.5)continue
     const n=5+seed%4
     for(let k=0;k<n;k++){
      const y=o.h-.19-.62*o.height*k/n
      detail(o.x,y,o.z-o.depth*.5-.024,o.width*.72,.055,.06,metal)
     }
     for(const s of [-1,1])detail(o.x+s*o.width*.46,o.h-o.height*.51,o.z,.085,o.height*.97,o.depth+.04,0x394758)
    }
   }
   const accent=[0xff9864,0xffbe5b,0x5bd6ff,0xf68b6c,0x6ae5cb][r.style]
   if(!r.round&&!r.atrium&&!r.open&&(story||cell.d<=10)&&!r.wings.length){
    // Light strips and staggered bands stay within the existing wall bounds.
    for(let side of [-1,1]){
     box(x+side*(size-.25),h-9,z,.36,16,1.4,r.style%2?0xd9e2e6:ink,r.slope)
     if(!r.slope)stripe(x,h-1.1,z+side*(size-.14),size*1.9,.24,.2,accent,r.slope)
     if(close&&!low){
      box(x+side*(size-1),h-10,z,1.42,19,size*2-.3,0x354857,r.slope)
      if(!r.slope)stripe(x+side*(size-1),h-9.4,z,.28,17.8,size*2-.26,accent,r.slope)
     }
    }
   }
   if(r.bridge){
    const b=r.bridge
    rail(b.x,b.h-.51,b.z,b.w*2,1,1,real?0x775344:0xff932d)
    stripe(b.x,b.h,b.z,b.w*2,.025,.12,lime)
   }
   for(const b of r.ledges){
    box(b.x,b.h-.21,b.z,b.w*2,.42,b.d*2,ink)
    stripe(b.x,b.h-.04,b.z,b.w*2+.04,.1,b.d*2+.04,0x4dffef)
   }
   if(r.slope&&!r.sky){
    if(!story&&close&&!low)for(let k=-3;k<=3;k++){
     const delta=size*k/4
     detail(x+delta,h+.006,z,.065,.012,size*2,0x203547,r.slope)
     detail(x,h+.006+delta*r.slope,z+delta,size*2,.012,.065,0x294252)
    }
    for(let s of [-1,1]){
     stripe(x+s*3.3,h+.022,z,.22,.03,size*1.9,0x29edff,r.slope)
     if(close)for(let k=-2;k<=2;k++)stripe(x+s*2,h+r.slope*k*4+.03,z+k*4,1,.02,.25,0xd9ffff,r.slope)
    }
   }
   for(const o of r.items){
    box(o.x,o.h-o.height/2,o.z,o.width,o.height,o.depth,o.c)
    if(!close)continue
    stripe(o.x,o.h-.08,o.z,o.width+.03,.15,o.depth+.03,0xff6c28)
    const green=r.style===4, solar=r.style===2
    if(!low&&cell.d<=2&&o.width>1&&o.depth>1){
     // Shallow inserts sit on the same platforms as the collision volumes.
     box(o.x,o.h+.025,o.z,o.width*.91,.045,o.depth*.90,green?0x426148:solar?0x173760:0x344554)
     for(let k=-1;k<=1;k++){
      const shade=green?[0x76a85a,0x91bb67,0x599765][k+1]:solar?0x547ca5:0x8398a0
      box(o.x+k*o.width*.27,o.h+.07,o.z,o.width*(green?.24:.045),green?.15:.055,o.depth*.8,shade)
     }
     if(solar)for(let k=-1;k<=1;k++)box(o.x,o.h+.07,o.z+k*o.depth*.28,o.width*.9,.03,.05,0x678bb9)
     // Static contact shadows replace a full-frame shadow map.
     box(o.x-.24,o.h-o.height+.009,o.z+.14,o.width+.66,.015,o.depth+.34,0x58616a)
    }
    if(!low&&o.height>=1.5)for(let k=-1;k<=1;k++)box(o.x,h+o.height*.5+k*.26,o.z+o.depth/2,o.width*.72,.12,.04,ink)
   }
   if(!story&&cell.d>(low?5:16))continue
   if(story&&cell.d>(low?16:36))continue
   for(const q of r.pipes){
    if(real){
     steelPipe(q.x,q.h-(story?q.h/2:30),q.z,1,story?q.h+2:62,1,r.style%2?0x845640:0x748083)
     if(close)for(let k=1;k<Math.min(32,story?q.h:60);k+=5)steelPipe(q.x,q.h-k,q.z,1.23,.16,1.23,ink)
     continue
    }
    pipe(q.x,q.h-(story?q.h/2:30),q.z,1,story?q.h+2:62,1,yellow)
    if(!close)continue
    for(let k=0;k<3;k++)box(q.x,q.h-(k===0?1:k===1?9:22),q.z,q.w?.55:1.15,.24,q.u?.55:1.15,ink)
    stripe(x+q.u*(size-.23),q.h+.014,(q.u?q.z:z)+q.w*(size-.23),q.u?.35:6,.022,q.w?.35:6,lime,r.slope)
    stripe(x+q.u*(size-.08),q.h-.35,(q.u?q.z:z)+q.w*(size-.08),q.u?.21:7,.38,q.w?.21:7,0xff691c,r.slope)
   }
   if(close&&!r.atrium&&!r.open&&!r.slope&&!r.wings.length)for(let k=-1;k<=1;k++)stripe(x+k*1.2,h+.012,z-6,.1,.02,5,0xe9f1ef)
  }
  for(const mesh of pools){
   if(mesh.count>mesh.instanceMatrix.count)throw Error("park instance overflow "+mesh.count)
   for(const attr of [mesh.instanceMatrix,mesh.instanceColor]){
    if(!attr||mesh.count===0)continue
    attr.clearUpdateRanges();attr.addUpdateRange(0,mesh.count*attr.itemSize);attr.needsUpdate=true
   }
  }
 }
 function reset(){
  packBox.visible=true;p.visited.clear()
  for(const r of roofs.values())if(r.walker)Object.assign(r.walker,{last:0,out:false,fall:-Infinity,phase:r.id*1.7,z:r.walker.home})
  Object.assign(p,{x:0,z:6,y:1222,v:0,vx:0,vz:0,ground:false,pipe:null,checkpoint:nearby(0,0),cool:0,buffer:0,grace:0,near:false,bob:0,dip:0,climbs:0,steps:0,
   inside:null,stumble:0,shock:0,time:0,down:0,rising:0,getUp:false,hold:0,bump:0,side:1,rollReady:0,
   catches:0,pack:false,canopy:false,dead:'',landedFatal:false,protection:0,exit:null,anchor:1200,grab:0,mantle:0,wall:0,kick:0,slide:false,crouch:0,roll:0,vault:0,kind:'',slideDistance:0,slope:0,slideTime:0})
  if(story)Object.assign(p,{x:64,z:-64,y:84,anchor:84,ground:true,kind:'옥상',checkpoint:roofs.get(198)})
  update()
 }
 function jump(){if(p.down)p.getUp=true;else if(!p.roll)p.buffer=.19}
 p.knockDown=(dx,dz)=>{
  p.down=.001;p.rising=p.hold=p.buffer=p.kick=p.vault=p.roll=p.rollReady=p.crouch=0
  p.getUp=p.slide=false;p.exit=null;p.side=dx>0?1:-1
  p.vx=dx*9;p.vz=dz*9
  sound(170,39,.23)
 }
 function release(){
  if(!p.pipe)return
  if(story)p.anchor=Math.max(0,p.y)
  p.vx=p.pipe.u*4;p.vz=p.pipe.w*4;p.pipe=null;p.cool=.5;p.grab=p.mantle=0
 }
 function kick(u,w){
  release()
  p.wall=p.grace=p.buffer=0;p.cool=.58;p.kick=.55;p.v=-11.7
  p.vx=u*15;p.vz=w*15;p.kx=u;p.kz=w;p.ground=false
  sound(145,450,.18);notice('벽차기')
 }
 function climb(dt,dz,sprint){
  const {roof:r,u,w,h}=p.pipe
  if(!p.normal&&!p.hard&&p.buffer>0&&!p.mantle){kick(u,w);return}
  if(p.grab<1){
   p.grab=Math.min(1,p.grab+dt/.32)
   const f=p.grab*p.grab*(3-2*p.grab)
   p.x=p.gx+(p.pipe.x+u*.93-p.gx)*f
   p.z=p.gz+(p.pipe.z+w*.93-p.gz)*f
   p.y=p.gy-.28*Math.sin(p.grab*Math.PI)
   if(p.grab===1)sound(225,84,.14)
   return
  }
  if(!p.mantle){
   let move=-dz*(sprint?10:6)
   p.handCycle=(p.handCycle||0)+move*dt/(sprint?14:10)
   p.y+=move*dt;p.bob+=Math.abs(move)*dt*1.65
   if(p.y>=h-.06){p.mantle=.001;p.y=h}
   else if(p.y<(story?0:h-62))release()
   return
  }
  p.mantle=Math.min(1,p.mantle+dt/.32)
  let f=p.mantle*p.mantle*(3-2*p.mantle)
  p.x=r.x+u*(r.size+1.41-2.61*f);p.z=(u?p.pipe.z:r.z)+w*(r.size+1.41-2.61*f)
  p.y=heightAt(r,p.z,p.x)+.48*Math.sin(Math.PI*f)
  if(p.mantle===1){
   p.exit=p.pipe;p.protection=2.5;p.anchor=p.y;p.ground=true;p.pipe=null;p.checkpoint=r;p.visited.add(r.id);p.climbs++;p.cool=.35
   p.grab=p.mantle=0;p.dip=.28;p.kind='옥상';p.slope=r.slope
   notice('등반 성공');sound(360,720)
  }
 }
 function step(dt,dx,dz,sprint,keys,yaw){
  if(p.dead)return
  if(story&&p.city?.ops.control(dt,dx,dz,keys,yaw))return
  p.keys=keys;p.yaw=yaw;p.sprint=sprint
  p.stumble=Math.max(0,p.stumble-dt)
  p.time+=dt;p.bump=Math.max(0,p.bump-dt);p.rollReady-=dt
  if(p.down){
   p.down+=dt
   if((p.getUp&&p.down>.33)||p.down>2.5)p.rising+=dt
   if(p.rising>.32){
    p.down=p.hold=p.rising=0;p.protection=1.25;p.exit=null
    sound(150,320,.13)
   }
  }
  p.protection=Math.max(0,p.protection-dt)
  p.cool-=dt;p.buffer-=dt;p.grace-=dt;p.dip*=Math.exp(-7*dt);p.near=false
  p.wall=Math.max(0,p.wall-dt);p.kick=Math.max(0,p.kick-dt)
  p.roll=Math.max(0,p.roll-dt);p.vault=Math.max(0,p.vault-dt)
  p.crouch+=((p.slide||p.roll?1:0)-p.crouch)*dt*14
  if(p.pipe){climb(dt,dz,sprint);return}
  if(p.ground)p.grace=.125
  if(p.buffer>0&&p.grace>0){
   p.v=-10.5;p.ground=false;p.grace=p.buffer=0;sound(125,240,.11)
  }else if(!p.normal&&!p.hard&&p.buffer>0&&p.wall>0&&!p.kick)kick(p.nx,p.nz)
  let speed=(story&&keys.KeyZ?3.6:sprint?15:10)/Math.max(1,Math.hypot(dx,dz)),c=Math.cos(yaw),s=Math.sin(yaw)
  let rate=p.ground?19:(dx||dz?5.6:1.15)
  // The first southbound skylight acts as a short slide lesson.
  const intro=story&&p.checkpoint.id===-498&&p.slope&&p.vz>5&&p.z<64&&dz*c-dx*s>.25
  const slide=!p.down&&!p.roll&&p.ground&&(keys.KeyF||intro)&&(p.slope||Math.hypot(p.vx,p.vz)>4)
  if(slide&&!p.slide){p.slideTime=0;sound(180,55,.25)}
  p.slide=!!slide
  if(p.down||p.roll||p.stumble){
   const drag=Math.exp(-dt*(p.down?2.9:1.08))
   p.vx*=drag;p.vz*=drag
  }else if(slide){
   p.slideTime+=dt
   if(p.slope&&p.slope*p.vz<0)p.slideDistance+=Math.abs(p.vz)*dt
   let drag=p.slope?.45:1.05
   p.vx+=((dx*c+dz*s)*7-p.vx*drag)*dt
   p.vz+=((dz*c-dx*s)*7-p.vz*drag-p.slope*68)*dt
   const divisor=Math.max(1,Math.hypot(p.vx,p.vz)/(story?23:29))
   p.vx/=divisor;p.vz/=divisor
  }else if(!p.kick){
   if(!p.ground&&Math.hypot(p.vx,p.vz)>16)rate=.75
   p.vx+=((dx*c+dz*s)*speed-p.vx)*rate*dt
   p.vz+=((dz*c-dx*s)*speed-p.vz)*rate*dt
  }
  let ox=p.x,oz=p.z,oy=p.y,stood=p.ground
  p.x+=p.vx*dt;p.z+=p.vz*dt
  // A punch can slide the runner along a ledge, never force an involuntary fall.
  if(p.down&&stood&&(!story||oy>=p.checkpoint.h||p.kind==="옥상")){
   const b=p.checkpoint
   const safe=(x,z)=>Math.max(Math.abs(x-b.x),Math.abs(z-b.z))<=b.size+.12&&deckAt(b,x,z)>=oy-.28
   if(!safe(p.x,oz)){p.x=ox;p.vx=0}
   if(!safe(p.x,p.z)){p.z=oz;p.vz=0}
  }
  if(p.pack&&(!(p.normal||p.hard)||keys.KeyB)&&!p.inside&&!p.down&&p.v>0&&p.anchor-p.y>(keys.KeyB?1:7))p.canopy=true
  if(p.canopy)p.v+=(5.4-p.v)*(1-Math.exp(-dt*7))
  else p.v+=dt*21*(1-p.v*Math.abs(p.v)/11236)
  p.y-=p.v*dt;p.ground=false
  if(story){
   p.x=clamp(p.x,-430,430);p.z=clamp(p.z,-430,430)
  }
  let r=nearby(p.x,p.z)
  if(r){
   let top=story?0:-Infinity,kind=story?'거리':''
   function surfaceAt(h,type){if(h>top||h===0&&kind==='거리'){top=h;kind=type}}
   function collide(x,z,w,d,h,item,label){
    if(Math.abs(p.x-x)>w||Math.abs(p.z-z)>d)return
    // Sweep the feet against the plane, not a horizontal slab at the new Z.
    const before=item||!r.slope?h:heightAt(r,oz)
    const onRamp=!item&&r.slope&&stood&&p.checkpoint===r&&Math.abs(oy-before)<.08
    if(oy>=before-.003||onRamp){
     surfaceAt(h,label||(item?'발판':'옥상'));return
    }
    if(item&&stood&&sprint&&!p.down&&!p.roll&&h-oy<=1.55&&!slide){
     p.y=h;p.v=-3.5;p.vault=.32;p.grace=0;sound(135,255,.1);return
    }
    // Resolve only the face crossed last, preserving tangential travel.
    // For initial overlap use the shallowest escape instead of restoring overlap.
    const ax=Math.abs(ox-x)-w,az=Math.abs(oz-z)-d
    const across=ax>=0?(az<0||ax*Math.abs(p.z-oz)>=az*Math.abs(p.x-ox)):az<0&&ax>az
    if(across){
     const sign=Math.sign(ox-x)||1
     p.x=x+sign*(w+.0005);if(p.vx*sign<0)p.vx=0
    }else{
     const sign=Math.sign(oz-z)||1
     p.z=z+sign*(d+.0005);if(p.vz*sign<0)p.vz=0
    }
    if(!stood&&!p.kick){
     p.nx=across?Math.sign(ox-x):0;p.nz=across?0:Math.sign(oz-z);p.wall=.22
    }
   }
   let floor=heightAt(r,p.z,p.x)
   if(!r.open)p.inside=null
   if(r.open)p.city.rooms.resolve(r,p,ox,oz,oy,stood,surfaceAt)
   else if(r.round){
    const dx=p.x-r.x,dz=p.z-r.z,d=Math.hypot(dx,dz),radius=r.size+.26
    if(d<=radius){
     if(oy>=r.h-.003)surfaceAt(r.h,'옥상')
     else{
      const nx=d?dx/d:1,nz=d?dz/d:0,dot=Math.min(0,p.vx*nx+p.vz*nz)
      p.x=r.x+nx*radius;p.z=r.z+nz*radius;p.vx-=dot*nx;p.vz-=dot*nz
      if(!stood){p.wall=.22;p.nx=nx;p.nz=nz}
     }
    }
   }
   else if(!r.parkland){
    const pad=r.sky&&r.wings.length?.24:.28
    collide(r.x,r.z,r.size+pad,r.size+pad,r.slope?floor:r.base,false)
   }
   for(const q of r.wings)collide(q.x,q.z,q.w+.25,q.d+.25,q.h,true,'옥상')
   for(const q of r.props){
    if(Math.abs(p.x-q.x)>q.w||Math.abs(p.z-q.z)>q.d)continue
    const head=1.8-.75*p.crouch
    if(oy+head<=q.bottom+.001){
     if(p.y+head>q.bottom){p.y=q.bottom-head;p.v=0}
     continue
    }
    collide(q.x,q.z,q.w,q.d,q.h,true,q.kind)
   }
   for(const item of r.items)collide(item.x,item.z,item.w,item.d,item.h,true)
   function platform(b,type){
    if(b&&oy>=b.h-.13&&Math.abs(p.x-b.x)<=b.w&&Math.abs(p.z-b.z)<=b.d)surfaceAt(b.h,type)
   }
   platform(r.bridge,'가로 파이프');platform(r.incoming,'가로 파이프')
   for(const ledge of r.ledges)platform(ledge,'발코니')
   const onSlope=kind==='옥상'&&r.slope!==0
   const crossing=onSlope&&oy>=heightAt(r,oz)-.003&&p.y<=top
   const follow=onSlope&&stood&&p.checkpoint===r&&Math.abs(oy-heightAt(r,oz))<.08
   if(crossing||follow||(p.v>=0&&(p.y<=top||(stood&&p.y<=top+.16)))){
    if(!stood&&p.v>5){
     if(p.anchor-top>(story?13:26)&&!(p.canopy&&p.v<10)){
      p.y=top;p.vx=p.vz=0;p.ground=true;p.landedFatal=true;p.dead='추락';p.city?.incident(p);return
     }
     if(!p.down&&!onSlope&&(keys.KeyF||p.rollReady>0)&&p.v>7){
      p.roll=.68;p.rollReady=p.buffer=0
      const speed=Math.hypot(p.vx,p.vz),v=clamp(speed,6,13)
      p.vx=speed>1?p.vx*v/speed:-s*v;p.vz=speed>1?p.vz*v/speed:-c*v
      sound(102,48,.34)
     }
     p.dip=Math.min(.6,p.v*.022);sound(Math.min(175,p.v*6+40),46,.17)
     if(!p.roll&&!p.down&&!p.visited.has(r.id)&&p.visited.size)notice('새 옥상  +1')
    }
    p.canopy=false;p.kind=kind;p.slope=kind==='옥상'?r.slope:0;p.wall=0
    p.ground=true;p.v=0;p.y=p.anchor=top;p.checkpoint=r;if(kind==="옥상"||top>=r.h||!story)p.visited.add(r.id)
    if(!story&&!p.pack&&r.id===0&&Math.hypot(p.x+3,p.z-4)<1.45){p.pack=true;packBox.visible=false;notice("낙하산 장착")}
    if(r.walker){walk(r.walker);bump(r.walker)}
    p.bob+=Math.hypot(p.vx,p.vz)*dt*1.45
    if(Math.floor(p.bob/Math.PI)>p.steps){p.steps=Math.floor(p.bob/Math.PI);if(!slide)sound(92,45,.08)}
   }
   const descend=story&&p.ground&&!p.inside&&r.h>0&&p.y>=floor-.05&&keys.KeyE&&keys.KeyS
   if(p.cool<=0&&(!p.ground||descend||story&&p.y===0&&!p.inside)){
    let a=Math.abs(p.x-r.x),b=Math.abs(p.z-r.z)
    if(!r.round&&!p.ground&&p.y<floor-.1&&Math.max(a,b)<r.size+1.35&&!p.kick){
     p.nx=a>b?Math.sign(p.x-r.x):0;p.nz=a>b?0:Math.sign(p.z-r.z);p.wall=.18
    }
    for(const q of r.pipes){
     if(p.inside||!descend&&p.y>q.h-.25||p.y<(story?0:q.h-61)||Math.hypot(p.x-q.x,p.z-q.z)>2.35)continue
     p.near=true
     if(p.cool<=0&&!p.down&&keys.KeyE&&p.buffer<=0){
      if(descend){p.y=q.h-.18;p.ground=false}
      p.canopy=false;p.ground=false;p.pipe=q;p.handCycle=0;p.gx=p.x;p.gy=p.y;p.gz=p.z;p.grab=0;p.mantle=0;p.anchor=p.y
      p.v=p.vx=p.vz=p.grace=p.buffer=p.wall=0;p.slide=false;sound(490,190,.25)
     }
     break
    }
   }
  }
  if(!story&&!p.ground&&!p.pipe&&p.anchor-p.y>32){
   // Keep simulating until actual contact, even when the destination is
   // much lower. Only end an open-air fall below the surrounding roofs.
   const i=Math.round(p.x/spacing),j=Math.round(p.z/spacing)
   let bottom=p.anchor-32
   for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j+1;b++){
    const candidate=roofs.get(a*100+b)
    if(candidate)bottom=Math.min(bottom,candidate.base-10)
   }
   if(p.y<bottom||p.y<=0)p.dead='추락'
  }
 }
 reset()
 return p
}
