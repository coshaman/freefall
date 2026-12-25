// Each diagram is a floor plan. Digits are setbacks below the highest occupied floor.
// Adjacent identical cells become one rectangular wing, shared by rendering and collision.
const plans=[
 ['중앙탑','33333','30003','30003','30003','33333'],
 ['판상 아파트','44044','44044','44044','44044','44044'],
 ['복도형 주거동','44444','00000','00000','00000','44444'],
 ['ㄱ자 주동','40000','40000','40044','40044','40044'],
 ['ㄷ자 주동','00400','00400','00000','00000','44444'],
 ['쌍둥이 타워','00400','00400','00000','00400','00400'],
 ['십자탑','44044','44044','00000','44044','44044'],
 ['계단식 테라스','21012','21012','21012','21012','21012'],
 ['오프셋 타워','00033','00033','00000','33000','33000'],
 ['사선 계단동','00444','00044','40004','44000','44400'],
 ['개방 중정','00000','03330','03030','03030','03030'],
 ['이중 중정','00000','03330','00000','03330','00000'],
 ['모서리 후퇴형','40004','00000','00000','00000','40004'],
 ['기단형 첨탑','33333','32223','32023','32223','33333'],
 ['T자 업무동','00000','00000','40004','40004','40004'],
 ['교차 브리지','22022','22022','00000','22022','22022'],
 ['빗살형 주거동','04040','04040','00000','00000','44444'],
 ['비대칭 계단동','00000','00000','00000','11111','22222'],
 ['엇갈린 쌍탑','00044','00044','44044','44000','44000'],
 ['다이아몬드 타워','44044','40004','00000','40004','44044'],
 ['테라스 정원','32123','21012','10001','21012','32123'],
 ['나선형 단차','11112','10012','10022','33322','33333'],
 ['삼지형 업무동','00400','00400','00000','44044','44044'],
 ['광장형 저층부','33033','33033','00000','30003','30003']
]
const levels=[0,1.35,3.45,7.6,15]
const shapes=plans.map(([name,...rows])=>{
 const cells=rows.join('').split('').map(Number),used=new Set(),tiles=[]
 const base=Math.max(...cells)
 for(let n=0;n<25;n++){
  const col=n%5,row=Math.floor(n/5),level=cells[n]
  if(level===base||used.has(n))continue
  let w=1,d=1
  while(col+w<5&&!used.has(n+w)&&cells[n+w]===level)w++
  outer:while(row+d<5){
   for(let j=0;j<w;j++)if(used.has(n+5*d+j)||cells[n+5*d+j]!==level)break outer
   d++
  }
  for(let z=0;z<d;z++)for(let x=0;x<w;x++)used.add(n+x+5*z)
  tiles.push({col,row,w,d,level})
 }
 return {name,tiles,base:levels[base]}
})
export function design(r,i,j){
 let zone='중앙 번화가',type=Math.abs(17*i+7*j+i*j*3)%plans.length
 if(i<-3&&j<=5){zone='서쪽 아파트지구';type=[1,2,3,4,5,16][Math.floor((j+20)/4)%6]}
 else if(j>5){zone='강변 테라스';type=[7,17,20,21][Math.floor((i+20)/3)%4]}
 else if(i>5){zone='동쪽 업무지구';type=[0,6,8,12,13,14,19,22][Math.abs(i*2+j*3)%8]}
 else if(j<-6){zone='북쪽 주거지구';type=[5,10,11,15,18,23][Math.floor((i+20)/2)%6]}
 r.zone=zone;r.wings=[];r.base=r.h;r.form=r.slope?'경사형':'평지붕'
 if(r.slope||i===0||(Math.abs(i)===1&&j===0)||r.id===300)return
 const plan=shapes[type],u=r.size*.4
 r.base=r.h-plan.base;r.form=plan.name
 for(const b of plan.tiles){
  const x=r.x-r.size+(b.col+b.w*.5)*u,z=r.z-r.size+(b.row+b.d*.5)*u
  r.wings.push({x,z,w:u*b.w*.5,d:u*b.d*.5,h:r.h-levels[b.level]})
 }
 if(zone.includes('아파트')){r.tint=0xd1ddd9;r.top=0xcdded6}
 if(zone.includes('업무')){r.tint=0x80a5ca;r.top=0xd1ddff}
}
export function deckAt(r,x,z){
 if(r.slope)return r.h+r.slope*Math.max(-r.size,Math.min(r.size,z-r.z))
 let top=r.base
 const a=Math.max(r.x-r.size,Math.min(r.x+r.size,x)),b=Math.max(r.z-r.size,Math.min(r.z+r.size,z))
 for(const q of r.wings)if(Math.abs(a-q.x)<=q.w+.001&&Math.abs(b-q.z)<=q.d+.001)top=Math.max(top,q.h)
 return top
}
export function furnish(r){
 r.props=[]
 if(r.slope)return
 const k=Math.abs(r.id*13+r.style*7)%8,s=r.size
 const x=r.x+s-1.85,z=r.z-s+(k===2||k===6?2.56:1.86)
 const signX=r.x-s+(r.wings.length?s*.2:4),signZ=r.z-s+.22
 const base=deckAt(r,x,z),signBase=deckAt(r,signX,signZ)
 r.decor={k,x,z,base,signX,signZ,signBase}
 function solid(x,z,width,depth,bottom,height,kind){
  r.props.push({x,z,w:width/2+.26,d:depth/2+.26,bottom,h:bottom+height,kind})
 }
 solid(signX,signZ,4.6,.24,signBase,3.36,'간판')
 if((r.id===0||k===4||k===1)&&s>=12.5){
  const bx=r.x-5.1,bz=r.z+s-2.2,by=deckAt(r,bx,bz)
  if(deckAt(r,bx-1.7,bz)===by&&deckAt(r,bx+1.7,bz)===by){
   r.decor.bench={x:bx,z:bz,y:by}
   solid(bx,bz,3.3,.74,by,.96,'벤치')
  }
 }
 if(k===0||k===5){
  solid(x,z,.3,.3,base,10.4,'안테나')
  for(let b=0;b<4;b++)solid(x,z,3-b*.6,.16,base+2.94+b*1.5,.12,'안테나 가로대')
 }else if(k===1||k===7){
  for(let a of [-1,1])for(let b of [-1,1])solid(x+a*.84,z+b*.84,.15,.15,base,2,'받침대')
  solid(x,z,2.95,2.95,base+1.7,3.21,'급수탑')
 }else if(k===2||k===6){
  for(let a of [-1,1]){
   solid(x,z+a*1.28,2.27,2.27,base,.9,'화단')
   solid(x,z+a*1.28,.3,.3,base+.88,1.6,'나무')
   solid(x,z+a*1.28,2.15,2.15,base+1.68,2.32,'수관')
  }
 }else solid(x,z,3,3,base,3.5,'조형물')
}
