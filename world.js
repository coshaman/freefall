import * as T from 'three'
import {windows} from './city'
export const wrap=(v,size)=>v-size*Math.floor(v/size+.5)
export function endless(scene,map,night){
 // Three stacked districts. Wrap individual instances beyond the fog, without respawning meshes.
 const period=1800,cell=120,rows=15,blocks=new Map()
 let cube=new T.BoxGeometry(),obj=new T.Object3D(),color=new T.Color()
 function batch(material,count){
  let mesh=new T.InstancedMesh(cube,material,count)
  mesh.frustumCulled=false;mesh.count=0;scene.add(mesh)
  const patch=material.onBeforeCompile
  material.onBeforeCompile=function(s,r){
   patch.call(this,s,r)
   s.vertexShader=s.vertexShader.replace('#include <project_vertex>',`
    vec3 offset=instanceMatrix[3].xyz-cameraPosition;
    vec3 shift=1800.*floor(offset/1800.+.5);
    vec3 closest=max(abs(offset-shift)-.5*vec3(instanceMatrix[0].x,instanceMatrix[1].y,instanceMatrix[2].z),vec3(0.));
    // At 730 m fog has already removed over 99.8% of the contrast.
    if(dot(closest,closest)>532900.){gl_Position=vec4(2.,2.,2.,1.);return;}
    vec4 mvPosition=instanceMatrix*vec4(transformed,1.);
    mvPosition.xyz-=shift;
    mvPosition=viewMatrix*mvPosition;
    gl_Position=projectionMatrix*mvPosition;`)
  }
  return (x,y,z,w,h,d,c)=>{
   obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.updateMatrix()
   mesh.setMatrixAt(mesh.count,obj.matrix);mesh.setColorAt(mesh.count++,color.set(c))
  }
 }
 let material=new T.MeshLambertMaterial({map});windows(material,night)
 let tower=batch(material,675),rim=batch(new T.MeshBasicMaterial(),2025),trim=batch(new T.MeshLambertMaterial(),2700)
 let seed=731,rand=()=> (seed=seed*16807%2147483647)/2147483647
 for(let i=-7;i<=7;i++)for(let j=-7;j<=7;j++){
  if(!i&&!j)continue
  let x=i*cell,z=j*cell,w=36+rand()*40,d=36+rand()*40
  let pieces=[]
  blocks.set(i*100+j,{x,z,w:w/2+2,d:d/2+2,pieces})
  for(let k=-1;k<=1;k++){
   let y=k*600+rand()*90,h=250+rand()*235
   pieces.push({y,h:h/2+8})
   tower(x,y,z,w,h,d,[0xb5d7e8,0xffead4,0x779cbf,0xabcad4][Math.floor(rand()*4)])
   const stripe=[0xff7535,0x52fff5,0xffcb47,0x5cb5ff][Math.floor(rand()*4)]
   for(let s of [-1,1]){
    trim(x,y+s*h*.5,z,w+2,9,d+2,0x41536a)
    rim(x,y+s*(h*.5-6),z,w+2.1,2.2,d+2.1,stripe)
    trim(x+s*(w/2-.9),y,z,3,h,3,0x93a2ae)
   }
   rim(x,y,z,w+1,1,d+1,stripe)
  }
 }
 return (x,y,z,margin=0)=>{
  let a=wrap(x,period),b=wrap(z,period),block=blocks.get(Math.round(a/cell)*100+Math.round(b/cell))
  if(!block||Math.abs(a-block.x)>=block.w+margin||Math.abs(b-block.z)>=block.d+margin)return
  for(let piece of block.pieces)if(Math.abs(wrap(y-piece.y,period))<piece.h)return block
 }
}
// Two distant skyline layers and wispy clouds in one reusable horizon panorama.
function horizonMap(){
 const c=document.createElement('canvas');c.width=2048;c.height=256
 const g=c.getContext('2d')
 let seed=347
 const rand=()=> (seed=seed*16807%2147483647)/2147483647
 for(let i=0;i<65;i++){
  const x=rand()*2048,y=rand()*102+12
  const grad=g.createRadialGradient(x,y,0,x,y,86)
  grad.addColorStop(0,'#fff5df68');grad.addColorStop(1,'#ffffff00')
  g.save();g.translate(0,y*.87);g.scale(1,.13);g.fillStyle=grad
  g.fillRect(x-86,y-86,172,172);g.restore()
 }
 for(let layer=0;layer<2;layer++){
  for(let x=0;x<2048;){
   let width=6+Math.floor(rand()*18),h=12+Math.floor(rand()*48)+(rand()<.12?35:0),y=205+layer*22-h
   g.fillStyle=layer?'#445d80ae':'#647a995c'
   g.fillRect(x,y,width,256-y)
   if(rand()<.55){g.fillRect(x+2,y-4,width-5,4);g.fillRect(x+3,y-14,1,11)}
   g.fillStyle='#ffda9956';g.fillRect(x,y,2,h)
   for(let row=y+4;row<216;row+=4){
    g.fillStyle=rand()>.82?'#ffe8ab85':'#24395a38';g.fillRect(x+3,row,width-5,1)
   }
   x+=width+Math.floor(rand()*4)
  }
 }
 let map=new T.CanvasTexture(c);map.wrapS=T.RepeatWrapping;map.colorSpace=T.SRGBColorSpace;return map
}
export function atmosphere(scene,night,sun,ambient){
 const sky=new T.Mesh(new T.SphereGeometry(1550,32,16),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,uniforms:{solar:{value:0},night,midnight:{value:0},panorama:{value:horizonMap()},parkSky:{value:0},horizon:{value:new T.Color()},zenith:{value:new T.Color()}},
  vertexShader:`varying vec3 dir;
  void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 dir;uniform vec3 horizon,zenith;uniform float night,parkSky,midnight,solar;uniform sampler2D panorama;
   void main(){
    vec3 d=normalize(dir);float height=smoothstep(-.14,.85,d.y);
    vec3 col=mix(horizon,zenith,height);
    float disk=distance(d,normalize(vec3(.78,solar,-.5)));
    float stripe=sin(d.x*17.+d.z*5.+d.y*91.)*.28+sin(d.z*13.-d.y*134.)*.16+sin(d.y*247.+d.x*12.)*.11;
    col=mix(col,vec3(1.,.79,.65),.36*(1.-night)*smoothstep(.18,.52,stripe)*smoothstep(-.01,.17,d.y)*(1.-smoothstep(.26,.63,d.y)));
    col+=vec3(1.,.46,.12)*exp(-disk*4.)*.54*(1.-night);
    col+=(1.-night)*vec3(1.,.9,.75)*(5.*(1.-smoothstep(.032,.04,disk))+.32*exp(-8.*disk));
    vec3 grid=floor(d*320.);
    col+=night*height*step(.998,fract(sin(dot(grid,vec3(31.1,17.7,59.3)))*43758.54))*.8;
    if(parkSky>0. && d.y>-.17){
     vec4 skyline=texture2D(panorama,vec2(atan(d.x,d.z)*.159155+.5,clamp(.23+d.y*1.6,0.,1.)));
     col=mix(col,skyline.rgb*mix(1.,.14,night),skyline.a*parkSky*smoothstep(-.17,-.055,d.y));
    }
    if(midnight>.001){
     float moon=distance(d,normalize(vec3(.38,.28,-.93)));
     col+=midnight*vec3(.35,.55,1.)*(.22*exp(-moon*9.)+.55*(1.-smoothstep(.044,.046,moon)));
     vec3 a=d*162.,b=floor(a);
     float n=fract(sin(dot(b,vec3(57.5,29.3,83.1)))*14751.);
     float pin=1.-smoothstep(.025,.34,length(fract(a)-.5));
     col+=midnight*smoothstep(.04,.22,d.y)*step(.954,n)*pin*vec3(.77,.86,1.);
    }
    gl_FragColor=vec4(col,1.);
    #include <colorspace_fragment>
   }`
 }))
 // Shade only sky pixels left exposed by the opaque city.
 sky.renderOrder=100
 scene.add(sky)
 const positions=new Float32Array(2500*3)
 for(let i=0;i<positions.length;i++)positions[i]=Math.random()*54-27
 let g=new T.BufferGeometry()
 g.setAttribute('position',new T.BufferAttribute(positions,3))
 let weather=new T.Points(g,new T.ShaderMaterial({
  transparent:true,depthWrite:false,uniforms:{amount:{value:1},clock:{value:0},rain:{value:0},drift:{value:new T.Vector3()}},
  vertexShader:`uniform float clock,rain;uniform vec3 drift;varying float fade;
  void main(){
   vec3 p=position+vec3(clock*2.+sin(clock+position.z),-clock*mix(3.,25.,rain),0.)-drift;
   p=mod(p+27.,54.)-27.;
   vec4 mv=modelViewMatrix*vec4(p,1.);
   gl_Position=projectionMatrix*mv;
   gl_PointSize=clamp(mix(58.,170.,rain)/max(1.,-mv.z),2.,mix(9.,23.,rain));
   fade=smoothstep(.5,3.,-mv.z)*(1.-smoothstep(16.,27.,length(p)));
  }`,
  fragmentShader:`uniform float rain,amount;varying float fade;
  void main(){vec2 q=gl_PointCoord-.5;q.x+=rain*q.y*.17;q.x*=1.+rain*6.;
   gl_FragColor=vec4(.89,.95,1.,fade*amount*(1.-smoothstep(.22,.5,length(q)))*mix(.95,.65,rain));}`
 }))
 weather.frustumCulled=false;scene.add(weather)
 let mode=0
 function set(index,free,park=false){
  mode=index;index=index===5?0:index;
  weather.material.uniforms.amount.value=1;night.value=+(index===1||index===4);sky.material.uniforms.midnight.value=+(index===4)
  let [fog,top,brightness,density]=[[0xb4d8ea,0x397bba,1,.00185],[0x172743,0x020619,.15,.0023],[0x708799,0x36455c,.5,.0034],[0xd8e4ef,0x9eb8d1,.88,.0038],[0x080b21,0x01020b,.063,.0031]][index]
  sky.material.uniforms.parkSky.value=park?(index===4?.69:index>1?.4:1):0
  if(park&&index===0){fog=0xffddc1;top=0x498bc2}
  scene.fog.color.set(fog);scene.fog.density=Math.max(density,free?.0035:0)
  sky.material.uniforms.horizon.value.set(fog);sky.material.uniforms.zenith.value.set(top)
  ambient.intensity=1.67*brightness;sun.intensity=2.25*brightness
  sun.color.set(index===4?0x8274ff:park&&index===0?0xffcf9f:index===1?0x8fb6ff:index===0?0xffdcab:0xd2eaff)
  weather.visible=index===2||index===3;weather.material.uniforms.rain.value=+(index===2)
 }
 function update(cam,time,absolute){
  sky.position.copy(cam.position);weather.position.copy(cam.position)
  weather.material.uniforms.clock.value=time
  weather.material.uniforms.drift.value.copy(absolute)
 }
 const temp=new T.Color(),u=sky.material.uniforms,wx=weather.material.uniforms
 const bolt=new T.Line(new T.BufferGeometry().setFromPoints(Array.from({length:19},(_,j)=>new T.Vector3(j*1.4+Math.random()*8,120-6*j,-100))),new T.LineBasicMaterial({color:0xebfaff,fog:false}))
 bolt.visible=false;scene.add(bolt)
 const climate={hour:16,rain:0,flash:0,label:'',set,update,cycle,solar:u.solar}
 function cycle(t,park,low,inside,story){
  const auto=mode===5,hour=auto?(16+t/7.5)%24:mode===4?0:mode===1?22:14
  climate.hour=hour;u.solar.value=auto?.035+.64*Math.max(0,Math.cos((hour-12)*Math.PI/12)):.48
  sun.position.set(.78,Math.max(.18,u.solar.value),-.5)
  const phase=t%180,round=Math.floor(t/180)
  const smooth=T.MathUtils.smoothstep
  const shower=(start,end)=>smooth(phase,start,start+6)*(1-smooth(phase,end-7,end))
  const cold=round%2===1
  const amount=auto?shower(17+5*Math.sin(round),79)+shower(107+8*Math.cos(round),143):+(mode===2||mode===3)
  const snow=auto?phase>90&&cold:mode===3
  const rain=climate.rain=snow?0:amount
  const nightfall=auto?1-smooth(Math.abs(hour-12),4,8):0
  const dusk=auto?1-Math.abs(2*nightfall-1):0
  const strike=t%13.75,flash=rain*(Math.exp(-strike*12)+.47*Math.exp(-Math.abs(strike-.21)*29))
  climate.flash=flash
  if(auto){
   night.value=1-nightfall
   u.midnight.value=night.value*(1-amount*.64)
   u.parkSky.value=park?.81-.35*amount:0
   const sunup=nightfall*(1-amount*.5)
   const mix=(out,day,sunset,dark,cloud)=>out.setHex(dark).lerp(temp.setHex(day),nightfall).lerp(temp.setHex(sunset),dusk*.84).lerp(temp.setHex(cloud).multiplyScalar(.05+.95*nightfall),amount*.72)
   mix(u.horizon.value,0xbce1ff,0xff955b,0x10152c,0x8ea6ac)
   mix(u.zenith.value,0x428fcd,0x575e97,0x040820,0x354558)
   mix(sun.color,0xffe5c2,0xff9569,0x86a3ff,0xbed7ed)
   scene.fog.density=park?(low?.009:.0065)+amount*.0035:.002+amount*.0019
   ambient.intensity=.39+1.35*sunup
   sun.intensity=.35+1.97*sunup
   wx.rain.value=+!snow
  }else if(mode===2){
   u.horizon.value.setHex(0x708799);ambient.intensity=.83
  }
  if(auto||mode===2){
   u.horizon.value.addScalar(flash*.61);ambient.intensity+=flash*2.8
   scene.fog.color.copy(u.horizon.value)
  }
  if(story)u.parkSky.value=0
  bolt.visible=flash>.22&&!inside
  bolt.position.copy(sky.position)
  wx.amount.value=amount;weather.visible=!inside&&amount>.002
  climate.label=String(Math.floor(hour)).padStart(2,'0')+':'+String(Math.floor(hour%1*60)).padStart(2,'0')+'  '+(amount>.12?snow?'눈':'뇌우':night.value>.6?'야간':'맑음')
 }
 return climate
}
