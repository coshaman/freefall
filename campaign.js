import {route,profile} from './skyline'
export const steps=[]
function add(x,y,z,job,type,building=null){
 steps.push({x,y,z,job,type,building})
}
add(96,84,-64,'낙하산','pack',298)
add(128,84,-64,'동쪽 테라스','jump',398)
add(160,84,-64,'동쪽 옥상','jump',498)
add(166,0,7,'보안 케이스','case',500)
add(96,0,50.9,'남쪽 교차로','sewer')
add(-160,0,45.4,'서안 온실','car')
add(-160,48,32,'온실 옥상','roof',-499)
add(-160,44.4,64,'유리 지붕','jump',-498)
add(-160,40.8,96,'남쪽 테라스','jump',-497)
add(-160,40.8,128,'전파 송신기','jam',-496)
add(160,0,109.3,'유도탑 남측','base')
add(160,148,96,'무전기','broadcast',503)
export const firstSky=steps.length
for(const n of [3,7,10,14,18,22,26,29,32]){
 const id=route[n],i=Math.round(id/100),j=id-i*100
 add(i*32,profile(j).h,j*32,n===32?'헬리패드':n===7?'북쪽 전환':n===22?'서쪽 전환':'옥상 추격','sky',id)
}
const key='freefall.deadair.campaign.v2'
export function campaign(group,p,notice,sound){
 let saved=null,storage=true
 try{
  const raw=JSON.parse(localStorage.getItem(key))
  if(raw&&Number.isInteger(raw.stage)&&raw.stage>0){
   // Old saves counted the stair flights and park gates separately.
   const s=raw.stage
   if(raw.version!==3)raw.stage=s>=26?firstSky+s-26:s>=25?11:s>=22?10:s>=19?s-12:s>=14?5:s>=13?5:s>=11?4:s>=8?3:1
   if(raw.stage<=steps.length)saved=raw
  }
 }catch{storage=false}
 const api={stage:0,done:false,steps,reset,step,target,restore,clear,
  get saved(){return saved},get storage(){return storage},
  get skyActive(){return api.stage>=firstSky},
  get type(){return steps[api.stage]?.type},
  get jammed(){return api.jamTime>0}}
 function reset(){
  Object.assign(api,{stage:0,done:false,boarding:false,elapsed:0,progress:0,jamTime:0,radioAt:null,clock:0,info:'',alarm:0})
 }
 function clear(){
  saved=null
  try{localStorage.removeItem(key)}catch{storage=false}
  reset()
 }
 function target(index=api.stage){
  const q=steps[index]||steps.at(-1)
  if(index===api.stage&&p.city?.ops)return p.city.ops.side(q)
  return q
 }
 function restore(){
  if(!saved||saved.stage>=steps.length)return
  api.stage=saved.stage;p.pack=true
  api.elapsed=Number(saved.elapsed)||0
  const q=steps[api.stage-1],b=p.roofs.get(Math.round(q.x/32)*100+Math.round(q.z/32))
  Object.assign(p,{x:q.x,y:q.y,z:q.z,vx:0,v:0,vz:0,ground:true,anchor:q.y,checkpoint:b,
   inside:b.open&&q.y<b.h&&Math.abs(q.z-b.z)<12?b:null,protection:4,exit:null,kind:q.y>=b.h?'옥상':'거리'})
  if(q.type==='jam')api.jamTime=20
  if(q.type==='broadcast')api.radioAt=p.time
 }
 function complete(){
  const q=steps[api.stage]
  if(q.type==='pack')p.pack=true
  if(q.type==='case')p.protection=3
  if(q.type==='jam'){
   api.jamTime=20;p.city.alert=0
   sound(1430,90,.74)
  }
  if(q.type==='broadcast'){api.radioAt=p.time;p.protection=Math.max(p.protection,3);p.exit=null;sound(340,1230,.35)}
  api.stage++;api.done=api.stage===steps.length
  api.clock=api.progress=0;api.info=''
  saved={version:3,stage:api.stage,elapsed:Math.floor(api.elapsed)}
  try{localStorage.setItem(key,JSON.stringify(saved));storage=true}catch{storage=false}
  sound(510,890,.18)
 }
 function step(dt){
  if(api.done||p.dead||p.training)return
  api.elapsed+=dt;api.clock+=dt;api.jamTime=Math.max(0,api.jamTime-dt)
  const q=target(),d=Math.hypot(p.x-q.x,p.z-q.z)
  api.info=''
  if(q.side||p.down||p.under||p.car||p.pipe){api.progress=0;return}
  if(q.type==='sky'){
   const end=api.stage===steps.length-1
   if(d<=(end?2.7:5.6)&&p.y>=q.y-.55&&p.y<=q.y+(end?.5:3.3)&&(!end||p.ground))complete()
   return
  }
  if(q.type==='case'&&p.inside?.id!==500)return
  const near=p.y>=q.y-.65&&p.y<=q.y+1.95&&d<=(q.type==='jump'?4.3:q.type==='car'?5:2.15)
  if(!near){api.progress=0;return}
  if(q.type==='jam'||q.type==='broadcast'){
   api.progress=Math.min(1,api.progress+dt/.85)
   api.info='연결 중'
   if(api.progress<1)return
  }
  complete()
 }
 reset()
 return api
}
