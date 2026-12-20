// Place mechanisms in camera space. A listener at the right glass hears
// the front rail on the left, even when switching views during a grab.
export function stage(yaw,x=0,z=0) {
  const s=Math.sin(yaw),c=Math.cos(yaw)
  const horizontal=x*c-z*s, depth=x*s+z*c
  return {
    pan:Math.round(Math.max(-.72,Math.min(.72,horizontal*.21))*64)/64,
    gain:Math.round(Math.max(.68,Math.min(1.06,.91+.055*depth))*48)/48
  }
}

// Dry path plus two short, band-limited early reflections from the
// acrylic and the far wall. No feedback, convolution or delayed UI beeps.
export function enclosure(ctx,output) {
  const input=ctx.createGain()
  input.connect(output)
  if(!ctx.createDelay)return input
  const filter=ctx.createBiquadFilter()
  filter.type='lowpass'
  filter.frequency.value=3550
  filter.Q.value=.55
  input.connect(filter)
  for(const [time,level,side] of [[.018,.128,-.48],[.043,.075,.58]]){
    const delay=ctx.createDelay(.06),tap=ctx.createGain()
    delay.delayTime.value=time
    tap.gain.value=level
    filter.connect(delay).connect(tap)
    if(ctx.createStereoPanner){
      const pan=ctx.createStereoPanner()
      pan.pan.value=side
      tap.connect(pan).connect(output)
    }else tap.connect(output)
  }
  return input
}

export function emitter(ctx,output,source,x,z) {
  const distance=ctx.createGain()
  source.connect(distance)
  const stereo=ctx.createStereoPanner?.()
  if(stereo)distance.connect(stereo).connect(output)
  else distance.connect(output)
  let last
  return (yaw,px=x,pz=z)=>{
    const point=stage(yaw,px,pz)
    if(!last){
      distance.gain.value=point.gain
      if(stereo)stereo.pan.value=point.pan
    }else{
      if(last.gain!==point.gain)distance.gain.setTargetAtTime(point.gain,ctx.currentTime,.038)
      if(stereo && last.pan!==point.pan)stereo.pan.setTargetAtTime(point.pan,ctx.currentTime,.038)
    }
    last=point
  }
}

// Bake room tone once per environment. One quiet stereo voice, no JS
// timers or per-frame work. Outdoors the terrain changes the glass chimes.
export function atmosphere(ctx,night) {
  const outdoor=night>=0,rate=12000,duration=16
  const buf=ctx.createBuffer(2,rate*duration,rate)
  const pi2=Math.PI*2
  for(let side=0;side<2;side++){
    const channel=buf.getChannelData(side)
    let seed=15617+side*7523+night*954,fine=0,body=0,breeze=0
    for(let i=0;i<channel.length;i++){
      seed=seed*16807%2147483647
      fine+=(seed/1073741824-1-fine)*.37
      body+=(fine-body)*.082
      breeze+=(body-breeze)*.018
      const a=pi2*i/channel.length
      const flow=.76+.12*Math.sin(a*3+side*.81)+.12*Math.sin(a*5)
      const air=outdoor
        ? ((fine-body)*.012+(body-breeze)*.052)*flow*flow
        : (fine-body)*.008+(body-breeze)*.019*flow+
          .0014*Math.sin(1600*a+.55*side)+.001*Math.sin(3216*a+.95*side)
      channel[i]=air*Math.min(1,i/180,(channel.length-1-i)/180)
    }
    const ring=(at,hz,pan,level,tail)=>{
      const offset=Math.round(at*rate)
      for(let i=0;i<tail*rate&&i+offset<channel.length;i++){
        const t=i/rate,a=t*hz*pi2
        const decay=Math.min(1,t*220)*Math.exp(-6*t/tail)
        const partial=Math.sin(a)+.26*Math.sin(2.071*a)*decay+.18*Math.sin(1.009*a)
        channel[i+offset]+=partial*level*decay*(side===pan?1:.48)
      }
    }
    if(outdoor){
      const glass=[1190,880,1050,989,740,815][night]??930
      ring(2.8,glass,0,.009,1.56)
      ring(3.17,glass*1.497,0,.005,1.05)
      ring(11.77,glass*1.122,1,.007,1.86)
    }else{
      // Two faint coin returns in the neighbouring aisle.
      for(const [at,pan] of [[4.42,1],[12.2,0]]){
        ring(at,857,pan,.008,.16)
        ring(at+.078,1550,pan,.006,.31)
        ring(at+.149,574,pan,.005,.14)
      }
        // A distant gear train runs across the opposite row, then changes
        // axis. Mix it into the existing stereo bed, below the live motor.
        for(const [at,span,hz,pan] of [[5.09,1.78,178,.74],[7.24,1.12,159,.44],[13.06,1.35,192,-.66]]){
          let phase=0
          const start=Math.round(at*rate)
          for(let j=0;j<span*rate;j++){
            const t=j/rate
            const power=Math.min(1,t*6,(span-t)*6)
            phase+=pi2*hz*(.55+.45*power+.009*Math.sin(33*t))/rate
            const level=.0034*power*(1+.18*Math.sin(49*t))
            const gain=.68+(side?1:-1)*(pan-.26*t/span)*.4
            channel[start+j]+=gain*level*(Math.sin(phase)+.33*Math.sin(phase*2)+.17*Math.sin(phase*3))
          }
          ring(at+span,242,pan>0?1:0,.004,.15)
        }
    }
  }
  return buf
}

export class RoomTone {
  sync(ctx,output,location) {
    const old=this.voice
    if(old && old.output===output && old.location===location)return
    const t=ctx.currentTime
    if(old){
      old.amp.gain.cancelScheduledValues(t)
      old.amp.gain.setTargetAtTime(0,t,.085)
      old.source.stop(t+.45)
      this.voice=null
    }
    if(!output)return
    const index=typeof location==='number'?location:-1
    const source=ctx.createBufferSource(),amp=ctx.createGain()
    if(index===-1)this.indoor??=atmosphere(ctx,-1)
    else if(this.night!==index){
      this.outdoor=atmosphere(ctx,index)
      this.night=index
    }
    source.buffer=index===-1?this.indoor:this.outdoor
    source.loop=true
    amp.gain.value=0
    amp.gain.setTargetAtTime(location==='play' ? .47 : .87,t,.22)
    source.connect(amp).connect(output)
    source.start(t,t%source.buffer.duration)
    this.voice={source,amp,output,location}
  }
}
