import { MathUtils, Quaternion, Vector3 } from 'three'
import { STEP } from './game.js'
import { suspension } from './direction.js'
import { moments, practiceResult, passageFrame } from './moments.js'
import { sampleFlex } from './compliance.js'

const translation = body => new Vector3().copy(body.translation())

// Record once on release, then once after each fixed step. Keep only the
// visible pose so playback stays independent of the live physics world.
export class Replay {
  #frames = []
  #signals = []
  #pullOriginX
  #swingX=suspension()
  #swingZ=suspension()

  clear() {
    this.#frames.length = 0
    this.#signals.length = 0
    this.#pullOriginX=undefined
    this.#swingX(0,0)
    this.#swingZ(0,0)
  }

  // Crossings only. A scrub, pause or jump back never plays a burst of
  // old sounds. Following a seek, real-time playback picks up from there.
  cues(from,to,emit){
    if(to<=from)return
    for(const {time,name,data} of this.#signals){
      if(time>to)break
      if(time>from)emit(name,data)
    }
  }

  get duration() {
    return Math.max(0, this.#frames.length - 1) * STEP
  }

  // The same camera must fit both poses. Projecting each end to a fresh
  // centre would erase the very translation we are trying to compare.
  comparison(bridge,carton){
    const won=this.#frames.at(-1).state==='won'
    const end=won?passageFrame(this.#frames,bridge):this.#frames.length-1
    const a=this.#frames[0],b=this.#frames[end]
    const center=a.position.clone().lerp(b.position,.5)
    const span=Math.hypot(carton.w,carton.h,carton.d)+.78+a.position.distanceTo(b.position)
    return {center,span,after:false,won,end:end*STEP}
  }

  moments(bridge,carton) {
    return moments(this.#frames,this.#signals,bridge,carton,STEP)
  }

  result(bridge,carton){
    return practiceResult(this.#frames,this.#signals,bridge,carton)
  }

  feedback(bridge,carton){
    const result=this.result(bridge,carton)
    if(!result||result.startsWith('夾空')||result==='成功出獎！')return result
    if(bridge.generation>=15&&result.startsWith('救盒 · '))return '成功'+result
    const points=this.moments(bridge,carton)
    const slip=points.find(p=>p.kind==='skid')
    const support=points.find(p=>p.kind==='hook'||p.kind==='face'||p.kind==='edge'||p.kind==='side')
    if(/^[前後左右]移約/.test(result)){
      const y=this.#frames[0].position.y
      const lift=this.#frames.find(f=>f.state==='lift'&&f.seat&&f.position.y>y+.035)
      if(lift){
        const both=this.#frames.some(f=>f.state==='lift'&&f.seat===3&&f.position.y>y+.035)
        const who=both?'雙爪':lift.seat===1?'左爪':'右爪'
        return who+'托起 · '+result
      }
      if(support||slip)return (support??slip).label+' · '+result
    }
    const event=slip??support
    if(event&&(result==='盒位變化好細'||result==='盒身停定'))return event.label+' · '+result
    return result
  }

  shot(){
    const hit=this.#signals.find(e=>e.name==='contact')
    const entry=this.#frames[0]
    const end=this.#frames.at(-1)
    const lift=this.#frames.findIndex(f=>f.state==='lift')
    const lastLoad=this.#frames.findLastIndex(f=>f.touching)
    const start=this.#frames.find(f=>f.lidSide!=null)
    let lid
    if(start){
      const hand=start.lidSide
      const stop=this.#frames.findLast(f=>f.touching&(1<<hand))
      if(stop){
        // The reference frame must stay fixed when seeking between contact,
        // compression and take-off. Following a moving shoe hides the stroke.
        const center=start.pads[hand].clone().lerp(stop.pads[hand],.5)
        lid={hand,center,near:start.pads[hand].z>=start.position.z}
      }
    }
    // A result can be shown during the empty return stroke, but only when
    // the carton is within a few millimetres and a fraction of a degree of
    // its final pose. A slow pivot can continue well after the shoes lift.
    const moving=this.#frames.findLastIndex(f=>f.position.distanceToSquared(end.position)>.000036||
      1-Math.abs(f.orientation.dot(end.orientation))>.000012)
    return {
      first:hit?.time??Math.min(this.duration,1),
      lid,
      released:lift<0?Infinity:Math.max(lift,lastLoad+1)*STEP,
      settled:Math.max(lift,lastLoad+1,moving+1)*STEP,
      side:hit && hit.data.x<entry.position.x ? -1:1
    }
  }

  record(machine) {
    // A fixed reference on the rack makes the shoe and lid travel visible
    // together. It stays the same when playing slowly or seeking backwards.
    if(machine.lidPull)this.#pullOriginX??=this.#frames[0]?.position.x
    for(const signal of machine.signals??[]){
      this.#signals.push({time:this.#frames.length*STEP,...signal})
    }
    const previous=this.#frames.at(-1)
    const returning=previous && machine.state==='return'
    // The homing motor runs on the physical clock. Feed the actual travel
    // of each axis, so a short stroke cannot create a full-length rebound.
    const vx=returning?(machine.x-previous.head.x)/(4*STEP):0
    const vz=returning?(previous.head.z-machine.z)/(4*STEP):0
    const fingers=key=>machine.lips?.reduce((mask,lip,i)=>
      (lip[key]||machine.soles?.[i][key]) ? mask|(1<<i) : mask,0)??0
    this.#frames.push({
      // Record real contact separately from the damped load used to draw
      // the rubber. It can take several more frames for the rubber to relax.
      touching:machine.drive?.arms?.reduce((mask,a,i)=>a.contact?mask|(1<<i):mask,0)??0,
      lidSide:machine.lidPull?.side,
      rods:machine.rails?.reduce((mask,r,i)=>r.engaged?mask|(1<<i):mask,0)??0,
      rolling:machine.rails?.reduce((mask,r,i)=>r.engaged&&r.edge>.5?mask|(1<<i):mask,0)??0,
      pivots:machine.flexible?machine.rails.map(r=>r.point&&new Vector3().copy(r.point)):undefined,
      cushions:machine.cushions?.map(c=>({
        mode:c.mode,pressure:c.pressure,spot:c.spot.clone(),compression:c.compression.clone(),edge:c.edge
      })),
      seat:fingers('bearing'),skid:fingers('sliding'),
      state: machine.state,
      ticks: machine.ticks,
      head: new Vector3(machine.x, machine.y, machine.z),
      pads: machine.pads.map(translation),
      wrists: machine.pads.map(p=>new Quaternion().copy(p.rotation())),
      contactLoad: [...machine.contactLoad],
      railLoad: [...(machine.railLoad??[0,0])],
      heave: machine.heave??0,
      flex:machine.flex?{...machine.flex}:null,
      swayX:returning?this.#swingX(vx,STEP):0,
      swayZ:returning?this.#swingZ(vz,STEP):0,
      friction:machine.scrape?.speed??0,
      load:machine.scrape?.force??0,
      drive: ['lean','give','tension','squeeze'].map(key=>machine.drive?.[key]??0),
      position: translation(machine.box),
      orientation: new Quaternion().copy(machine.box.rotation())
    })
  }

  sample(seconds = 0) {
    const last = this.#frames.length - 1
    if (last < 0) return null
    const frame = MathUtils.clamp(seconds / STEP, 0, last)
    // A timestamp computed as n * STEP can divide back to just below n.
    const i = Math.floor(frame + 1e-9)
    const a = this.#frames[i], b = this.#frames[Math.min(i + 1, last)]
    const t = Math.max(0, frame - i)
    const { x, y, z } = a.head.clone().lerp(b.head, t)
    const position = a.position.clone().lerp(b.position, t)
    const orientation = a.orientation.clone().slerp(b.orientation, t)
    return {
      state: a.state,
      pullOriginX:this.#pullOriginX,
      elapsed:frame*STEP,
      // Phase counters restart at zero. Never blend back towards that zero.
      ticks: a.ticks + t,
      x, y, z,
      contactLoad: a.contactLoad.map((f, k) => MathUtils.lerp(f, b.contactLoad[k], t)),
      railLoad: a.railLoad.map((f, k) => MathUtils.lerp(f, b.railLoad[k], t)),
      cushions:a.cushions?.map((c,k)=>{
        const next=b.cushions[k]
        return {mode:c.mode,pressure:MathUtils.lerp(c.pressure,next.pressure,t),
          spot:c.spot.clone().lerp(next.spot,t),compression:c.compression.clone().lerp(next.compression,t),
          edge:MathUtils.lerp(c.edge,next.edge,t)}
      }),
      heave: MathUtils.lerp(a.heave,b.heave,t),
      flex:sampleFlex(a.flex,b.flex,t),
      sway:{x:MathUtils.lerp(a.swayX,b.swayX,t),z:MathUtils.lerp(a.swayZ,b.swayZ,t)},
      scrape:{speed:MathUtils.lerp(a.friction,b.friction,t),force:MathUtils.lerp(a.load,b.load,t)},
      drive:{
        lean:MathUtils.lerp(a.drive[0],b.drive[0],t),
        give:MathUtils.lerp(a.drive[1],b.drive[1],t),
        tension:MathUtils.lerp(a.drive[2],b.drive[2],t),
        squeeze:MathUtils.lerp(a.drive[3],b.drive[3],t)
      },
      pads: a.pads.map((p, k) => {
        const point = p.clone().lerp(b.pads[k], t)
        const rotation = a.wrists[k].clone().slerp(b.wrists[k],t)
        return { translation: () => point, rotation: () => rotation }
      }),
      box: { translation: () => position, rotation: () => orientation }
    }
  }
}
