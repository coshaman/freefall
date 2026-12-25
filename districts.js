import * as T from 'three'
import {batch} from './interiors'

// One texture for street addresses, shop fronts and large rooftop identities.
export function districts(group,runner){
 const canvas=document.createElement('canvas')
 canvas.width=2048;canvas.height=1024
 const ctx=canvas.getContext('2d')
 const labels=['북항역','선로 정비창','중앙 우체국','백야 극장','항만 물류','남부 세관','바다 창고','선박 수리','서해 시장','동백 다방','청록 약국','수산 상회','미래 연구소','궤도 센터','온빛 병원','도시 은행','구조대','중앙 광장','보안국 본부','동부 관제소','유도탑','해솔 온실','별빛 문고','새벽 식당','대피소','소방 센터','체육 센터','음반 가게','새벽 세탁','달빛 호텔','지하철 입구','부두 제과']
 const palette=['#ffad39','#64ead5','#ff6a55','#e4f8ff','#ffcf4a','#92ffbc','#9ed9ff','#ff9675']
 for(let i=0;i<32;i++){
  const u=i%4*512,v=(i>>2)*128,c=palette[i%8]
  ctx.fillStyle=['#162634','#163345','#512a32','#202635'][i%4];ctx.fillRect(u,v,512,128)
  ctx.fillStyle=c;ctx.fillRect(u+8,v+8,8,112);ctx.fillRect(u+26,v+105,460,3)
  ctx.font='bold 60px "Malgun Gothic",sans-serif';ctx.fillText(labels[i],u+31,v+79,335)
  ctx.font='bold 36px monospace';ctx.fillText('N°'+String(i+1).padStart(2,'0'),u+392,v+76)
 }
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 const shape=new T.PlaneGeometry(),tile=new T.InstancedBufferAttribute(new Float32Array(1800),1)
 shape.setAttribute('tile',tile)
 const mat=new T.MeshBasicMaterial({map})
 mat.onBeforeCompile=s=>{
  s.vertexShader='attribute float tile;\n'+s.vertexShader.replace('#include <uv_vertex>',`
   #include <uv_vertex>
   vMapUv=(vMapUv*.98+.01+vec2(mod(tile,4.),7.-floor(tile/4.)))/vec2(4.,8.);`)
 }
 const signs=batch(group,1800,mat,shape),wall=batch(group,11500),light=batch(group,3200,new T.MeshBasicMaterial())
 function board(x,y,z,w,index,angle=0){
  tile.setX(signs.mesh.count,index);signs(x,y,z,w,w*.25,1,0xffffff,angle)
 }
 // Recessed curtain wall with opaque projecting floor plates.
 const drum=batch(group,1400,new T.MeshLambertMaterial(),new T.CylinderGeometry(.5,.5,1,24))
 const important=new Map([[-1,16],[0,17],[99,18],[500,19],[503,20],[-499,21],[-498,21],[-497,21],[-496,21]])
 for(const r of runner.roofs.values()){
  if(r.parkland||r.sky)continue
  const {x,z,id,base}=r,h=Math.min(base,36),k=Math.abs(id*17+id*id*3+Math.floor(x/32)*5)
  const mix=(Math.imul(id+987,2654435761)>>>11)%10007
  const idx=important.get(id)??(id===101?22:z<=-224?mix%2:z>=224?4+mix%4:x<=-128?8+mix%4:x>=128?12+mix%4:23+mix%9)
  r.shop=idx
  if(r.round){
   const metal=[0x9b7958,0xdad5ca,0x708789,0xb8b5a2,0x343e50][r.style]
   const tint=[0x375661,0x516479,0x334454,0x497470,0x4f5c74][r.style]
   drum(x,h/2,z,22.9,h-.56,22.9,tint)
   for(let y=0;y<h;y+=4){
    const width=r.style%2?23.94:23.35+.57*Math.cos(y*.65)
    drum(x,y+.32,z,width,.64,width,metal)
    drum(x,y+.78,z,23.14,.13,23.14,0x27343d)
   }
   drum(x,h-.24,z,24,.48,24,r.top)
   for(let j=0;j<24;j++){
    const a=j*Math.PI/12
    wall(x+11.47*Math.sin(a),h/2,z+11.47*Math.cos(a),j%3?.13:.4,h-.6,.21,metal,a)
   }
   board(x,3.3,z+11.82,5.6,idx)
   continue
  }
  const c=[0xffab30,0x6bffda,0xff5231,0xd2ecff][idx%4]
  if(r.open){
   board(x-5,6.2,z+12.31,10,idx)
   board(x-6,6.2,z-12.31,9,idx,Math.PI)
   if(id===99)for(const s of [-1,1]){
    wall(x+10*s,8,z+12.16,1.2,16,.52,0x222c38)
    light(x+10*s,8,z+12.45,.2,15,.062,0xff4327)
    wall(x+6+s*2.7,1,z+12.42,.35,2,.38,0x192835)
    light(x+6+s*2.7,1.74,z+12.42,.39,.32,.42,0xff5432)
    r.props.push({x:x+6+s*2.7,z:z+12.42,w:.44,d:.45,h:2,bottom:0,kind:'검문 기둥'})
   }
   continue
  }
  for(const s of [-1,1]){
   board(x+s*5.6,4.91,z+s*12.36,6.8,idx,s<0?Math.PI:0)
   if(s===1||k%3===0)board(x+s*12.31,h-3.2,z+s*5.6,7.6,idx,s*Math.PI/2)
  }
  if(r.atrium||r.h>60)continue
  if(idx<=1||idx>=4&&idx<8){
   // Shed ribs, loading doors and a striped rail cornice.
   for(let j=-10;j<=10;j+=4){
    wall(x+j,h*.5,z+12.11,.34,h,.49,0x34516a)
    wall(x+j,2,z-12.17,3.64,3.9,.21,0x435764)
    light(x+j,3.7,z-12.3,2.9,.12,.1,c)
   }
   wall(x,h-1,z+12.17,24,1.6,.48,0x70403d)
   light(x,h-.33,z+12.46,23.6,.18,.09,c)
  }else if(idx>=8&&idx<12||k%5===0){
   // Alternating canvas awnings above markets and street cafes.
   for(let j=-9;j<=9;j++){
    wall(x+j,3.43,z+12.66,1.01,.1,1.36,j%2?0xf8e7cb:0xb23939,0,.3)
    wall(x+j,3.1,z+13.3,1.01,.26,.1,j%2?0xf8e7cb:0xb23939)
   }
  }else if(idx===14){
   for(const s of [-1,1]){
    wall(x+12*s,8,z-6,.47,5,5,0x1a4654)
    light(x+12.28*s,8,z-6,.14,3.9,1.26,0x6effbf)
    light(x+12.28*s,8,z-6,.14,1.26,3.9,0x6effbf)
   }
  }else if(k%2){
   for(let j=6;j<h-1;j+=4){
    wall(x-12.03,j,z,.38,.43,23.8,0xebe3c8)
    light(x-12.23,j,z+5,.09,.15,8,c)
   }
  }else{
   for(let j=-10;j<=10;j+=5){
    wall(x+j,h/2,z-12.02,.54,h,.45,0x2c4153)
    light(x+j,h/2,z-12.27,.1,h-.7,.09,c)
   }
  }
 }
 drum.partition();signs.send();wall.partition();light.partition()
}
