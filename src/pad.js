import {Quaternion,Vector3} from 'three'

// One extruded backing with a shallow arc across its underside. Both the
// collision hull and the visible cover use the same section and edge radius.
export const rubber={halfX:.098,halfY:.026,halfZ:.066,radius:.032,rise:.037,steps:4}
export function soleSection(){
  const {halfY:y,halfZ:z,rise,steps}=rubber
  const section=[]
  for(let i=-steps;i<=steps;i++){
    const u=i/steps
    section.push([u*z,-y+rise*u*u])
  }
  return [...section,[z,y],[-z,y]]
}
export function roundedSole(shape){
  const points=[]
  for(const x of [-rubber.halfX,rubber.halfX]){
    for(const [z,y] of soleSection())points.push(x,y,z)
  }
  return shape.roundConvexHull(new Float32Array(points),rubber.radius)
}

const underside=soleSection()
// A stop can arrive one physics step earlier on a tilted lid. Recover the
// seating datum from the actual carton plane and the curved support hull.
// Only the wrist command changes. Rapier still decides whether it can pull.
export function seatOnFace(g,side,fallback){
  const pad=g.pads[side],c=g.cushions[side],p=pad.translation()
  const q=new Quaternion().copy(g.box.rotation()).normalize()
  const normal=new Vector3().copy(c.normal).applyQuaternion(q.clone().invert())
  const axis=Math.abs(normal.x)>.998?'x':Math.abs(normal.y)>.998?'y':Math.abs(normal.z)>.998?'z':null
  if(!axis)return fallback
  const height=axis==='x'?g.carton.w:axis==='y'?g.carton.h:g.carton.d
  const sign=Math.sign(normal[axis])
  normal.set(0,0,0)[axis]=sign
  normal.applyQuaternion(q)
  const arm=normal.clone().applyQuaternion(new Quaternion().copy(pad.rotation()).normalize().invert())
  let lowest=Infinity
  for(const [z,y] of underside)lowest=Math.min(lowest,arm.z*z+arm.y*y)
  const support=rubber.radius+rubber.halfX*Math.abs(arm.x)-lowest
  const gap=new Vector3().copy(p).sub(g.box.translation()).dot(normal)-.5*height
  const datum=p.y+(support-gap)/normal.y-g.bridge.preload-g.bridge.lid.bedding[side]
  // Never use a grazing contact to force the shoe through a folded edge.
  return fallback+Math.max(-rubber.radius/2,Math.min(rubber.radius/2,datum-fallback))
}

// A face has a single dominant normal in carton space. In the radius between
// two faces the normal sweeps continuously from one face to the next.
const unit=x=>Math.min(1,Math.max(0,x))
export function bevel(normal,inverse,scratch){
  const n=scratch.copy(normal).applyQuaternion(inverse)
  const u=unit((.998-Math.max(Math.abs(n.x),Math.abs(n.y),Math.abs(n.z)))/.077)
  return u*u*(3-2*u)
}

export const pressLabel={face:'壓住盒面',edge:'頂住盒邊',side:'推住盒側',hook:'勾住盒底'}

// Each physical shoe has its own passive compression. The backing follows
// the motor, the working surface gives under the previous step's reaction.
// Neither the carton pose nor its velocities are ever written here.
export class Cushion {
  point=new Vector3()
  normal=new Vector3()
  offset=new Vector3()
  compression=new Vector3()
  local=new Vector3()
  spot=new Vector3()
  temp=new Vector3()
  inverse=new Quaternion()
  pressure=0
  edge=0
  mode=''
  ticks=0
  previous=''
  heard=0
  constructor(){this.clear()}

  clear(){
    this.impulse=0
    this.patch=0
    this.point.set(0,0,0)
    this.normal.set(0,0,0)
  }

  read(m,flipped,impulse,inverse){
    if(impulse<.0001)return
    const count=m.numSolverContacts()
    let touched=0
    this.temp.set(0,0,0)
    for(let k=0;k<count;k++){
      if(m.solverContactDist(k)>.002)continue
      this.temp.add(m.solverContactPoint(k))
      touched++
    }
    if(!touched)return
    // Geometric contacts and solver contacts can have different counts.
    // Use the centroid of each active manifold, weighted by its impulse.
    this.point.addScaledVector(this.temp,impulse/touched)
    const n=m.normal()
    this.normal.addScaledVector(n,flipped?-impulse:impulse)
    this.patch+=impulse*bevel(n,inverse,this.temp)
    this.impulse+=impulse
  }

  settle(pad,dt,bearing){
    const loaded=this.impulse>.002
    const stress=loaded?this.impulse/dt:0
    if(loaded){
      this.point.multiplyScalar(1/this.impulse)
      this.normal.normalize()
      this.edge=this.patch/this.impulse
      this.local.copy(this.point).sub(pad.translation())
        .applyQuaternion(this.inverse.copy(pad.rotation()).invert())
      this.spot.lerp(this.local,this.pressure<.025?1:.34)
    }
    // The curved shoulder concentrates pressure over less area than a face.
    const target=unit(stress/(12-4*this.edge))
    const response=1-Math.exp(-dt/(target>this.pressure ? .021 : .049))
    this.pressure+=(target-this.pressure)*response
    this.offset.lerp(this.temp.copy(this.normal).multiplyScalar(target*.010),response)
    this.compression.copy(this.offset).applyQuaternion(this.inverse)
    if(!loaded){
      this.mode=''
      if(this.pressure<.001){this.offset.set(0,0,0);this.compression.set(0,0,0);this.pressure=0}
      return
    }
    const pressing=this.local.y<-.012 && this.normal.y>.48
    this.mode=pressing?(this.edge>.53?'edge':'face'):
      bearing && this.normal.y<-.44?'hook':'side'
  }

  feedback(side,emit){
    // Ignore the first impact and intermittent grazing. Play each response
    // only once per pad, even if a loaded crease chatters against the rubber.
    const mode=this.pressure>.12?this.mode:''
    this.ticks=mode===this.previous?this.ticks+1:1
    this.previous=mode
    const bit=mode==='face'?1:mode==='edge'?2:0
    if(!bit || this.ticks!==9 || (this.heard&bit))return
    this.heard|=bit
    emit(mode==='face'?'press':'crease',{
      side,x:this.point.x,z:this.point.z,impulse:this.impulse,mode
    })
  }
}
