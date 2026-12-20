// Two short, original samples for the distant row. Keep both on the same
// audio clock and mute bus as the arcade. No network or system speech queue.
const rate=16000, tau=2*Math.PI

// いらっしゃいませ — voiced formants, a tapped r, and a longer, lower
// fricative for っしゃ than for せ. The shop PA rolls off above 5 kHz.
function welcome(channel,start){
  const i=[345,2670,3400],a=[850,1510,2920],e=[560,2160,3090]
  const r=[465,1590,2400],m=[300,1110,2310],sh=[2960,3470,4580],s=[4140,5280,5950]
  // Duration in ms, target resonances, pitch, glottal and breath levels.
  const phrase=[
    [32,i,219,.88,0],[72,i,233,.81,0],[26,r,245,.15,0],[12,r,248,.12,0],
    [34,a,257,1,0],[91,a,266,.92,0],[36,a,262,0,0],[52,sh,258,0,0],
    [36,sh,263,0,.28],[132,sh,264,0,.33],[23,i,266,.33,.06],
    [47,a,276,1,0],[82,a,285,.98,0],[64,i,282,.84,0],[79,i,274,.69,0],
    [38,m,256,.44,0],[65,m,249,.51,0],[38,a,259,1,0],[99,a,267,.84,0],
    [28,a,269,0,0],[19,s,261,0,.14],[85,s,257,0,.34],[21,e,256,.46,.05],
    [53,e,265,1,0],[133,e,254,.92,0],[101,e,212,.57,0],[61,e,194,0,0]
  ]
  let phase=0,seed=4001,k=Math.round(start*rate),peak=.001
  let last=[0,i,211,0,0]
  const gain=[1,.52,.25],decay=[.979,.966,.948],y=[0,0,0],z=[0,0,0]
  for(const target of phrase){
    const count=target[0]*rate/1000
    for(let j=0;j<count;j++){
      const t=j/count
      phase+=(last[2]+(target[2]-last[2])*t)/rate
      if(phase>=1)phase--
      seed=seed*16807%2147483647
      const noise=seed/1073741824-1
      const voice=Math.exp(-phase*46)*(last[3]+(target[3]-last[3])*t)
      const hiss=noise*(.008+(last[4]+(target[4]-last[4])*t)*.27)
      let value=0
      for(let b=0;b<3;b++){
        const f=last[1][b]+(target[1][b]-last[1][b])*t
        const angle=tau*f/rate, d=decay[b]
        const input=voice*gain[b]+hiss
        const out=Math.sin(angle)*input+d*(2*Math.cos(angle)*y[b]-d*z[b])
        z[b]=y[b];y[b]=out
        value+=out
      }
      channel[k++]=value
      peak=Math.max(peak,Math.abs(value))
    }
    last=target
  }
  for(let j=Math.round(start*rate);j<k;j++)channel[j]*=.037/peak*Math.min(1,(k-j)/320)
}

export function shopSample(ctx,pa){
  const clip=ctx.createBuffer(1,rate*(pa?3:1.5),rate)
  const channel=clip.getChannelData(0)
  const notes=pa?[784,523]:[659,784,988,1318,1175,1568]
  notes.forEach((hz,n)=>{
    const offset=Math.round(n*(pa?.33:.092)*rate)
    const tail=pa?.75:n===notes.length-1?.83:.36
    for(let i=0;i<tail*rate;i++){
      const a=tau*hz*i/rate
      const envelope=.016*Math.min(1,i/142)*Math.exp(-6*i/(rate*tail))
      channel[i+offset]+=envelope*(Math.sin(a)+.18*Math.sin(2.037*a))
    }
  })
  if(pa)welcome(channel,1.06)
  // A little distance from the listener and a short reflection off the tiles.
  const lag=Math.round(.081*rate)
  for(let i=lag;i<channel.length;i++)channel[i]+=channel[i-lag]*.21
  return clip
}

// Schedule just the next sound, with no polling while the hall is idle.
export class ShopPA {
  sync(ctx,output,place){
    if(!output||typeof place==='number'){
      if(this.next){
        this.next.onended=null
        this.gain.gain.setTargetAtTime(0,ctx.currentTime,.006)
        this.next.stop(ctx.currentTime+.04)
        this.next=null
      }
      return
    }
    if(this.next){
      this.gain.gain.setTargetAtTime(place==='hall'?1:.52,ctx.currentTime,.1)
      return
    }
    this.gain=ctx.createGain()
    this.gain.gain.value=place==='hall'?1:.52
    const pan=ctx.createStereoPanner?.()
    if(pan)this.gain.connect(pan).connect(output)
    else this.gain.connect(output)
    const queue=(pa,delay)=>{
      const source=ctx.createBufferSource()
      if(pan)pan.pan.value=pa?-.24:.78
      if(pa)this.welcome??=shopSample(ctx,true)
      else this.chime??=shopSample(ctx,false)
      source.buffer=pa?this.welcome:this.chime
      source.connect(this.gain)
      source.onended=()=>{
        if(source===this.next)queue(!pa,pa?39:24)
      }
      this.next=source
      source.start(ctx.currentTime+delay)
    }
    queue(false,11)
  }
}
