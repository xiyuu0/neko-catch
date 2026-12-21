import RAPIER from '@dimforge/rapier3d-compat'
import { STEP } from './game.js'
import { cartonCollider,cartons } from './boxes.js'

const halfWidth=3.21, rear=-2.28, seam=2.34, front=5.55
const high=-3.52, low=-5.83, halfThickness=.1
const speed=v=>Math.hypot(v.x,v.y,v.z)

// The exit is a separate world. Only the rigid body's state crosses the
// handoff, so the carriage and the final pose in the game remain untouched.
export class Delivery {
  constructor(sourceBox, onCue=()=>{},profile=cartons[0]) {
    this.onCue=onCue
    this.ticks=0
    this.done=false
    this.quiet=0
    this.landedAt=null
    this.trayAt=null
    this.trayImpulse=0
    this.stopAt=null
    this.stopImpulse=0
    this.sliding=false
    this.hitStop=false
    this.scrape={speed:0,force:0,chute:true}
    const world=this.world=new RAPIER.World({x:0,y:-13.8,z:0})
    world.timestep=STEP
    world.numSolverIterations=10
    const p=sourceBox.translation(), v=sourceBox.linvel()
    this.box=world.createRigidBody(RAPIER.RigidBodyDesc.dynamic()
      .setTranslation(p.x,p.y,p.z).setRotation(sourceBox.rotation())
      .setLinvel(v.x,v.y,v.z).setAngvel(sourceBox.angvel())
      .setLinearDamping(sourceBox.linearDamping())
      .setAngularDamping(sourceBox.angularDamping()).setCcdEnabled(true))
    const shape=RAPIER.ColliderDesc
    this.carton=world.createCollider(cartonCollider(shape,profile),this.box)

    // The board centre sits half a thickness beneath the top, along its normal.
    const angle=Math.atan2(high-low,seam-rear)
    const length=Math.hypot(high-low,seam-rear)
    const y=(high+low)/2-halfThickness*Math.cos(angle)
    const z=(rear+seam)/2-halfThickness*Math.sin(angle)
    this.ramp=world.createCollider(shape.cuboid(halfWidth,halfThickness,length/2)
      .setTranslation(0,y,z).setRotation({x:Math.sin(angle/2),y:0,z:0,w:Math.cos(angle/2)})
      .setFriction(.075).setFrictionCombineRule(RAPIER.CoefficientCombineRule.Min).setRestitution(.14))
    this.tray=world.createCollider(shape.cuboid(halfWidth,halfThickness,(front-seam)/2)
      .setTranslation(0,low-halfThickness,(seam+front)/2)
      .setFriction(.22).setFrictionCombineRule(RAPIER.CoefficientCombineRule.Min).setRestitution(.032))
    this.stop=world.createCollider(shape.cuboid(halfWidth,4,halfThickness)
      .setTranslation(0,-3,front+halfThickness).setFriction(.48).setRestitution(.42))
    world.createCollider(shape.cuboid(halfWidth,4,halfThickness)
      .setTranslation(0,-3,rear-halfThickness).setFriction(.22))
    for(const side of [-1,1]) {
      world.createCollider(shape.cuboid(halfThickness,4,(front-rear)/2)
        .setTranslation(side*(halfWidth+halfThickness),-3,(front+rear)/2).setFriction(.22))
    }
  }

  get time() { return this.ticks*STEP }

  contact(surface) {
    let impulse=0, slip=0
    this.world.contactPair(this.carton,surface,m=>{
      for(let i=0;i<m.numContacts();i++) impulse+=m.contactImpulse(i)
      if(!m.numSolverContacts())return
      const v=this.box.velocityAtPoint(m.solverContactPoint(0))
      const n=m.normal(), vn=n.x*v.x+n.y*v.y+n.z*v.z
      slip=Math.max(slip,Math.hypot(v.x-vn*n.x,v.y-vn*n.y,v.z-vn*n.z))
    })
    return {impulse,slip}
  }

  step() {
    if(this.done)return
    this.world.step()
    this.ticks++
    const {impulse,slip}=this.contact(this.ramp)
    const tray=this.contact(this.tray)
    if(this.trayAt===null && tray.impulse>0)this.trayAt=this.time
    if(this.trayAt!==null&&this.time-this.trayAt<.1){
      this.trayImpulse=Math.max(this.trayImpulse,tray.impulse)
    }
    // Contact readings drive light and audio. Include the tray as the carton
    // coasts across the seam, and silence the rub while it is airborne.
    this.scrape.force=(impulse+tray.impulse)/STEP
    this.scrape.speed=Math.max(impulse>0 ? slip : 0,tray.impulse>0 ? tray.slip : 0)
    if(!this.sliding && impulse>0) {
      if(this.landedAt===null) {
        this.landedAt=this.time
        this.onCue('land',{impulse,speed:slip,x:this.box.translation().x})
      } else if(this.time-this.landedAt>.06 && slip>.15) {
        this.sliding=true
        this.onCue('chute',{impulse,speed:slip,x:this.box.translation().x})
      }
    }
    const stop=!this.hitStop && this.contact(this.stop)
    if(stop && stop.impulse>.05) {
      this.hitStop=true
      this.stopAt=this.time
      this.stopImpulse=stop.impulse
      this.onCue('land',{impulse:stop.impulse,speed:stop.slip,x:this.box.translation().x,stop:true})
    }
    const still=speed(this.box.linvel())<.025 && speed(this.box.angvel())<.035
    this.quiet=still && tray.impulse>0 ? this.quiet+1 : 0
    this.done=this.box.isSleeping() || this.quiet>=18 || this.time>=4
    if(this.done)this.scrape.speed=this.scrape.force=0
  }

  dispose() {
    if(!this.world)return
    this.done=true
    this.world.free()
    this.world=null
  }
}
