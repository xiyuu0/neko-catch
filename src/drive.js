// Single motor on the vertical axis, two sprung wrists on a crosshead.
// The carriage sees the reaction at the rubber shoes, including friction.
// Nothing in this component reads a prize ID, previous turns or a win state.
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n))
const norm=(v,limit)=>clamp(v/limit,0,1)

// Use the requested force (including velocity feedback), not just the
// target, to tell a pinch from an outward stroke on either side.
export function jawDrive(error,speed,sign,motor,returning){
  const raw=310*error-12*speed
  const limit=returning||sign*raw>0 ? motor.open??motor.close : motor.close
  return {force:clamp(raw,-limit,limit),limit}
}

export class Crosshead {
  constructor(step, loaded=false, compliant=false) {
    this.dt=step
    this.loaded=loaded
    this.compliant=compliant
    this.arms=[-1,1].map(sign=>({sign}))
    this.reset()
  }

  reset(){
    for(const arm of this.arms)Object.assign(arm,{
      incoming:0, vertical:0, load:0, press:0, contact:false, hard:false,
      grip:false, sliding:false, mute:0, resistance:0
    })
    this.tension=0
    this.squeeze=0
    this.balance=this.lean=this.rate=0
    this.liftClock=this.closeClock=this.stopTicks=0
    this.give=0
    this.velocity=0
  }

  engage(pads){
    // Free a limited pitch about X as well as the roll about Z. A corner
    // can now twist the shoe fore or aft. Y remains pinned to the axle.
    for(const pad of pads)pad.setEnabledRotations(true,false,true,true)
  }

  lift(){
    // Motor back-EMF: a loaded carriage travels less in the same time.
    // Release is still on the mechanical timer, independent of this travel.
    this.liftClock+=this.dt*(1-(this.loaded ? .42 : .29)*this.tension)
    return this.liftClock
  }

  close(){
    // The more heavily obstructed wrist slows the common gear train. The
    // clutch still limits each finger independently, even at full stall.
    this.closeClock+=this.dt*(1-.32*Math.max(this.arms[0].resistance,this.arms[1].resistance))
    return this.closeClock
  }

  push(i,pad,x,y,z,bridge,returning,span){
    const arm=this.arms[i],dt=this.dt
    // The axle tilts under asymmetric vertical reaction. In v5 its two ends
    // follow the actual span, so the longer lever deflects farther.
    if(this.loaded)y+=arm.sign*this.lean*span
    const p=pad.translation(),v=pad.linvel(),q=pad.rotation(),w=pad.angvel()
    const tilt=2*Math.atan2(q.x,q.w), roll=2*Math.atan2(q.z,q.w)
    // Urethane bushings stiffen near the mechanical stops. The spring,
    // not an angle overwrite, brings a released wrist back to its seat.
    const torque=(angle,omega,k,d,stop)=>
      -k*angle-d*omega-64*Math.sign(angle)*Math.max(0,Math.abs(angle)-stop)
    pad.applyTorqueImpulse({
      x:torque(tilt,w.x,15,.34,.095)*dt,y:0,
      z:torque(roll,w.z,18,.37,.165)*dt
    },true)
    const f=(error,speed,cap)=>clamp(310*error-12*speed,-cap,cap)
    const heightLimit=y>=p.y?bridge.lift:17.5
    // An obstructed arm can store a large position error. The motor's
    // available torque decreases with speed when the obstruction clears.
    // Braking is never reduced. The rail motor drives the return separately.
    const backEMF=(force,vel,limit,free)=>{
      if(returning||Math.abs(vel)<free-.92)return force
      const cap=limit*clamp((free-Math.abs(vel))/.92,-1,1)
      return vel>0?Math.min(force,cap):Math.max(force,-cap)
    }
    const jaw=jawDrive(x-p.x,v.x,arm.sign,bridge,returning)
    const fx=backEMF(jaw.force,v.x,jaw.limit,3.25)
    const fy=backEMF(f(y-p.y,v.y,heightLimit),v.y,heightLimit,3.75)
    const fz=backEMF(f(z-p.z,v.z,14),v.z,14,3.3)
    // The link cannot deliver full squeeze, traction and lift simultaneously.
    const demand=Math.hypot(fx/jaw.limit,fy/heightLimit,fz/14)
    const scale=dt/Math.max(1,demand/1.29)
    arm.incoming=pad.mass()*v.y+fy*scale
    if(this.compliant)arm.inward=pad.mass()*v.x+fx*scale
    pad.applyImpulse({x:fx*scale,y:fy*scale,z:fz*scale},true)
    arm.press=norm(arm.sign*(p.x-x),.29)
  }

  measure(i,pad,cartonImpulse,railImpulse,slip,command,emit,outer=false) {
    const a=this.arms[i],dt=this.dt
    const v=pad.linvel()
    // Gravity is disabled only on the hanging pads. Subtracting outgoing
    // momentum from driven momentum gives the load including tangential drag.
    const reaction=(a.incoming-pad.mass()*v.y)/dt
    const force=clamp(reaction,-24,command.lift)
    a.vertical+=(force-a.vertical)*.29
    a.load=norm(a.vertical,command.lift)
    const hard=railImpulse>.003, contact=cartonImpulse>.003
    if(this.compliant){
      const resistance=(hard||contact)?norm(a.sign*(pad.mass()*v.x-a.inward),dt*command.close):0
      a.resistance+=(resistance-a.resistance)*(resistance>a.resistance ? .31 : .14)
    }
    const hit=(kind,impulse)=>{
      const p=pad.translation()
      emit?.(kind,{impulse,speed:Math.abs(v.y),x:p.x,z:p.z,near:p.z>0,side:i,outer})
    }
    if(a.mute>0)a.mute--
    if(!a.mute && hard && !a.hard && railImpulse>.048){
      hit('metal',railImpulse)
      a.mute=20
    }
    if(!a.mute && slip && !a.sliding && contact){
      hit('skid',cartonImpulse)
      a.mute=16
    }
    if(contact && a.load>.22)a.grip=true
    if(!contact&&a.contact&&a.grip){
      if(!a.mute && a.load>.12)hit('release',dt*a.vertical)
      a.grip=false
    }
    a.hard=hard
    a.contact=contact
    a.sliding=slip
  }

  settle(bridge) {
    const [left,right]=this.arms
    this.tension=norm(Math.max(0,left.vertical)+Math.max(0,right.vertical),2*bridge.lift)
    this.squeeze=this.compliant?Math.max(left.resistance,right.resistance):(left.press+right.press)*.5
    this.balance=clamp((right.vertical-left.vertical)/bridge.lift,-1,1)
    const pressing=Math.max(-left.vertical,-right.vertical,0)
    this.stopTicks=pressing>7.8?this.stopTicks+1:0
    // The loaded crosshead tips into the heavier wrist, then settles.
    const deflection=this.compliant ? .068 : .054
    this.rate+=this.dt*(272*(-deflection*this.balance-this.lean)-19*this.rate)
    this.lean+=this.dt*this.rate
    this.velocity+=this.dt*(315*(.057*this.tension-this.give)-21*this.velocity)
    this.give+=this.dt*this.velocity
  }
}
