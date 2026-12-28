import * as T from 'three'
export function city(scene,night){
let blocks=new Map()
let seed=74
function rand(){seed=seed*16807%2147483647;return seed/2147483647}
function paint(w,h,fn){
 let c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'))
 let m=new T.CanvasTexture(c);m.colorSpace=T.SRGBColorSpace;m.anisotropy=2;return m
}
let win=paint(512,4096,c=>{
 c.scale(2,2)
 c.fillStyle='#adbfc9';c.fillRect(0,0,256,2048)
 for(let i=0;i<128;i++)for(let j=0;j<16;j++){
 let v=rand()*35+62+18*Math.cos(j/4)
 c.fillStyle=rand()<.107?'#ffdeb1':'rgb('+v+','+(v+39)+','+(v+62)+')'
 c.fillRect(16*j,16*i,14,12)
 const x=j*16,y=i*16
 c.fillStyle='#1830428a';c.fillRect(x,y,14,1.4);c.fillRect(x,y+10.65,14,1.35)
 c.fillStyle='#1a2d40';c.fillRect(x+6.7,y,.65,12)
 c.fillStyle='#ffffff40';c.fillRect(x+.4,y+1.5,.63,8)
 if((i*7+j*9)%5===0){
  c.fillStyle='#e4daba99';c.fillRect(x,y+1.5,14,3+(i+j)%4)
  c.fillStyle='#3744557f';for(let k=0;k<3;k++)c.fillRect(x,y+1.5+k,14,.36)
 }
 if((i+j*3)%7===0){c.fillStyle='#25323f';c.fillRect(x+1,y+7.7,3,3);c.fillRect(x+2,y+6,1,2)}
 if(i%12===0){c.fillStyle='#394e60';c.fillRect(16*j,16*i,16,16)}
 }
})
let ground=paint(512,512,c=>{
 c.fillStyle='#37424a';c.fillRect(0,0,512,512)
 c.fillStyle='#859198';c.fillRect(50,50,412,412)
 for(let i=0;i<4;i++){
 c.fillStyle='#ece1be';for(let j=0;j<512;j+=24)c.fillRect(j,17,12,2)
 for(let j=0;j<8;j++){c.fillStyle=rand()<.5?'#ffbc64':'#ccdbe5';c.fillRect(rand()*512,5+rand()*34,15,7)}
 c.translate(512,0);c.rotate(Math.PI/2)
 }
});ground.wrapS=ground.wrapT=T.RepeatWrapping;ground.repeat.set(21,21)
let road=new T.Mesh(new T.PlaneGeometry(1680,1680),new T.MeshLambertMaterial({map:ground}));road.rotation.x=-Math.PI/2;scene.add(road)
let cube=new T.BoxGeometry(),dummy=new T.Object3D(),color=new T.Color()
function boxes(n,map){
 let mesh=new T.InstancedMesh(cube,new T.MeshLambertMaterial({map}),n);mesh.count=0;scene.add(mesh)
 if(map)windows(mesh.material,night)
 return (x,y,z,w,h,d,col,angle=0)=>{
 dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.y=angle;dummy.updateMatrix()
 mesh.setMatrixAt(mesh.count,dummy.matrix);mesh.setColorAt(mesh.count++,color.set(col))
 }
}
let tower=boxes(500,win),box=boxes(5500,null)
for(let i=-10;i<=10;i++)for(let j=-10;j<=10;j++){
 if(!i&&!j)continue
 let r=Math.hypot(i,j),x=i*80,z=j*80,w=38+rand()*22,d=38+rand()*22,h=50+rand()**2*980
 if(r<2)h=({ '0,-1':730,'1,0':1150,'-1,0':1030,'1,-1':910,'-1,-1':1230,'0,1':1110,'1,1':620,'-1,1':810})[[i,j]]
 let col=[0xffffff,0x91a8be,0xffe0be,0xaacbd9][Math.floor(rand()*4)]
 tower(x,h/2,z,w,h,d,col)
 blocks.set(i*100+j,{x,z,w:w/2+1.7,d:d/2+1.7,h:h+2.5})
 box(x,h,z,w+1,3,d+1,0xe1e4e4)
 box(x,h+2,z,w-4,1,d-4,0x84929d)
 box(x,h+5,z,14,6,21,0xdad7ce)
 for(let s of [-1,1])for(let t of [-1,1])box(x+s*w*.48,h/2,z+t*d*.48,3,h,3,col)
 if(r<5){
 for(let a=35;a<h;a+=65)box(x,a,z,w+1,2,d+1,0x354957)
 for(let k=0;k<5;k++)box(x+12,h+3,z-10+5*k,5,3,4,0xcdd8dd)
 box(x,h+20,z,1,32,1,0x38475a)
 }
}
let deck=new T.Group();scene.add(deck)
function part(parent,x,y,z,w,h,d,col){
 let o=new T.Mesh(cube,new T.MeshLambertMaterial({color:col}));o.position.set(x,y,z);o.scale.set(w,h,d);parent.add(o);return o
}
part(deck,0,1198,6,10,.45,14,0x35485b)
for(let i=-4;i<=4;i++)part(deck,i,1198.24,6,.97,.05,14,0x627383)
part(deck,0,1198.29,-.64,10,.04,.62,0xffb619)
for(let i=-6;i<=6;i++)part(deck,i*.76,1198.32,-.64,.36,.04,.62,0x1b2432).rotation.y=.43
for(let s of [-1,1]){
 part(deck,s*4,1198.32,4,.13,.05,9,0xf9eecc)
 for(let j=0;j<3;j++)part(deck,s*.48,1198.32,.1+j*.55,1.12,.035,.21,0xffffff).rotation.y=-s*.46
}
let pad=new T.Group();scene.add(pad)
for(let i=0;i<6;i++){
 let o=new T.Mesh(new T.CircleGeometry(21-i*3.5,64),new T.MeshBasicMaterial({color:i%2?0x173047:0xdaff39}));o.rotation.x=-Math.PI/2;o.position.y=.03*i+.02;pad.add(o)
}
return {deck,blocks,win}
}
export function windows(mat,night){
 mat.onBeforeCompile=s=>{
  s.uniforms.night=night
  s.fragmentShader='uniform float night;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   float lit=0.;
   #ifdef USE_MAP
    lit=smoothstep(.04,.17,sampledDiffuseColor.r-sampledDiffuseColor.b);
   #endif
   vec3 viewRay=normalize(vViewPosition);
   float glint=pow(1.-max(0.,dot(viewRay,normal)),3.);
   vec3 outside=inverseTransformDirection(reflect(-viewRay,normal),viewMatrix);
   outgoingLight+=vec3(.24,.4,.6)*(.08+.46*glint)*smoothstep(-.35,.62,outside.y)*(1.-.9*night);
   outgoingLight+=night*lit*vec3(3.4,1.8,.61);
   #include <opaque_fragment>`)
 }
}
export function arm(side){
 const g=new T.Group(),joint=new T.Object3D(),tint=new T.Color()
 const skin=new T.InstancedMesh(new T.SphereGeometry(1,12,9),new T.MeshStandardMaterial({roughness:.72}),64)
 skin.frustumCulled=false;skin.instanceMatrix.setUsage(T.DynamicDrawUsage);g.add(skin)
 const ink=0x101c2d,leather=0x283a4a,pad=0x465865,trim=0xd9f65b
 function piece(x,y,z,w,h,d,c,bend=0,spread=0){
  joint.position.set(x,y,z);joint.rotation.set(bend,0,spread,'ZXY');joint.scale.set(w,h,d);joint.updateMatrix()
  skin.setMatrixAt(skin.count,joint.matrix);skin.setColorAt(skin.count++,tint.setHex(c))
 }
 skin.count=0
 piece(0,-.46,0,.124,.34,.124,0xe85122)
 piece(0,-.33,.071,.099,.115,.045,0xff7029)
 piece(0,-.235,0,.106,.074,.106,ink)
 piece(0,-.226,0,.108,.023,.107,trim)
 piece(0,-.212,.08,.063,.049,.032,leather)
 piece(0,-.211,.108,.044,.021,.006,ink)
 piece(0,-.21,.115,.029,.006,.003,trim)
 piece(0,-.1,0,.095,.133,.054,ink)
 piece(-.024,-.096,.012,.074,.107,.05,leather)
 for(let i=-1;i<=1;i++)piece(i*.035,-.09,.056,.015,.061,.009,pad,0,-.17*i)
 const fixed=skin.count
 g.userData.pose=curl=>{
  skin.count=fixed
  for(let i=0;i<4;i++){
   let x=(i-1.5)*.046,y=-.012-(i===3?.015:0),z=.001
   const w=[.023,.024,.022,.019][i],length=[.159,.18,.166,.135][i],spread=-x*2.9*(1-curl)
   piece(x,y-.009,.03,w*1.08,.032,.024,pad)
   let angle=0
   for(let k=0;k<3;k++){
    angle-=.068+curl*[1.12,1.36,.84][k]*(.94+i*.025)
    const len=length*[.43,.32,.25][k],dy=len*Math.cos(angle),dx=-dy*Math.sin(spread),dz=len*Math.sin(angle)
    piece(x+dx*.5,y+dy*.5,z+dz*.5,w,len*.66,w*1.05,k===1?leather:ink,angle,spread)
    x+=dx;y+=dy*Math.cos(spread);z+=dz
    piece(x,y,z,w*.91,w*.95,w*.98,k===2&&i===0?trim:pad,angle,spread)
   }
  }
  piece(-.082,-.1,-.019,.036,.074,.038,leather,-.49,.76)
  piece(-.115+.025*curl,-.048,-.061,.031,.057,.031,ink,-.85,-.14-curl)
  piece(-.12+.055*curl,-.016,-.101,.027,.039,.028,pad,-.7,-.18-curl)
  skin.instanceMatrix.needsUpdate=true;skin.instanceColor.needsUpdate=true
 }
 g.userData.pose(.15);g.scale.x=side;return g
}
