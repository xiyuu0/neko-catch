// All timing in seconds. The frame never feeds back to input or collision
// logic. A push-in can only begin after both controls have been released.
const smooth=(value,a,b)=>{
  const t=Math.min(1,Math.max(0,(value-a)/(b-a)))
  return t*t*(3-2*t)
}

// Closed-form damped oscillator. The suspension reacts to motor starts,
// braking and travel limits. Its recoil never feeds back into locked positions.
export function suspension() {
  let position=0,velocity=0,drive=0
  return (next,dt)=>{
    if (!dt) {
      position=velocity=drive=0
      return 0
    }
    // A greased bearing takes up the trolley impulse, then brakes the pod
    // before it can oscillate back through several cycles.
    velocity+=13*(next-drive)
    drive=next
    const damping=10.8, frequency=8.4
    const s=Math.sin(frequency*dt)/frequency,c=Math.cos(frequency*dt)
    const envelope=Math.exp(-damping*dt)
    const displacement=position
    position=envelope*((c+damping*s)*position+s*velocity)
    velocity=envelope*((c-damping*s)*velocity-(frequency**2+damping**2)*s*displacement)
    return Math.max(-1,Math.min(1,position+.095*drive))
  }
}
export function closeup(state,phaseTime,elapsed) {
  // Settle early during descent. Holding this framing through the loaded
  // stroke keeps sideways motion legible against a stationary pair of rods.
  const inShot=smooth(elapsed,.16,.72)
  if(state==='down'||state==='close')return inShot
  if(state==='lift')return inShot*(1-smooth(phaseTime,.22,.8))
  return 0
}

// Follow the two button holds on the same clock as the take, so scrubbing
// or changing playback speed never leaves the lesson on the wrong side.
export function lessonView(time,cues){
  const [,lock,inward,drop]=cues
  const side=smooth(time,lock.time,Math.min(inward.time,lock.time+.42))*
    (1-smooth(time,drop.time,drop.time+.36))
  return {yaw:side*Math.PI/2,tilt:0,scale:1}
}

export function cameraRig(){
  let blend=0
  return (target,dt,immediate=false)=>{
    if(immediate)blend=target
    else blend+=(target-blend)*(1-Math.exp(-dt*13))
    if(Math.abs(blend-target)<.001)blend=target
    return blend
  }
}

// Choose the open side based on the first real impact in the last take.
// All camera positions are functions of tape time, including after a seek.
export function highlight(t,first,length,side) {
  const mix=smooth(t,Math.max(0,first-.46),Math.max(.22,length-.06))
  const emphasis=smooth(t,first-.37,first+.31)*(1-smooth(t,length-.7,length))
  return {
    yaw:side*(.29+.335*mix),
    scale:1.05+.083*emphasis,
    tilt:.041*emphasis-.064*mix
  }
}
