// This clock only adjusts render resolution. Only consecutive animation
// frames qualify. Idle, tab, dialog and first-frame delays aren't GPU samples.
export function renderBudget(resize) {
  const scales=[1,.86,.73,.62]
  let level=0,last=0,samples=0,over=0,spare=0,settle=0
  function clear(){
    samples=over=spare=last=0
  }
  function reset(){
    level=settle=0
    clear()
  }
  function frame(now,active,fps=60) {
    if(!active || !Number.isFinite(now)){clear();return}
    const gap=now-last
    const first=!last
    last=now
    if(first || gap<=0 || gap>300)return
    if(settle>0){settle--;return}
    const interval=1000/fps
    if(gap>interval*1.2)over++
    if(gap<interval*1.11)spare++
    samples++
    // Downshift on sustained misses. Only upshift with 1.5 s of headroom.
    const next=over>=6 ? Math.min(level+1,scales.length-1)
      : spare>=86 ? Math.max(level-1,0) : level
    if(next!==level) {
      level=next
      resize(scales[level])
      settle=10
      clear()
    }else if(samples>=18){
      if(over>0)spare=0
      samples=over=0
    }
  }
  return {frame,reset}
}

// Pace only rendering. Keep the deadline tied to the previous deadline so
// fractional refresh intervals (e.g. 90 Hz panels) don't accumulate drift.
export function frameGate(){
  let due=0,rate=0
  return (stamp,fps)=>{
    const step=1000/fps
    if(rate!==fps || stamp-due>=step){
      rate=fps
      due=stamp
    }
    if(stamp+.75<due)return false
    due+=step
    return true
  }
}

// Legacy browsers may timestamp a pointer relative to the Unix epoch.
// Use the hardware event time even when the render queue runs behind.
export function inputTime(stamp,now,origin) {
  const time=stamp>1e12?stamp-origin:stamp
  return time>0 && Number.isFinite(time)?Math.min(now,time):now
}
