import { Euler, MathUtils, Quaternion, Vector3 } from 'three'
import { claw } from './game.js'

const {clamp,smoothstep}=MathUtils
// Allow the pod to clear the lid when a toe reaches below the support rods.
export const upperLength=.89, lowerLength=1.20
const shoulderHeight=2.105
// Leave a little bend even at full travel. At a straight elbow a very small
// change in socket height would otherwise flip the entire linkage.
const reach=upperLength+lowerLength-.012
const limited=(x,limit)=>{
  const blend=Math.max(0,.065-Math.abs(x-limit))
  return Math.min(x,limit)-blend*blend/(4*.065)
}

class Finger {
  constructor(sign){
    this.sign=sign
    this.shoe=new Vector3()
    this.rotation=new Quaternion()
    this.wrist=new Vector3()
    this.shoulder=new Vector3()
    this.elbow=new Vector3()
    this.direction=new Vector3()
    this.out=new Vector3()
  }

  solve(head){
    const {shoulder,wrist,direction,out,sign}=this
    shoulder.add(head)
    direction.subVectors(wrist,shoulder)
    const span=direction.length()
    direction.multiplyScalar(1/span)
    const along=(upperLength**2-lowerLength**2+span*span)/(2*span)
    out.set(-direction.y*sign,direction.x*sign,0).normalize()
    this.elbow.copy(shoulder).addScaledVector(direction,along)
      .addScaledVector(out,Math.sqrt(Math.max(0,upperLength**2-along**2)))
  }
}

// Stateless from frame to frame, including a backwards seek through a replay.
// The shoes sit on the two rigid bodies. Lower the shared housing to respect
// the reach of BOTH rods before solving the two outer elbows.
export class Linkage {
  constructor(imported=true){
    this.imported=imported
    this.head=new Vector3()
    this.rotation=new Quaternion()
    this.tilt=new Euler()
    this.fingers=[new Finger(-1),new Finger(1)]
  }

  pose(game,stretch,sway,boxTop){
    const {fingers,head,rotation,imported}=this
    const [left,right]=fingers
    for(let i=0;i<2;i++){
      const f=fingers[i],pad=game.pads[i]
      f.load=clamp(Math.max(game.contactLoad[i],game.railLoad?.[i]??0),0,1)
      f.shoe.copy(pad.translation())
      f.rotation.copy(pad.rotation())
    }

    const low=left.shoe.y<right.shoe.y?left:right
    const high=low===left?right:left
    let x=game.x,z=game.z
    // Some old recordings already have a trapped shoe far below the
    // carriage during the return. Keep its contact visible and fold the
    // unloaded side back into reach, without changing the recorded world.
    if(high.shoe.y-low.shoe.y>.30){
      high.shoe.y=low.shoe.y+.30
      x=clamp(x,low.shoe.x-1.32,low.shoe.x+1.32)
      z=clamp(z,low.shoe.z-.22,low.shoe.z+.22)
      high.shoe.x+=x-game.x
      high.shoe.z+=z-game.z
    }
    this.x=x
    this.z=z
    // Keep the extra clearance for portrait views out of the working area.
    // Both ends of the metal linkage receive the same translation.
    const safe=Math.min(claw.top-.1,Math.max(1.48,boxTop+.14))
    // Limit the visual stroke relative to the vertical space available.
    // Otherwise a tall, propped carton can make the head race into the roof.
    const reserve=.56*(claw.top-safe)
    const clearance=clamp(stretch-(shoulderHeight-1.56),-reserve,reserve)
    const extension=clearance*smoothstep(Math.min(game.y,low.shoe.y+.08),safe,claw.top)
    const tension=clamp(game.drive?.tension??0,0,1)
    const heave=clamp(sway.y??0,-1,1)
    const swing=.049*(1-.55*tension)
    const flex=sway.flex
    const dx=-swing*sway.x+(flex?.sway??0),dz=swing*sway.z
    // Follow the signed reaction. An upward push from the rail and a
    // suspended load on that same side tip the pod in opposite directions.
    const lean=(game.drive?.lean??0)+(flex?.lean??0)
    rotation.setFromEuler(this.tilt.set(-dz*.75,0,dx*.75+lean))
    const bearing=limited(game.y-(game.drive?.give??0),low.shoe.y+.085)
    // When the shoe slips under a box, the elbows open a little further
    // before the lower bearing could sink through its lid.
    const housing=bearing+shoulderHeight+extension+.024*heave+(flex?.heave??0)
    head.set(x+dx,-limited(-housing,-boxTop-.59),z+dz)

    for(const f of fingers){
      const s=f.sign
      f.shoe.y+=extension
      f.wrist.set(.094*s,.089,0).applyQuaternion(f.rotation).add(f.shoe)
      const a=f.shoulder.set((imported ? .68 : .653)*s,imported ? -.173 : -.19,.027)
        .applyQuaternion(rotation)
      const dx=f.wrist.x-head.x-a.x,dz=f.wrist.z-head.z-a.z
      const vertical=Math.sqrt(Math.max(0,reach**2-dx*dx-dz*dz))
      head.y=limited(head.y,f.wrist.y-a.y+vertical)
    }
    left.solve(head)
    right.solve(head)
    return this
  }
}
