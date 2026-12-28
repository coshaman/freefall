import * as T from 'three'
import {batch} from './interiors'
import {finishMaterial} from './surfaces'

// Reuse deterministic, mipmapped surface detail across the whole street grid.
export function pavement(group,roofs){
 if(typeof document==='undefined')return
 let seed=197
 function rand(){seed=seed*16807%2147483647;return seed/2147483647}
 function texture(w,h,paint){
  const tile=document.createElement('canvas')
  tile.width=w;tile.height=h
  const g=tile.getContext('2d')
  if(!g.createLinearGradient||!g.canvas)return
  paint(g)
  const tex=new T.CanvasTexture(tile)
  tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
  return tex
 }
 function flecks(g,n){
  for(let i=0;i<n;i++){
   g.fillStyle=i%2?'#ffffff20':'#02091330'
   g.fillRect(rand()*512,rand()*512,1+rand()*3,1+rand()*2)
  }
 }
 const asphalt=texture(512,512,g=>{
  g.fillStyle='#343d48';g.fillRect(0,0,512,512)
  flecks(g,29000)
  for(let i=0;i<7;i++){
   let x=rand()*512,y=rand()*512
   g.beginPath();g.moveTo(x,y)
   for(let j=0;j<12;j++){x+=rand()*13-5;y+=rand()*12;g.lineTo(x,y)}
   g.strokeStyle='#1f2a3599';g.lineWidth=1.5;g.stroke()
  }
 })
 if(!asphalt)return
 asphalt.wrapS=asphalt.wrapT=T.RepeatWrapping;asphalt.repeat.set(95,95)
 const road=new T.Mesh(new T.PlaneGeometry(950,950),finishMaterial('asphalt',{map:asphalt}))
 road.rotation.x=-Math.PI/2;road.position.y=-.048;road.renderOrder=3;group.add(road)
 const slabs=texture(512,512,g=>{
  g.fillStyle='#53616a';g.fillRect(0,0,512,512)
  for(let i=0;i<8;i++)for(let j=0;j<8;j++){
   const k=136+Math.floor(rand()*16)
   g.fillStyle='rgb('+k+','+(k+6)+','+(k+10)+')'
   g.fillRect(i*64+1,j*64+1,62,62)
   g.fillStyle='#c6c3b7';g.fillRect(i*64+1,j*64+1,61,1)
  }
  flecks(g,12000)
 })
 slabs.wrapS=slabs.wrapT=T.RepeatWrapping;slabs.repeat.set(4,4)
 const walk=batch(group,800,finishMaterial('sidewalk',{map:slabs}),new T.PlaneGeometry())
 for(const r of roofs.values())walk(r.x,-.004,r.z,26.68,26.68,1,0xffffff,0,-Math.PI/2)
 walk.mesh.renderOrder=2;walk.send()
 // Twelve shop interiors in one atlas. The perspective frames, shelving and
 // glass reflections are painted once; no per-frame interior geometry.
 const shop=texture(2048,1536,g=>{
  for(let row=0;row<12;row++){
   g.save();g.translate(0,128*row)
   const warm=row%3!==1
   const bg=g.createLinearGradient(0,0,0,128)
   bg.addColorStop(0,'#101b27');bg.addColorStop(.32,warm?'#bb8254':'#518596');bg.addColorStop(.79,'#41352f');bg.addColorStop(1,'#14212b')
   g.fillStyle=bg;g.fillRect(0,0,2048,128)
   for(let k=0;k<12;k++){
    const x=k*175
    g.fillStyle='#172433';g.fillRect(x+7,26,153,78)
    if(row){
     const shades=['#ce9871','#60a1a0','#a05042','#dbbd7f','#67808d']
     const rect=(u,v,w,h,c)=>{g.fillStyle=c;g.fillRect(x+u,v,w,h)}
     const oval=(u,v,w,h,c)=>{g.fillStyle=c;g.beginPath();g.ellipse(x+u,v,w,h,0,0,7);g.fill()}
     const hue=shades[(row+k)%5]
     rect(10,28,147,73,['#382b29','#253442','#303b3f'][row%3])
     if(row===5||row===8){
      // Vinyl sleeves and listening stations, or a clothing rail.
      for(let i=0;i<4;i++){
       const u=15+i*35
       if(row===5){rect(u,35,32,32,shades[(i+k)%5]);oval(u+16,51,13,13,'#161721');oval(u+16,51,4,4,hue)}
       else{rect(u,41,30,10,shades[i]);rect(u+5,38,20,38,shades[i]);rect(u+13,29,3,10,'#b88955')}
      }
     }else if(row===10||row===9||row===1){
      for(let u=15;u<143;u+=46){
       rect(u,47,40,36,'#624134')
       for(let i=0;i<9;i++)oval(u+7+i%3*12,54+Math.floor(i/3)*11,row===10?6:5,4,row===10?'#edb05b':i%2?'#bf6246':'#9eaf52')
      }
     }else if(row===3||row===6){
      rect(43,35,78,42,'#99babe');rect(46,39,72,34,'#3b5969')
      for(let i=0;i<12;i++)rect(49+i*5,51+Math.sin(i*.8)*7,4,2,'#e2ffcc')
      rect(21,36,7,26,'#bde8d6');rect(12,45,25,7,'#bde8d6')
     }else{
      for(let u of [19,96]){
       rect(u,34,48,36,'#c1ac90');rect(u+3,37,42,30,hue)
       oval(u+24,53,11,11,'#ebcba7')
       rect(u+16,89,4,21,'#665043');rect(u+4,84,36,6,hue)
      }
      rect(42,74,76,5,'#ded1b5');rect(78,79,6,27,'#7a5742')
      for(let i=0;i<3;i++)rect(54+i*18,65,9,9,'#e7ded4')
     }
    }else for(let j=0;j<3;j++){
     const y=j*23+51
     for(let u=10;u<150;){
      const w=3+rand()*12,h=5+rand()*15
      g.fillStyle=['#aa5c45','#dbab68','#85a696','#cae1ca','#41465e','#75a7bf'][Math.floor(rand()*6)]
      g.fillRect(x+u,y-h,w,h);u+=w+2
     }
     g.fillStyle='#b27d54';g.fillRect(x+7,y,153,2)
    }
    g.fillStyle='#201f25';g.fillRect(x+68,0,2,15)
    g.fillStyle=warm?'#ffce82':'#c8faf9';g.shadowColor=g.fillStyle;g.shadowBlur=12;g.fillRect(x+42,13,54,4);g.shadowBlur=0
   }
   for(let i=0;i<9;i++){
    const x=i*228
    if((i+row)%3===0){
     g.fillStyle='#342f31';g.fillRect(x,79,220,48)
     g.fillStyle='#dcc7a1';g.fillRect(x,76,220,4)
     g.fillStyle='#20212b';g.fillRect(x+112,56,33,20)
     for(let k=0;k<3;k++){g.fillRect(x+30+57*k,94,5,34);g.fillRect(x+17+57*k,91,29,6)}
    }
    if(i===4){
     g.fillStyle='#132737';g.fillRect(x+7,9,207,119)
     g.fillStyle='#42606a';g.fillRect(x+12,17,93,104);g.fillRect(x+114,17,93,104)
     g.fillStyle='#ffe5ac';g.fillRect(x+95,57,4,26);g.fillRect(x+120,57,4,26)
     g.font='bold 14px Arial';g.fillText('OPEN',x+36,49)
    }
    g.fillStyle='#76bcea22';g.beginPath();g.moveTo(x+74,0);g.lineTo(x+150,0);g.lineTo(x+87,128);g.lineTo(x+11,128);g.fill()
    g.fillStyle='#152535';g.fillRect(x,0,9,128);g.fillRect(x+218,0,10,128)
    g.fillStyle='#b8c8d4';g.fillRect(x+8,0,2,128)
   }
   g.fillStyle='#102332';g.fillRect(0,0,2048,7);g.fillRect(0,121,2048,7)
   g.restore()
  }
 })
 const plane=new T.PlaneGeometry(),index=new T.InstancedBufferAttribute(new Float32Array(800),1)
 plane.setAttribute('storeId',index)
 const mat=new T.MeshBasicMaterial({map:shop})
 mat.onBeforeCompile=s=>{
  s.vertexShader='attribute float storeId;\n'+s.vertexShader.replace('#include <uv_vertex>',`
   #include <uv_vertex>
   vMapUv.y=(vMapUv.y*.965+.0175+11.-storeId)/12.;`)
 }
 const faces=batch(group,800,mat,plane)
 for(const r of roofs.values()){
  if(r.sky||r.parkland||r.open||r.round)continue
  for(const sign of [-1,1]){
   if(sign<0&&(r.z>=224||r.z<=-224))continue
   index.setX(faces.mesh.count,r.shop===22?0:1+((r.shop??r.style)+11)%11)
   faces(r.x,1.76,r.z+sign*12.093,20.9,3.24,1,0xffffff,sign>0?0:Math.PI)
  }
 }
 faces.send()
}
