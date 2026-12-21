import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { rail, toe } from './game.js'
import { flexibleShoe } from './sole.js'
import { outerRail } from './bridges.js'
import { Linkage, upperLength, lowerLength } from './linkage.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { metalArt, binArt, shadowArt, chuteArt, trayArt, rampArt, lowerTrimArt } from './art.js'
import { poster } from './shop.js'
import { companions } from './prizes.js'
import { hardware } from './hardware.js'
import { polishedSteel, lowerSteel } from './steel.js'
import { diffuser, shelfStrip, hatchSign, sideFilm, pennant, print } from './season.js'

const V = T.Vector3, PI = Math.PI
const plain = (color, shine=.4) => new T.MeshStandardMaterial({color, roughness:shine})
const lit = color => new T.MeshBasicMaterial({color})
const graphic = map => new T.MeshBasicMaterial({map})
const vanilla = plain(0xfff8e5), pink = plain(0xff7196), yellow = plain(0xffce48)
const white = plain(0xfaffff,.24), aqua = plain(0x6dcee3), deep = plain(0x30333b)
const ink = plain(0x412c39), rubber = plain(0xee5479)
const glow = lit(0xfffef4)
const chrome = new T.MeshMatcapMaterial({matcap:metalArt()})
const shadow = new T.MeshBasicMaterial({map:shadowArt(), transparent:true, depthWrite:false})
const sphere = new T.SphereGeometry(1,36,24)
const cylinder = new T.CylinderGeometry(1,1,1,32)
const unit = new T.BoxGeometry()
const flat = new T.PlaneGeometry()
function add(parent, obj, x=0,y=0,z=0) {
  obj.position.set(x,y,z)
  parent.add(obj)
  return obj
}
function solid(g,geo,m,x,y,z) {
  const mesh=add(g,new T.Mesh(geo,m),x,y,z)
  mesh.receiveShadow = m.isMeshStandardMaterial
  return mesh
}
function block(g,m,x,y,z,w,h,d,r=0) {
  const mesh=solid(g,r?new RoundedBoxGeometry(w,h,d,2,r):unit,m,x,y,z)
  if(!r)mesh.scale.set(w,h,d)
  return mesh
}
function oval(g,m,x,y,z,w,h,d) {
  const mesh=solid(g,sphere,m,x,y,z)
  mesh.scale.set(w,h,d)
  return mesh
}
function rod(g,m,x,y,z,r,len,axis='y') {
  const mesh=solid(g,cylinder,m,x,y,z)
  mesh.scale.set(r,len,r)
  if(axis==='x') mesh.rotation.z=PI/2
  if(axis==='z') mesh.rotation.x=PI/2
  return mesh
}
function plane(g,m,x,y,z,w,h,angle=0) {
  const mesh=solid(g,flat,m,x,y,z)
  mesh.scale.set(w,h,1)
  mesh.rotation.y=angle
  return mesh
}
function pipe(g,m,points,r) {
  const path = new T.CatmullRomCurve3(points.map(a=>new V(...a)))
  return solid(g,new T.TubeGeometry(path, Math.max(12,points.length*2),r,8),m,0,0,0)
}
function paintShadow(g,x,y,z,w,d) {
  const patch=plane(g,shadow,x,y,z,w,d)
  patch.rotation.x=-PI/2
  return patch
}


const brass=plain(0xffb84c,.23)
const navy=plain(0x454850)
const candy=plain(0xffafba,.27)
const rim=lit(0xffdfa8)
const shell=plain(0xfffcf0,.21)
const bulb=lit(0xfff8b8)

// Batch rigid assemblies by material so enamel trim doesn't cost a draw per part.
function batch(group) {
  const buckets=new Map()
  group.updateWorldMatrix(true,true)
  const inverse=group.matrixWorld.clone().invert()
  const work=new T.Matrix4()
  group.traverse(o=>{
    if(!o.isMesh || o.material.transparent || o.material.vertexColors)return
    const list=buckets.get(o.material)||[]
    list.push(o)
    buckets.set(o.material,list)
  })
  for(const [material,meshes] of buckets) {
    if(meshes.length<2)continue
    const parts=meshes.map(o=>{
      const geo=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()
      geo.applyMatrix4(work.multiplyMatrices(inverse,o.matrixWorld))
      o.removeFromParent()
      return geo
    })
    const combined=solid(group,mergeGeometries(parts),material,0,0,0)
    combined.castShadow=meshes.some(o=>o.castShadow)
    for(const geo of parts)geo.dispose()
  }
}

// The mint collars distinguish the lower pair from the pink main mounts.
function outerSupports(steel){
  const group=new T.Group()
  for(const sign of [-1,1]){
    const bar=add(group,new T.Group(),0,outerRail.y,sign*outerRail.offset)
    rod(bar,steel,0,0,0,rail.radius,2*rail.halfLength,'x')
    for(const s of [-1,1]){
      block(bar,white,s*3.18,0,0,.22,.33,.43,.046)
      rod(bar,chrome,s*3.04,0,0,.148,.112,'x')
      rod(bar,aqua,s*2.96,0,0,.126,.075,'x')
      rod(bar,chrome,s*2.9,0,0,.105,.062,'x')
    }
  }
  batch(group)
  return group
}

function star(g,x,y,z,r,mat=yellow) {
  const shape=new T.Shape()
  for(let i=0;i<10;i++) {
    const a=i*PI/5, rad=i%2===0?r:r*.51
    const fx=rad*Math.sin(a), fy=rad*Math.cos(a)
    if(i===0)shape.moveTo(fx,fy)
    else shape.lineTo(fx,fy)
  }
  shape.closePath()
  const geo=new T.ExtrudeGeometry(shape,{depth:r*.21,bevelThickness:r*.14,bevelSize:r*.115,bevelSegments:3})
  return solid(g,geo,mat,x,y,z)
}
// Hinged outside the fixed bumper. The pressure switch that lights the tray
// also releases the cover. Keep the sightline to the landing carton clear.
function prizeFlap(bay) {
  const y=-3.06,z=5.68
  const flap=add(bay,new T.Group(),0,y,z)
  const map=print(640,256,(c,w,h)=>{
    const sheen=c.createLinearGradient(0,0,w,h)
    for(const [at,alpha] of [[0,.26],[.11,.05],[.16,.2],[.18,.06],[.61,.025],[.89,.095],[1,.27]])
      sheen.addColorStop(at,`rgba(199,239,255,${alpha})`)
    c.fillStyle=sheen
    c.fillRect(0,0,w,h)
    c.strokeStyle='#ebffff99'
    c.lineWidth=2
    c.beginPath()
    c.roundRect(2,2,w-4,h-4,9)
    c.stroke()
    c.fillStyle='#fffcdf'
    c.fillRect(0,h-6,w,2)
    c.fillStyle='#fc6696'
    for(const x of [19,w-52])for(let i=0;i<3;i++)c.fillRect(x+i*13,h-16,8,6)
  })
  const acrylic=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,side:T.DoubleSide})
  acrylic.forceSinglePass=true
  plane(flap,acrylic,0,-1.29,0,6.23,2.58)
  for(const s of [-1,1]){
    block(bay,white,s*3.235,y,5.495,.32,.43,.55,.06)
    rod(bay,chrome,s*3.18,y,z,.118,.46,'x')
    block(flap,chrome,s*2.956,-.098,0,.213,.365,.099,.033)
    rod(flap,navy,s*2.956,-.183,.058,.038,.021,'z')
    block(flap,chrome,s*3.091,-1.295,0,.036,2.54,.065,.017)
  }
  batch(flap)
  return (age,still,shock=0)=>{
    if(age<0)flap.rotation.x=0
    else if(still)flap.rotation.x=-1.12
    else {
      // A damped step response with zero initial speed and a rubber stop.
      const t=Math.max(0,age-.09)
      flap.rotation.x=-1.12*(1-Math.exp(-6.3*t)*(Math.cos(9*t)+.7*Math.sin(9*t)))+shock
    }
  }
}

// The geometry follows the contact planes of the post-win Rapier world.
function receivingBay(scene,door,floor) {
  const bay=add(scene,new T.Group())
  const slope=add(bay,new T.Group(),0,-4.675,.03)
  slope.rotation.x=Math.atan(.5)
  const length=Math.hypot(2.31,4.62)
  const silk=graphic(trayArt())
  const enamel=new T.MeshStandardMaterial({map:rampArt(),roughness:.36})
  plane(slope,enamel,0,0,0,6.42,length).rotation.x=-PI/2
  const cloth=plane(bay,silk,0,-5.83,3.945,6.42,3.21)
  cloth.rotation.x=-PI/2
  block(bay,deep,0,-5.941,3.945,6.6,.21,3.26)
  block(bay,deep,0,-4.1,-2.39,6.85,4.12,.22)
  plane(bay,silk,0,-3.13,-2.27,6.4,1.53)
  block(bay,rim,0,-2.39,-2.26,6.42,.04,.04)
  const leds=[lit(0xbf694c),lit(0xe19167),lit(0xba5266),lit(0xda8756)]
  const trim=plain(0xff7196,.26),panel=lit(0xc33265)
  for(const side of [-1,1]) {
    block(bay,navy,side*3.32,-4.15,1.59,.22,4.3,8)
    for(const x of [1.78,2.51,2.96]) {
      block(slope,brass,x*side,.003,0,.027,.014,length)
      block(slope,rim,(x+.055)*side,.003,0,.013,.014,length)
    }
    block(slope,chrome,side*3.17,.06,0,.09,.19,length,.03)
    block(bay,candy,side*3.17,-5.77,3.94,.14,.23,3.25,.07)
    for(let i=0;i<17;i++){
      const row=i<10?slope:bay
      const z=i<10?-2.35+i*.51:2.49+(i-10)*.46
      const x=side*2.025,y=i<10?.008:-5.807
      rod(row,brass,x,y,z,.079,.014)
      oval(row,leds[i%4],x,y+.006,z,.061,.03,.061)
    }
  }
  block(bay,vanilla,0,-7.87,5.77,10,4.12,.44,.09)
  block(bay,trim,0,-5.788,5.76,7.42,.274,.42,.114)
  block(bay,glow,0,-5.816,5.969,7.15,.037,.019)
  plane(bay,graphic(lowerTrimArt()),0,-7.45,6.002,6.24,1.56)
  block(bay,deep,0,-6.385,5.98,7.5,.918,.12,.06)
  block(bay,panel,0,-6.43,6.043,2.93,.656,.119,.061)
  plane(bay,new T.MeshBasicMaterial({map:hatchSign(),transparent:true}),0,-6.43,6.106,2.87,.627)
  for(let i=0;i<6;i++)for(const side of [-1,1]) {
    const x=side*(1.743+i*.289)
    rod(bay,brass,x,-6.427,6.064,.096,.06,'z')
    oval(bay,leds[i%4],x,-6.427,6.105,.076,.076,.055)
  }
  batch(bay)
  const openFlap=prizeFlap(bay)
  const warm=new T.Color(0xfff3bd)
  const base=new T.Color()
  return (flight,theme,still,elapsed)=>{
    bay.visible=!!flight
    door.visible=floor.visible=!flight
    if(!flight)return
    base.set(theme.dark)
    trim.color.set(theme.color)
    panel.color.copy(base)
    const docked=flight.trayAt!==null
    const time=elapsed??flight.time/.78
    const dt=flight.stopAt==null?0:Math.max(0,time-flight.stopAt/.78)
    const shock=.046*Math.min(1,flight.stopImpulse/3)*Math.sin(32*dt)*Math.exp(-9*dt)
    openFlap(docked?time-flight.trayAt/.78:-1,still,shock)
    const phase=(flight.time-(docked?flight.trayAt:0))*7
    leds.forEach((lamp,i)=>{
      const fade=still ? .71 : .48+.46*Math.cos((phase-i)*PI*.5)
      lamp.color.copy(base).lerp(warm,docked ? .64+.34*fade : .18+.73*fade)
    })
  }
}

// Service rail below the glass. Use the existing enamel/steel batches for
// the locks, hinge leaves and fasteners, plus one printed warning decal.
function serviceRail(door) {
  block(door,deep,0,-.554,2.864,6.48,.329,.075,.029)
  block(door,chrome,0,-.542,2.908,6.4,.285,.061,.026)
  block(door,white,0,-.54,2.936,6.338,.243,.071,.035)
  block(door,deep,0,-.677,2.94,4.28,.077,.066,.022)
  block(door,glow,0,-.671,2.973,4.18,.031,.019,.009)
  const decal=print(576,64,(c,w,h)=>{
    c.fillStyle='#edaa27'
    c.fillRect(0,0,w,h)
    c.fillStyle='#fff8e7'
    c.fillRect(152,3,w-155,h-6)
    c.fillStyle='#3d2e38'
    c.beginPath()
    c.moveTo(9,53);c.lineTo(34,9);c.lineTo(59,53);c.fill()
    c.font='900 34px "Yu Gothic","Microsoft JhengHei",sans-serif'
    c.fillText('注意',69,45)
    c.fillText('ガラスをたたかないでね',173,45)
    c.fillStyle='#fff8e7'
    c.fillText('!',28,48)
  })
  plane(door,graphic(decal),0,-.539,2.974,1.65,.183)
  for(const s of [-1,1]){
    for(const x of [1.14,2.847]){
      rod(door,chrome,s*x,-.541,2.979,.043,.023,'z')
      for(const a of [0,PI/2])block(door,deep,s*x,-.541,2.993,.051,.011,.007).rotation.z=a+.51*s
    }
    block(door,chrome,s*2.255,-.534,2.971,.589,.228,.04,.018)
    rod(door,deep,s*2.255,-.534,2.996,.118,.034,'z')
    rod(door,chrome,s*2.255,-.534,3.017,.098,.047,'z')
    block(door,deep,s*2.255,-.534,3.044,.03,.114,.016)
    block(door,deep,s*2.265,-.546,3.045,.051,.025,.017)
  }
}

export const loadHardware=()=>hardware(chrome.matcap)
export function booth(scene,toys,kit,mural) {
  if(kit)scene.add(kit.Saddles)
  const door=add(scene,new T.Group())
  const g=add(scene,new T.Group())
  const bloom=new T.MeshBasicMaterial({map:shadowArt('#effaff'),transparent:true,
    depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,opacity:.28})
  const rear=add(scene,new T.Group()), shelf=add(rear,new T.Group()),stands=[]
  const ad=poster(rear,toys.portraits,chrome)
  let season,choice
  const backPrint=new T.MeshBasicMaterial({transparent:true,depthWrite:false})
  const frit=new T.MeshBasicMaterial({transparent:true,depthWrite:false})
  const flag=new T.MeshBasicMaterial({alphaTest:.45})
  const strip=lit(0xffffff)
  const accent=lit(0xffeed3)
  const led=lit(0xfffdf9)
  const bead=lit(0xffeece)
  const emitterColour=new T.Color()
  const neutral=new T.Color(0xfffefa)
  // The light pipes are fixed to the frame. Only the cabinet state and
  // measured load affect them. No light follows an aiming position.
  function illuminate(g,still,preset){
    const colour=g.state==='right'?0xff5581:g.state==='in'||g.state==='aim'?0x24e5df:
      g.state==='won'?0xffc15b:season.color
    const load=still?0:Math.max(g.drive.tension,.55*g.drive.squeeze)
    emitterColour.set(colour)
    bead.color.copy(emitterColour).lerp(neutral,.08+.26*load)
    led.color.copy(emitterColour).lerp(neutral,.58+.34*load)
    bloom.color.copy(emitterColour).lerp(neutral,.18)
    bloom.opacity=Math.min(.58,preset.glow*(.265+.19*load))
  }
  const diffuserPlane=plane(rear,backPrint,0,1.69,-3.956,6.74,2.32)
  diffuserPlane.renderOrder=-12
  plane(shelf,strip,0,.409,-2.351,6.17,.239)
  const floor=plane(scene,graphic(binArt()),0,-2.35,0,7.8,7.8)
  floor.rotation.x=-PI/2
  const showTray=receivingBay(scene,door,floor)
  function sign(material,map){
    material.map?.dispose()
    material.map=map
    material.needsUpdate=true
  }
  const steel=polishedSteel(chrome.matcap)
  steel.uniforms.festival.value=mural
  if(kit)kit.reflection.value=mural
  // White powder-coated display shelf, with chrome screws and an acrylic lip.
  block(shelf,white,0,.415,-3.16,6.83,.296,1.61,.042)
  block(shelf,chrome,0,.274,-3.14,6.8,.045,1.6,.019)
    block(shelf,led,0,.537,-2.346,6.78,.028,.012)
    block(shelf,bead,0,.287,-2.345,6.54,.021,.016)
  for(const x of [-3.15,-1.04,1.04,3.15]){
    rod(shelf,chrome,x,.568,-2.53,.042,.015)
    block(shelf,navy,x,.58,-2.53,.048,.003,.007)
    rod(shelf,chrome,x,.409,-2.349,.033,.019,'z')
  }
  for(const s of [-1,0,1]){
    const figure=add(rear,new T.Group())
    const h=s===0?1.68:1.54, x=s*1.834
    figure.rotation.y=-s*.145
    figure.scale.setScalar(h)
    const raise=s===0 ? .089 : .041
    rod(shelf,chrome,x,.576+raise*.5,-3.105,.704,raise+.012).scale.z=.548
    rod(shelf,accent,x,.58+raise,-3.105,.692,.024).scale.z=.54
    rod(shelf,white,x,.596+raise,-3.105,.686,.015).scale.z=.536
    figure.position.set(x,.604+raise,-3.097)
    stands.push(figure)
    paintShadow(shelf,x,.565,-3.06,h*1.24,h*.96)
    paintShadow(shelf,x,.607+raise,-3.06,h*.94,h*.73)
  }
  let rightWall,leftWall
  for (const s of [-1,1]) {
    const panel=add(scene,new T.Group())
    if(s===1)rightWall=panel
    else leftWall=panel
    const pane=new T.MeshBasicMaterial({opacity:.046,transparent:true,depthWrite:false,color:0xcfeeff})
    plane(panel,pane,s*3.53,3.5,0,8.12,8.32,-s*PI/2).renderOrder=-22
    plane(panel,frit,s*3.499,.61,0,7.93,.98,-s*PI/2).renderOrder=-17
    plane(panel,flag,s*3.29,3.4,-3.042,.743,1.592,-s*PI/2)
    block(panel,chrome,s*3.29,4.191,-3.042,.057,.048,.84)
    for(const z of [-2.819,-3.26]){
      rod(panel,chrome,s*3.29,5.135,z,.009,1.873)
      block(panel,white,s*3.29,4.157,z,.073,.119,.077,.012)
    }
    for(const z of [-2.14,2.127]){
      block(panel,chrome,s*3.477,3.295,z,.021,6.27,.024)
      block(panel,glow,s*3.448,3.295,z-.029,.01,6.27,.009)
      for(const y of [.33,5.5]){
        block(panel,chrome,s*3.461,y,z,.099,.21,.15,.018)
        rod(panel,navy,s*3.398,y,z,.026,.023,'x')
      }
    }
    // Split hinge barrel with two shoulders and a dark gasket along the
    // sliding glass edge. It cuts away with the near side of the cabinet.
    block(panel,navy,s*3.463,3.295,2.16,.024,6.27,.019)
    for(const y of [1.081,4.564]){
      block(panel,white,s*3.433,y,2.082,.081,.427,.266,.023)
      rod(panel,navy,s*3.381,y,2.169,.062,.407)
      for(const k of [-1,1]){
        rod(panel,chrome,s*3.381,y+k*.109,2.169,.07,.179)
        rod(panel,chrome,s*3.388,y+k*.114,2.023,.04,.031,'x')
        block(panel,navy,s*3.37,y+k*.114,2.023,.009,.013,.048)
      }
    }
    if(!kit)for(const z of [-3.82,-2.31,2.29,3.56]) {
      block(panel,deep,s*3.4,2.85,z,.24,9.7,.25,.06)
      block(panel,rim,s*3.265,2.93,z,.036,9.33,.085,.018)
      block(panel,white,s*3.4,2.96,z+.123,.158,9.3,.041,.02)
      block(panel,chrome,s*3.284,2.93,z+.104,.026,9.33,.04)
      block(panel,white,s*3.34,.32,z,.27,.52,.33,.034)
    }
    // A notched aluminium channel, diffused tubes and end caps just in
    // front of each pillar. Keep the viewing window free of guide marks.
    for(const z of [-2.31,2.29]){
      block(panel,chrome,s*3.223,3.17,z,.072,6.005,.134,.015)
      block(panel,navy,s*3.184,3.17,z,.024,5.95,.109)
      block(panel,bead,s*3.162,3.17,z,.027,5.88,.079,.012)
      rod(panel,led,s*3.145,3.17,z,.024,5.86)
      for(const y of [.272,2.85,5.938]){
        block(panel,white,s*3.17,y,z,.114,.106,.162,.02)
        rod(panel,chrome,s*3.105,y,z,.031,.017,'x')
        block(panel,navy,s*3.095,y,z,.005,.01,.035)
      }
    }
    batch(panel)
    if(kit) {
      panel.add(s<0?kit.FrameL:kit.FrameR)
      for(const z of [-2.31,2.29]) {
        plane(panel,bloom,s*3.209,2.99,z,.57,10.8,-s*.77)
      }
      plane(g,bloom,s*3.167,.125,0,.53,8.54).rotation.x=-PI/2
    }
    block(g,deep,s*3.29,-1.38,0,.45,1.86,7.92)
    block(g,chrome,s*3.05,-1.253,0,.039,.083,4.572,.019)
    for(const z of [-1.554,1.554]) {
      block(g,navy,s*3.046,-1.37,z,.107,1.893,.16,.045)
      block(g,bead,s*2.99,-1.37,z,.023,1.65,.051,.01)
    }
    if(!kit) {
      block(g,white,s*3.38,-.2,0,.34,.66,7.95,.04)
      block(g,rim,s*3.23,.103,0,.16,.082,7.36)
    }
    const wall=s>0?door:g
    block(wall,deep,0,-1.44,s*2.56,6.66,1.85,.55)
    block(wall,deep,0,-.52,s*2.55,6.54,.21,.62,.075)
    block(wall,accent,0,-.407,s*2.35,6.2,.025,.055)
    block(wall,white,0,-.458,s*2.73,6.5,.11,.235,.05)
    block(wall,chrome,0,-.75,s*2.275,6.44,.069,.018)
    block(wall,rim,0,-1.2,s*2.264,6.36,.045,.053)
  }
  // Each shoe slides along Z in the bridge's local frame. The deck, the
  // gravity vector and the claw all stay upright on the inclined tables.
  const bridge=add(scene,new T.Group())
  const guards=add(bridge,outerSupports(lowerSteel(steel)))
  const bars=[]
  for(const sign of [-1,1]) {
    const bar=add(bridge,new T.Group())
    bars.push(bar)
    rod(bar,steel,0,0,0,rail.radius,6.46,'x')
    if(kit) {
      add(bar,sign<0?kit.RearMount:kit.FrontMount)
    } else for(const s of [-1,1]) {
      block(bar,candy,s*3.2,.008,0,.32,.44,.56,.08)
      block(bar,white,s*3.2,.248,0,.324,.07,.5,.03)
      rod(bar,chrome,s*3.19,.284,0,.039,.02)
      rod(bar,vanilla,s*3.01,0,0,.199,.18,'x')
      rod(bar,pink,s*2.91,0,0,.143,.1,'x')
      rod(bar,chrome,s*2.84,0,0,.119,.046,'x')
      rod(bar,brass,s*2.756,0,0,.097,.119,'x')
    }
  }
  function configure({offset,rx,rz,generation},theme) {
    guards.visible=bridge.userData.outer=generation>=11
    if(season!==theme){
      season=theme
      sign(backPrint,diffuser(theme))
      sign(frit,sideFilm(theme))
      sign(flag,pennant(theme))
      accent.color.set(theme.color).lerp(new T.Color(0xffffff),.27)
      if(choice!==undefined)sign(strip,shelfStrip(season,choice))
    }
    bars.forEach((bar,i)=>bar.position.z=(2*i-1)*offset)
    bridge.rotation.set(rx,0,rz)
    bridge.updateMatrix()
    bridge.userData.offset=offset
  }
  function arrange(index) {
    choice=index
    sign(strip,shelfStrip(season,choice))
    ad.select(index)
    companions(index).forEach((n,i)=>toys.mount(stands[i],n))
  }
  plane(door,graphic(chuteArt()),0,-1.407,2.84,6.54,1.61)
  serviceRail(door)
  batch(g)
  batch(door)
  batch(shelf)
  function cutaway(detail,arc,delivery){
    // Remove complete pieces of trim on the viewer's side. Intersecting a
    // rail with the camera's near plane would leave a floating, open tube.
    if(kit)kit.Saddles.visible=!detail
    g.visible=!detail||Math.cos(arc)>.25
    door.visible=!delivery&&(!detail||Math.cos(arc)<-.25)
  }
  return {rear,leftWall,rightWall,bridge,configure,arrange,ad,steel:steel.uniforms,illuminate,cutaway,
    showBay:(flight,still,elapsed)=>showTray(flight,season,still,elapsed)}
}

// Rounded triangular ears, seated below the outline of the glossy dome.
function ear(g,s) {
  const bud=add(g,new T.Group(),s*.427,.294,.024)
  bud.rotation.z=-s*.42
  const shape=new T.Shape()
  shape.moveTo(-.164,0)
  shape.quadraticCurveTo(-.21,.03,-.062,.295)
  shape.quadraticCurveTo(0,.391,.061,.295)
  shape.quadraticCurveTo(.21,.03,.164,0)
  shape.closePath()
  const geo=new T.ExtrudeGeometry(shape,{depth:.117,bevelThickness:.045,bevelSize:.03,bevelSegments:4,curveSegments:9})
  solid(bud,geo,shell,0,0,-.084)
  solid(bud,geo,candy,0,.035,.032).scale.set(.64,.66,.45)
}
function carriage(head) {
  rod(head,chrome,0,.49,0,.18,.31)
  rod(head,navy,0,.563,0,.206,.042)
  rod(head,white,0,.476,0,.266,.13)
  rod(head,brass,0,.431,0,.292,.049)
  // The fascia tilts up a little so the eyes read well from the high camera.
  const body=add(head,new T.Group())
  body.rotation.x=-.155
  oval(body,shell,0,.086,0,.701,.429,.575).castShadow=true
  oval(body,pink,0,-.115,0,.715,.277,.595)
  oval(body,brass,0,-.213,0,.672,.211,.558)
  oval(body,white,0,-.249,0,.641,.199,.529)
  rod(head,navy,0,-.401,0,.312,.146)
  rod(head,chrome,0,-.472,0,.27,.065)
  rod(head,pink,0,-.51,0,.207,.051)
  for(const s of [-1,1]) {
    ear(body,s)
    oval(body,ink,s*.185,.155,.551,.046,.064,.033)
    oval(body,glow,s*.185-.01,.177,.58,.014,.015,.008)
    oval(body,candy,s*.318,.097,.515,.08,.036,.025).rotation.y=s*.434
    pipe(body,ink,[[0,.123,.579],[.046*s,.086,.579],[.086*s,.119,.574]],.014)
    for (const v of [-1,1]) {
      pipe(body,ink,[[s*.411,.117+v*.021,.47],[s*.458,.118+v*.029,.439],[s*.495,.111+v*.038,.406]],.009)
    }
    rod(body,chrome,.653*s,-.19,0,.143,.216,'z')
    rod(body,navy,.653*s,-.19,.114,.11,.021,'z')
    rod(body,brass,.653*s,-.19,.133,.082,.024,'z')
    for (let i=1;i<=3;i++) {
      const a=.27*i
      oval(body,bulb,Math.sin(a)*s*.709,-.124,Math.cos(a)*.591,.028,.022,.022)
    }
  }
  star(body,0,-.121,.599,.097,brass)
  batch(head)
}

function arm(scene,s,kit) {
  if(kit) {
    const key=s<0?'L':'R'
    const [joint,upper,blade,foot]=['Knuckle','Upper','Blade','Shoe'].map(name=>kit[name+key])
    scene.add(joint,upper,blade,foot)
    return {joint,upper,blade,foot,s}
  }
  const joint=add(scene,new T.Group())
  rod(joint,chrome,0,0,0,.13,.194,'z')
  rod(joint,navy,0,0,.105,.111,.03,'z')
  rod(joint,shell,0,0,.129,.092,.038,'z')
  rod(joint,pink,0,0,.151,.063,.033,'z')
  block(joint,brass,0,0,.173,.068,.018,.009).rotation.z=-s*.65
  const upper=add(scene,new T.Group())
  block(upper,chrome,0,0,0,.193,1,.163,.04)
  block(upper,white,0,0,.051,.15,.89,.106,.04)
  block(upper,pink,0,0,.106,.06,.6,.02,.01)
  const blade=add(scene,new T.Group())
  block(blade,chrome,0,0,0,.126,1,.14,.031)
  block(blade,shell,0,.01,.063,.076,.81,.023,.011)
  block(blade,brass,0,-.312,0,.136,.065,.147,.014)
  const foot=add(scene,new T.Group())
  block(foot,rubber,0,0,0,.26,.116,.196,.032)
  block(foot,rubber,-s*toe.x,toe.y,0,toe.w,toe.h,toe.d,toe.bevel).rotation.z=-s*toe.angle
  block(foot,white,.089*s,.079,0,.122,.15,.162,.04)
  block(foot,chrome,.046*s,.068,0,.185,.057,.179,.021)
  for(const i of [-1,0,1])block(foot,candy,s*(.06*i-.032),-.001,.098,.019,.071,.012,.005)
  batch(foot)
  for(const mesh of foot.children)if(mesh.material===rubber||mesh.material===candy)mesh.userData.cushion=true
  return {joint,upper,blade,foot,s}
}

// The straight imported rods have no vertices between their sockets. Split
// only long axial edges once at assembly time, retaining UVs and enamel colours.
function springGeometry(source, offset, bow, coil) {
  const fields=Object.entries(source.attributes).map(([name,a])=>{
    const size=a.itemSize, values=[]
    for(let i=0;i<a.count;i++)for(let c=0;c<size;c++)values.push(a.getComponent(i,c))
    return {name,size,values}
  })
  const positions=fields.find(f=>f.name==='position').values
  const y=i=>positions[i*3+1]
  const edges=new Map(), faces=[]
  function split(a,b,c) {
    const ab=Math.abs(y(a)-y(b)), bc=Math.abs(y(b)-y(c)), ca=Math.abs(y(c)-y(a))
    if(Math.max(ab,bc,ca)<.17) {
      faces.push(a,b,c)
      return
    }
    if(bc>ab && bc>=ca)[a,b,c]=[b,c,a]
    else if(ca>ab)[a,b,c]=[c,a,b]
    const key=Math.min(a,b)+','+Math.max(a,b)
    if(!edges.has(key)) {
      edges.set(key,positions.length/3)
      for(const {size,values} of fields)for(let k=0;k<size;k++) {
        values.push((values[a*size+k]+values[b*size+k])*.5)
      }
    }
    const mid=edges.get(key)
    split(a,mid,c)
    split(mid,b,c)
  }
  const indices=source.index?.array
  const count=indices?.length ?? source.attributes.position.count
  for(let i=0;i<count;i+=3) {
    if(indices)split(indices[i],indices[i+1],indices[i+2])
    else split(i,i+1,i+2)
  }
  const geo=new T.BufferGeometry().setIndex(faces)
  for(const {name,values,size} of fields)geo.setAttribute(name,new T.Float32BufferAttribute(values,size))
  // The upper link's coil shortens between the seats and its plunger slides
  // inside the bushing. Both sockets stay fixed. Apply the inverse transpose
  // to the normals so highlights follow the compression and the lateral bow.
  const shift=new Float32Array(positions.length), tilt=new Float32Array(positions.length)
  const normal=geo.attributes.normal
  for(let i=0;i<positions.length/3;i++) {
    const local=y(i)+offset
    const travel=coil ? T.MathUtils.clamp((local+.276)/.278,0,1) : 0
    const ratio=travel>0 && travel<1 ? 1-.068/.278 : 1
    const t=(local-.068*travel)/.43, q=Math.max(0,1-t*t)
    shift[i*3]=bow*q*q
    shift[i*3+1]=-.068*travel
    tilt[i*3+1]=normal.getX(i)*bow*4*t*q/.43 + normal.getY(i)*(1/ratio-1)
  }
  geo.morphTargetsRelative=true
  geo.morphAttributes.position=[new T.BufferAttribute(shift,3)]
  geo.morphAttributes.normal=[new T.BufferAttribute(tilt,3)]
  return geo
}

// Keep both cable ends attached as the pod sways. Displace each ring as a
// whole, leaving the wire gauge alone even at maximum extension.
function coiledLead(scene) {
  const steps=240
  const path=new T.CatmullRomCurve3(Array.from({length:steps+1},(_,i)=>{
    const angle=2*PI*i/20
    return new V(.101*Math.sin(angle),i*.019,.101*Math.cos(angle))
  }))
  const wire=solid(scene,new T.TubeGeometry(path,steps,.032,7),navy,0,0,0)
  wire.frustumCulled=false
  const vertices=wire.geometry.attributes.position
  const initial=vertices.array.slice()
  const stride=wire.geometry.parameters.radialSegments+1
  const up=new V(0,1,0), axis=new V(), previous=new T.Vector4()
  const weights=Array.from({length:steps+1},(_,i)=>Math.sin(i/steps*PI))
  const ripple=Array.from({length:steps+1},(_,i)=>Math.sin(i/steps*PI*2))
  return (head,game,top,sway,tension,heave)=>{
    wire.position.set(-.308,.453,0).applyQuaternion(head.quaternion).add(head.position)
    axis.set(game.x-.308,top-.184,game.z).sub(wire.position)
    const length=axis.length()
    wire.quaternion.setFromUnitVectors(up,axis.normalize())
    // A stretched lead has less lateral slack. Redistribute the turns on
    // vertical recoil, with zero displacement at the two cable glands.
    const slack=(1-.55*tension)/(.68+.28*length)
    const x=-.066*sway.x*slack,z=.066*sway.z*slack
    const recoil=Math.min(.039,length*.027)*heave
    if(previous.x===x && previous.y===length && previous.z===z && previous.w===recoil)return
    previous.set(x,length,z,recoil)
    for(let row=0;row<=steps;row++) {
      const dx=x*weights[row], dz=z*weights[row]
      const dy=row/steps*(length-4.56)+ripple[row]*recoil
      for(let i=row*stride;i<(row+1)*stride;i++) {
        vertices.setXYZ(i,initial[i*3]+dx,initial[i*3+1]+dy,initial[i*3+2]+dz)
      }
    }
    vertices.needsUpdate=true
  }
}

// Machined steel inserts share a single vertex-colour draw per part. The
// clear side plates still reveal the spring, gauge marks and centre rod.
const reinforcement=new Map()
const brushed=new T.MeshMatcapMaterial({matcap:chrome.matcap,vertexColors:true})
function casting(name,parts){
  if(!reinforcement.has(name)){
    const pieces=[]
    for(const [kind,tint,x,y,z,w,h,d] of parts){
      const geo=kind==='plate'?new RoundedBoxGeometry(w,h,d,1,.008):cylinder.clone()
      if(kind!=='plate'){
        geo.scale(w,h,w)
        if(kind==='pin')geo.rotateX(PI/2)
      }
      geo.translate(x,y,z)
      const c=new T.Color(tint)
      const color=new T.BufferAttribute(new Float32Array(3*geo.attributes.position.count),3)
      for(let n=0;n<color.count;n++)color.setXYZ(n,c.r,c.g,c.b)
      geo.setAttribute('color',color)
      pieces.push(geo.index?geo.toNonIndexed():geo)
    }
    reinforcement.set(name,mergeGeometries(pieces))
    for(const geo of pieces)geo.dispose()
  }
  return new T.Mesh(reinforcement.get(name),brushed)
}
function ballast(head){
  const parts=[
    ['ring',0x3f5069,0,.61,0,.182,.14],
    ['ring',0xd8e6f2,0,.686,0,.19,.043],
    ['ring',0xffbe68,0,.718,0,.15,.027],
    ['ring',0x435269,0,-.433,0,.408,.115],
    ['ring',0xb2c3d4,0,-.49,0,.374,.058],
    ['ring',0x273345,0,-.535,0,.315,.041]
  ]
  for(const s of [-1,1]){
    parts.push(['pin',0x38465b,.68*s,-.173,.024,.177,.296],
      ['pin',0xe7f0fc,.68*s,-.173,.18,.17,.045],
      ['pin',0x44546a,.68*s,-.173,.207,.126,.022],
      ['pin',0xe1ae67,.68*s,-.173,.224,.088,.019],
      ['pin',0x425064,.68*s,-.173,.24,.055,.024],
      ['plate',0xb2c0d1,.68*s,-.173,.253,.063,.014,.009])
  }
  const part=casting('yoke',parts)
  part.castShadow=true
  head.add(part)
}
function stiffeners(root,upper){
  const w=upper ? .085 : .064
  const parts=[]
  for(const s of [-1,1]){
    parts.push(['plate',0x566b84,w*s,0,0,.039,.685,.105],
      ['plate',0xd8e4ec,w*s,0,.052,.022,.648,.019],
      ['plate',0xf6ba69,w*s,-.21,.063,.032,.055,.014])
  }
  root.add(casting(upper?'truss':'blade',parts))
}

export function makeClaw(scene,kit,full=scene.isScene) {
  const head=add(scene,new T.Group())
  const rig=new Linkage(!!kit)
  const cable=rod(scene,chrome,0,0,0,.116,1)
  const sleeve=rod(scene,navy,0,0,0,.139,1)
  const ferrule=casting('collar',[
    ['ring',0x434e61,0,.046,0,.172,.156],
    ['ring',0xe4eef8,0,-.014,0,.179,.055],
    ['ring',0xe8b964,0,.028,0,.174,.019],
    ['ring',0xc9d8e7,0,.111,0,.176,.025]
  ])
  scene.add(ferrule)
  const lead=coiledLead(scene)
  if(kit) {
    // The master is posed for Blender. Only the face's upward tilt is local.
    kit.Pod.position.set(0,0,0)
    head.add(kit.Pod)
    scene.add(kit.Guides,kit.CrossSlide,kit.Trolley)
  } else carriage(head)
  ballast(head)
  const casters=[]
  head.traverse(o=>{if(o.isMesh && o.castShadow)casters.push(o)})
  const fingers=[arm(scene,-1,kit),arm(scene,1,kit)]
  for(const finger of fingers) {
    const {upper,blade,joint,s}=finger
    // Width and depth only. Keep the original socket spacing and shoe size.
    upper.scale.set(1.23,upperLength,1.22)
    blade.scale.set(1.32,lowerLength,1.22)
    joint.scale.setScalar(1.16)
    finger.springs=[]
    const original=[]
    finger.foot.traverse(o=>{
      if(!o.userData.cushion)return
      o.visible=true
      original.push(o)
      finger.cushion=o.morphTargetInfluences
    })
    if(full)finger.reshape=flexibleShoe(scene,finger.foot,s,original)
    // Aisle copies share immutable geometry. Morph weights belong to each
    // mesh instance, so posing a replay cannot bend a claw in another cabinet.
    for(const [root,bow] of [[upper,-s*.003],[blade,s*.004]])root.traverse(o=>{
      if(!o.isMesh)return
      if(full) {
        o.geometry=springGeometry(o.geometry,o===root?0:o.position.y,bow,o.userData.compressionSpring)
        o.updateMorphTargets()
      }
      if(o.morphTargetInfluences)finger.springs.push(o.morphTargetInfluences)
    })
    if(kit&&full){
      stiffeners(upper,true)
      stiffeners(blade,false)
    }
  }
  const diff=new V(),a=new V(),b=new V()
  function link(mesh,a,b,telescope=false) {
    mesh.position.lerpVectors(a,b,.5)
    diff.subVectors(b,a)
    if(telescope)mesh.scale.y=diff.length()
    // Hinge in the XY plane first. A shortest-quaternion rotation can spin
    // the plate about its own axis as an upper arm passes through vertical.
    const pitch=Math.atan2(diff.z,Math.hypot(diff.x,diff.y))
    mesh.rotation.set(pitch,0,Math.atan2(-diff.x,diff.y),'ZXY')
  }
  return function pose(game,stretch,sway,boxTop) {
    // Never project the carriage onto an unlocked playfield.
    const locked=['down','close','lift','return'].includes(game.state)
    for(const mesh of casters)mesh.castShadow=locked
    rig.pose(game,stretch,sway,boxTop)
    head.position.copy(rig.head)
    head.quaternion.copy(rig.rotation)
    const top=kit?6.04+stretch:8.7
    if(kit) {
      kit.Guides.position.y=top
      kit.CrossSlide.position.set(0,top,rig.z)
      kit.Trolley.position.set(rig.x,top,rig.z)
    }
    // Only the telescoping guides change length. Neither rocking lever does.
    a.set(rig.x,top-(kit ? .3 : 0),rig.z)
    b.set(0,.543,0).applyQuaternion(head.quaternion).add(head.position)
    link(cable,b,a,true)
    b.lerp(a,.38)
    link(sleeve,b,a,true)
    ferrule.position.copy(b)
    ferrule.quaternion.copy(sleeve.quaternion)
    lead(head,rig,top,sway,game.drive?.tension??0,sway.y??0)
    fingers.forEach(({joint,upper,blade,foot,springs,cushion,reshape},i)=>{
      const arm=rig.fingers[i]
      for(const weights of springs)weights[0]=arm.load
      foot.position.copy(arm.shoe)
      foot.quaternion.copy(arm.rotation)
      if(cushion)cushion[0]=arm.load
      else foot.scale.y=1-.047*arm.load
      reshape?.(game.cushions?.[i])
      joint.position.copy(arm.elbow)
      link(upper,arm.shoulder,arm.elbow)
      link(blade,arm.wrist,arm.elbow)
      joint.quaternion.copy(blade.quaternion).slerp(foot.quaternion,.12+.26*arm.load)
    })
  }
}
