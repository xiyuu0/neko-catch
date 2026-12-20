// Tangential motion at the contact patch includes the rotation of both
// bodies. A pivot can have almost no linear speed at the centre of mass.
export function tangentSpeed(body,point,normal,other) {
  const a=body.velocityAtPoint(point), b=other?.velocityAtPoint(point)
  const x=a.x-(b?.x??0), y=a.y-(b?.y??0), z=a.z-(b?.z??0)
  const vn=x*normal.x+y*normal.y+z*normal.z
  return Math.hypot(x-vn*normal.x,y-vn*normal.y,z-vn*normal.z)
}

// Each shoe has a smooth back and a grippy upper seat. The bevel can only
// support an edge above it. A glancing contact on the side or a downward
// push on the lid should never get the same grip as an underhook.
export function seatContact(m,pad,box,shape,reading) {
  if(!m.numSolverContacts())return
  let pressure=0
  for(let j=0;j<m.numContacts();j++)pressure+=m.contactImpulse(j)
  if(pressure<.002)return
  const middle=shape.translation(), n=m.normal()
  for(let j=0;j<m.numSolverContacts();j++){
    if(m.solverContactDist(j)>.002)continue
    const point=m.solverContactPoint(j)
    if(point.y<=middle.y || Math.abs(n.y)<.55)continue
    reading.bearing=true
    reading.speed=Math.max(reading.speed,tangentSpeed(box,point,n,pad))
  }
}

const smooth=u=>u*u*(3-2*u)
export class Tread {
  constructor(shape,grip,width) {
    this.shape=shape
    this.grip=grip
    this.width=width
    this.travel=0
    this.sliding=false
    this.friction=this.back=grip*.55
    shape.setFriction(this.back)
    this.clear()
  }
  clear(){
    this.bearing=false
    this.speed=0
  }
  update(dt,edge=0){
    // Shear takes grip away over a distance, never just because time has
    // elapsed. Return to static grip as the edge settles, or on separation.
    if(!this.bearing)this.travel=0
    else if(this.speed>.08)this.travel=Math.min(this.width,this.travel+this.speed*dt)
    else if(this.speed<.045)this.travel=Math.max(0,this.travel-.47*dt)
    const shear=smooth(Math.min(1,this.travel/(this.width*.75)))
    this.sliding=this.bearing && this.speed>.045 && this.travel>this.width*(this.sliding ? .18 : .32)
    // A narrow crease touches less of the curved back than a flat face
    // does. The upper lip keeps its own grip and slip history.
    const mu=this.bearing?this.grip*(1-.44*shear):this.back*(1-.55*edge)
    if(this.friction!==mu){
      this.shape.setFriction(mu)
      this.friction=mu
    }
  }
}
