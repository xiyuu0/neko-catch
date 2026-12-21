const smooth=v=>v*v*(3-2*v)

// Both wrists hang from one lift. The reel can slip, the steel links cannot.
export const motionModel=9
export const homeTime=1.02
export class Hoist {
  constructor(dt){
    this.dt=dt
    this.lost=this.stuck=this.release=this.extra=this.trips=0
  }
  step(g,command,top){
    const dt=this.dt
    const left=g.pads[0].translation(),right=g.pads[1].translation()
    const low=Math.min(left.y,right.y)
    const gap=g.y-g.drive.give-low
    const cap=low+g.drive.give+.167
    const side=left.y<right.y?0:1
    const speed=g.pads[side].linvel().y
    // As long as the load is moving up, let it pivot on the rail normally.
    // A stationary shoe after opening needs a little slack and extra travel.
    const opening=g.spread??1.03
    const stalled=g.span>=opening-.01&&gap>.136&&speed<.11
    this.stuck=stalled?this.stuck+dt:Math.max(0,this.stuck-2*dt)
    if(!this.release&&this.stuck>.084){
      this.stuck=0
      this.trips++
      this.release=dt
      this.startSpan=this.extra
      this.seat=Math.max(g.bottom-.06,low-.04)
      const impulse=dt*Math.max(0,g.drive.arms[side].vertical)
      g.mechanism('clutch',{x:g.x,z:g.z,side,impulse,speed:Math.abs(speed)})
    }
    let target=cap
    if(this.release){
      const t=this.release
      target=Math.min(cap,this.seat+Math.max(0,t-.19)*2.15)
      // If the shoe still catches the same edge at normal full opening,
      // use the remaining outward travel. At the carriage limit this
      // leaves clearance between the outside of the wrist and the glass.
      const clearance=Math.min(.435,1.465-opening)
      const spread=this.trips===1 ? .185 : g.compliant&&this.trips>=3 ? clearance : .30
      this.extra=this.startSpan+(spread-this.startSpan)*smooth(Math.min(1,t/.19))
      if(t>=.385)this.release=0
      else this.release+=dt
    }else{
      this.extra=Math.max(0,this.extra-dt*.76)
    }
    g.span+=this.extra
    // The clutch dissipates the excess stroke. Do not wind it up and
    // catapult the free wrist when the other one comes loose.
    const intended=command-this.lost
    const next=Math.max(g.y-1.45*dt,Math.min(intended,target))
    if(intended>next)this.lost+=intended-next
    // Brake into the top bearing with continuous speed at both ends.
    const runout=.155
    if(next<=top-runout)return next
    const remaining=Math.max(0,top+runout-next)
    return top-remaining*remaining/(4*runout)
  }
}
