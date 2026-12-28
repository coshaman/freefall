import {drawSky} from './skyline'
import {finishMaterial} from './surfaces'
import * as T from 'three'
import {batch} from './interiors'

// Large silhouettes stay resident. The street and roof physics use the same parcels.
export function gardens(group,runner,night){
 const stone=batch(group,2900),glow=batch(group,2200,new T.MeshBasicMaterial())
 const leaves=batch(group,4200,new T.MeshLambertMaterial(),new T.IcosahedronGeometry(.5,0))
 const shade=batch(group,520,new T.MeshBasicMaterial({transparent:true,opacity:.24,depthWrite:false}),new T.CircleGeometry(.5,14))
 const pool=batch(group,90,new T.MeshPhongMaterial({shininess:96,specular:0x95fbff}),new T.CylinderGeometry(.5,.5,1,40))
 const glass=batch(group,64,finishMaterial('glass',{transparent:true,opacity:.52,depthWrite:false}))
 const loops=batch(group,160,new T.MeshStandardMaterial({metalness:.25,roughness:.33,emissive:0x391702}),new T.TorusGeometry(1,.066,8,52))
 const fins=batch(group,2400,new T.MeshLambertMaterial())
 const spires=batch(group,540,new T.ShaderMaterial({
  fog:true,uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),night},
  vertexShader:`varying vec3 wp;varying vec3 norm;
   void main(){vec4 pos=instanceMatrix*vec4(position,1.);wp=pos.xyz;norm=normal;
   gl_Position=projectionMatrix*viewMatrix*pos;}`,
  fragmentShader:`varying vec3 wp;varying vec3 norm;uniform float night;uniform vec3 fogColor;uniform float fogDensity;
  void main(){
   vec3 eye=normalize(wp-cameraPosition);
   vec3 r=reflect(eye,norm);
   vec2 uv=vec2(abs(norm.x)>.5?wp.z:wp.x,wp.y)/vec2(2.45,3.35);
   vec2 f=fract(uv);
   vec2 unit=floor(uv);
   // Vary office occupancy by building as well as window. Blend the thin
   // mullions out in the distance rather than letting them shimmer.
   float building=floor((abs(norm.x)>.5?wp.x:wp.z)*.1);
   float lit=fract(sin(dot(unit,vec2(42.6,13.45))+building*3.7)*43758.);
   vec2 pixel=min(fwidth(uv),vec2(.48));
   vec2 edge=smoothstep(vec2(.045,.09)-pixel*.45,vec2(.045,.09)+pixel*.45,min(f,1.-f));
   float slit=edge.x*edge.y;
   vec3 sky=mix(vec3(.99,.57,.31),vec3(.11,.41,.65),smoothstep(-.1,.48,r.y));
   sky=mix(vec3(.024,.079,.119),sky,smoothstep(-.12,.16,r.y+.12*sin(r.x*29.)));
   sky+=vec3(.63,.51,.22)*pow(max(0.,dot(r,normalize(vec3(.28,.17,-.9)))),16.);
   vec3 tint=mix(sky,vec3(.01,.034,.083),night);
   tint*=.51+.41*lit;
   float lamp=fract(lit*41.);
   vec3 light=mix(vec3(1.,.52,.19),vec3(.51,.78,1.),smoothstep(.52,.94,lamp));
   float blind=mix(.21,1.,smoothstep(.12,.24,f.y+.22*sin(lamp*22.)));
   tint+=light*step(.79,lit)*(.08+night*1.86)*blind*(.47+.53*fract(lit*513.));
   vec3 color=mix(vec3(.025,.051,.078),tint,slit);
   float haze=1.-exp(-fogDensity*fogDensity/(gl_FragCoord.w*gl_FragCoord.w));
   gl_FragColor=vec4(mix(color,fogColor,haze),1.);
   #include <colorspace_fragment>
  }`
 }))
 function tree(x,y,z,h,k){
  stone(x,y+h*.33,z,.32,h*.66,.32,0x695045)
  shade(x-.7,y+.055,z+.3,h*1.16,h*.59,1,0x031911,.25,-Math.PI/2)
  for(let j=0;j<5;j++){
   const a=j*2.4+k
   leaves(x+Math.sin(a)*h*.22,y+h*(.7+.065*j),z+Math.cos(a)*h*.18,h*.61,h*.48,h*.62,
    (k%4===1?[0xb34439,0xd87842,0xf19d45,0xf5b451,0xffbf69]:[0x186d62,0x147863,0x438b52,0x7da65b,0xabc862])[j],a,.25)
  }
 }
 drawSky(group,runner,spires)
 for(const r of runner.roofs.values()){
  if(r.sky)continue
  const {x,z,h}=r
  if(r.parkland){
   stone(x,.003,z,25.8,.036,25.8,0x48866f)
   for(const s of [-1,1]){
    stone(x,.03,z+s*6,25.8,.017,2.2,0xd0b993)
    stone(x+s*6,.025,z,2.2,.017,25.8,0xd0b993)
    for(const t of [-1,1]){
     tree(x+9*s,0,z+9*t,4.9+((r.id+3*s)%3)*.5,Math.abs(r.id+s+t))
     tree(x+10*s,0,z+3*t,3.6,Math.abs(r.id+s))
     glow(x+4.65*s,.39,z+4.65*t,.17,.76,.17,0xffd690)
    }
   }
   const sx=x+(r.id%2?3:-3),sz=z+(r.id%3?6:-6)
   pool(sx,.05,sz,7,.08,7,0x2e938e)
   pool(sx,.11,sz,3.2,.18,3.2,0xb99c70)
   for(let i=0;i<3;i++){
    const a=i*1.047+r.id
    if(r.id%3===0)loops(sx,1.18+i*1.75,sz,2.5-i*.43,2.5-i*.43,2,i===1?0x62d7c9:0xf5d8a7,a,1.32)
    else if(r.id%3===1)loops(sx,3.25,sz,2.1,3.25,2.1,i===1?0xffda93:0xe87b40,a,.37)
    else{
     stone(sx+i*.45,2.6,sz,.62,4+i,1.3,0xe2dad1,a,.09,-.21)
     glow(sx+i*.45,4.6+i*.5,sz,.7,.23,1.4,0xffbf73,a)
    }
   }
   for(let i=0;i<19;i++){
    const a=i*6.283/19
    glow(sx+3.4*Math.sin(a),.13,sz+3.4*Math.cos(a),.32,.09,.32,0xffde90)
   }
   continue
  }
  if(r.atrium||h>60){
   const top=r.atrium?h-9:h-.65
   spires(x,top/2,z,23.95,top,23.95,0xffffff)
   for(let side of [-1,1]){
    for(let j=-11;j<=11;j+=3){
     fins(x+j,top/2,z+side*12.02,.16,top,.15,0xa7babd)
     fins(x+side*12.02,top/2,z+j,.15,top,.16,0xbfd0d4)
    }
    glow(x+side*11.86,top-.49,z,.38,.42,24.16,0xffbc65)
    for(let j=16;j<top-6;j+=30){
     stone(x,j,z+side*12.26,23,.58,1.7,0xd4caba)
     for(let k=-9;k<=9;k+=3)leaves(x+k,j+1.05,z+side*12.2,3.7,2,2.15,k%2?0x387a64:0x849947)
    }
   }
   if(r.id===300)continue
   if(!r.atrium){
    // A stepped lantern with a mast makes the financial towers readable at night.
    const cap=5+Math.abs(r.id)%10
    for(let tier=0;tier<3;tier++){
     const size=14-tier*3
     stone(x,h+cap*(tier+.5)/3,z,size,cap/3,size,0x2f4c66)
     glow(x,h+cap*(tier+1)/3,z,size+.2,.21,size+.2,tier===2?0xff8e55:0x88e8ff)
    }
    stone(x,h+cap+4,z,.26,8,.26,0x52647a)
    glow(x,h+cap+8,z,.54,.56,.54,0xff4253)
    r.props.push({x,z,w:7.2,d:7.2,bottom:h,h:h+cap,kind:'첨탑'})
    continue
   }
   stone(x,top,z,24,.21,24,0x274b52)
   for(let s of [-1,1])for(let k of [-1,1]){
    stone(x+s*11.6,h-4.5,z+k*11.6,.47,9,.47,0x8ba5b0)
    tree(x+6*s,top+.16,z+6*k,5.3,k+2)
   }
   glass(x,h-.075,z,24,.12,24,0x55cff6)
   for(let j=-12;j<=12;j+=3){
    stone(x+j,h-.17,z,.14,.34,24,0x213949)
    stone(x,h-.17,z+j,24,.34,.14,0x213949)
    glow(x+j,h-.055,z,.045,.055,24,0xadfff8)
   }
   for(let j=0;j<5;j++)loops(x,top+1+j*1.26,z,2.1+j*.39,2.1+j*.39,1.1,0xffaf62,0,1.57)
  }
 }
 for(const b of [stone,glow,leaves,shade,pool,glass,loops,spires,fins]){
  b.mesh.userData.streetStatic=true;b.send()
 }
}
