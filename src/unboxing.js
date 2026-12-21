import * as T from 'three'
import { shadowArt } from './art.js'

const PI=Math.PI, W=.49, H=.87, D=.363, ply=.005
const smooth=(t,a,b)=>T.MathUtils.smoothstep(t,a,b)
const rectangle=(w,h)=>new T.Shape()
  .moveTo(-w/2,0).lineTo(w/2,0).lineTo(w/2,h).lineTo(-w/2,h).closePath()

// Stand the real carton on its short end. Each cut piece has a printed face,
// a warm uncoated reverse, and a visible edge where the cardboard was cut.
function foldingCarton(root,packs) {
  const carton=new T.Group()
  root.add(carton)
  const liner=new T.MeshStandardMaterial({color:0xffebc8,roughness:.83})
  const edge=new T.MeshStandardMaterial({color:0xcc9468,roughness:.92})
  const tabs=new T.MeshStandardMaterial({color:0xffcd95,roughness:.69})
  const artwork=[]
  const printed=[]
  function panel(parent,shape,print,uv) {
    const g=new T.ExtrudeGeometry(shape,{depth:ply,bevelEnabled:false,curveSegments:8})
    g.translate(0,0,-ply)
    // ExtrudeGeometry lays out the two caps first, then the cut edges.
    const cap=g.groups[0].count/2
    g.clearGroups()
    g.addGroup(0,cap,0)
    g.addGroup(cap,cap,1)
    g.addGroup(2*cap,g.attributes.position.count-2*cap,2)
    const part=new T.Mesh(g,[liner,tabs,edge])
    if(uv) {
      const p=g.attributes.position
      for(let i=cap;i<cap*2;i++)g.attributes.uv.setXY(i,...uv(p.getX(i),p.getY(i)))
      printed.push([part,print])
    }
    parent.add(part)
    return part
  }
  const coverUV=(x,y)=>[x/W+.5,y/H]
  const face=new T.Shape().moveTo(-W/2,0).lineTo(W/2,0).lineTo(W/2,H)
    .lineTo(.043,H).bezierCurveTo(.029,H-.039,-.029,H-.039,-.043,H)
    .lineTo(-W/2,H).closePath()
  panel(carton,face,1,coverUV).position.set(0,-H/2,D/2)
  const back=panel(carton,rectangle(W,H),3,coverUV)
  back.position.set(0,-H/2,-D/2)
  back.rotation.y=PI
  const floor=panel(carton,rectangle(W,D),2,(x,y)=>[x/W+.5,y/D])
  floor.position.set(0,-H/2,-D/2)
  floor.rotation.x=PI/2

  const wings=[-1,1].map(sign=>{
    const side=panel(carton,rectangle(D-2*ply,H),0,(x,y)=>
      sign===1?[y/H,.5-x/D]:[1-y/H,x/D+.5])
    side.position.set(sign*W/2,-H/2,0)
    side.rotation.y=sign*PI/2
    const hinge=new T.Group()
    hinge.position.set(sign*(W/2-ply),H/2-2*ply,0)
    carton.add(hinge)
    const x=-sign*W*.47, z=D/2-.016
    const flap=new T.Shape().moveTo(0,-z).lineTo(x*.72,-z)
      .lineTo(x,-z+.039).lineTo(x,z-.052).lineTo(x*.81,z-.012)
      .lineTo(x*.1,z).lineTo(0,z).closePath()
    panel(hinge,flap).rotation.x=-PI/2
    return hinge
  })

  const depth=D-2*ply
  const lid=panel(carton,rectangle(W,-depth),2,(x,y)=>[x/W+.5,1+y/depth])
  lid.position.set(0,H/2,-D/2+ply)
  const w=W/2-.017
  const tab=new T.Shape().moveTo(-w,0).lineTo(w,0).lineTo(w,-.048)
    .quadraticCurveTo(w,-.085,w-.035,-.085).lineTo(-w+.035,-.085)
    .quadraticCurveTo(-w,-.085,-w,-.048).closePath()
  const tuck=panel(lid,tab)
  tuck.position.y=-depth

  function select(index) {
    if(!artwork[index]){
      for(const group of artwork)group?.forEach(m=>m.dispose())
      artwork.length=0
    }
    artwork[index]??=packs[index].map(original=>{
      const ink=original.clone()
      ink.bumpScale*=W/1.43
      return ink
    })
    for(const [part,face] of printed)part.material[1]=artwork[index][face]
  }
  function open(t) {
    const turn=smooth(t,.06,.88)
    const dip=Math.sin(PI*smooth(t,.12,.53))
    carton.rotation.set(.15*(1-turn),-.49*(1-turn),-.035*dip)
    carton.position.y=.465-.046*dip-.36*smooth(t,.22,.87)-1.08*smooth(t,1.04,1.91)
    lid.rotation.x=-PI/2-2.61*smooth(t,.34,.96)
    tuck.rotation.x=PI/2-1.41*smooth(t,.33,.7)
    wings[0].rotation.z=2.46*smooth(t,.62,1.05)
    wings[1].rotation.z=-2.52*smooth(t,.69,1.12)
  }
  return {select,open,body:carton}
}

function illumination(root) {
  const light=new T.PointLight(0xffcf78,0,1.25,1)
  const glow=new T.Sprite(new T.SpriteMaterial({
    map:shadowArt('#ffcc56'),transparent:true,depthWrite:false
  }))
  root.add(light,glow)
  const star=new T.Shape().moveTo(0,1).quadraticCurveTo(.09,.09,.72,0)
    .quadraticCurveTo(.09,-.09,0,-1).quadraticCurveTo(-.09,-.09,-.72,0)
    .quadraticCurveTo(-.09,.09,0,1)
  const shape=new T.ShapeGeometry(star)
  const gold=new T.MeshBasicMaterial({color:0xffb32c})
  const white=new T.MeshBasicMaterial({color:0xfffcea})
  const sparks=Array.from({length:11},(_,i)=>{
    const s=new T.Mesh(shape,i%3===1?white:gold)
    root.add(s)
    return s
  })
  return t=>{
    const flash=smooth(t,.5,1.06)*(1-smooth(t,1.23,2.25))
    light.intensity=flash*.62
    light.position.set(0,.58-.28*smooth(t,1.02,1.64),.085)
    glow.position.set(0,.67-.19*smooth(t,.65,1.6),-.52)
    glow.material.opacity=flash*.9
    glow.scale.setScalar(.58+flash*.7)
    sparks.forEach((s,i)=>{
      const f=smooth(t,.84+(i*7%11)*.093,1.91+(i*7%11)*.093)
      const a=2*PI*i/11+.5*f
      const radius=.21+.38*f
      s.position.set(radius*Math.cos(a),.43+radius*Math.sin(a)+.14*f,.29*Math.sin(3*a))
      s.rotation.z=.72*f-.4
      s.scale.setScalar((.032+.012*(i%3))*Math.sin(PI*f))
      s.visible=f>0&&f<1
    })
  }
}

// Retain one reusable carton for this renderer. The timed pose never changes
// the live game, its materials, or the loaded kitten underneath the stand.
export function unboxing(scene,packs) {
  const root=new T.Group()
  const carton=foldingCarton(root,packs),shine=illumination(root)
  return (index,stand,profile,initial)=>{
    if(profile)carton.body.scale.set(profile.w/1.43,profile.d/2.54,profile.h/1.06)
    carton.select(index)
    scene.add(root)
    // In this folding mesh the cover faces +Z. In the machine it faces
    // +Y. Preserve the final tray orientation across the two cameras.
    const start=initial?.clone().multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),-PI/2))
    const size=carton.body.scale.clone()
    const closed=new T.Quaternion()
    return t=>{
      if(t>=3.5) {
        scene.remove(root)
        stand.visible=true
        stand.rotation.set(0,0,0)
        stand.position.set(0,0,0)
        stand.scale.setScalar(1)
        return false
      }
      carton.open(t)
      if(start){
        const turn=smooth(t,-.5,0)
        carton.body.scale.copy(size).multiplyScalar(.84+.16*turn)
        if(t<0){
          closed.copy(carton.body.quaternion)
          carton.body.quaternion.slerpQuaternions(start,closed,turn)
          carton.body.position.y+=.028*Math.sin(PI*turn)
        }
      }
      // Keep even the shallowest carton closed visually while it turns.
      stand.visible=t>=.33
      shine(t)
      const lift=smooth(t,.72,1.44),grow=smooth(t,1.32,1.96)
      const bounce=Math.sin(PI*smooth(t,1.63,2.22))
      stand.scale.setScalar(.405+.595*grow+.023*bounce)
      stand.position.y=.12+.34*lift-.46*grow+.019*bounce
      stand.rotation.set(-.07*Math.sin(PI*lift),2*PI*smooth(t,1.42,3.5),.04*Math.sin(PI*grow))
      // Keep the folded-in figure aligned with the turning package until
      // the walls are vertical. Its offset recentres the protruding paws.
      if(t<.88) {
        const box=carton.body
        stand.quaternion.copy(box.quaternion)
        stand.position.set(0,stand.position.y-box.position.y,-.013)
          .applyQuaternion(box.quaternion).add(box.position)
      } else stand.position.set(0,stand.position.y,-.013*(1-lift))
      return true
    }
  }
}
