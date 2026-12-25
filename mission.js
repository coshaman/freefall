import {tr} from './i18n/translate.cjs'
import {equipment} from './equipment'
import {sidewalks} from './wayfinding'
import {campaign,steps} from './campaign'
import * as T from 'three'
export function mission(group,p,chase,notice,sound){
 const api=campaign(group,p,notice,sound)
 const reset=api.reset,props=equipment(group,api,p)
 api.draw=draw
 api.reset=()=>{reset();last=-1}
 const icon=new T.Mesh(new T.OctahedronGeometry(.32),new T.MeshBasicMaterial({color:0xffd553,wireframe:true}))
 group.add(icon)
 const map=document.createElement('canvas'),hud=document.getElementById('radar'),g=hud.getContext('2d'),b=map.getContext('2d')
 map.width=map.height=1760;b.scale(4,4)
 b.fillStyle='#0b1d2d';b.fillRect(0,0,440,440)
 b.save();b.translate(220,220);b.scale(.5,.5);b.translate(-220,-220)
 for(const r of p.roofs.values()){
  b.fillStyle=r.slope?'#479dac':r.spine?'#b98255':r.parkland?'#408362':r.atrium?'#769bb9':r.h>62?'#997656':r.x<0?'#345060':r.x>32?'#504353':r.z<0?'#274c51':'#3a4560'
  b.fillRect(208+r.x,208+r.z,24,24)
  if(r.open){b.strokeStyle='#65e3d0';b.lineWidth=1.7;b.strokeRect(208+r.x,208+r.z,24,24);b.fillStyle='#65e3d0';b.fillRect(223+r.x,230+r.z,6,4)}
 }
 b.restore()
 let zoom=0,last=-1,changed=0
 // Keep the map marker on the destination, but guide the runner around
 // the stairwell and through the next doorway instead of pointing into walls.
 const path=sidewalks(p.roofs)
 function guide(q){
  if(q.side||p.under||p.car)return {...q,text:q.job}
  const next=waypoint(q)
  return p.y<1&&!p.inside&&!p.pipe?path(p,next):next
 }
 function waypoint(q){
  const r=p.inside||p.checkpoint,u=p.x-r.x,v=p.z-r.z
  const goalRoom=q.building
  if(p.training)return {...q,text:''}
  if(q.type==='sky'&&p.y>80&&!p.pipe)return {...q,text:p.slope?'F 슬라이드 · Space 도약':'Shift + Space'}
  if(q.type==='case'&&!p.inside&&!p.pipe){
   const text=p.y>3?(p.hard||p.normal?'동쪽 도로 위에서 B 수동 전개':'동쪽 도로로 활공'):'1층 남쪽 문'
   if(p.z<12&&p.x<173&&p.y>2)return {x:174,z:Math.min(13.2,p.z+12),text}
   if(p.z<12)return {x:173.6,z:13.2,text}
  }
  if((q.type==='case'||q.type==='base')&&p.pack&&p.y>3&&!p.pipe&&!p.inside)
   return {...q,text:p.hard||p.normal?'점프 후 B 수동 전개':'7m 하강 시 자동 전개'}
  const floor=r.id===goalRoom?q.y:0
  const point=(x,z,text)=>({x:r.x+x,z:r.z+z,text})
  if(p.pipe)return {x:p.pipe.x,z:p.pipe.z,text:floor>p.y?'W 등반 · Shift 가속':'S 하강 · 지면에서 Q'}
  if(!p.inside&&p.y>2&&r.id!==q.building&&q.y>p.y+3&&r.pipes.length&&!r.open&&p.ground)return point(0,r.size-.55,'남쪽 끝 · E + S로 내려가세요')
  if(p.inside||r.open&&p.y>=r.h&&r.id===goalRoom&&api.stage){
   if(r.id===goalRoom&&Math.abs(floor-p.y)<.12){
    if(v< -5&&u<2&&q.x>r.x+2&&q.z>r.z-5)return point(6,-7,'동쪽 복도로 이동')
    return {...q,text:'같은 층 · 표시 지점으로 이동'}
   }
   if(p.y>floor+.1){
    if(Math.abs(u)<1.72&&v>=-5.1&&v<7.5)return point(0,-6.7,'계단을 따라 아래로')
    if(v<5.7){
     if(v< -5.1&&Math.abs(u)<3.7)return point(5,-6.7,'옆 복도로 이동')
     return point(u< -2?-5:5,6.8,'복도 끝에서 다음 계단으로')
    }
    return point(0,6.8,'민트색 문 쪽으로 이동')
   }
   if(p.y<floor-.1){
    if(Math.abs(u)<1.7&&v<=-5||p.kind==='계단')return point(0,6.7,'위층으로 올라가세요')
    if(v>5&&Math.abs(u)<3.7)return point(5,6.7,'옆 복도로 이동')
    if(v> -5.5)return point(u< -2?-5:5,-6.8,'북쪽 계단으로 이동')
    return point(0,-6.8,'계단 입구')
   }
   if(r.id!==goalRoom){
    if(v< -5&&u<3.7)return point(6,-6.8,'동쪽 복도로 이동')
    if(v<5)return point(6,7,'복도를 따라 출구로')
    return point(6,13.6,'1층 출구')
   }
  }
  if(!p.inside&&p.y>2&&q.y===0&&p.ground&&r.pipes.length){
   if(r.open&&p.y>=r.h){
    if(v<5.6&&Math.abs(u)>1.8)return point(Math.sign(u)*4,6.7,'옥탑 옆을 돌아 남쪽 문으로')
    return point(0,Math.abs(u)<1.6?-6:6.7,'자동문으로 진입')
   }
   return point(0,r.size-.55,'남쪽 끝에서 E + S 하강')
  }
  if(!p.inside&&p.y<2&&goalRoom!=null){
   const b=p.roofs.get(goalRoom)
   if(q.y>=b.h){
    const side=q.z>p.z?-1:1
    return {x:b.x,z:b.z+side*13.35,text:'파이프 · E 잡기 → W 등반'}
   }
   if(Math.abs(p.x-b.x-6)>1.45||p.z>b.z+14||p.z<b.z+11.6)return {x:b.x+6,z:b.z+13,text:'민트색 1층 출입문'}
   return {x:b.x+6,z:b.z+8,text:'건물 안으로 진입'}
  }
  if((q.type==='jump'||api.stage===0)&&q.building!==r.id)return {...q,text:'가장자리에서 Shift + Space'}
  return {...q,text:'노란 표식으로 이동'}
 }
 function draw(yaw,menu){
  props()
  const q=p.training?p.training.target():api.target()
  icon.visible=!p.under&&!api.done&&(!p.realistic||!!p.training)&&!menu
  icon.position.set(q.x,q.y+(p.training?2.4:2.14)+.12*Math.sin(p.time*3),q.z);icon.rotation.y=p.time*2
  if(api.done)document.getElementById('bearing').style.visibility='hidden'
  if(menu||api.done)return
  const angle=Math.atan2(q.x-p.x,p.z-q.z)+yaw
  const bearing=document.getElementById("bearing")
  bearing.style.transform="rotate("+angle+"rad)"
  bearing.style.visibility=Math.hypot(q.x-p.x,q.z-p.z)<1?"hidden":"visible"
  if(p.time-last<(api.skyActive?.067:.036)&&last<=p.time)return
  last=p.time
  const mission=document.getElementById('mission'),hint=document.getElementById('hint')
  const nav=p.training?q:guide(q)
  const d=Math.round(Math.hypot(q.x-p.x,q.y-p.y,q.z-p.z))
  mission.textContent=p.training?'TRAINING':(api.stage+1)+' / '+steps.length
  const goal=document.getElementById('goal'),prompt=document.getElementById('prompt')
  const up=q.y-p.y,vertical=Math.abs(up)<.85?'같은 높이':(up>0?'↑ 위로 ':'↓ 아래로 ')+Math.ceil(Math.abs(up))+'m'
  goal.textContent=tr(q.job)+'　'+d+'m'
  const glass=p.inside||p.checkpoint
  const pane=glass.panes?.find(w=>Math.abs(w.y-p.y)<1.5&&Math.abs(p.z-glass.z-w.z)<2.5&&Math.abs(p.x-glass.x-w.s*12)<5&&!w.broken)
  const action=p.training||p.pipe?'':p.city.ops.prompt()||(pane?(pane.weak?'주황 창 · Shift로 정면 돌파':'강화유리 · 주황 창을 찾으세요'):api.info||(/Shift|Space|E |B |W 등반/i.test(nav.text)?nav.text:''))
  prompt.textContent=tr(action+(api.jammed?'　수신 불가 '+Math.ceil(api.jamTime)+'s':''))
  const meter=document.getElementById('meter')
  meter.style.width=100*(p.under?p.capture:api.alarm||api.progress)+'%'
  meter.style.background=(api.alarm||p.under&&p.capture)?'#ff6640':q.type==='tune'&&api.progress<.8?'#f3b950':'#baff68'
  document.getElementById('elevation').textContent=Math.abs(up)<.85?'':tr(vertical)
  hint.textContent=api.storage?'':tr('저장 불가')
  // Heading-up projection, with the same relative azimuth as the HUD.
  const dist=Math.hypot(q.x-p.x,q.z-p.z)
  const targetZoom=Math.min(7,119/Math.max(1,dist))
  zoom=zoom?Math.min(127/Math.max(dist,1),zoom+(targetZoom-zoom)*.21):targetZoom
  api.zoom=zoom
  const c=Math.cos(yaw),s=Math.sin(yaw)
  const project=a=>[150+zoom*((a.x-p.x)*c-(a.z-p.z)*s),150+zoom*((a.x-p.x)*s+(a.z-p.z)*c)]
  g.save();g.fillStyle='#081725';g.fillRect(0,0,300,300)
  g.save();g.translate(150,150);g.rotate(yaw);g.scale(zoom,zoom);g.translate(-p.x,-p.z)
  if(p.under)p.city.ops.map(g)
  else{
   const half=Math.ceil(216/zoom)
   g.drawImage(map,2*(440+p.x-half),2*(440+p.z-half),4*half,4*half,p.x-half,p.z-half,2*half,2*half)
  }
  g.restore()
  function dot(a,color,size){
   const [x,y]=project(a)
   if(x<0||x>300||y<0||y>300)return
   g.fillStyle=color;g.strokeStyle='#061629';g.lineWidth=1.8
   g.beginPath();g.arc(x,y,size,0,6.29);g.fill();g.stroke()
  }
  if(!p.under&&!p.training){
   for(const a of chase.actors)if(['run','leap','climb','patrol'].includes(a.state)&&(!a.wave||api.skyActive))dot(a,a.police&&!a.guard?'#49afff':'#ff5946',5)
  }
  if(p.y<90)p.city.ops?.markers(dot)
  const [tx,ty]=project(q)
  g.beginPath();g.moveTo(150,150);g.lineTo(tx,ty);g.strokeStyle='#ffd447';g.lineWidth=3;g.setLineDash([7,4]);g.stroke();g.setLineDash([])
  if(Math.hypot(nav.x-q.x,nav.z-q.z)>2)dot(nav,'#81fff3',4)
  dot(q,'#ffbf22',10+Math.sin(p.time*4))
  g.beginPath();g.moveTo(150,134);g.lineTo(162,149);g.lineTo(155,149);g.lineTo(155,163);g.lineTo(145,163);g.lineTo(145,149);g.lineTo(138,149);g.closePath()
  g.fillStyle='#ebff69';g.fill();g.strokeStyle='#071622';g.lineWidth=2;g.stroke()
  g.font='bold 15px sans-serif';g.fillStyle='white'
  g.fillText('N',144+132*s,155-132*c)
  g.fillText(Math.round(80/zoom)+'m',12,278);g.fillRect(12,283,80,2)
  g.restore()
 }
 api.guide=guide
 return api
}
