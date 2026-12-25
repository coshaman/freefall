// Non-musical city ambience. Reuse the wind noise buffer and pre-render footfalls once.
export function soundscape(ctx,noise){
 const bus=ctx.createGain(),limit=ctx.createDynamicsCompressor()
 bus.gain.value=0;limit.threshold.value=-16;limit.ratio.value=4
 bus.connect(limit).connect(ctx.destination)
 const connect=(input,freq,level,pan)=>{
  const lp=ctx.createBiquadFilter(),gain=ctx.createGain(),pos=ctx.createStereoPanner()
  lp.frequency.value=freq;gain.gain.value=level;pos.pan.value=pan
  input.connect(lp).connect(gain).connect(pos).connect(bus)
  return {lp,gain,pos}
 }
 const hiss=ctx.createBufferSource()
 hiss.buffer=noise;hiss.loop=true;hiss.start()
 connect(hiss,240,.15,-.15)
 const car=connect(hiss,820,0,0)
 const motor=ctx.createOscillator();motor.type='triangle'
 const engine=connect(motor,280,0,0);motor.start()
 const rescue=ctx.createOscillator();rescue.type='triangle'
 const siren=connect(rescue,1550,0,0);rescue.start()
 const shoes=Array.from({length:4},(_,n)=>{
  let buf=ctx.createBuffer(1,Math.floor(ctx.sampleRate*.19),ctx.sampleRate),dst=buf.getChannelData(0)
  let lp=0,previous=0
  for(let i=0;i<dst.length;i++){
   const t=i/ctx.sampleRate,r=Math.random()*2-1
   lp+=.09*(r-lp)
   const bass=Math.sin(6.283*(83+n*6+70*Math.exp(-65*t))*t)
   dst[i]=Math.min(1,t*650)*(.57*bass*Math.exp(-39*t)+lp*.85*Math.exp(-24*t)+(r-previous)*.1*Math.exp(-Math.abs(t-.042)*48)+r*.31*Math.exp(-170*t))
   previous=r
  }
  return buf
 })
 const lanes=Array.from({length:3},()=>connect(ctx.createGain(),1800,0,0))
 const drizzle=connect(hiss,7200,0,.1),drops=connect(hiss,2900,0,-.4)
 const rumble=connect(hiss,130,0,.12),crack=connect(hiss,1700,0,-.15)
 // Nonverbal falling calls. A noisy glottal pulse excites three changing
 // vocal resonances. Distance and the listener's yaw follow the falling actor.
 const voices=[
  [173,391,124,1.28,730,1220,2440],[262,618,194,1.56,850,1510,2910],
  [192,443,161,.91,530,1120,2370],[308,733,240,1.34,930,1690,3100],
  [209,537,135,1.62,650,1420,2540],[161,350,107,1.1,510,980,2140]
 ]
 const calls=new Map()
 function cry(a){
  if(calls.size>=5)return
  const [low,peak,end,len,...bands]=voices[(a.slot+a.fallId*5)%voices.length]
  const now=ctx.currentTime,src=ctx.createOscillator(),air=ctx.createBufferSource()
  src.type='sawtooth';air.buffer=noise
  const breath=ctx.createGain(),mix=ctx.createGain(),amp=ctx.createGain(),pan=ctx.createStereoPanner()
  breath.gain.value=.28;air.connect(breath);breath.connect(mix);src.connect(mix)
  const pitch=src.frequency,factor=.92+Math.random()*.16
  pitch.setValueAtTime(low,now);pitch.exponentialRampToValueAtTime(peak*factor,now+.095)
  for(let i=1;i<=30;i++){
   const u=i/30
   pitch.linearRampToValueAtTime((end+(peak-end)*(1-u*u))*(1+.034*Math.sin(i*1.7)+.027*Math.random())*factor,now+.095+(len-.095)*u)
  }
  bands.forEach((hz,i)=>{
   const f=ctx.createBiquadFilter(),g=ctx.createGain()
   f.type='bandpass';f.Q.value=4+i*2;f.frequency.setValueAtTime(hz*factor,now)
   f.frequency.exponentialRampToValueAtTime(hz*(i?.9:.64),now+len)
   g.gain.value=[1,.67,.31][i];mix.connect(f);f.connect(g);g.connect(amp)
  })
  amp.gain.setValueAtTime(0,now);amp.gain.linearRampToValueAtTime(.57,now+.06)
  amp.gain.exponentialRampToValueAtTime(.28,now+len*.49);amp.gain.exponentialRampToValueAtTime(.001,now+len)
  const distance=ctx.createGain();amp.connect(distance);distance.connect(pan);pan.connect(bus)
  const call={distance,pan}
  calls.set(a,call)
  src.onended=()=>{pan.disconnect();if(calls.get(a)===call)calls.delete(a)}
  src.start();air.start();src.stop(now+len);air.stop(now+len)
 }
 let last=-1,playing=false
 function adjust(param,val,tc=.05){param.setTargetAtTime(val,ctx.currentTime,tc)}
 return (active,t,runner,chase,yaw,rain,indoors,park)=>{
  if(playing!==active){playing=active;adjust(bus.gain,active?.76:0,.05)}
  if(!active||ctx.currentTime-last<.032)return
  last=ctx.currentTime
  const wet=rain*(indoors?.15:1),u=t%13.75-.64
  adjust(drizzle.gain.gain,.065*wet)
  adjust(drops.gain.gain,wet*(.055+Math.random()*.09),.024)
  adjust(rumble.gain.gain,u>0?wet*1.7*Math.exp(-u*.83)*(.74+.23*Math.cos(u*15)):0)
  adjust(crack.gain.gain,u>0?wet*.61*Math.exp(-u*7):0,.015)
  if(!park){
   for(const ch of [car,engine,siren])adjust(ch.gain.gain,0)
   return
  }
  const a=(t+1)%13-5,pass=1/(1+a*a*.95),pan=Math.tanh(a*.65)
  adjust(car.gain.gain,.19*pass);adjust(car.pos.pan,pan)
  adjust(car.lp.frequency,460+1450*pass)
  adjust(engine.gain.gain,.048*pass);adjust(engine.pos.pan,pan)
  adjust(motor.frequency,94+27*pass-11*pan)
  const s=(t+6)%42-17,range=runner.city?.alert>t?.95:Math.exp(-s*s/28)
  adjust(siren.gain.gain,.024*range,.15);adjust(siren.pos.pan,-.85*Math.tanh(s*.34))
  adjust(rescue.frequency,865+247*Math.sin(2.95*t)-53*Math.tanh(.52*s),.025)
  if(!chase.count)return
  let heard=0
  for(const a of chase.actors){
   if(a.panic||calls.has(a)){
    const dx=a.x-runner.x,dz=a.z-runner.z,d=Math.hypot(dx,dz,a.y-runner.y)
    if(a.panic){
     a.panic=false
     if(a.state==='miss'&&d<98&&!runner.under)cry(a)
    }
    const call=calls.get(a)
    if(call){
     adjust(call.pan.pan,(dx*Math.cos(yaw)-dz*Math.sin(yaw))/Math.max(d,1))
     adjust(call.distance.gain,a.state==='miss'&&!runner.under?1/(1+(d/33)**2):0,.04)
    }
   }
   if(a.state!=='run'||!a.moving)continue
   const step=Math.floor(a.phase/Math.PI)
   if(a.stepHeard===step)continue
   a.stepHeard=step
   const dx=a.x-runner.x,dz=a.z-runner.z,d=Math.hypot(dx,dz,a.y-runner.y)
   if(d>22||heard>=lanes.length)continue
   const channel=lanes[heard++],foot=ctx.createBufferSource()
   foot.buffer=shoes[(step+a.slot)%4];foot.playbackRate.value=.94+.12*Math.random()
   channel.pos.pan.value=(dx*Math.cos(yaw)-dz*Math.sin(yaw))/Math.max(1,d)
   channel.gain.gain.value=.33*(1-d/22)**2
   channel.lp.frequency.value=3400-d*110
   foot.connect(channel.lp);foot.start()
  }
 }
}
