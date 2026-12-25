import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

// Objects are built in local space with the controls on +Z.
export function equipment(scene,task,p){
 const props=[]
 const coal=0x20272e,web=0x323a42,orange=0xe96521,steel=0xb9c7c6,ivory=0xefe7d4
 const metal=new Map(),unit=new T.BoxGeometry()
 function part(g,geo,x,y,z,c){
  if(!metal.has(c))metal.set(c,new T.MeshStandardMaterial({color:c,roughness:c===steel?.33:.77,metalness:c===steel?.52:.06}))
  const m=new T.Mesh(geo,metal.get(c));m.position.set(x,y,z);g.add(m);return m
 }
 function box(g,x,y,z,w,h,d,c,r=0){
  const m=part(g,r?new RoundedBoxGeometry(w,h,d,2,r):unit,x,y,z,c)
  if(!r)m.scale.set(w,h,d)
  return m
 }
 function tube(g,x,y,z,r,h,c){
  return part(g,new T.CylinderGeometry(r,r,h,12),x,y,z,c)
 }
 function light(g,x,y,z,w,h,c){
  const m=new T.Mesh(unit,new T.MeshBasicMaterial({color:c}));g.add(m);m.position.set(x,y,z);m.scale.set(w,h,.014);return m
 }
 function stand(type,angle=0){
  const index=task.steps.findIndex(q=>q.type===type),q=task.steps[index],g=new T.Group()
  g.position.set(q.x,q.y,q.z);g.rotation.y=angle;scene.add(g)
  props.push({g,index,type});return g
 }
 const pack=stand('pack',-Math.PI/2)
 box(pack,0,.52,0,.78,1.04,.4,coal,.15)
 for(let s of [-1,1]){
  box(pack,s*.36,.51,0,.18,.82,.41,orange,.084)
  box(pack,s*.185,.5,.22,.116,.93,.135,web,.052).rotation.z=-s*.11
  box(pack,s*.21,.33,.294,.14,.11,.028,steel,.013)
  box(pack,s*.21,.33,.311,.092,.06,.009,coal)
  box(pack,s*.22,.94,.03,.105,.26,.34,web,.05)
 }
 box(pack,0,.19,.23,.76,.11,.17,web,.04)
 box(pack,0,.19,.32,.2,.12,.04,steel,.01)
 box(pack,0,1.096,0,.34,.06,.06,web,.03)
 for(let s of [-1,1])box(pack,s*.14,1.04,0,.055,.13,.06,web)
 part(pack,new T.TorusGeometry(.083,.021,7,16),-.194,.675,.306,0xe53519)
 box(pack,0,.69,-.185,.64,.53,.15,orange,.071)
 for(let s of [-1,1])box(pack,0,.5+s*.16,-.262,.69,.065,.06,web)
 box(pack,0,.54,.224,.22,.17,.026,ivory)
 // Canopy patch and suspension lines on the harness.
 part(pack,new T.CircleGeometry(.079,16,0,Math.PI),0,.539,.24,0xd54d21)
 for(let s of [-1,0,1])box(pack,s*.035,.507,.241,.008,.087,.008,coal).rotation.z=-s*.78
 const kit=stand('case')
 box(kit,0,.49,-.8,1.4,.98,.8,0x364554,.05)
 box(kit,0,1,-.8,1.56,.075,.96,steel,.025)
 const drive=new T.Group();kit.add(drive);drive.position.set(0,1.04,-.78)
 box(drive,0,.26,0,.92,.51,.29,0xb97424,.065)
 for(let s of [-1,1]){
  box(drive,s*.387,.26,0,.09,.54,.33,coal,.024)
  box(drive,s*.25,.475,.16,.11,.093,.05,steel)
  box(drive,s*.125,.57,0,.046,.12,.062,coal)
 }
 box(drive,0,.637,0,.3,.054,.062,coal,.02)
 box(drive,0,.265,.15,.35,.18,.02,ivory)
 for(let i=-5;i<=5;i++)box(drive,i*.025,.26,.164,i%2?.014:.006,.115,.009,coal)
 const stations=[]
 for(const type of ['jam','broadcast']){
  const radio=type==='broadcast',g=stand(type,radio?0:Math.PI)
  const u=radio?1:-1
  g.position.x+=1.28
  box(g,0,.57,-1.2,1.38,1.14,.85,radio?0x53636a:0x515b44,.045)
  box(g,0,1.13,-1.2,1.5,.08,.97,steel)
  box(g,0,1.42,-1.2,1.21,.52,.7,coal,.04)
  box(g,-.14,1.435,-.845,.62,.28,.036,0x121b1e)
  const screen=light(g,-.14,1.46,-.82,.51,.13,0xe99736)
  for(let j=0;j<5;j++)light(g,-.33+j*.081,1.45,-.8,.015,.06+.01*j,0x263e47)
  const lamp=light(g,.46,1.58,-.831,.068,.056,0xff542a)
  stations.push({screen,lamp,type,index:props.at(-1).index})
  for(let j=0;j<7;j++)box(g,0,.34+j*.069,-.76,.94,.026,.065,coal)
  for(let s of [-1,1])tube(g,.38,1.41+s*.085,-.801,.053,.104,steel).rotation.x=1.57
  if(radio){
   const handset=box(g,-.66,1.34,-.73,.16,.43,.19,web,.055)
   handset.rotation.z=.18
   for(let k=0;k<5;k++)box(g,-.68,1.37+k*.025,-.629,.1,.011,.01,coal)
   part(g,new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(-.62,1.16,-.73),new T.Vector3(-.69,.61,-.55),new T.Vector3(-.37,.58,-.55),new T.Vector3(-.4,1.22,-.79)]),28,.018,6),0,0,0,coal)
   tube(g,-1.87,3,-1.84,.096,6,steel)
   const dish=new T.Group();g.add(dish);dish.position.set(-1.87,4.72,-1.84);dish.rotation.x=-.67
   const bowl=part(dish,new T.SphereGeometry(1.69,24,10,0,6.283,0,1.1),0,0,.63,ivory)
   bowl.rotation.x=-Math.PI/2;bowl.scale.y=.43;bowl.material.side=T.DoubleSide
   for(let s of [-1,1])tube(dish,s*.7,0,.65,.024,1.56,steel).rotation.z=s*1.15
   box(dish,0,0,.98,.23,.23,.48,coal)
   light(g,-1.87,6,-1.84,.17,.18,0xff4329)
  }else for(let j=-2;j<=2;j++){
   const h=1.9-.25*Math.abs(j)
   tube(g,j*.27,1.67+h/2,-1.33,.036,h,coal)
   tube(g,j*.27,1.77,-1.33,.063,.22,steel)
   tube(g,j*.27,1.67+h,-1.33,.048,.09,orange)
  }
  const q=task.steps[props.at(-1).index]
  p.roofs.get(q.building).props.push({x:g.position.x,z:q.z-u*1.2,w:1,d:.67,h:q.y+1.7,bottom:q.y,kind:'장비'})
 }
 return ()=>{
  for(const {g,type,index} of props){
   g.visible=!p.training&&(type!=='pack'||task.stage<=index)&&g.position.distanceToSquared(p)<10000
   if(type==='case')drive.visible=task.stage<=index
  }
  for(const {screen,lamp,index,type} of stations){
   const on=task.stage>index
   screen.material.color.setHex(on?0x56eab0:0xe99736)
   lamp.material.color.setHex(on?(type==='jam'&&task.jammed&&Math.sin(p.time*15)<0?0x293431:0x47ffaa):0xff4433)
  }
 }
}
