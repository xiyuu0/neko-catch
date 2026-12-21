// Secondary flex of the rubber mounts and the spring-loaded housing.
// The rigid-body solver owns contact, slip, support and the award. A small
// damped suspension samples measured impulses on the same clock as Rapier.
const clamp=(x,limit)=>Math.max(-limit,Math.min(limit,x))
class Spring {
  constructor(frequency,damping,limit){
    this.k=frequency**2
    this.damping=damping
    this.limit=limit
    this.speed=this.x=0
  }
  advance(dt,target=0,kick=0){
    this.speed+=kick+dt*(this.k*(target-this.x)-this.damping*this.speed)
    this.x+=dt*this.speed
    if(Math.abs(this.x)>this.limit){
      this.x=clamp(this.x,this.limit)
      this.speed*=.12
    }
    if(Math.abs(this.x)<.00001&&Math.abs(this.speed)<.0002)this.x=this.speed=0
    return this.x
  }
}

export class Compliance {
  constructor(){
    this.mounts=[new Spring(39,19,.018),new Spring(39,19,.018)]
    this.pod=new Spring(34,15,.035)
    this.bush=new Spring(37,18,.028)
    this.pivot=new Spring(42,20,.024)
    this.value={rear:0,front:0,ride:0,heave:0,sway:0,lean:0}
    this.support=0
  }
  step(g,dt){
    const {value:v}=this
    const [left,right]=g.drive.arms
    const [rear,front]=g.supports
    const mass=g.carton.mass
    const resting=mass*13.8*dt
    // Reject resting loads and substep chatter. Recontact after a lift
    // transfers signed upward momentum into the two bearings separately.
    const deflect=(r,index)=>{
      const impulse=Math.max(0,r.strike-resting*.65)
      const j=impulse*(r.justLanded?1:.18)
      return this.mounts[index].advance(dt,0,-Math.min(.96,j*.30))
    }
    v.rear=deflect(rear,0)
    v.front=deflect(front,1)
    this.support=rear.engaged||front.engaged?1:Math.max(0,this.support-dt*28)
    v.ride=this.support
    // The vertical response is signed. Pressing a corner compresses the
    // suspension upwards, carrying a carton stretches it downwards. The
    // stored energy dissipates when a shoe slips free.
    const carried=left.vertical+right.vertical
    const unequal=right.vertical-left.vertical
    const obstruction=right.resistance-left.resistance
    v.heave=this.pod.advance(dt,clamp(-.00135*carried,.024))
    v.sway=this.bush.advance(dt,.019*obstruction)
    v.lean=this.pivot.advance(dt,clamp(-.00125*unequal,.018))
  }
}

export function sampleFlex(a,b,t){
  if(!a&&!b)return null
  const mix=k=>(1-t)*(a?.[k]??0)+t*(b?.[k]??0)
  return {rear:mix('rear'),front:mix('front'),ride:mix('ride'),
    heave:mix('heave'),sway:mix('sway'),lean:mix('lean')}
}

