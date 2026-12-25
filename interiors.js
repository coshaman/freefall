import * as T from 'three'

// All scenery shares a few instance buffers. Coordinates are in metres.
export function batch(group,n,mat=new T.MeshLambertMaterial(),shape=new T.BoxGeometry()){
 const mesh=new T.InstancedMesh(shape,mat,n),matrix=new T.Object3D(),color=new T.Color()
 mesh.frustumCulled=false;mesh.count=0;mesh.setColorAt(0,color);group.add(mesh)
 function put(x,y,z,w,h,d,c,yaw=0,rx=0,roll=0){
  matrix.position.set(x,y,z);matrix.scale.set(w,h,d)
  matrix.rotation.set(rx,yaw,roll,'YXZ');matrix.updateMatrix()
  mesh.setMatrixAt(mesh.count,matrix.matrix);mesh.setColorAt(mesh.count++,color.set(c))
 }
 put.mesh=mesh
 put.clear=()=>mesh.count=0
 put.send=()=>{
  if(mesh.count>n)throw Error('Instance overflow '+mesh.count+'/'+n)
  for(const attr of [mesh.instanceMatrix,mesh.instanceColor]){
   attr.clearUpdateRanges();attr.addUpdateRange(0,mesh.count*attr.itemSize);attr.needsUpdate=true
  }
 }
 // Freeze large static batches in spatial sectors. Each sector is culled
 // by its bounds, so a street stays intact right up to the edge of the view.
 put.partition=()=>{
  put.send()
  mesh.userData.streetStatic=true
 }
 return put
}
export function interiors(group,p,sound,notice){
 const shell=batch(group,32000),fixed=batch(group,6000,new T.MeshBasicMaterial())
 const details=[]
 const glass=batch(group,1600,new T.MeshBasicMaterial({transparent:true,opacity:.39,depthWrite:false}))
 const moving=batch(group,820),chips=batch(group,50,new T.MeshBasicMaterial())
 const buildings=[...p.roofs.values()].filter(r=>r.open)
 const steel=0x344657,cream=0xe6e2d5,ink=0x1c3041,teal=0x48ffcf,amber=0xffb54d
 let burst=null,dirty=true
 // Direction boards are baked once. Only the two mission buildings use named boards.
 function label(r,x,y,z,text,hue,back=false){
  if(typeof window==='undefined')return
  const canvas=document.createElement('canvas')
  canvas.width=768;canvas.height=128
  const c=canvas.getContext('2d')
  c.fillStyle='#102131';c.fillRect(0,0,768,128)
  c.fillStyle=hue;c.fillRect(0,0,14,128)
  c.textAlign='center';c.textBaseline='middle';c.font='bold 65px Malgun Gothic, sans-serif'
  c.fillText(text,390,64,705)
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
  const o=new T.Mesh(new T.PlaneGeometry(5.4,.9),new T.MeshBasicMaterial({map}))
  o.position.set(r.x+x,y,r.z+z)
  if(back)o.rotation.y=Math.PI
  group.add(o)
 }
 function create(r){
  const {x,z,h}=r
  r.panes=[];r.doors=[0,0]
  const theme=Math.abs(r.id*13+Math.floor(x/32)*3)%5
  const accent=r.id===99?0xc55d43:r.id===-1?0x226f84:[0x355963,0x9d593f,0x556747,0x485675,0x835162][theme]
  function box(a,b,c,w,t,d,color,tilt=0){(b>=h||Math.abs(a)+w*.5>=11.8||Math.abs(c)+d*.5>=11.8||w>=10||d>=20?shell:solid)(x+a,b,z+c,w,t,d,color,0,tilt)}
  const solid=batch(group,1900,shell.mesh.material),lamp=batch(group,560,fixed.mesh.material)
  details.push({r,solid,lamp})
  function lit(a,b,c,w,t,d,color){(b>=h||Math.abs(a)>11.7||Math.abs(c)>11.7?fixed:lamp)(x+a,b,z+c,w,t,d,color)}
  const important=[-1,0,99].includes(r.id)
  if(important){
   const text=r.id===99?'SECURITY   /   보안국 본부':r.id===-1?'N–04   /   북문 구조대':'S–01   /   중앙 광장'
   label(r,6,4.17,12.29,text,'#ffe2a2')
   label(r,0,h+2.54,5.36,'▼   계단    STAIRWAY','#76ffdc')
   label(r,6,2.91,11.44,'거리로   /   EXIT    ↑','#76ffdc',true)
   if(r.id===99)label(r,6,2.88,-5.35,'01   /   금고   VAULT','#ff8662')
   if(r.id===-1)label(r,5.9,14.98,-11.31,'04    /    구조대 통신실','#fff0c4')
  }
  for(let a=-10;a<=10;a+=2){
   box(a,h+.008,0,.019,.016,23.5,0x53646e)
   box(0,h+.009,a,23.5,.017,.016,0x53646e)
  }
  for(let s of [-1,1]){
   box(11.5*s,h+.018,0,.1,.022,23,cream)
   box(0,h+.018,11.5*s,23,.022,.1,cream)
   for(let j=0;j<6;j++)box(s*(3.5+j*.37),h+.024,-11.08,.19,.026,.7,0xffb448)
  }
  for(let y=0;y<=h;y+=4){
   for(let s of [-1,1]){
    box(s*7,y-.11,0,10,.22,24,y===h?0x778794:0xb5b9b5)
    box(0,y-.11,s*8.5,4,.22,7,0xb5b9b5)
    if(y===h)continue
    // Side walls with full height glazed bays and a narrow sacrificial pane.
    for(let j of [-1,1]){
     if(j===1){
      for(const k of [3.5,10.5]){
       box(s*11.9,y+2,k,.2,4,3,accent)
       box(s*12.03,y+1.88,k,.08,2.4,2.55,0x37546a)
      }
      box(s*11.9,y+3.64,7,.22,.72,4,steel)
      r.panes.push({s,y,weak:true,broken:false,z:7})
      for(let k=0;k<3;k++)lit(s*11.9,y+.58+.24*k,8.65,.3,.095,.48,amber)
      lit(s*11.9,y+3.24,7,.3,.065,3.94,amber)
      continue
     }
     box(s*11.9,y+2,j*7, .2,4,10,accent)
     box(s*12.01,y+2.05,j*7,.04,2.15,8,0x37546a)
     for(let k=-1;k<=1;k++)box(s*12.05,y+2.05,j*7+k*2,.09,2.22,.11,steel)
     box(s*11.9,y+1.8,j*2,.24,3.6,.15,ink)
    }
    box(s*11.9,y+3.64,0,.22,.72,4,steel)
    const weak=s===1||y%8===0
    r.panes.push({s,y,weak,broken:false,z:0})
    if(weak)lit(s*11.9,y+3.24,0,.3,.065,3.94,amber)
    if(weak)for(let k=0;k<3;k++)lit(s*11.89,y+.33+k*.14,1.63,.29,.059,.37,amber)
    // Stairwell partitions and two continuous handrails.
    box(s*2,y+2,0,.13,4,10,steel)
    box(s*2.08,y+1,0,.05,.18,9.9,accent)
    box(s*1.79,y+2.85,0,.08,.08,10.77,amber,-Math.atan(.4))
    for(let k=-4;k<=4;k+=2)box(s*1.79,y+2.4+k*.4,k,.06,.9,.06,ink)
    for(let k of [-1,1]){
     box(s*(4.3+k*.24),y+3.53,0,.12,.14,21,k===1?accent:ink)
     box(s*2.11,y+2.18,k*2.3,.12,1.28,2.9,ink)
     box(s*2.19,y+2.18,k*2.3,.04,1.09,2.72,accent)
     for(let col=0;col<7;col++)lit(s*2.23,y+1.91,k*2.3+col*.33-.99,.035,.14+Math.abs(Math.cos(col+y))*.48,.18,col===4?amber:teal)
    }
    for(let k=-4;k<=4;k+=2){
     box(s*1.9,y+2.35+k*.4,k,.09,.28,.3,ink)
     lit(s*1.84,y+2.35+k*.4,k,.04,.1,.22,0xffe6ba)
    }
    // Two furnished bays, kept clear of the door, stair and window lanes.
    const use=(theme+y/4+(s>0?1:0))%5
    const oak=0xaf7955,linen=0xe1d5bd
    box(s*9,y+.019,2.9,4.4,.024,4.6,accent)
    for(let t of [-1,1])box(s*9,y+.034,2.9+t*2.08,4.05,.014,.07,linen)
    for(let j of [-1,1]){
     const a=s*9.3,c=2.9+j*.95
     const piece=(dx,b,d,w,t,depth,col)=>box(a+s*dx,y+b,c+d,w,t,depth,col)
     let high=1.45
     if(use===0){ // workstations
      for(let l of [-1,1])piece(0,.37,l*.69,1.12,.74,.08,ink)
      piece(0,.8,0,1.38,.12,1.83,oak)
      piece(.28,1.04,0,.09,.44,.15,steel)
      piece(.26,1.31,0,.12,.61,1.05,ink)
      lit(a+s*.19,y+1.31,c,.035,.51,.93,0x799aaa)
      piece(-.3,.89,0,.32,.06,.88,steel)
      for(let k=0;k<4;k++)piece(-.32+k*.067,.93,0,.035,.02,.77,linen)
      high=1.63
     }else if(use===1){ // coffee bar
      piece(0,.47,0,1.14,.94,1.8,oak)
      for(let k=-4;k<=4;k++)piece(-.59,.5,k*.18,.05,.8,.045,0x67422c)
      piece(0,1,0,1.4,.12,1.88,linen)
      piece(.19,1.31,0,.49,.5,.82,steel)
      piece(-.11,1.47,0,.23,.13,.84,ink)
      for(let k of [-1,1])piece(-.23,1.15,k*.21,.17,.18,.17,cream)
      high=1.56
     }else if(use===2){ // specimen garden
      piece(0,.28,0,1.32,.56,1.75,linen)
      piece(0,.58,0,1.23,.06,1.65,0x443734)
      for(let k=-3;k<=3;k++)solid(x+a+.36*Math.sin(k*3),y+.96,z+c+k*.19,.23,.78+.36*Math.cos(k),.22,k%2?0x658949:0x37634a,k,0,k*.21)
     }else if(use===3){ // upholstered booth
      piece(0,.23,0,1.39,.46,1.85,ink)
      piece(.55,.81,0,.32,1.1,1.81,accent)
      piece(-.1,.54,0,1.18,.21,1.81,linen)
      piece(.26,.88,j*.45,.33,.57,.59,0xd69558)
      piece(0,.67,j*.89,1.38,.35,.13,oak)
      high=1.36
     }else{ // plinth and kinetic metalwork
      piece(0,.45,0,1.1,.9,1.1,cream)
      for(let k=0;k<7;k++)solid(x+a,y+1+k*.16,z+c,1.08,.12,.49,k%2?0xa05933:0xd2ac73,k*.38)
      high=2.04
     }
     r.props.push({x:x+a,z:z+c,w:.97,d:1.2,bottom:y,h:y+high,kind:'가구'})
     piece(0,3.46,0,.04,.56,.04,ink)
     piece(0,3.14,0,.62,.16,.62,oak)
     lit(a,y+3.04,c,.54,.06,.54,0xffdaa5)
    }
    // Recessed service bays, seating and potted plants on each landing.
    box(s*9.74,y+.34,10.85,3.04,.61,.94,0x744b37)
    box(s*9.74,y+.68,10.85,3.08,.16,1.01,accent)
    box(s*9.74,y+.99,11.27,3.11,.68,.18,steel)
    box(s*7.65,y+.43,-9.83,.82,.86,.82,cream)
    box(s*7.65,y+1.17,-9.83,.14,1,.14,0x75492f)
    for(let k=-1;k<=1;k++)solid(x+s*7.65+k*.26,y+1.57-.17*Math.abs(k),z-9.83,.46,.94,.52,k?0x468455:0x77a748,.5*k,0,-.54*k)
    // Locked suites, wall lights and floor inlays.
    for(let a of [4,8]){
     box(s*a,y+1.24,-11.72,2.2,2.48,.23,ink)
     box(s*a,y+1.18,-11.57,1.95,2.36,.1,0x8e604b)
     box(s*a+.62,y+1,-11.47,.32,.08,.11,amber)
     lit(s*a,y+2.78,-11.54,.69,.12,.09,0xffdfac)
    }
    for(let j of [-8,0,8]){
     lit(s*6,y+3.72,j,2.7,.05,.53,0xfff5cf)
     box(s*6,y+.012,j,1.3,.024,7.9,0x829398)
    }
    box(s*11.8,y+.03,0,.16,.06,4,steel)
   }
   if(y===h)break
   for(let s of [-1,1]){
    box(s*6,y+1.88,-12.04,10.5,2.16,.12,0x304b62)
    box(s*7.8,y+1.88,-12.13,.13,2.17,.1,accent)
    box(s*4.2,y+1.88,-12.13,.13,2.17,.1,accent)
    box(s*11.57,y+1.25,-6.7,.18,2.5,7.4,0x5a717e)
    for(let k=0;k<4;k++){
     box(s*11.43,y+1.24,-4.1-k*1.72,.16,2.22,1.58,0x8fa2a8)
     box(s*11.3,y+1.42,-4.1-k*1.72,.13,.24,.53,steel)
    }
    box(s*6,y+.09,-11.49,11,.18,.13,ink)
    box(s*2.1,y+.09,0,.1,.18,10,ink)
    if(y>0){
     box(s*6,y+1.89,12.04,10.71,2.23,.1,0x284257)
     for(let j=0;j<4;j++)box(s*(2+j*2.6),y+1.89,12.12,.11,2.24,.09,accent)
    }
   }
   if(y>0)for(let i=0;i<3;i++)for(let s of [-1,1])lamp(x+s*.32,y+.047,z+6+i*.8,.8,.02,.13,amber,-s*.57)
   box(0,y+2,-11.9,24,4,.2,cream)
   box(-3.9,y+2,11.9,16.2,4,.2,cream)
   box(9.9,y+2,11.9,4.2,4,.2,cream)
   box(6,y+3.6,11.9,3.6,.8,.2,accent)
   if(y)box(6,y+1.6,11.9,3.6,3.2,.2,steel)
   else lit(6,3.26,11.9,3.76,.14,.45,teal)
   box(0,y+1.65,-11.73,4,2.7,.16,accent)
   // Seven-segment storey number on the landing.
   const bits=[0,6,91,79,102,109][y/4+1]
   for(let j=0;j<7;j++)if(bits&(1<<j)){
    const horiz=j%3===0
    lit(horiz?0:j<3?.36:-.36,y+1.65+(horiz?(j===0?.7:j===3?-.7:0):j===1||j===5?.35:-.35),-11.62,horiz?.71:.1,horiz?.1:.68,.05,0xffedbb)
   }
   for(let k=0;k<20;k++){
    box(0,y+.2*k,-4.75+.5*k,4,.21,.5,0x7c8d95)
    if(k%4===0)lit(0,y+.11+.2*k,-4.96+.5*k,3.52,.02,.055,amber)
   }
   // Route paint turns the landing into a loop around the flight.
   for(let j of [-1,1])box(0,y+.016,j*6.6,12,.026,1,accent)
   lit(0,y+3.63,-6.8,2.6,.05,.42,0xc5ffff)
   lit(0,y+3.63,6.8,2.6,.05,.42,0xc5ffff)
  }
  for(let s of [-1,1])box(2*s,h+1.53,0,.16,3.06,10.2,accent)
  box(0,h+1.53,-5,4,3.06,.19,accent)
  box(0,h+3.11,0,4.45,.22,10.64,cream)
  lit(0,h+2.9,5.16,4.1,.19,.23,teal)
  for(let j=0;j<3;j++)for(let s of [-1,1])lamp(x+s*.37,h+.036,z+6+j*.96,.92,.033,.15,teal,-s*.55)
 }
 buildings.forEach(create);shell.send();fixed.send()
 shell.mesh.userData.streetStatic=fixed.mesh.userData.streetStatic=true
 for(const {solid,lamp} of details){solid.send();lamp.send()}
 function reset(){
  for(const b of buildings){for(const q of b.panes)q.broken=false;b.doors.fill(0)}
  dirty=true;burst=null
 }
 function resolve(r,a,ox,oz,oy,stood,hit){
  const dx=a.x-r.x,dz=a.z-r.z,px=ox-r.x,pz=oz-r.z,h=r.h
  const was=Math.abs(px)<12&&Math.abs(pz)<12
  const within=Math.abs(dx)<12&&Math.abs(dz)<12
  const priorFlight=Math.abs(px)<1.83&&Math.abs(pz)<5
  const previousRise=priorFlight?(pz+5)*.4:0
  const previousBase=Math.floor((oy-previousRise+.006)/4)*4
  const roof=oy>=h-.001&&(!priorFlight||previousBase>=h)
  a.inside=null
  if(roof&&!within&&(Math.max(Math.abs(dx),Math.abs(dz))>12.25))return
  function stopX(){a.x=ox;a.vx=0}
  function stopZ(){a.z=oz;a.vz=0}
  if(!roof){
   let side=Math.abs(dx)<12.32&&Math.abs(dx)>11.61&&Math.abs(dz)<12.32
   let end=Math.abs(dz)<12.32&&Math.abs(dz)>11.61&&Math.abs(dx)<12.32
   // Outside corners have one contact normal. Inside corners have two.
   if(side&&end&&!was){
    if(Math.abs(px)>Math.abs(pz))end=false
    else side=false
   }
   function face(old){
    const sign=Math.sign(old)||1
    return sign*(Math.abs(old)>=12?12.321:11.609)
   }
   if(!was&&!within&&!side&&!end)return
   if(side){
    const floor=Math.floor((oy+.06)/4)*4
    const q=r.panes.find(q=>q.y===floor&&q.s===Math.sign(dx)&&Math.abs(pz-q.z)<=1.72)
    if(q?.weak&&!q.broken&&Math.abs(a.vx)>=5.5&&oy-floor<1.46){
     q.broken=true;dirty=true;burst={x:r.x+12*q.s,z:a.z,y:oy+1,dir:Math.sign(a.vx),t:p.time}
     a.vx*=.9;sound(1700,86,.25);notice('유리 파손')
    }
    if(q?.broken&&oy-floor<=1.48){
     if(Math.abs(dz-q.z)>1.66){
      a.z=r.z+q.z+Math.sign(dz-q.z)*1.66;a.vz=0
     }
     if(a.y>floor+1.46){a.y=floor+1.46;a.v=Math.max(0,a.v)}
     if(oy>=floor-.06)hit(floor,'창틀')
    }else{
     a.x=r.x+face(px);a.vx=0;if(!stood){a.wall=.16;a.nx=was?-Math.sign(dx):Math.sign(dx);a.nz=0}
    }
   }
   if(end&&!(dz>0&&Math.abs(dx-6)<1.52&&oy<1.4)){
    a.z=r.z+face(pz);a.vz=0;if(!stood){a.wall=.16;a.nz=was?-Math.sign(dz):Math.sign(dz);a.nx=0}
   }
   if(Math.abs(a.x-r.x)>10.98&&Math.abs(a.x-r.x)<11.63&&Math.abs(dz+6.7)<3.96){if(Math.abs(px)<11.01||Math.abs(pz+6.7)<3.96){a.x=r.x+Math.sign(dx)*10.979;a.vx=0}else stopZ()}
   for(const side of [-1,1]){
    if(Math.abs(a.x-r.x-side*7.65)<.69&&Math.abs(a.z-r.z+9.83)<.69){
     if(Math.abs(px-side*7.65)>=.69)stopX();else stopZ()
    }
    if(Math.abs(a.x-r.x-side*9.74)<1.82&&a.z-r.z>10.04&&a.z-r.z<11.65){
     if(Math.abs(px-side*9.74)>=1.82)stopX();else stopZ()
    }
   }
   if(Math.abs(a.x-r.x)>=12||Math.abs(a.z-r.z)>=12)return
   a.inside=r
  }
  let u=a.x-r.x,v=a.z-r.z
  if(oy>=h+3.22-.01&&Math.abs(u)<2.32&&Math.abs(v)<5.4){hit(h+3.22,'옥탑');return}
  if(Math.abs(u)<2.32&&Math.abs(v)<5.3){
   if(Math.abs(px)>=2.28&&Math.abs(pz)<=5.3||Math.abs(px)<1.8&&Math.abs(u)>=1.68&&Math.abs(pz)<5){
    a.x=r.x+Math.sign(px||u)*(Math.abs(px)>=2.28?2.321:1.679);a.vx=0
   }else if(Math.abs(u)>1.67||roof&&v<0||roof&&oy>h+1.1){
    if(Math.abs(pz)>=5.25){a.z=r.z+Math.sign(pz)*5.301;a.vz=0}
    else if(Math.abs(px)>1.68){a.x=r.x+Math.sign(px)*2.321;a.vx=0}
   }
  }
  u=a.x-r.x;v=a.z-r.z
  const stairs=Math.abs(u)<1.83&&Math.abs(v)<5
  const rise=stairs?(v+5)*.4:0
  // Keep the flight selected at the start of the sweep, even on jump descent.
  let base=previousBase
  if(priorFlight&&!stairs&&pz>0)base+=4
  if(!priorFlight&&stairs&&pz>0)base-=4
  if(stairs&&base<0){stopZ();hit(0,'1층');return}
  const level=Math.min(h,Math.max(0,base+rise))
  const ceiling=stairs?level+3.68:level<h?level+3.76:Infinity
  if(a.y+1.8>ceiling&&oy<level+3.76){a.y=ceiling-1.8;a.v=Math.max(0,a.v)}
  if(stood&&Math.abs(level-oy)<.42||a.y<level&&oy>=previousBase+previousRise-.01){
   a.y=level;if(stood)a.v=0
  }
  hit(level,stairs?'계단':level>=h?'옥상':(1+level/4)+'층')
  if(level<h)a.inside=r
 }
 function draw(dt,agents){
  for(const {r,solid,lamp} of details){
   const close=Math.abs(p.x-r.x)<27&&Math.abs(p.z-r.z)<27||Math.abs(p.x-r.x)<61&&Math.abs(p.z-r.z)<61&&p.onScreen?.(r.x,4,r.z)
   solid.mesh.visible=lamp.mesh.visible=close
  }
  moving.clear();chips.clear()
  if(dirty)glass.clear()
  for(const r of buildings){
   if(dirty)for(const q of r.panes)if(!q.broken)glass(r.x+11.9*q.s,q.y+1.65,r.z+q.z,.085,3.3,3.94,q.weak?0x7acacf:0x53769c)
   if(Math.abs(p.x-r.x)>90||Math.abs(p.z-r.z)>90||p.y>r.h+68)continue
   for(let k=0;k<2;k++){
    const x=r.x+(k?0:6),y=k?r.h:0,z=r.z+(k?5:12)
    const near=a=>Math.abs(a.y-y)<2.6&&Math.abs(a.x-x)<3.1&&Math.abs(a.z-z)<4
    let f=r.doors[k]=T.MathUtils.damp(r.doors[k],near(p)||agents.some(a=>a.state==='run'&&near(a))?1:0,21,dt)
    for(let s of [-1,1]){
     const u=x+s*(.95+f*2)
     moving(u,y+1.42,z,1.9,2.84,.13,ink)
     moving(u,y+1.71,z,1.54,1.71,.15,0x558695)
     moving(u-s*.85,y+1.42,z,.07,2.78,.17,teal)
    }
   }
  }
  if(burst){
   const t=p.time-burst.t
   if(t<.68)for(let j=0;j<41;j++)chips(burst.x+t*(j%8)*burst.dir,burst.y+Math.sin(j)*.9+t*(j%6)-11*t*t,burst.z+Math.cos(j)*(1+3*t),.07,.15,.04,0xc6ffff,j+t*6,t*12)
  }
  if(dirty)glass.send()
  dirty=false;moving.send();chips.send()
 }
 return {resolve,reset,draw,buildings}
}
