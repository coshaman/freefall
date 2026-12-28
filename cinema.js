import * as T from 'three'
import {planar} from './reflection'

// HDR city → quarter-size light scattering and bright pass → wide bloom → display.
// No copies of the full scene for bloom. HUD text stays outside this pipeline.
const vertex=`
 varying vec2 vUv;
 void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}
`
const common=`
 varying vec2 vUv;
 uniform sampler2D source,depthBuffer,smallGlow,wideGlow;
 uniform vec2 pixel,focal,range;
 uniform float nightMix,rain,airDensity,shafts;
 uniform vec3 lightDir,skyTint;
 const vec3 luma=vec3(.2126,.7152,.0722);
 vec3 four(sampler2D img,vec2 radius){
  vec2 b=vec2(radius.x,-radius.y);
  return .25*(texture2D(img,vUv+radius).rgb+texture2D(img,vUv-radius).rgb+
    texture2D(img,vUv+b).rgb+texture2D(img,vUv-b).rgb);
 }
 float distanceAt(vec2 uv){
  float raw=texture2D(depthBuffer,uv).x;
  return range.x*range.y/(range.y-raw*(range.y-range.x));
 }
`
const scatter=common+`
 vec3 bright(vec2 uv){
  vec3 color=texture2D(source,uv).rgb;
  float intensity=max(max(color.r,color.g),color.b);
  return min(color,vec3(5.))*smoothstep(mix(1.03,.6,nightMix),mix(1.76,1.16,nightMix),intensity);
 }
 void main(){
  vec2 a=pixel,b=vec2(a.x,-a.y);
  vec3 glow=.25*(bright(vUv+a)+bright(vUv-a)+bright(vUv+b)+bright(vUv-b));
  vec3 ray=vec3((vUv*2.-1.)/focal,-1.);
  float mu=dot(normalize(ray),lightDir);
  vec3 air=vec3(0.);
  if(shafts>.01&&mu>.08){
   // Integrate single scattering up to the visible surface. Test the light
   // path against scene depth. Samples behind buildings stay in shadow.
   float endZ=min(distanceAt(vUv),1.4/airDensity);
   float dt=endZ*.125;
   float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005838))));
   float integral=0.;
   for(int i=0;i<8;i++){
    float z=(float(i)+jitter)*dt;
    vec3 probe=ray*z+lightDir*min(z*.64,34.);
    vec2 uv=.5+.5*focal*probe.xy/max(.01,-probe.z);
    vec2 inside=min(uv,1.-uv);
    float visibility=smoothstep(-.5,1.5,distanceAt(uv)+probe.z);
    visibility=mix(.42,visibility,smoothstep(0.,.09,min(inside.x,inside.y)));
    integral+=visibility*exp(-airDensity*z)*airDensity*dt;
   }
   float phase=.15/pow(max(.096,1.49-1.4*mu),1.45);
   air=skyTint*integral*phase*shafts*smoothstep(.08,.34,mu);
  }
  gl_FragColor=vec4(glow+air,1.);
 }
`
const spread=common+`
 void main(){gl_FragColor=vec4(four(smallGlow,pixel*5.5),1.);}
`
const composite=common+`
 void main(){
  vec3 base=texture2D(source,vUv).rgb;
  // Keep fine textures sharp, soften only high-contrast subpixel edges.
  vec3 neighbors=four(source,pixel*.56);
  float edge=smoothstep(.018,.16,abs(dot(base-neighbors,luma)));
  vec3 col=mix(base,neighbors,.55*edge);
  col+=four(smallGlow,pixel*2.6)*.23+four(wideGlow,pixel*10.)*.20;
  float y=dot(col,luma);
  vec3 shadows=mix(vec3(.84,.97,1.08),vec3(.84,1.,1.16),nightMix);
  vec3 light=mix(vec3(1.065,1.,.94),vec3(.95,1.,1.07),rain);
  col*=mix(shadows,light,smoothstep(.018,.58,y));
  col=mix(vec3(dot(col,luma)),col,1.09-rain*.15);
  col=max(vec3(0.),col*(1.10+.08*nightMix)-.003);
  // Film shoulder rolls bright clouds and neon into display range.
  vec3 high=max(col-.58,0.);
  col=min(col,vec3(.58))+.42*high/(high+.42);
  vec2 pos=vUv-.5;
  col*=1.-.24*dot(pos,pos);
  gl_FragColor=vec4(col,1.);
  #include <colorspace_fragment>
 }
`

export function cinema(renderer,scene,cam,sky,night){
 const mirror=planar(scene,renderer)
 const type=renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType
 const depth=new T.DepthTexture(1,1)
 const main=new T.WebGLRenderTarget(1,1,{type,depthTexture:depth})
 const small=new T.WebGLRenderTarget(1,1,{type,depthBuffer:false})
 const wide=new T.WebGLRenderTarget(1,1,{type,depthBuffer:false})
 const pixel=new T.Vector2(),focal=new T.Vector2(),light=new T.Vector3(),tint=new T.Color()
 const uniforms={
  source:{value:main.texture},depthBuffer:{value:depth},smallGlow:{value:small.texture},wideGlow:{value:wide.texture},
  pixel:{value:pixel},focal:{value:focal},range:{value:new T.Vector2(cam.near,cam.far)},
  lightDir:{value:light},skyTint:{value:tint},nightMix:night,rain:{value:0},airDensity:{value:0},shafts:{value:0}
 }
 const triangle=new T.BufferGeometry()
 triangle.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3))
 const screen=new T.OrthographicCamera(-1,1,1,-1,0,1)
 function pass(fragmentShader){
  const mesh=new T.Mesh(triangle,new T.ShaderMaterial({vertexShader:vertex,fragmentShader,uniforms,depthTest:false,depthWrite:false}))
  mesh.frustumCulled=false
  return mesh
 }
 const haze=pass(scatter),blur=pass(spread),output=pass(composite)
 function draw(mesh,target){
  renderer.setRenderTarget(target)
  renderer.render(mesh,screen)
 }
 return function render(now,runner,low,underground){
  const rain=sky.rain
  mirror(cam,runner,rain,now,!low&&!underground)
  if(low||underground){
   renderer.render(underground||scene,cam)
   return
  }
  const {width:w,height:h}=renderer.domElement
  if(main.width!==w||main.height!==h){
   main.setSize(w,h);small.setSize(Math.ceil(w/4),Math.ceil(h/4));wide.setSize(Math.ceil(w/8),Math.ceil(h/8))
   pixel.set(1/w,1/h)
  }
  const projection=cam.projectionMatrix.elements
  focal.set(projection[0],projection[5])
  light.set(.78,sky.solar.value,-.5).transformDirection(cam.matrixWorldInverse)
  tint.setRGB(1.,.68,.37).lerp(scene.fog.color,.38)
  uniforms.airDensity.value=Math.max(.001,scene.fog.density*.84)
  uniforms.shafts.value=runner?.inside?0:(1-night.value)*(.62-.34*rain)
  uniforms.rain.value=rain
  renderer.setRenderTarget(main)
  renderer.render(scene,cam)
  draw(haze,small);draw(blur,wide);draw(output,null)
 }
}
