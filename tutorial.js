// A continuous route in the story district. All progress comes from the same
// physics, vehicle, hideout and arrest states as a normal run.
const lessons=[
 'WASD로 이동하고 마우스로 둘러보세요',
 'Shift를 누른 채 질주하세요',
 '달리면서 F로 슬라이드하세요',
 'Space로 점프하세요',
 '앞의 추격자에게 접근하세요',
 'Space를 눌러 뿌리치고 일어나세요',
 '바닥의 맨홀 위에서 Q로 들어가세요',
 '통로 옆 파란 벽감 안으로 들어가세요',
 '벽감 안에서 Z를 2.5초간 누르세요',
 '다음 사다리까지 이동해 Q로 나오세요',
 '순찰차 옆에서 Q로 탑승하세요',
 'W로 30m 이상 주행하세요　A / D 조향 · Space 제동',
 'Space로 멈춘 뒤 Q로 하차하세요',
 '노란 파이프에 다가가 E를 길게 누르세요',
 'W를 눌러 옥상까지 올라가세요　Shift 가속',
 '가장자리에서 점프한 뒤 B로 낙하산을 펼치세요'
]
export function training(p,chase,look,done){
 const ops=p.city.ops
 let index=0,wait=0,guard,hidden=0,air=0
 const lesson={start,update,target,allowQ,driveAssist,get index(){return index},get text(){
  let text=lessons[index]
  if(index===8)text=p.hideSpot?text+'　'+Math.min(hidden,2.5).toFixed(1)+'s':lessons[7]
  if(index===11)text+='　'+Math.floor(ops.distance)+'m'
  if(index===14&&!p.pipe)text=lessons[13]
  if(index===15&&p.canopy)text='낙하산 전개 완료'
  return (index+1)+' / '+lessons.length+'　'+text
 }}
 function start(){
  index=wait=hidden=air=0
  Object.assign(p,{training:lesson,normal:true,x:96,z:-32,y:0,anchor:0,ground:true,pack:true,checkpoint:p.roofs.get(299),kind:'거리'})
  chase.configure(1,1)
  for(const a of chase.actors)a.state='standby'
  guard=chase.actors[0]
  Object.assign(guard,{state:'run',role:'pursuit',police:true,roof:p.roofs.get(499),x:156,y:0,z:-32,speed:7.4,phase:0,heading:-1.57,nav:null,roadTime:0,guard:false})
  look(-Math.PI/2,-.16,0)
 }
 function target(){
  const mark=(x,z,job,y=0)=>({x,z,y,job})
  if(index<4)return mark(151,-32,'훈련로')
  if(index<=5)return mark(guard.x,guard.z,'추격자')
  if(index===6)return mark(160,-19,'맨홀')
  if(index<9)return mark(163.4,-10,'은신처',-7)
  if(index===9)return mark(160,13.25,'사다리',-7)
  if(index===10)return mark(ops.fleet[0].x,ops.fleet[0].z,'순찰차')
  if(index<13)return mark(96,14,'정차 지점')
  if(index<15)return mark(96,12.48,'파이프',p.pipe?p.pipe.h:0)
  return mark(96,-14,'낙하산',p.checkpoint.h)
 }
 function allowQ(){
  if(index===6)return Math.hypot(p.x-160,p.z+19)<1.9
  if(index===9)return Math.hypot(p.x-160,p.z-13.25)<2.1
  if(index===10)return Math.hypot(p.x-ops.fleet[0].x,p.z-ops.fleet[0].z)<3.25
  return index===12&&Math.abs(p.car?.speed)<1
 }
 function driveAssist(car){
  if(car.x<=97&&Math.abs(car.z-14)<3&&car.speed>=0){car.speed=0;car.x=p.x=97}
 }
 function update(dt,keys){
  const speed=Math.hypot(p.vx,p.vz)
  if(index===11&&!p.car){
   const car=ops.fleet[0]
   car.broken=false;car.damage=0;car.speed=0
   index=10;wait=0
  }
  if(index===4&&!p.down){
   if(Math.hypot(p.x-guard.x,p.z-guard.z)<16||guard.direct)chase.step(dt)
   if(p.down){index=5;guard.moving=false}
  }
  if(index===5&&p.down&&!p.getUp)p.down=Math.min(.74,p.down)
  if(index===8)hidden=p.hidden?hidden+dt:0
  if(index===15){
   if(p.canopy||air>0)air+=dt
   if(air>.88){p.training=null;done();return}
   if(p.dead||p.ground&&p.y<50&&!air){
    const r=p.roofs.get(300)
    Object.assign(p,{dead:'',x:r.x,z:r.z,y:r.h,anchor:r.h,ground:true,checkpoint:r,v:0,vx:0,vz:0,inside:null})
    look(0,-.2,0)
   }
  }
  wait+=dt
  const pass=[speed>2,p.sprint&&speed>7,p.slide,p.v< -4,false,!p.down&&p.getUp,p.under,p.hideSpot,ops.concealed,ops.escaped,p.car,ops.driven,!p.car,p.pipe&&p.grab===1,p.climbs>0,false]
  if(!pass[index]||wait<.13)return
  index++;wait=0
  if(index===6)look(Math.atan2(p.x-160,p.z+19),-.42,.55)
  if(index===7){ops.drain.hunters.length=0;look(-Math.PI,-.13,.42)}
  if(index===9)look(Math.PI/2,-.2,.37)
  if(index===10)look(1.7,-.19,.43)
  if(index===13)look(Math.atan2(p.x-96,p.z-12.48),.19,.48)
 }
 return lesson
}
