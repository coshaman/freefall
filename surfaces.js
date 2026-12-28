import * as T from 'three'

// Reuse one seamless relief/roughness set for each finish across both cities.
// No texture loading or per-frame canvas work. Heights are in texture space.
const cache=new Map()
function finish(kind){
 if(cache.has(kind))return cache.get(kind)
 const n=256,mask=n-1,road=kind==='asphalt',glass=kind==='glass'
 let seed=1447
 const random=()=> (seed=seed*16807%2147483647)/2147483647
 const height=new Float32Array(n*n),normal=new Uint8Array(n*n*4),surface=new Uint8Array(n*n*4)
 const tones=new Uint8Array(n*n*4)
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const i=y*n+x,u=x%64,v=y%64
  const seam=!road&&Math.min(u,v)<1
  const wave=Math.sin(x*Math.PI/32+Math.cos(y*Math.PI/64)*2)+Math.cos(y*Math.PI/16+x*Math.PI/32)
  const grain=random()-.5
  const mottling=wave*.055+grain*.28+(random()<.03?-.18:0)
  height[i]=glass?wave*.012:grain*(road?.48:.19)+mottling*.23-(seam?.52:0)
  const tone=glass?255:Math.min(255,Math.round(230+80*mottling-(seam?42:0)+(u===1||v===1?12:0)))
  tones.set([tone,tone,tone,255],4*i)
  surface.set([255,glass?40+grain*8:Math.min(255,190+136*mottling+wave*12),glass?90:12,255],4*i)
 }
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const a=height[n*y+((x-1)&mask)]-height[n*y+((x+1)&mask)]
  const b=height[((y-1)&mask)*n+x]-height[((y+1)&mask)*n+x]
  const length=127/Math.hypot(a,b,1)
  normal.set([128+a*length,128+b*length,128+length,255],(y*n+x)*4)
 }
 function map(bytes){
  const t=new T.DataTexture(bytes,n,n)
  t.wrapS=t.wrapT=T.RepeatWrapping
  t.repeat.setScalar(road?95:4)
  t.generateMipmaps=true;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter
  t.anisotropy=2;t.needsUpdate=true
  return t
 }
 const result={normalMap:map(normal),roughnessMap:map(surface),map:map(tones)}
 result.map.colorSpace=T.SRGBColorSpace
 cache.set(kind,result)
 return result
}

export function finishMaterial(kind,options={}){
 const glass=kind==='glass'
 const material=new T.MeshStandardMaterial({
  ...finish(kind),roughness:glass?.8:1,metalness:glass?.24:.035,...options
 })
 material.userData.finish=kind
 return material
}

// The instance matrices for ramps contain shear. Correct the normal and
// project a world-space reflection only onto the selected coplanar surfaces.
export function installSurfaces(scene,state){
 const materials=new Set()
 scene.traverse(mesh=>{
  const mat=mesh.material,kind=mat?.userData?.finish
  if(!kind||materials.has(mat))return
  materials.add(mat)
  const glass=kind==='glass'
  mat.customProgramCacheKey=()=> 'finish:'+kind
  mat.onBeforeCompile=s=>{
   Object.assign(s.uniforms,state)
   s.vertexShader='varying vec3 surfacePoint;\nvarying float faceUp;\n'+s.vertexShader
    .replace('#include <defaultnormal_vertex>',`
     #include <defaultnormal_vertex>
     faceUp=${kind==='sidewalk'?'1.':'normal.y'};
     #ifdef USE_INSTANCING
      if(normal.y>.99)transformedNormal=normalMatrix*normalize(cross(instanceMatrix[2].xyz,instanceMatrix[0].xyz));
     #else
      faceUp=1.;
     #endif`)
    .replace('#include <project_vertex>',`
     #include <project_vertex>
     vec4 locationWorld=vec4(transformed,1.);
     #ifdef USE_INSTANCING
      locationWorld=instanceMatrix*locationWorld;
     #endif
     surfacePoint=(modelMatrix*locationWorld).xyz;`)
   s.fragmentShader=`
    varying vec3 surfacePoint;
    varying float faceUp;
    uniform float rainAmount,mirrorOn;
    uniform sampler2D mirrorMap;
    uniform mat4 mirrorMatrix;
    uniform vec4 mirrorPlane;
    `+s.fragmentShader
     .replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      float wet=${glass?'1.':'rainAmount'};
      roughnessFactor*=1.-wet*${glass?'0.18':'0.64'};
      diffuseColor.rgb*=1.-wet*${glass?'0.':'0.22'};`)
     .replace('#include <opaque_fragment>',`
      if(mirrorOn*wet>.01&&faceUp>.95&&abs(dot(mirrorPlane,vec4(surfacePoint,1.)))<.045){
       vec4 reflected=mirrorMatrix*vec4(surfacePoint,1.);
       vec2 coord=reflected.xy/max(.001,reflected.w)*.5+.5;
       vec2 edge=min(coord,1.-coord);
       float mask=smoothstep(.0,.054,min(edge.x,edge.y));
       float incidence=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
       float fresnel=incidence*incidence*incidence;
       vec2 ripple=(texture2D(normalMap,vNormalMapUv).rg-.5)*.028;
       vec3 reflection=texture2D(mirrorMap,coord+ripple).rgb;
       float visibility=${glass?'.37+.48*fresnel':'(.12+.57*fresnel)*(1.-roughnessFactor)'};
       outgoingLight=mix(outgoingLight,reflection,mask*visibility*wet);
      }
      #include <opaque_fragment>`)
  }
 })
}
