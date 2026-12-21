import RAPIER from '@dimforge/rapier3d-compat'
import { Euler, Quaternion, Vector3 } from 'three'
import { bridges, motorFor, outerRail } from './bridges.js'
import { Crosshead, jawDrive } from './drive.js'
import { Hoist, homeTime, motionModel } from './hoist.js'

import { cartons, v10Cartons, v5Cartons, previousCartons, classicCarton, cartonCollider } from './boxes.js'
import { tangentSpeed, seatContact, Tread, resistAcrossTube } from './contact.js'
import { roundedSole, Cushion, bevel, seatOnFace } from './pad.js'
import { Compliance } from './compliance.js'

export const initPhysics = () => RAPIER.init()
export const STEP = 1 / 120
export const contactModel = bridges[0].generation
export const rail = { halfLength: 3.23, offset: bridges[0].offset, radius: .085, grip: .39, glide: .245 }
export const carton = cartons[0]
export const claw = { homeX: -1.56, homeZ: 1.65, top: 2.6, spread: 1.03, speed: 1.33 }
const clamp = (v, a, b) => Math.max(a, Math.min(v, b))
const ease = t => t * t * (3 - 2 * t)
const zero = {x: 0, y: 0, z: 0}
function setRailFriction(support,mu){
  if(mu===support.friction)return
  support.tube.setFriction(mu)
  support.friction=mu
}
const upright = {x:0,y:0,z:0,w:1}
const wrist = { spring:18, damping:.37 }
const ramp = (t, duration) => t < duration ? t*t/(2*duration) : t-duration/2
const closingTravel=.76
export const toe = { x: .106, y: .034, angle: .28, w: .09, h: .051, d: .182, bevel: .017 }
export const lipReach=.101

// Measure the relative tangential velocity where the upper rubber lip is
// bearing weight. A grazing side contact or a push from above cannot skid
// the underside of the carton along that lip.
function toeSlip(m,pad,box,lip) {
  if(!m.numContacts() || m.contactImpulse(0)<=STEP ||
     !m.numSolverContacts() || m.solverContactDist(0)>=.002)return 0
  const p=m.solverContactPoint(0), n=m.normal()
  if(p.y<=lip.translation().y || Math.abs(n.y)<=.7)return 0
  const a=box.velocityAtPoint(p), b=pad.velocityAtPoint(p)
  const x=a.x-b.x,y=a.y-b.y,z=a.z-b.z
  const vn=x*n.x+y*n.y+z*n.z
  return Math.hypot(x-vn*n.x,y-vn*n.y,z-vn*n.z)
}

// The pads are dynamic bodies. A limited-force servo lets them yield against a
// corner, a rail, or each other without driving a kinematic solid through the box.
function servo(body, x, y, z, drive, sign, returning) {
  const p = body.translation(), v = body.linvel()
  const impulse = (err, vel, limit) => STEP * clamp(310 * err - 12 * vel, -limit, limit)
  // A sprung pin through the wrist lets a loaded rubber shoe roll about Z.
  // Actual contact torques drive the joint, including on bare rails.
  const q=body.rotation()
  const angle=2*Math.atan2(q.z,q.w)
  const torque=-wrist.spring*angle-wrist.damping*body.angvel().z
  body.applyTorqueImpulse({x:0,y:0,z:torque*STEP},true)
  body.applyImpulse({
    x: STEP*jawDrive(x-p.x,v.x,sign,drive,returning).force,
    y: impulse(y - p.y, v.y, y >= p.y ? drive.lift : (drive.classic ? 23 : 17.5)),
    z: impulse(z - p.z, v.z, drive.classic ? 18 : 14)
  }, true)
}

export class Machine {
  constructor(onPhase = () => {}, bridge = bridges[0], boxIndex=bridge.box) {
    this.onPhase = onPhase
    this.bridge = bridge
    this.reset(boxIndex)
  }

  reset(boxIndex=this.boxIndex) {
    if(!Number.isInteger(boxIndex)||!cartons[boxIndex])throw Error('Unknown carton')
    const {classic,grip,friction,generation}=this.bridge
    this.boxIndex=boxIndex
    this.spread=this.bridge.spread??claw.spread
    this.compliant=generation>=11
    this.flexible=generation>=12
    this.boxInverse=new Quaternion()
    this.axis=new Vector3()
    const profiles=generation===4?previousCartons:generation===5?v5Cartons:this.compliant?cartons:v10Cartons
    this.carton=classic?classicCarton:profiles[boxIndex]
    this.rubber={grip,glide:classic?1.25:grip*.67}
    this.railFriction={grip:friction,glide:classic?rail.glide:this.bridge.glide??friction*.72}
    this.world?.free()
    const world = this.world = new RAPIER.World({ x: 0, y: -13.8, z: 0 })
    world.timestep = STEP
    world.numSolverIterations = 10
    const shape = RAPIER.ColliderDesc
    const body = RAPIER.RigidBodyDesc
    // Only the rail assembly and initial carton rotate. Gravity, glass and
    // the two-axis carriage remain vertical in the world frame.
    const {offset,rx,rz} = this.bridge
    const tilt = new Quaternion().setFromEuler(new Euler(rx,0,rz,'XYZ'))
    this.railAxis=this.bridge.sleeve&&rz?new Vector3(1,0,0).applyQuaternion(tilt):null
    this.acrossRack=new Vector3(0,0,1).applyQuaternion(tilt)
    this.rackUp=new Vector3(0,1,0).applyQuaternion(tilt)
    const k = Math.SQRT1_2
    const tubeRotation = new Quaternion(0,0,k,k).premultiply(tilt)
    const tubeAt=(y,z,sleeve)=>{
      const tube=shape.capsule(rail.halfLength, rail.radius)
        .setRotation(tubeRotation).setTranslation(...new Vector3(0,y,z).applyQuaternion(tilt).toArray())
        .setFriction(sleeve?.grip??friction)
      if(sleeve)tube.setFrictionCombineRule(RAPIER.CoefficientCombineRule.Min)
      return world.createCollider(tube)
    }
    this.supports = []
    for (const sign of [-1, 1]) {
      const sleeve=this.bridge.sleeve
      const tube=tubeAt(0,sign*offset,sleeve)
      this.supports.push({tube,sleeve,sign,sliding:false,engaged:true})
      world.createCollider(shape.cuboid(.1, 4, 4).setTranslation(sign * 3.31, 0, 0))
      world.createCollider(shape.cuboid(4, 4, .1).setTranslation(0, 0, sign * 2.38))
    }
    const {h} = this.carton
    const start = new Vector3(.16,rail.radius+h/2+.002,0).applyQuaternion(tilt)
    const orientation = new Quaternion().setFromEuler(new Euler(0,this.bridge.angle,0)).premultiply(tilt)
    this.box = world.createRigidBody(body.dynamic()
      .setTranslation(start.x,start.y,start.z)
      .setRotation(orientation)
      .setLinearDamping(.32).setAngularDamping(.48).setCcdEnabled(true))
    this.cartonShape = world.createCollider(cartonCollider(shape,this.carton), this.box)
    this.pads = [-1, 1].map(sign => {
      const pad = world.createRigidBody(body.dynamic().setGravityScale(0)
        .enabledRotations(false,false,true).setCcdEnabled(true).setCanSleep(false))
      const sole=this.flexible?roundedSole(shape):shape.roundCuboid(.098, .026, .066, .032)
      world.createCollider(sole
        .setFriction(classic?grip:this.bridge.tread).setRestitution(.12).setMass(.124), pad)
      // A shallow, bevelled lip can get beneath an edge. There is no grasp joint.
      const b=toe.bevel, half=-sign*toe.angle/2
      world.createCollider(shape.roundCuboid(toe.w/2-b,toe.h/2-b,toe.d/2-b,b)
        .setRotation({x:0,y:0,z:Math.sin(half),w:Math.cos(half)})
        .setTranslation(-sign*(classic?toe.x:lipReach),toe.y,0).setFriction(this.rubber.grip).setRestitution(.12).setMass(.006),pad)
      world.createCollider(shape.capsule(.29, .048)
        .setTranslation(.094 * sign, .33, 0).setFriction(.54).setMass(.035), pad)
      return pad
    })
    this.rails=[...this.supports]
    if(this.compliant)for(const sign of [-1,1]){
      this.rails.push({tube:tubeAt(outerRail.y,sign*outerRail.offset),sliding:false,engaged:false,outer:true})
    }
    this.round = 1
    this.drive=new Crosshead(STEP,generation>=5,this.compliant)
    this.signals=[]
    this.mechanism=(name,data)=>{
      this.signals.push({name,data})
      this.onMechanism?.(name,data)
    }
    this.defaultContactModel=classic?2:(this.bridge.contactModel??generation)
    this.contactModel=this.defaultContactModel
    this.home()
    for (let i = 0; i < 45; i++) world.step()
    this.box.sleep()
  }

  phase(next) {
    this.state = next
    this.ticks = 0
    this.onPhase(next)
  }

  home() {
    this.drive.reset()
    this.parallelSlip=false
    this.flankLoad=0
    this.mounts=this.flex=null
    this.lidPull=null
    this.hoist=null
    this.motor=motorFor(this.bridge,motionModel)
    this.touched = false
    this.contactLoad = [0,0]
    this.railLoad = [0,0]
    this.supportTicks=this.restTicks=0
    this.brace=null
    this.cushions=this.flexible?[new Cushion(),new Cushion()]:null
    this.soles=this.compliant?this.pads.map(pad=>new Tread(pad.collider(0),this.bridge.tread,.26)):null
    this.lips=this.pads.map((pad,i)=>{
      const shape=pad.collider(1)
      if(this.compliant)return new Tread(shape,this.rubber.grip,toe.w)
      if(this.lips?.[i].sliding)shape.setFriction(this.rubber.grip)
      return {shape,travel:0,sliding:false}
    })
    this.soundDelay = 0
    this.scrape = { speed:0, force:0 }
    this.x = claw.homeX
    this.z = claw.homeZ
    this.y = claw.top
    this.heave=this.springRate=this.liftSpeed=0
    this.span = this.spread
    this.placePads()
    this.phase('ready')
  }

  placePads() {
    this.pads.forEach((pad, i) => {
      pad.setLinvel(zero, true)
      pad.setAngvel(zero, true)
      pad.setRotation(upright, true)
      pad.setTranslation({ x: this.x + (2*i-1) * this.span, y: this.y, z: this.z }, true)
    })
  }

  press(axis) {
    if (axis === 'x' && this.state === 'ready') {
      this.contactModel=this.defaultContactModel
      this.phase('right')
    }
    else if (axis === 'z' && this.state === 'aim') this.phase('in')
    else return false
    return true
  }

  release(axis, motion=motionModel) {
    if (axis === 'x' && this.state === 'right') this.phase('aim')
    else if (axis === 'z' && this.state === 'in') {
      this.signals.length=0
      this.motor=motorFor(this.bridge,motion)
      this.hoist=motion>=8?new Hoist(STEP):null
      if(this.contactModel>=20){
        this.mounts=new Compliance()
        this.flex=this.mounts.value
      }
      if(this.contactModel>=4)this.drive.engage(this.pads)
      this.phase('down')
    }
    else return false
    return true
  }

  // Resolve a hold by absolute time. A release queued behind a slow render
  // can still stop at its original hardware timestamp, before physics starts.
  aimAt(ticks) {
    if (this.state !== 'right' && this.state !== 'in') return
    ticks = Math.max(0, Math.floor(ticks))
    if (ticks === this.ticks) return
    this.ticks = ticks
    const t = ticks * STEP
    if (this.state === 'right') this.x = Math.min(-claw.homeX, claw.homeX + t * claw.speed)
    else this.z = Math.max(-claw.homeZ, claw.homeZ - t * claw.speed)
    this.placePads()
  }

  // Resolve slip in the tangent plane at each rod, including the velocity
  // produced by rotation. Hysteresis keeps a nearly resting edge from chattering.
  readRails() {
    if (this.soundDelay>0) this.soundDelay--
    const scrape=this.scrape
    scrape.speed=scrape.force=0
    for(const support of this.rails) {
      let point, normal, impact=0, speed=0, edge=0,inside=0,vertical=0
      this.world.contactPair(this.cartonShape,support.tube,(m,flipped)=>{
        const before=impact
        for(let j=0;j<m.numContacts();j++)impact+=m.contactImpulse(j)
        if(this.compliant){
          if(!m.numSolverContacts())return
          const n=m.normal()
          if(this.flexible)edge=Math.max(edge,bevel(n,this.boxInverse,this.axis))
          // One end of a long contact patch may be stationary while the
          // other is turning. Measure both ends, not just manifold index 0.
          for(let j=0;j<m.numSolverContacts();j++){
            if(m.solverContactDist(j)>=.002)continue
            const p=m.solverContactPoint(j),v=tangentSpeed(this.box,p,n)
            if(!point||v>speed){point=p;speed=v}
          }
          if(support.sleeve){
            if(this.contactModel>=20&&impact>before){
              vertical+=Math.max(0,(flipped?1:-1)*this.rackUp.dot(n))*(impact-before)
              // Normal towards the gap, measured in the actual rack frame.
              const inward=(flipped?-1:1)*support.sign*this.acrossRack.dot(n)
              inside=Math.max(inside,inward)
            }
            resistAcrossTube(this.box,m,impact-before,support.sleeve.across*(1-this.flankLoad),this.railAxis)
          }
          return
        }
        if(m.numSolverContacts() && m.solverContactDist(0)<.002) {
          point=m.solverContactPoint(0)
          normal=m.normal()
        }
      })
      if (point && !this.compliant) {
        const u=this.box.velocityAtPoint(point)
        const vn=u.x*normal.x+u.y*normal.y+u.z*normal.z
        speed=Math.hypot(u.x-vn*normal.x,u.y-vn*normal.y,u.z-vn*normal.z)
      }
      const sliding=speed>(support.sliding ? .026 : this.compliant ? .107 : .083)
      if (sliding && impact>0) {
        scrape.speed=Math.max(scrape.speed,speed)
        scrape.force+=impact/STEP
      }
      if(!sliding) support.rubbing=false
      if(this.flexible){
        // An edge rolls on a smaller patch of the sleeve. Keep static
        // support at rest, with less drag across the radius during a slide.
        // Wait for both sleeve speeds and the current claw loads before
        // choosing friction for the next physics step.
        if(support.sleeve){
          support.axial=point?this.axialSpeed(this.box.velocityAtPoint(point)):0
          support.inside=point?inside:0
        }
        else setRailFriction(support,sliding?this.railFriction.glide*(1-.23*edge):this.railFriction.grip)
        support.edge=point?edge:0
        support.point=point
      }else if (sliding!==support.sliding) support.tube.setFriction(sliding?this.railFriction.glide:this.railFriction.grip)
      if (!this.soundDelay && point) {
        const hit=!support.engaged && impact>.14
        if(hit || (sliding && !support.rubbing && speed>.12)) {
          const name=hit?'rail':'slide', data={impulse:impact,speed,x:point.x,z:point.z,near:point.z>0,outer:!!support.outer}
          this.signals.push({name,data})
          this.onRail?.(name,data)
          support.rubbing=true
          this.soundDelay=28
        }
      }
      support.sliding=sliding
      support.justLanded=!!point&&!support.engaged
      support.strike=point?vertical:0
      support.engaged=!!point
    }
    this.supportTicks=this.supports.every(s=>s.engaged)&&!this.rails.some(s=>s.sliding)?this.supportTicks+1:0
  }

  axialSpeed(v){
    return this.railAxis?this.railAxis.dot(v):v.x
  }

  updateSleeves(){
    const {grip,glide,traction,rolling,viscous}=this.bridge.sleeve
    const [a,b]=this.supports
    // Under a shoe load the ribs yield on the inner shoulders of the
    // sleeves. A flat shelf, a single pivot and an unloaded wedge keep all
    // their normal grip. No torque or preferred roll direction is imposed.
    if(this.contactModel>=20){
      const flanks=ease(clamp((Math.min(a.inside,b.inside)-.28)/.22,0,1))
      const load=ease(clamp(2*Math.max(...this.contactLoad),0,1))
      this.flankLoad=flanks*load
    }
    if(this.lidPull && a.engaged && b.engaged){
      // A compressed shoe can shear the carton along both tubes. Restore
      // normal grip as the *measured* load disappears. This never drives
      // the carton: lateral force still comes from the rubber contacts.
      const lid=this.bridge.lid
      const axial=this.axialSpeed(this.box.linvel()),speed=Math.abs(axial)
      if(speed>.01)this.box.wakeUp()
      // The inclined sleeves have directional ribs. Sliding downhill
      // catches the ribs more strongly. Both directions dissipate energy.
      const ribs=lid.downhill?lid.downhill*ease(clamp(-Math.sign(this.railAxis.y)*axial/.09,0,1)):0
      const running=lid.glide+ribs+lid.drag*ease(clamp(speed/.39,0,1))
      const loaded=speed>.01?running:lid.breakaway
      const pressure=ease(clamp(this.cushions[this.lidPull.side].pressure*1.5,0,1))
      const mu=grip+(loaded-grip)*pressure
      for(const support of this.supports)setRailFriction(support,mu)
      return
    }
    const slow=Math.min(Math.abs(a.axial),Math.abs(b.axial))
    const fast=Math.max(Math.abs(a.axial),Math.abs(b.axial))
    const parallel=a.axial*b.axial>0
    if(this.contactModel>=17){
      const v=this.box.linvel()
      // Require both ends to start sliding together. A lower exit threshold
      // keeps the last few millimetres from chattering between slip and grip.
      this.parallelSlip=parallel && slow>Math.abs(v.z) && (this.parallelSlip
        ? slow>Math.max(.003,.4*fast)
        : slow>Math.max(.06,.7*fast) && !this.drive.arms.every(arm=>arm.contact))
      if(this.parallelSlip){
        // Rapier may otherwise sleep a moving carton as the shoe lifts.
        // Waking it resets the idle timer without supplying any momentum.
        const speed=Math.abs(this.axialSpeed(v))
        if(speed>.01)this.box.wakeUp()
        // The elastomer deforms more under load. As the measured shoe
        // pressure fades, the remaining drag falls with the sliding speed.
        const loaded=glide+traction*ease(clamp((slow-.08)/.245,0,1))
        const free=Math.min(grip,rolling+viscous*speed)
        const mu=free+(loaded-free)*Math.max(...this.contactLoad)
        for(const support of this.supports)setRailFriction(support,mu)
        return
      }
    }
    // Model 16 restored full grip at release. Keep that discontinuity only
    // when reconstructing an existing turn, including mid-grab reloads.
    const coasting=this.contactModel===16 && parallel &&
      slow>Math.max(.02,.7*fast,Math.abs(this.box.linvel().z)) &&
      !this.drive.arms.some(arm=>arm.contact)
    for(const s of this.supports){
      const speed=Math.abs(s.axial)
      let mu=!coasting&&speed>.02?glide:grip
      if(this.bridge.sleeve.drag && speed>.2){
        // A fast release on one rod dissipates more energy than a slow
        // turn. Use each contact's local speed to leave the pivot free.
        const free=1-Math.max(...this.contactLoad)
        mu+=this.bridge.sleeve.drag*free*ease(clamp((speed-.2)/.72,0,1))
      }
      setRailFriction(s,mu*(1-.2*this.flankLoad))
    }
  }

  readFingers() {
    for(const [side,pad] of this.pads.entries()) {
      const lip=this.lips[side],sole=this.soles?.[side]
      const cushion=this.cushions?.[side]
      cushion?.clear()
      if(sole){lip.clear();sole.clear()}
      let load=0,rod=0,slip=0,outer=0
      for(let i=0;i<pad.numColliders();i++) {
        const shape=pad.collider(i)
        for(const support of this.rails)this.world.contactPair(support.tube,shape,m=>{
          for(let j=0;j<m.numContacts();j++){
            const impulse=m.contactImpulse(j)
            rod+=impulse
            if(support.outer)outer+=impulse
          }
        })
        this.world.contactPair(this.cartonShape,shape,(manifold,flipped)=>{
          const before=load
          for(let j=0;j<manifold.numContacts();j++)load+=manifold.contactImpulse(j)
          if(cushion&&i<2)cushion.read(manifold,flipped,load-before,this.boxInverse)
          if(sole && i<2)seatContact(manifold,pad,this.box,shape,i===1?lip:sole)
          else if(i===1 && this.contactModel>=2)slip=Math.max(slip,toeSlip(manifold,pad,this.box,shape))
          if (!this.touched && manifold.numSolverContacts() && manifold.solverContactDist(0)<=.002) {
            this.touched=true
            const point=manifold.solverContactPoint(0)
            const a=pad.velocityAtPoint(point), b=this.box.velocityAtPoint(point)
            const speed=Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)
            const data={impulse:load,speed,x:point.x,z:point.z,side}
            this.signals.push({name:'contact',data})
            this.onContact?.(point,data)
          }
        })
      }
      if(sole){
        cushion?.settle(pad,STEP,lip.bearing||sole.bearing)
        if(this.state==='down'||this.state==='close')cushion?.feedback(side,this.mechanism)
        lip.update(STEP)
        sole.update(STEP,cushion?.mode==='edge'||cushion?.mode==='face'?cushion.edge:0)
      }else{
        // Older journals use a single transition at half a lip.
        lip.travel=slip>.14 ? lip.travel+STEP*slip : 0
        const sliding=lip.travel>toe.w/2 || (lip.sliding && slip>.05)
        if(sliding!==lip.sliding){
          lip.sliding=sliding
          lip.shape.setFriction(sliding?this.rubber.glide:this.rubber.grip)
        }
      }
      const railPressure=clamp(rod/(STEP*this.motor.lift),0,1)
      this.railLoad[side]+=(railPressure-this.railLoad[side])*(railPressure>this.railLoad[side] ? .65 : .12)
      const pressure=clamp(load/(STEP*this.motor.close),0,1)
      this.contactLoad[side]+=(pressure-this.contactLoad[side])*(pressure>this.contactLoad[side] ? .65 : .12)
      if(this.contactModel>=4)this.drive.measure(side,pad,load,rod,lip.sliding||!!sole?.sliding,this.motor,this.mechanism,outer>rod*.5)
    }
    if(this.contactModel>=4)this.drive.settle(this.motor)
  }

  // A wedged edge can chatter in the solver while the carton hardly
  // travels. Require a whole second inside a small envelope on the same
  // non-sliding support. Never sleep a free fall or an ongoing pivot.
  steadyEdge() {
    const rod=this.rails.find(s=>s.engaged&&!s.sliding)
    const v=this.box.linvel(),w=this.box.angvel()
    if(!rod || this.rails.some(s=>s.sliding) ||
       Math.hypot(v.x,v.y,v.z)>.065 || Math.hypot(w.x,w.y,w.z)>.035){
      this.brace=null
      return false
    }
    const p=this.box.translation(),q=new Quaternion().copy(this.box.rotation()).normalize()
    const start=this.brace
    if(!start || start.rod!==rod || start.p.distanceToSquared(p)>.005**2 ||
       start.q.angleTo(q)>Math.PI/360){
      this.brace={rod,p:new Vector3().copy(p),q,ticks:this.ticks}
      return false
    }
    return (this.ticks-start.ticks)*STEP>=1
  }

  step() {
    this.signals.length=0
    if (['ready', 'aim', 'won'].includes(this.state)) return
    if (this.state === 'right' || this.state === 'in') {
      this.aimAt(this.ticks+1)
      return
    }
    const t = ++this.ticks * STEP, previousY=this.y
    const coupled=this.contactModel>=4

    switch (this.state) {
      case 'down': {
        this.y = Math.max(-.17, claw.top - ramp(t,.1) * 2.45)
        const high = Math.max(...this.pads.map(p => p.translation().y))
        // Stop the carriage when either compliant pad meets resistance.
        if ((coupled && this.drive.stopTicks>=3) || high - this.y > (this.bridge.classic ? .155 : .133) || this.y <= -.17) {
          this.stopY=this.y
          this.bottom = Math.max(this.y, high - (this.bridge.classic ? .063 : this.bridge.preload))
          if(this.contactModel>=18 && this.bridge.lid && this.supports.every(s=>s.engaged)){
            const side=this.cushions.findIndex(c=>c.mode==='face'&&c.normal.y>.85)
            if(side>=0 && this.drive.arms[side].contact && !this.drive.arms[1-side].contact){
              const seat=this.contactModel>=20?seatOnFace(this,side,this.bottom):this.bottom
              this.lidPull={side,seat}
            }
          }
          this.phase('close')
        }
        break
      }
      case 'close':
        if(this.lidPull){
          // Seat the rubber while the wrist is still wide, then unload it
          // along the closing arc. This avoids bouncing off the lid before
          // the inward stroke and applying most of the force at lift-off.
          const {compression,relief}=this.bridge.lid
          const travel=(this.spread-this.span)/closingTravel
          const release=ease(clamp((travel-.35)/.56,0,1))
          this.bottom=this.lidPull.seat-compression+(compression+relief)*release
        }
        this.y=this.stopY+(this.bottom-this.stopY)*ease(Math.min(1,t/.096))
        this.span = this.spread - closingTravel * ease(Math.min(1, (this.compliant?this.drive.close():t) / .52))
        if(this.compliant)this.closedSpan=this.span
        if (t >= .62) this.phase('lift')
        break
      case 'lift': {
        const command=this.bottom+ramp(coupled?this.drive.lift():t,.1)*2.15
        const closed=this.compliant?this.closedSpan:.27
        this.span = closed + (this.compliant?this.spread-closed:.76) * ease(clamp((t - this.motor.hold) / .48, 0, 1))
        this.y = this.hoist ? this.hoist.step(this,command,claw.top) : Math.min(claw.top,command)
        if (this.y === claw.top && t >= .8) {
          this.fromX = this.x
          this.fromZ = this.z
          this.phase('return')
        }
        break
      }
      case 'return': {
        const s = ease(Math.min(1, t / (this.hoist?homeTime:.86)))
        this.x = this.fromX + (claw.homeX - this.fromX) * s
        this.z = this.fromZ + (claw.homeZ - this.fromZ) * s
        break
      }
    }
    // The suspended housing lags changes in vertical carriage speed. Its
    // spring is visual only, sampled on the same fixed clock as the grab.
    const speedY=(this.y-previousY)/STEP
    this.springRate+=4.8*(this.liftSpeed-speedY)-STEP*(276*this.heave+25*this.springRate)
    this.liftSpeed=speedY
    this.heave=clamp(this.heave+this.springRate*STEP,-1,1)
    this.pads.forEach((p,i)=>{
      const x=this.x+(2*i-1)*this.span
      const flex=this.cushions?.[i].offset
      if(flex)this.drive.push(i,p,x+flex.x,this.y-this.drive.give+flex.y,this.z+flex.z,this.motor,this.state==='return',this.span)
      else if(coupled)this.drive.push(i,p,x,this.y-this.drive.give,this.z,this.motor,this.state==='return',this.span)
      else servo(p,x,this.y,this.z,this.motor,2*i-1,this.state==='return')
    })
    this.world.step()
    if(this.flexible)this.boxInverse.copy(this.box.rotation()).invert()
    this.readRails()
    this.readFingers()
    if(this.bridge.sleeve)this.updateSleeves()
    this.mounts?.step(this,STEP)
    if (this.box.translation().y < -1.56) {
      this.phase('won')
    } else if (this.state === 'return' && this.ticks * STEP >= (this.hoist?homeTime:.86)) {
      const speed = v => Math.hypot(v.x, v.y, v.z)
      // A pivot can briefly have zero velocity at its turning point. Only
      // finish early on two steady supports. Otherwise let Rapier settle it.
      const supported=this.contactModel===1 || this.supportTicks>=8
      const slow=speed(this.box.linvel())<.015 && speed(this.box.angvel())<.02
      // A carton wedged against the glass may rest on just one rail. Wait
      // for sustained quiet and a real support, never a single turning point.
      const braced=!this.bridge.classic && this.rails.some(s=>s.engaged&&!s.sliding)
      this.restTicks=slow && braced ? this.restTicks+1 : 0
      if (this.box.isSleeping() || (supported && t > 1.1 && slow) || this.restTicks>=60 ||
          (this.contactModel>=5 && this.steadyEdge())) {
        this.box.sleep()
        this.round++
        this.home()
      }
    }
  }
}
