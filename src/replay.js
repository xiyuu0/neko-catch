import { MathUtils, Quaternion, Vector3 } from 'three'
import { STEP } from './game.js'
import { suspension } from './direction.js'
import { moments } from './moments.js'

const translation = body => new Vector3().copy(body.translation())

// Record once on release, then once after each fixed step. Keep only the
// visible pose so playback stays independent of the live physics world.
export class Replay {
  #frames = []
  #signals = []
  #swingX=suspension()
  #swingZ=suspension()

  clear() {
    this.#frames.length = 0
    this.#signals.length = 0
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

  moments(bridge,carton) {
    return moments(this.#frames,this.#signals,bridge,carton,STEP)
  }

  shot(){
    const hit=this.#signals.find(e=>e.name==='contact')
    const entry=this.#frames[0]
    return {
      first:hit?.time??Math.min(this.duration,1),
      side:hit && hit.data.x<entry.position.x ? -1:1
    }
  }

  record(machine) {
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
