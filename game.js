import {tr} from './i18n/translate.cjs'
import {cinema} from './cinema'
import {extraction} from './extraction'
import {training} from './tutorial'
import {streetVisibility} from './visibility'
import {pavement} from './materials'
import {districts} from './districts'
import {gardens} from './gardens'
import {streets} from './streets'
import {cityLife} from './city-life'
import {soundscape} from './soundscape'
import {createChase} from './chase'
import {createPark} from './parkour'
import {atmosphere,endless,wrap} from './world'
import * as T from 'three'
import {city,arm} from './city'
const $=id=>document.getElementById(id)
const canvas=document.querySelector('canvas')
function startupFailure(text){
 const panel=$('startup')
 panel.hidden=false
 $('startupText').textContent=tr(text)
 panel.querySelector('a').hidden=false
 $('ui').inert=true
}
function loadRenderer(){
 try{
  return new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'})
 }catch{
  startupFailure('WebGL 2를 사용할 수 없습니다. 브라우저에서 그래픽 가속을 켜고 다시 시도해 주세요.')
  throw new Error("WebGL 2 unavailable")
 }
}
const R=loadRenderer()
let firstFrame=true
canvas.addEventListener('webglcontextlost',()=>{
 if(state==='play')pause()
 startupFailure('그래픽 연결이 끊겼습니다. 페이지를 다시 불러와 주세요.')
})
canvas.addEventListener('webglcontextrestored',()=>{
 $('startup').hidden=true
 $('ui').inert=false
})
const scene=new T.Scene(),cam=new T.PerspectiveCamera(74,1,.12,2000)
scene.background=new T.Color(0xb4d8ea);scene.fog=new T.FogExp2(0xb4d8ea,.00185)
const ambient=new T.HemisphereLight(0xfff8ed,0xb2cdfd,1.67)
scene.add(cam,ambient)
let sun=new T.DirectionalLight(0xffdcab,2.25);sun.position.set(6,5,-3);scene.add(sun)
let night={value:0},course=new T.Group(),infinite=new T.Group()
scene.add(course,infinite)
let {deck,blocks,win}=city(course,night),obstacle=endless(infinite,win,night)
let sky=atmosphere(scene,night,sun,ambient)
let sensitivity=1
try{sensitivity=T.MathUtils.clamp(+localStorage.lookSpeed||1,.3,2.5)}catch{}
const gripPoint=new T.Vector3(),gripRotation=new T.Quaternion(),gripAngles=new T.Euler(),cameraInverse=new T.Quaternion()
let hands=[arm(-1),arm(1)];cam.add(...hands)
const risers=hands.map((h,i)=>{
 let group=new T.Group()
 for(let k=-1;k<=1;k++){
  let strap=new T.Mesh(new T.BoxGeometry(k?.006:.027,1.55,.014),new T.MeshBasicMaterial({color:k?0xe4eddf:0x263140}))
  strap.rotation.z=k*.16;strap.position.set(k*-.12,.65,-.055);group.add(strap)
 }
 cam.add(group);return group
})
const path=[[1080,0,-10],[970,16,-20],[860,24,4],[750,4,19],[640,-19,10],[530,-23,-15],[420,0,-24],[310,20,-8],[210,4,4]]
function hoop([y,x,z]){
 let group=new T.Group();group.position.set(x,y,z);course.add(group)
 function band(r,t,c,len=2*Math.PI,a=0){
 let m=new T.Mesh(new T.TorusGeometry(r,t,6,64,len),new T.MeshBasicMaterial({color:c}))
 m.rotation.x=-Math.PI/2;m.rotation.z=a;group.add(m)
 }
 band(9,.64,0xff5613);band(8.34,.14,0xfff9cb)
 for(let i=0;i<4;i++)band(9,.68,0xffffe1,.23,i*Math.PI/2-.115)
 return group
}
const gates=path.map(hoop)
let dust=new Float32Array(360*6),geo=new T.BufferGeometry()
for(let i=0;i<dust.length;i+=6){
 let a=Math.random()*6.28,r=2+Math.random()*27
 dust[i]=dust[i+3]=r*Math.cos(a);dust[i+2]=dust[i+5]=r*Math.sin(a);dust[i+1]=Math.random()*100;dust[i+4]=dust[i+1]+1.35
}
geo.setAttribute('position',new T.BufferAttribute(dust,3))
let lines=new T.LineSegments(geo,new T.LineBasicMaterial({transparent:true,opacity:.25,depthWrite:false}));scene.add(lines)
let moreLines=lines.clone();scene.add(moreLines)
let crowded=false,scale=1,dirty=true,parkBuffer=false,saver=false,automatic=false
try{saver=localStorage.parkSaver==='1'}catch{}
function lightweight(){return saver||automatic}
function resize(){
 dirty=true
 cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()
 const pixels=parkBuffer?(lightweight()?480000:crowded?810000:1024000):2100000
 const ratio=Math.min(devicePixelRatio,parkBuffer?1:1.4,Math.sqrt(pixels/(innerWidth*innerHeight)))
 R.setDrawingBufferSize(innerWidth,innerHeight,ratio*(parkBuffer?1:scale))
}
window.onresize=resize;resize()
let cityAudio,ctx,wind,filter,muted=false,engine,thrust
function audio(){
 if(ctx){ctx.resume();return}
 if(!window.AudioContext)return
 try{ctx=new AudioContext()}catch{return}
 let b=ctx.createBuffer(1,ctx.sampleRate*4,ctx.sampleRate),arr=b.getChannelData(0)
 for(let i=0;i<arr.length;i++)arr[i]=Math.random()*2-1
 cityAudio=soundscape(ctx,b)
 let source=ctx.createBufferSource();source.buffer=b;source.loop=true
 filter=ctx.createBiquadFilter();wind=ctx.createGain();wind.gain.value=0
 source.connect(filter).connect(wind).connect(ctx.destination);source.start()
 engine=ctx.createOscillator();engine.type='triangle'
 thrust=ctx.createGain();thrust.gain.value=0
 engine.connect(thrust).connect(ctx.destination);engine.start()
}
function tone(freq,end,duration=.22){
 if(!ctx||muted)return
 let o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime
 o.frequency.value=freq;o.frequency.exponentialRampToValueAtTime(end,t+duration)
 g.gain.value=.105;g.gain.exponentialRampToValueAtTime(.0001,t+duration)
 o.connect(g).connect(ctx.destination);o.start();o.stop(t+duration)
}
$('sound').onclick=()=>{muted=!muted;$('waves').style.display=muted?'none':'';$('sound').style.opacity=muted?.55:1;tone(580,820)}
$('full').onclick=async()=>{
 try{
  if(document.fullscreenElement)await document.exitFullscreen()
  else await document.documentElement.requestFullscreen()
 }catch{flash('이 브라우저에서는 전체 화면을 사용할 수 없습니다')}
}

let state='menu',x=0,y=1200,z=0,v=0,vx=0,vz=0,n=0,hits=0,t=0,peak=0,chute=false,opened=0,flail=0,dive=0,keys={},message=0,show=false
let park=false,mode=0,autoLook=false
let free=false,gear=0,weather=0,yaw=0,pitch=-1.51,travel=0,landing=0,roof=0,drag=false,level=false
let tau=0,last=performance.now(),frames=0,elapsed=0,slow=0
const down=(a,b)=>+(keys[a]||keys[b]||false),clamp=T.MathUtils.clamp
const absolute=new T.Vector3(),modes=['자유낙하','낙하산','패러글라이더','제트팩']
const district=new T.Group()
scene.add(district)
let runner=createPark(district,win,night,tone,flash)
let scenery=cityLife(district,runner)
let chase=createChase(district,runner,tone)
const practice={runner,scenery,chase},town=new T.Group()
scene.add(town)
const courier=createPark(town,win,night,tone,flash,true),squad=createChase(town,courier,tone)
const downtown=streets(town,courier,squad,tone,flash),pedestrians=cityLife(town,courier)
gardens(town,courier,night);districts(town,courier);pavement(town,courier.roofs)
const selectStreets=streetVisibility(town)
const flight=extraction(town,downtown.task)
const renderCity=cinema(R,scene,cam,sky,night)
const accents=new Set()
for(const mesh of town.children){
 if(mesh.isInstancedMesh&&mesh.material.isMeshBasicMaterial&&!mesh.material.map&&!mesh.material.transparent&&mesh.material.color.getHex()===0xffffff)accents.add(mesh.material)
}
let story=false,photo=false,tutorial=false,rankName="normal",hard=false,hints=true,real=false
try{
 const pref=JSON.parse(localStorage.freefallOptions)
 rankName=["easy","normal","hard"].includes(pref.rank)?pref.rank:pref.hard?"hard":"easy";real=!!pref.real;hints=pref.hints!==false
}catch{}
const trainingKey='freefall.training.completed'
let trained=!!downtown.task.saved
try{trained=trained||localStorage.getItem(trainingKey)==='yes'}catch{}
const lesson=training(courier,squad,(a,b,d)=>{
 autoLook=false
 if(!d){turnTime=0;yaw=a;pitch=b}else faceWall(a,b,d)
},()=>{
 trained=true
 try{localStorage.setItem(trainingKey,'yes')}catch{}
 choose(3);reset()
})
function preferences(save=false){
 hard=rankName==="hard"
 runner.normal=tutorial||rankName==="normal"
 runner.hard=hard&&!tutorial
 runner.realistic=real&&!tutorial
 downtown.ops.drain.setRealistic(real&&!tutorial)
 for(const material of accents)material.color.set(real?0xb3a795:0xffffff)
 document.body.toggleAttribute('data-quiet',!hints&&!tutorial)
 document.body.toggleAttribute('data-hard',runner.hard)
 document.body.toggleAttribute('data-tutorial',tutorial)
 for(const [id,on] of Object.entries({easy:rankName==="easy",normal:rankName==="normal",hard,hints,real}))$(id).setAttribute('aria-pressed',String(on))
 $('hints').textContent=tr('키 힌트 '+(hints?'ON':'OFF'))
 $('real').textContent='Realistic '+(real?'ON':'OFF')
 if(save)try{localStorage.freefallOptions=JSON.stringify({rank:rankName,hints,real})}catch{}
 settings(false);dirty=true
}
for(const rank of ["easy","normal","hard"])$(rank).onclick=()=>{rankName=rank;preferences(true)}
$('real').onclick=()=>{real=!real;preferences(true)}
$('hints').onclick=()=>{hints=!hints;preferences(true)}
function setPhoto(value){
 photo=value;keys={}
 document.body.toggleAttribute('data-photo',value)
}
let pursuit=true,enemyCount=4,difficulty=1
try{
 const pref=JSON.parse(localStorage.parkChase)
 if(typeof pref.enabled==='boolean')pursuit=pref.enabled
 if(Number.isInteger(pref.count))enemyCount=clamp(pref.count,1,12)
 if(Number.isInteger(pref.difficulty))difficulty=clamp(pref.difficulty,0,2)
}catch{}
const levels=[...$('levels').children]
function settings(save=true){
 const count=!tutorial&&pursuit?enemyCount:0,rank=hard?2:difficulty
 if(practice.chase.count!==count||practice.chase.difficulty!==rank)practice.chase.configure(count,rank)
 if(crowded!==(chase.count>7)){crowded=chase.count>7;if(parkBuffer)resize()}
 $('toggle').textContent=tr(pursuit?'추격자 켜짐':'추격자 꺼짐')
 $('toggle').classList.toggle('selected',pursuit)
 $('toggle').setAttribute('aria-pressed',String(pursuit))
 $('count').textContent=tr((pursuit?enemyCount:0)+'명')
 $('less').disabled=!pursuit||enemyCount<=1
 $('more').disabled=!pursuit||enemyCount>=12
 levels.forEach((button,i)=>{
  button.disabled=!pursuit;button.classList.toggle('selected',i===difficulty)
  button.setAttribute('aria-pressed',String(i===difficulty))
 })
 if(save)try{localStorage.parkChase=JSON.stringify({enabled:pursuit,count:enemyCount,difficulty})}catch{}
 dirty=true
}
$('toggle').onclick=()=>{pursuit=!pursuit;settings()}
$('less').onclick=()=>{enemyCount=Math.max(1,enemyCount-1);settings()}
$('more').onclick=()=>{enemyCount=Math.min(12,enemyCount+1);settings()}
levels.forEach((button,i)=>button.onclick=()=>{if(i!==difficulty){if(i===2&&enemyCount===4)enemyCount=8;difficulty=i;settings()}})
settings(false)
const dots=squad.actors.map(()=>{
 const el=document.createElementNS('http://www.w3.org/2000/svg','circle')
 el.setAttribute('r','1.15');$('dots').append(el);return el
})
function lookout(){
 const pipe=runner.pipe
 const active=park&&!tutorial&&(story||pursuit)&&!!pipe
 $('lookout').classList.toggle('open',active)
 if(!active)return
 const r=pipe.roof,scale=13/r.size
 let n=0
 for(const a of chase.actors){
  if(a.state==='wait'||a.state==='standby'||a.state==='drive'||a.state==='miss'||a.police||(a.roof!==r&&!(a.state==='leap'&&a.next===r)))continue
  const dx=(a.x-r.x)*scale,dz=(a.z-r.z)*scale
  let dot=dots[n++]
  dot.setAttribute('cx',clamp(dx*pipe.w-dz*pipe.u,-13,13))
  dot.setAttribute('cy',clamp(dx*pipe.u+dz*pipe.w,-13,13))
 }
 for(let i=0;i<dots.length;i++)dots[i].style.display=i<n?'':'none'
 caption('warning',n?'위에 '+n+'명 · 진입 시 2.5초 보호':'옥상에 적 없음')
}
let turn=0,turnTime=0,turnPitch=0
function faceWall(angle,target,duration){
 autoLook=false;turn=Math.atan2(Math.sin(angle-yaw),Math.cos(angle-yaw))
 turnTime=duration;turnPitch=target
}
const options=[...$('choices').children],conditions=[...$('weather').children]

function setWeather(index){
 weather=index;dirty=true;sky.set(index,free,park)
 if(park)scene.fog.density=lightweight()?.011:weather===4?.006:.0076
 conditions.forEach((el,i)=>el.classList.toggle('selected',i===index))
 $('weatherNow').textContent=conditions[index].textContent+'　T'
}
function choose(value){
 mode=+value;tutorial=mode===4;story=mode===3||tutorial;park=mode===2||story||tutorial;free=mode===1
 runner=story?courier:practice.runner;scenery=story?pedestrians:practice.scenery;chase=story?squad:practice.chase
 preferences()
 document.body.toggleAttribute('data-story',story)
 const save=downtown.task.saved
 $('label').textContent=tr(tutorial?'연습 시작 ↗':story?(save&&save.stage<downtown.task.steps.length?'계속하기 ↗':'임무 시작 ↗'):'뛰어내리기 ↘')
 $('fresh').hidden=tutorial||!story||!save
 $('fresh').textContent=tr('처음부터')
 $('heading').textContent=tutorial?'TRAINING':story?'LOCKDOWN':'FREEFALL'
 crowded=chase.count>7
 document.body.toggleAttribute('data-park',park)
 if(park!==parkBuffer){
  parkBuffer=park;scale=1;slow=frames=elapsed=0
  resize()
 }
 options.forEach((el,i)=>el.classList.toggle('selected',i===mode))
 $('tag').textContent=story?'':park?'03   /   ROOFTOP   +1,200 M':free?'02   /   ENDLESS   ∞':'01   /   SKYLINE   +1,200 M'
 $('desc').textContent=''
 setWeather(weather)
}
options.forEach((el,i)=>el.onclick=()=>choose(i))
conditions.forEach((el,i)=>el.onclick=()=>setWeather(i))
// Chase page links preselect a mode. Only the Start button begins a run.
const modeLink = globalThis.location?.hash
weather=5;choose(modeLink==='#story'?3:modeLink==='#parkour'?2:trained?3:4)
function capture(){
 if(document.pointerLockElement||state!=='play')return
 try{document.body.requestPointerLock()?.catch(()=>flash('마우스를 드래그해 둘러보세요'))}catch{}
}
document.addEventListener('mousedown',e=>{
 if(state==='play'&&!e.target.closest('button')){drag=true;capture()}
})
document.addEventListener('mouseup',()=>drag=false)
document.addEventListener('mousemove',e=>{
 if(story&&runner.car)return
 if(state!=='play'||(!document.pointerLockElement&&!drag))return
 autoLook=false;yaw-=e.movementX*.0058*sensitivity
 level=false
 pitch=clamp(pitch-e.movementY*.0058*sensitivity,-1.569,1.54)
})
document.addEventListener('pointerlockchange',()=>{
 if(!document.pointerLockElement&&state==='play')pause()
})
function live(){
 $('home').removeAttribute('data-paused');state='play';document.body.className='live';last=performance.now();audio();capture()
 // Do not count menu shader compilation or the pause interval as gameplay.
 resetSample()
}
function clear(){
 courier.training=null
 document.body.removeAttribute("data-flight")
 flight.reset()
 setPhoto(false)
 x=z=v=vx=vz=n=hits=t=peak=opened=flail=dive=message=gear=yaw=landing=roof=travel=0
 pitch=-1.51;y=1200;chute=false;keys={};drag=level=false
 $('impact').style.opacity=0
}
$('fresh').onclick=()=>{
 if($('fresh').textContent===tr('처음부터')){$('fresh').textContent=tr('기록 지우고 시작');return}
 downtown.task.clear();reset()
}
function reset(){
 clear()
 if(park){runner.reset();chase.reset();turnTime=0;autoLook=!story;pitch=story?-.19:-1.08;if(story){downtown.reset();if(!tutorial)downtown.task.restore();x=runner.x;y=runner.y;z=runner.z;if(!tutorial){const q=downtown.task.guide(downtown.task.target());yaw=Math.atan2(x-q.x,z-q.z)}}}
 if(tutorial){lesson.start();({x,y,z}=runner)}
 live();tone(340,60,.65)
}
function panel(tag,title,desc,label){
 dirty=true
 $('home').toggleAttribute('data-paused',state==='pause')
 document.body.className='';$('tag').textContent=tag;$('heading').textContent=title;$('desc').innerHTML=tr(desc);$('label').textContent=tr(label)
 keys={};drag=false;document.exitPointerLock?.()
}
$('home').onclick=()=>{
 clear();runner.reset();chase.reset();if(story)downtown.reset();state='menu';document.body.className='menu';$('heading').textContent='FREEFALL';$('label').textContent=tr('뛰어내리기 ↘');choose(mode)
}
function pause(){
 setPhoto(false)
 if(state==='play'){
  state='pause'
  panel(park?'ROOFTOP   /   '+runner.visited.size+' ROOFS':free?'ENDLESS   /   '+Math.floor(travel)+' M':'SKYLINE   /   '+Math.ceil(y)+' M','PAUSED',
  '','계속하기 ▶')
 }else if(state==='pause')live()
}
function start(){if(state==='pause')live();else if(state!=='landing')reset()}
$('start').onclick=start
function flash(str){if(!hints&&!tutorial&&/(?:[QZBE]|Shift|Space)(?:\s|$|로|를)/i.test(str))return;$('flash').textContent=tr(str);message=t+1.1}
function equip(next){
 if(!free){
  if(next!==1||chute)return
  if(y>200){flash('고도 200m부터 펼칠 수 있습니다');return}
 }else if(gear===next)next=0
 gear=next;chute=gear===1||gear===2;opened=t
 level=gear>=2&&pitch<-.9
 tone(gear===3?100:230,gear===3?520:55,.5);flash(modes[gear])
}
window.onkeydown=e=>{
 let k=e.code
 if(e.target.closest?.('#language, #guide'))return
 if(k==='Space'||k.startsWith('Arrow'))e.preventDefault()
 if(e.repeat)return
 if(k==='BracketLeft'||k==='BracketRight'){
  sensitivity=clamp(sensitivity+(k==='BracketLeft'?-.1:.1),.3,2.5)
  try{localStorage.lookSpeed=sensitivity}catch{}
  flash('시점 감도 '+Math.round(sensitivity*100)+'%');return
 }
 if(k==='KeyV'&&park){
  saver=!lightweight();automatic=false;slow=0
  resetSample()
  try{localStorage.parkSaver=saver?'1':'0'}catch{}
  resize();setWeather(weather)
  flash(saver?'저사양 모드 켜짐':'저사양 모드 꺼짐')
 }
 if(k==='KeyH'&&story&&state==='play'){setPhoto(!photo);return}
 if(k==='KeyM')$('sound').click()
 if(k===(park?'KeyG':'KeyF'))$('full').click()
 if(k==='KeyT')setWeather((weather+1)%conditions.length)
 if(k==='KeyP'||(k==='Escape'&&state==='play')){pause();return}
 if(state==='flight')return
 if(k==='KeyR'){reset();return}
 if(photo)return
 if(k==='Space'&&state!=='play'){start();return}
 if(state!=='play')return
 if(k==='KeyC'){turnTime=0;yaw=0;pitch=park?-.29:-1.51;level=autoLook=false}
 if(park){
  if(k==='Space')runner.jump()
  if(k==='KeyF'&&!runner.ground)runner.rollReady=.55
  if(k==='KeyQ'&&runner.pipe)runner.release()
  keys[k]=true;return
 }
 if(k==='KeyE')equip(1)
 if(free&&k==='KeyG')equip(2)
 if(free&&k==='KeyJ')equip(3)
 if(free&&k==='KeyQ')equip(0)
 keys[k]=true
}
window.onkeyup=e=>keys[e.code]=false
window.onblur=()=>{keys={};if(state==='play')pause()}
function impact(height){
 roof=height;y=height;landing=0;state='landing';document.body.className='live landing'
 document.exitPointerLock?.();keys={};tone(v<10?125:85,28,v<10?.25:.8)
}
function finish(){
 state='end'
 if(park){
  if(story){panel('LOCKDOWN    /    '+downtown.task.stage+' GOALS','RETRY',runner.dead,'이어하기 ↗');return}
  panel('ROOFTOP   /   '+t.toFixed(1)+' S','GAME OVER',runner.dead+(runner.dead.includes('체포')?'':' · 사망')+'<br>방문 옥상 '+runner.visited.size+'개　·　등반 '+runner.climbs+'회　·　생존 '+t.toFixed(1)+'초','다시 도전 ↻')
  tone(114,38,.62);return
 }
 let ok=v<10,dist=Math.round(Math.hypot(x,z)),score=hits*100+(ok?Math.max(0,300-dist*12):0)
 let best=score;try{best=Math.max(score,Number(localStorage.skybest)||0);localStorage.skybest=best}catch{}
 panel('SCORE  '+score+'    /    BEST  '+best,ok?'LANDED':'RETRY',(!ok?'충격으로 중상 · 200m에서 E를 누르세요.':roof?'옥상에 안전하게 착륙했습니다.':dist<=21?'착륙 지점 도착 · 중심에서 '+dist+'m':'착륙 지점 밖 · 중심에서 '+dist+'m')+'<br>링 '+hits+' / 9 &nbsp; · &nbsp; 최고 '+Math.round(peak*3.6)+' km/h &nbsp; · &nbsp; '+t.toFixed(1)+'초','다시 뛰기 ↻')
 tone(ok?520:120,ok?1040:35,.7)
}

function settle(dt){
 let ok=v<10,before=landing
 landing+=dt
 if(!ok){
  if(before<.48&&landing>=.48)tone(85,33,.35)
  $('impact').style.opacity=.74+.2*Math.cos(landing*8)
 }
 if(landing>(ok?1.65:2.65))finish()
}
function step(dt){
 t+=dt
 if(level)pitch+=(-.32-pitch)*dt*5
 let dx=down('KeyD','ArrowRight')-down('KeyA','ArrowLeft'),dz=down('KeyS','ArrowDown')-down('KeyW','ArrowUp')
 const shift=down('ShiftLeft','ShiftRight')
 if(park){
  let was=runner.pipe,priorKick=runner.kick
  runner.step(dt,dx,dz,shift,keys,yaw)
  if(tutorial){lesson.update(dt,keys);if(!tutorial)return}
  if(story&&runner.car){yaw=runner.car.angle;pitch=-.08;turnTime=0}
  if(autoLook)pitch=-1.08+.79*Math.min(1,t/1.65)**2
  if(runner.pipe&&!was)faceWall(Math.atan2(runner.pipe.u,runner.pipe.w),.16,.32)
  else if(runner.kick>priorKick)faceWall(Math.atan2(-runner.kx,-runner.kz),-.27,.34)
  else if(was&&!runner.pipe)faceWall(yaw,-.29,.22)
  if(turnTime>0){
   const fraction=Math.min(1,dt/turnTime)
   yaw+=turn*fraction;turn*=1-fraction;pitch+=(turnPitch-pitch)*fraction;turnTime-=dt
  }
  ;({x,y,z,v,vx,vz}=runner)
  const fallen=runner.down,grip=runner.hold
  if(story&&!runner.dead){
   downtown.step(dt)
   if(downtown.task.done){
    state='flight';document.body.setAttribute('data-flight','');keys={};flight.start(cam);return
   }
  }
  if(!tutorial&&!runner.dead&&!runner.under)chase.step(dt)
  if((!fallen&&runner.down)||(!grip&&runner.hold)){
   const a=runner.attacker
   faceWall(Math.atan2(x-a.x,z-a.z),runner.hold?.27:-.12,.16)
  }
  if(runner.dead){v=Math.max(v,15);impact(y)}
  return
 }
 let f=!gear&&keys.Space?1:0,d=!f&&!gear&&shift?1:0
 flail+=(f-flail)*dt*7;dive+=(d-dive)*dt*5
 let terminal=free?100+55*dive-58*flail:55+27*dive-22*flail
 let glide=shift&&(free||y>28)?24:7
 if(gear===3)v+=dt*clamp((shift*80-(keys.Space?80:0)-v)*4,-95,95)
 else if(gear===2)v+=dt*clamp(((shift?14:3.5)-v)*2,-42,42)
 else if(chute)v+=dt*clamp((glide-v)*2.6,-47,47)
 else v+=dt*(free?22+12*dive:9.81)*(1-v*Math.abs(v)/(terminal*terminal))
 peak=Math.max(peak,v)
 let speed=gear===3?112:gear===2?54:chute?(free?25:15):free?65:29-5*dive
 if(gear===2){dz=-.84+dz*.54;dx*=.79}
 speed/=Math.max(1,Math.hypot(dx,dz))
 let c=Math.cos(yaw),s=Math.sin(yaw),response=gear===2?1.6:3.8
 vx+=((dx*c+dz*s)*speed-vx)*dt*response
 vz+=((dz*c-dx*s)*speed-vz)*dt*response
 let ox=x,oz=z,oy=y
 x+=vx*dt;z+=(t<.8?Math.min(vz,0):vz)*dt-Math.max(0,1-t/1.6)*dt*6
 y-=v*dt;travel+=Math.max(0,v*dt)
 if(free){
  // Steer around upper and lower faces before reaching a floating tower.
  let wall=obstacle(x,y,z,15)
  if(wall){
   let a=wrap(x,1800)-wall.x,b=wrap(z,1800)-wall.z
   let ax=Math.abs(a)-wall.w,az=Math.abs(b)-wall.d
   let force=clamp((15-Math.max(ax,az))/12,0,1)
   if(ax>az){
    x+=Math.sign(a)*force*dt*12
    if(vx*a<0){vx*=1-force*dt*14;vz+=(Math.sign(b)||1)*force*dt*135}
   }else{
    z+=Math.sign(b)*force*dt*12
    if(vz*b<0){vz*=1-force*dt*14;vx+=(Math.sign(a)||1)*force*dt*135}
   }
  }
  let block=obstacle(x,y,z),near=block||obstacle(x,y-Math.sign(v)*80,z)
  if(near){
   let a=wrap(x,1800)-near.x,b=wrap(z,1800)-near.z
   let ax=near.w-Math.abs(a),az=near.d-Math.abs(b)
   let push=block?Infinity:dt*120
   if(ax<az){x+=(Math.sign(a)||1)*Math.min(ax+.001,push);vx=0}
   else{z+=(Math.sign(b)||1)*Math.min(az+.001,push);vz=0}
  }
  return
 }
 x=clamp(x,-834,834);z=clamp(z,-834,834)
 let block=blocks.get(Math.round(x/80)*100+Math.round(z/80))
 if(block&&Math.abs(x-block.x)<block.w&&Math.abs(z-block.z)<block.d){
  let top=block.h
  if(Math.abs(x-block.x)<8&&Math.abs(z-block.z)<12)top+=5.5
  if(y<=top){
   if(oy>=top){impact(top);return}
   if(Math.abs(ox-block.x)>=block.w){x=ox;vx=0}
   else if(Math.abs(oz-block.z)>=block.d){z=oz;vz=0}
   else{x=ox;z=oz;vx=vz=0}
  }
 }
 if(n<9&&y<=path[n][0]){
 let [,a,b]=path[n]
 if(Math.hypot(x-a,z-b)<=8.35){hits++;flash('통과  +100');tone(600+hits*40,1250)}
 else{flash('링을 놓쳤습니다');tone(170,100)}
 gates[n++].visible=false
 }
 if(y<=0)impact(0)
}
let lastHUD='',lastReadout=-1
function caption(id,str){
 str=tr(str)
 let el=$(id)
 if(el.textContent!==str)el.textContent=str
}
const sight=new T.Frustum(),perspective=new T.Matrix4(),bounds=new T.Sphere(new T.Vector3(),2.2)
function onScreen(x,y,z,radius=2.2){
 bounds.radius=radius
 bounds.center.set(x,y+1,z)
 return sight.intersectsSphere(bounds)
}
let deltaView=.016
function view(){
 let menu=state==='menu',j=flail*Math.sin(12*t),p=chute?Math.exp(-2*(t-opened)):0
 let endless=free&&!menu,land=state==='landing'||state==='end',ok=v<10
 let speed=Math.hypot(v,vx,vz)
 district.visible=park&&!story;town.visible=story;course.visible=!endless&&!park;infinite.visible=endless
 sky.cycle(menu?(story&&weather===5?11+Math.sin(tau*.15)*1.7:tau):t,park,lightweight(),story&&!!runner.inside,story)
 if(story){
  const altitude=T.MathUtils.smoothstep(runner.y,28,142)
  const groundFog=weather===5?scene.fog.density:lightweight()?.011:weather===4?.006:.0076
  scene.fog.density=groundFog*(1-altitude*.47)
  downtown.hour=sky.hour;if(menu){runner.time=tau;downtown.step(0)}}

 if(cityAudio)cityAudio((park||sky.rain>.01)&&state==='play'&&!photo&&!muted,t,runner,chase,yaw,sky.rain,story&&runner.inside,park)
 deck.visible=menu||t<.78
 absolute.set(x,y,z)
 if(endless)cam.position.set(wrap(x,1800),wrap(y,1800),wrap(z,1800))
 else cam.position.set(x,y+1.6*(1-Math.min(1,Math.max(0,y-roof)/8)),z)
 if(park&&menu){
  if(story)cam.position.set(-81,54,59)
  else cam.position.set(11,1231,22)
  cam.rotation.set((story?-.32:-.61)+.015*Math.sin(tau),story?-1.06:-.23,0,'YXZ')
 }
 else if(menu){cam.position.set(0,1200,-.85);cam.rotation.set(-1.04+.012*Math.sin(tau*.65),.22,.08,'XYZ')}
 else{
 cam.position.z-=.85*Math.exp(-t*2)
 let tilt=pitch+.47*Math.exp(-t*2)+.27*p+.017*Math.sin(t*3)+j*.046+vz*.002
 let bank=.08*Math.exp(-t*3)-(vx*Math.cos(yaw)-vz*Math.sin(yaw))*.005+j*.065+.008*Math.sin(t*5)
 if(park){
  const stride=runner.ground?Math.min(1,speed/10):0
  cam.position.set(x,y+1.65-runner.dip-.82*runner.crouch+stride*Math.sin(runner.bob)*.057,z)
  tilt=pitch-.19*runner.crouch-.12*Math.sin(runner.grab*Math.PI)-.15*runner.dip+.007*stride*Math.cos(runner.bob)
  bank=-.14*runner.crouch+runner.shock*runner.side*Math.sin(runner.bump*9.52)+.012*stride*Math.sin(runner.bob*.5)-(vx*Math.cos(yaw)-vz*Math.sin(yaw))*.003
 }
 if(park&&runner.roll){
  const u=1-runner.roll/.68
  tilt-=Math.PI*2*u*u*(3-2*u)
  bank+=.29*Math.sin(u*Math.PI)
 }
 if(park&&runner.down){
  const u=runner.down,drop=T.MathUtils.smoothstep(u,0,.39)*(1-T.MathUtils.smoothstep(runner.rising,0,.32))
  cam.position.y=y+1.64-1.18*drop+.14*Math.sin(22*u)*Math.exp(-4*u)
  tilt+=.32*drop+.29*Math.sin(21*u)*Math.exp(-5*u)
  bank+=runner.side*(1.07*drop+.49*Math.sin(u*13)*Math.exp(-2.9*u))
 }
 if(park&&!land)$('impact').style.opacity=runner.down?.19+.53*Math.exp(-runner.down*5)+runner.hold:0
 if(land&&park&&runner.hold){
  cam.position.y=y+.45
  bank+=.09*Math.sin(23*landing)*Math.exp(-3*landing)
 }else if(land&&park&&runner.landedFatal){
  // Anchor the camera above the actual contact surface throughout the impact.
  const u=landing,shock=Math.exp(-5*u),roll=1-Math.exp(-3.5*u)
  cam.position.set(x,roof+.38+1.22*Math.exp(-13*u)+.52*Math.abs(Math.sin(9*u))*Math.exp(-2.8*u),z)
  tilt=tilt*(1-roll)-.2*roll+.48*Math.sin(24*u)*shock
  bank+=1.39*roll+.36*Math.sin(32*u)*shock
 }else if(land&&park&&runner.dead==='추락'){
  cam.position.set(x,y-Math.min(110,landing*36),z)
  tilt=-1.35+(tilt+1.35)*Math.exp(-3*landing)
  bank+=landing*1.5
 }else if(land){
  let u=landing,bend=1-Math.exp(-4*u),bounce=Math.sin(10*u)*Math.exp(-3*u)
  cam.position.y=roof+(ok?1.6-1.05*bounce:.48+1.12*Math.exp(-10*u)+.75*Math.abs(Math.sin(8*u))*Math.exp(-2*u))
  let slide=(ok?.15:.38)*bend
  cam.position.x+=vx*slide-Math.sin(yaw)*bend*(ok?1:4)
  cam.position.z+=vz*slide-Math.cos(yaw)*bend*(ok?1:4)
  tilt=tilt*(1-bend)-.18*bend+(ok?-.49:1.35)*bounce
  bank=ok?.12*bounce:7.66*(1-Math.exp(-2.5*u))+.23*bounce
 }
 if(story&&runner.car){
  cam.position.y=1.39;tilt=-.066;bank=0
 }else if(story&&runner.under){
  cam.position.y=-5.43-(runner.hidden?.63:0);downtown.ops.drain.draw(yaw,pitch)
 }else if(story&&runner.crash){
  bank+=runner.crash*.32*Math.sin(t*40);tilt+=runner.crash*.23*Math.sin(t*31)
 }
 cam.rotation.set(tilt,yaw,bank,'YXZ')
 }
 if(story)flight.view(cam,runner,menu)
 sky.update(cam,menu?tau:t,menu?cam.position:absolute)
 let fov=menu?74:74+(free?Math.min(34,speed*.245):Math.min(88,speed)*.29)*(land?Math.exp(-4*landing):1)+j*.9
 cam.fov=flight.playing?flight.fov:fov;cam.updateProjectionMatrix();cam.updateMatrixWorld()
 if(park){sight.setFromProjectionMatrix(perspective.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));runner.onScreen=onScreen}
 if(story){
  if(!runner.under)selectStreets(sight,cam.position)
  downtown.draw(deltaView,lightweight(),yaw,menu)
 }
 if(park&&!runner.under){runner.update(lightweight());scenery(menu?tau:t,lightweight()||crowded,night.value>.65);chase.draw(!menu)}
 if(park&&runner.pipe)cameraInverse.copy(cam.quaternion).invert()
 hands.forEach((h,i)=>{
 let s=i*2-1,a=cam.aspect*Math.tan(fov*Math.PI/360),b=Math.tan(fov*Math.PI/360)
 h.visible=!menu&&!photo&&!runner.car&&!flight.playing
 let lift=land?-.68*Math.min(landing,1)+.22*Math.sin(landing*9):gear===2?.33:chute?.23:gear===3?.1:0
 h.position.set(s*(a*.49+.045*Math.sin(4*t+i)+.09*j),b*(-.36+.1*Math.sin(t*5+i)+.19*j+lift-.14*dive),-.68)
 h.rotation.set(-.35+j*.4,s*.25,s*(.29+.12*Math.sin(4*t)+j*.64))
 if(park&&!menu){
  let swing=Math.sin(runner.bob*.5)*s
  if(runner.canopy){
   h.position.set(s*a*.34,b*.01,-.63);h.rotation.set(-.06,s*.51,s*.26)
  }else if(runner.pipe){
   h.rotation.z=s*.4
  }else if(runner.down||runner.roll){
   const guard=runner.down?1:Math.sin(Math.PI*runner.roll/.68)
   h.position.set(s*a*(.36-.14*guard),b*(-.49+.31*guard),-.65)
   h.rotation.set(-.95*guard,s*.28,s*(.6+.72*guard))
  }else if(runner.ground||runner.vault){
   let reach=Math.sin(runner.vault/.32*Math.PI)
   h.position.set(s*a*(.38-.11*reach),b*(-.52+.065*swing+.22*reach+.1*runner.crouch),-.71+.1*swing)
   h.rotation.z=s*(.58+.72*runner.crouch)
  }
 }
 const hand=h.userData
 const curl=park?(runner.pipe?runner.grab*.94:runner.canopy?.95:runner.down||runner.roll?.7:runner.vault?.07:runner.ground?(runner.sprint?.77:.39):.09):chute?.93:.12
 if(!hand.pos||menu){hand.pos=h.position.clone();hand.rot=h.quaternion.clone();hand.curl=curl}
 else {
  const blend=1-Math.exp(-deltaView*16)
  hand.pos.lerp(h.position,blend);hand.rot.slerp(h.quaternion,blend)
  hand.curl+=(curl-hand.curl)*blend
  h.position.copy(hand.pos);h.quaternion.copy(hand.rot)
 }
 if(park&&runner.pipe){
  const q=runner.pipe,f=T.MathUtils.smoothstep(runner.grab,i*.15,.8+i*.15)*(1-T.MathUtils.smoothstep(runner.mantle,.05,.62))
  // Slow, alternating reaches along the shaft. Camera yaw never enters the pose.
  const phase=(runner.handCycle||0)*Math.PI*2+i*Math.PI
  const reach=.5+.5*Math.cos(phase),lift=.195*Math.sin(phase)
  const height=Math.min(runner.y+1.59,q.h+.63)+lift
  const radius=.154+.048*reach
  gripPoint.set(q.x+q.u*radius+s*q.w*.15,height,q.z+q.w*radius-s*q.u*.15)
  gripPoint.sub(cam.position).applyQuaternion(cameraInverse)
  gripRotation.setFromEuler(gripAngles.set(-.16+lift*.47,Math.atan2(q.u,q.w)+s*(.73-.1*reach),s*.22,'YXZ')).premultiply(cameraInverse)
  h.position.lerp(gripPoint,f);h.quaternion.slerp(gripRotation,f)
 }
 if(h.visible)hand.pose(hand.curl)
 risers[i].visible=!photo&&!menu&&(park?runner.canopy:chute&&(!land||landing<.16));risers[i].position.copy(h.position)
 risers[i].rotation.z=gear===2?-s*.38:0
 })
 lines.scale.y=moreLines.scale.y=free?1+Math.max(0,v-60)*.009:1
 lines.visible=!menu&&!land&&v>15;lines.material.opacity=Math.min(.42,(v-15)*.006)
 lines.position.set(cam.position.x,cam.position.y+(-50+wrap((1200-y)/lines.scale.y-50,100))*lines.scale.y,cam.position.z)
 moreLines.visible=lines.visible;moreLines.position.set(lines.position.x,lines.position.y-100*lines.scale.y,lines.position.z)
 gates.forEach((g,i)=>{g.visible=i>=n&&i<n+3})
 if(ctx){
 const rotorSound=story&&!muted&&(state==='play'||state==='flight')&&flight.volume>0
 engine.frequency.setTargetAtTime(rotorSound?64+Math.sin(t*6)*3:68+speed*1.2+3*Math.sin(t*16),ctx.currentTime,.06)
 thrust.gain.setTargetAtTime(rotorSound?.069*flight.volume*(1+.56*Math.sin(t*83)):state==='play'&&gear===3&&!muted?.065:0,ctx.currentTime,.08)
 wind.gain.setTargetAtTime((rotorSound?.24*flight.volume*(1+.7*Math.sin(t*83)):0)+(state==='play'&&!photo&&!muted?.042+Math.min(speed,105)*.007+p*.48+(weather===2?.115:0):0),ctx.currentTime,.08)
 filter.frequency.setTargetAtTime(230+speed*14+flail*300+120*Math.sin(t*4)+(weather===2?700:0),ctx.currentTime,.07)
 }
 if(state!=='play')return
 if(!park&&weather===5)caption('weatherNow',sky.label+'　T')
 lookout()
 let risk=chase.distance
 let hud='<b>'+Math.ceil(free?travel:y)+'</b> m<br><b>'+Math.round(speed*3.6)+'</b> km/h<br>'+(park?'방문 옥상　'+runner.visited.size+(!pursuit&&!story?'<br>자유 연습':'<br><span style="color:'+(risk<14?'#ff9274':'#ffcfad')+'">추격자　'+(risk<90?Math.ceil(risk)+' m':'—')+'</span>'):free?'누적 낙하　'+(v<-.3?'↑':v>.3?'↓':'–')+Math.abs(v).toFixed(0)+' m/s':'링 &nbsp; '+hits+' / 9')
 if(story)hud=Math.round(speed*3.6)+' km/h'+(risk<30?'　추격 '+Math.ceil(risk)+'m':'')
 if(story&&runner.car)hud='<b>'+Math.round(speed*3.6)+'</b> km/h<br>순찰차 · '+(runner.car.speed<0?'후진':'주행')+'<br>내구도 '+Math.ceil(100-(runner.car.damage||0))+'%'
 else if(story&&runner.under)hud='하수도　−7m<br>발소리 '+runner.noise+' m'
 else if(park&&runner.pack&&!runner.canopy)hud+='<br>낙하산 '+(runner.hard||runner.normal?'수동':'자동')+(hints?' · B':'')
 if(park&&runner.hard)hud+='<br>체포 '+runner.catches+' / 3'
 if(hud!==lastHUD&&(t<lastReadout||t-lastReadout>=.045||y<210&&!free)){
  lastHUD=hud;$('stats').innerHTML=tr(hud);lastReadout=t
 }
 $('flash').style.display=t<message?'':'none'
 $('cue').style.color=!free&&y<=200&&!chute?'#dcff41':'white'
 if(park){
  caption('weatherNow',weather===5?sky.label:conditions[weather].textContent)
  $('arrow').style.color='#ff633c'
  $('arrow').style.display=risk<32?'':'none'
  if(risk<32){
   const a=chase.nearest
   const dir=Math.atan2(a.x-x,z-a.z)+yaw
   $('arrow').style.transform='translate(-50%,-50%) rotate('+dir+'rad) translateY(-84px)'
  }
  $('cue').style.color=(story||pursuit)&&runner.protection>0?'#dcff41':runner.down?'#ffac84':'white'
  const cue=runner.capture?'붙잡히는 중':runner.down?(runner.rising?'일어나는 중':'피격'):runner.pipe?(runner.mantle?'옥상 진입':runner.grab<1?'잡는 중':'남은 높이 '+Math.ceil(runner.pipe.h-y)+' m'):runner.protection>0?'보호 '+runner.protection.toFixed(1)+'초':runner.canopy?'활공':runner.slide?'슬라이드':runner.roll?'낙법':runner.kick?'벽차기':''
  caption('cue',tutorial?'':cue)
  caption('help',tutorial?lesson.text:runner.capture?'':runner.down?'Space 일어나기':runner.pipe?'W / S 등반　Q 놓기'+(runner.hard||runner.normal?'':'　Space 벽차기'):runner.near&&!story?'E 파이프 잡기':runner.wall&&!runner.normal&&!runner.hard?'Space 벽차기':runner.ground&&runner.slope&&!story?'F 슬라이드':'')
  return
 }
 if(free){
  $('arrow').style.display='none'
  caption('cue','∞　'+modes[gear]+'　·　'+Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0'))
  caption('help',gear===3?'SPACE 상승　 SHIFT 하강　 WASD 비행　 Q 해제':gear===2?'마우스 선회　 W 가속　 S 감속　 Q 해제':gear===1?'WASD 이동　 SHIFT 빠른 하강　 Q 해제':'E 낙하산　 G 패러글라이더　 J 제트팩　 P 메뉴')
  return
 }
 $('arrow').style.color=''
 let [gy,gx,gz]=path[n]||[0,0,0],dist=Math.hypot(x-gx,z-gz)
 let angle=Math.atan2(gx-x,z-gz)+yaw
 $('arrow').style.transform='translate(-50%,-50%) rotate('+angle+'rad) translateY(-48px)'
 $('arrow').style.display=dist<(n===9?2:5)?'none':''
 caption('cue',chute?'착륙 중심까지 '+Math.round(dist)+' m':y<=200?(hints?'E  ·  낙하산 전개':'낙하산 전개 가능'):n===9?'낙하산 준비':'다음 링까지 '+Math.ceil(y-gy)+' m')
 caption('help',chute?(y>28?'W A S D  착륙 지점 조준　 SHIFT  빠른 하강':'착륙 준비  ·  자동 감속'):y<340?'고도 200m 이하에서 E  ·  낙하산':'마우스 시선　 C 아래 보기　 SPACE 허우적대기　 SHIFT 급강하')
}
let fastFrames=0,lastRate=0,trial=0,locked=false,late=0
function resetSample(){
 frames=elapsed=fastFrames=late=slow=0
}
function loop(now){
 requestAnimationFrame(loop)
 let delta=Math.max(0,(now-last)/1000);last=now;tau+=delta
 if(!dirty&&(state==='pause'||state==='end'))return
 dirty=false
 if(state==='landing'){
  if(story){runner.time+=Math.min(delta,.1);downtown.step(Math.min(delta,.1))}
  settle(Math.min(delta,.1))
 }
 if(state==='play'){
 let left=photo?0:Math.min(.1,delta)
 while(left>0&&state==='play'){let d=Math.min(left,1/120);step(d);left-=d}
 }
 if(state==='flight'){
  t+=Math.min(.08,delta)
  if(flight.tick(Math.min(.08,delta))){
   state='end';document.body.removeAttribute('data-flight')
   panel('FREEFALL    /    LOCKDOWN','CLEAR',Math.floor(downtown.task.elapsed/60)+'분 '+Math.floor(downtown.task.elapsed%60)+'초','다시 플레이 ↻')
  }
 }
 if((state==='pause'||state==='end')&&wind)wind.gain.setTargetAtTime(0,ctx.currentTime,.06)
 deltaView=Math.min(.1,delta);view()
 const driving=story&&runner.car&&!photo
 $('cockpit').hidden=!driving
 $('cracked').style.opacity=story?runner.crash*.8:0
 renderCity(now,park?runner:null,park?lightweight():scale<.8,story&&runner.under?downtown.ops.drain.scene:null)
 if(firstFrame){$('startup').hidden=true;firstFrame=false}
 elapsed+=delta;frames++;if(delta<.021)fastFrames++;if(delta>.034)late++
 if(elapsed>=1){
 let fps=frames/elapsed
 $('fps').textContent=show?Math.round(fps)+' FPS · '+R.domElement.width+'×'+R.domElement.height:''
 // Don't keep reducing resolution if the display or browser caps frame cadence.
 if(park){
  // Downshift only once per session. Avoid repeated reallocations in gameplay.
  const playing=state==='play'&&!photo&&!document.hidden
  // Require two bad windows unless over half of the frames miss 30 Hz.
  // A few expensive startup frames should not disable effects for a session.
  slow=playing&&(fps<52||late>frames*.08)?slow+1:0
  if(playing&&!lightweight()&&(slow>=2||(late>=7&&late>frames*.5))){
   automatic=true;resize();setWeather(weather);slow=0
  }
  trial=0;locked=false
 }else if(trial){
  if(--trial===0&&fps<lastRate*1.09){scale=Math.min(1,scale+.2);resize();locked=true}
 }else{
  if(fps>55)locked=false
  slow=fps<49&&(!locked||fastFrames>frames*.25)?slow+1:0
  if(slow>=2&&scale>.61){
   lastRate=fps;trial=2;scale=Math.max(.6,scale-.2);resize();slow=0
  }
 }
 frames=elapsed=fastFrames=late=0
 }
}
addEventListener('keydown',e=>{if(e.code==='Backquote')show=!show})
R.compile(scene,cam);requestAnimationFrame(loop)
