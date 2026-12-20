import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { cuddleProps } from './cuddle-props.js'
import { cuddleCape } from './cuddle-cape.js'

import { prizes } from './prizes.js'
import { wardrobe, accessories, costumeHood, tailoring } from './wardrobe.js'
import { friend, faceMarks } from './friends.js'

const cream = 0xfff6ea, ink = 0x39232a, pink = 0xffa7ad
const coats = [
  { hood: 0x87bfda, trim: 0xd9f1ff, fur: 0xf3c598, stripe: 0xc98855, bow: 0xffa7ae, tilt: .023 },
  { hood: 0xffdc63, trim: 0xffc72f, fur: 0xb5adbe, stripe: 0x83798d, bow: 0xffc72f, tilt: -.027 },
  { hood: 0xfff1de, trim: 0xffc4c7, fur: 0xffbc75, stripe: 0xe48940, bow: 0xffafc2, tilt: .012 },
  { hood: 0xd4b9f4, trim: 0xffdde9, fur: 0xe5c7ab, stripe: 0xb28a72, bow: 0xffb0b9, tilt: -.034 },
  { hood: 0xc0ecdc, trim: 0x73c6ad, fur: 0x858292, stripe: 0x534f67, bow: 0x8fdaba, tilt: .027 },
  ...wardrobe
]
const smooth = THREE.MathUtils.smoothstep
const sides = [-1, 1]
const tau=2*Math.PI
const cheek=(u,v)=>.009*Math.exp(-((Math.abs(u)-.46)**2*12+(v+.32)**2*11))
const headWidth=v=>.271*(1-.11*v)
function faceZ(x,y) {
  const v=(y-.655)/.234,u=x/headWidth(v)
  return .198+.145*Math.sqrt(Math.max(0,1-u*u-v*v))+cheek(u,v)
}

// A soft, irregular tabby cap. Noise follows the direction of brushed pile.
// The folded ears and mask share the same fur colour.
function furMap({fur,stripe},index){
  const size=384
  const pixels=new Uint8Array(size*size*4).fill(255)
  const pigment=hex=>new THREE.Color(hex).convertLinearToSRGB()
  const base=pigment(cream), tabby=pigment(fur), brown=pigment(stripe)
  const blush=pigment(0xffb3aa), color=new THREE.Color()
  for(let j=0;j<size;j++){
    const v=((j+.5)/size-.5)/.47
    for(let i=0;i<size;i++){
      const u=((i+.5)/size-.5)/.47
      const rr=u*u+v*v
      if(rr>1.10){
        if(index>=20){
          const n=4*(j*size+i)
          pixels[n]=tabby.r*255
          pixels[n+1]=tabby.g*255
          pixels[n+2]=tabby.b*255
        }
        continue
      }
      const k=327*u+Math.sin(v*13)*2
      const fuzz=.014*Math.sin(k*2.37+v*21)+.013*Math.cos(k*.67-v*37)+.018*Math.sin(k*.31+v*11)
      const x=Math.abs(u+.019*Math.sin(7*v)+.025*v)
      const y=v+fuzz+.009*Math.cos(x*35)
      const edge=.165+.20*Math.exp(-36*x*x)-.31*smooth(x,.38,.84)
      const cap=smooth(y-edge,-.28,.19)
      color.copy(base).lerp(tabby,cap)
      const a=Math.abs(x-.048-.022*y), b=Math.abs(x-.25-.135*y)
      const tuft=Math.min(a+.26*Math.max(0,.69-y),b+.29*Math.max(0,.78-y))
      color.lerp(brown,.63*cap*(1-smooth(tuft,.0,.108))*smooth(y,.22,.84))
      const bands=Math.min(Math.abs(y-.48*x+.53),Math.abs(y-.41*x+.28))
      color.lerp(brown,.6*smooth(x,.56,1)*(1-smooth(bands,.01,.117)))
      if(index>=20)faceMarks(index,color,base,tabby,brown,x,y,smooth)
      const rosy=(x-.607)**2*21+(v+.51)**2*47
      color.lerp(blush,.53*Math.exp(-rosy))
      const lid=(x-.351)**2*23+(v+.305)**2*28
      color.multiplyScalar(1-.136*smooth(rr,.59,.95)-.087*Math.exp(-lid)+.27*fuzz)
      const n=(j*size+i)*4
      pixels[n]=Math.min(255,color.r*255)
      pixels[n+1]=Math.min(255,color.g*255)
      pixels[n+2]=Math.min(255,color.b*255)
    }
  }
  const map=new THREE.DataTexture(pixels,size,size)
  map.colorSpace=THREE.SRGBColorSpace
  map.generateMipmaps=true
  map.minFilter=THREE.LinearMipmapLinearFilter
  map.magFilter=THREE.LinearFilter
  map.needsUpdate=true
  return map
}

// Continuous rings run from the opening over the puffy rim to the rear seam.
// A lowered brow and a little gathering by the neck keep the hood off the eyes.
function hoodPanel(hood,trim){
  // x radius, y radius, depth, lining weight
  const rings=[
    [.238,.194,.172,1],[.246,.201,.233,1],[.248,.204,.26,1],
    [.254,.211,.273,.78],[.265,.219,.277,0],[.281,.231,.271,0],
    [.303,.25,.245,0],[.322,.266,.196,0],[.337,.275,.11,0],
    [.341,.281,.016,0],[.332,.271,-.104,0],[.302,.245,-.178,0],
    [.252,.208,-.242,0],[.187,.157,-.286,0],[.1,.089,-.312,0],[.0,.0,-.321,0]
  ]
  const pos=[],indices=[],colors=[],n=64
  for(const [j,[w,h,z,lining]] of rings.entries()){
    const round=smooth(j,2,9), base=new THREE.Color(hood).lerp(new THREE.Color(trim),lining)
    for(let i=0;i<n;i++){
      const t=tau*i/n,c=Math.cos(t),s=Math.sin(t)
      const fold=.005*Math.cos(13*t+.24*j)*Math.max(-s,0)**4
      const seam=.0022*Math.cos(6*t)*Math.max(0,s)
      const r=1+fold+seam
      const x=w*c*(1-(.09-round*.05)*s)*r
      const y=.655+round*.019+h*s*r-.008*(1-round)*Math.max(-s,0)-.005*(1-round)*Math.max(0,s)**2*Math.cos(5*t)
      const depth=z+(1-round)*(.014*s-.013*c*c+.002*Math.cos(12*t))
      pos.push(x,y,depth)
      const tone=.98-.16*(1-smooth(j,0,4))+.032*s
      colors.push(base.r*tone,base.g*tone,base.b*tone)
      if(j){
        const a=(j-1)*n+i,b=(j-1)*n+(i+1)%n
        indices.push(a,a+n,b,b,a+n,b+n)
      }
    }
  }
  const geo=new THREE.BufferGeometry()
  geo.setIndex(indices)
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3))
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3))
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(pos.length/3*2),2))
  geo.computeVertexNormals()
  return geo
}

// Soft contact shading between the stuffed pieces. This one-time bake uses
// their ellipsoidal silhouettes, so it costs nothing during play.
function softSeams(parts) {
  const forms = []
  for (const geo of parts) {
    if(geo.userData.panel==='Cape')continue
    geo.computeBoundingBox()
    const c = geo.boundingBox.getCenter(new THREE.Vector3())
    const r = geo.boundingBox.getSize(new THREE.Vector3()).multiplyScalar(.5)
    if (Math.min(r.x, r.y, r.z) > .052) forms.push({ geo, c, r })
  }
  for (const { geo } of forms) {
    const { position: p, color, normal } = geo.attributes
    for (let i = 0; i < p.count; i++) {
      let shade = 0
      for (const f of forms) {
        if (geo === f.geo) continue
        const dx = f.c.x - p.getX(i), dy = f.c.y - p.getY(i), dz = f.c.z - p.getZ(i)
        const d = (dx / f.r.x) ** 2 + (dy / f.r.y) ** 2 + (dz / f.r.z) ** 2
        if (d > 3.5) continue
        const facing = (dx * normal.getX(i) + dy * normal.getY(i) + dz * normal.getZ(i))
          / Math.sqrt(dx * dx + dy * dy + dz * dz + 1e-8)
        const gap = Math.max(0, Math.sqrt(d) - 1)
        shade += Math.max(0, .58 + facing) / (1 + 25 * gap * gap)
      }
      shade = Math.min(.29, shade * .19)
      color.setXYZ(i, color.getX(i) * (1 - shade * .85), color.getY(i) * (1 - shade),
        color.getZ(i) * (1 - shade * .92))
    }
  }
}

// One draw call per toy, also used for the carton portraits.
export function makeKitten(index = 0, {bake=true}={}) {
  const { hood, trim, fur, stripe, tilt } = coats[index]
  let section='Velour'
  const parts = []
  function paint(geo, tint) {
    const p = geo.attributes.position
    const colors = new THREE.BufferAttribute(new Float32Array(p.count * 3), 3)
    const solid = typeof tint !== 'function' && new THREE.Color(tint)
    for (let i = 0; i < p.count; i++) {
      const c = solid || tint(p.getX(i), p.getY(i), p.getZ(i))
      colors.setXYZ(i, c.r, c.g, c.b)
    }
    geo.setAttribute('color', colors)
    geo.attributes.uv.array.fill(0)
    geo.userData.panel=section
    parts.push(geo)
    return geo
  }

  // tint and sculpt receive coordinates on the unit sphere.
  function oval(color, x, y, z, w, h, d, angle = 0, sculpt, detail = 16) {
    const geo = paint(new THREE.SphereGeometry(1, detail, Math.round(detail * .625)), color)
    if (sculpt) {
      const p = geo.attributes.position
      for (let i = 0; i < p.count; i++) {
        p.setXYZ(i, ...sculpt(p.getX(i), p.getY(i), p.getZ(i)))
      }
      geo.computeVertexNormals()
    }
    return geo.scale(w, h, d).rotateZ(angle).translate(x, y, z)
  }
  function cord(color, radius, points, loop = false) {
    const path = new THREE.CatmullRomCurve3(points.map(v => new THREE.Vector3(...v)), loop)
    paint(new THREE.TubeGeometry(path, loop ? 64 : 10, radius, loop ? 10 : 6, loop), color)
  }
  function turned(color, profile, x, y, z) {
    return paint(new THREE.LatheGeometry(profile.map(([r, h]) => new THREE.Vector2(r, h)), 28), color)
      .translate(x, y, z)
  }
  const {bow}=coats[index]
  const stitchPanel=name=>section=name
  const cluster=(draw,at,angle=0,yaw=0,pitch=0)=>{
    const begin=parts.length
    draw()
    for(const p of parts.slice(begin))p.rotateX(pitch).rotateY(yaw).rotateZ(angle).translate(...at)
  }
  const helpers={paint,oval,cord,turned,cluster,section:stitchPanel,coat:coats[index]}
  const amber=new THREE.Color(fur), tab=new THREE.Color(stripe)
  const stripes=(x,y)=>{
    const band=Math.abs(Math.abs(y+x*.19)-.36)
    return amber.clone().lerp(tab,.58*(1-smooth(band,.015,.26)))
  }
  if(index>=20){
    friend(index,helpers)
  } else {
  // Squat seated body. Both mittens curl around the soft toy.
  oval(fur,0,.248,-.006,.235,.246,.208,0,(x,y,z)=>[x*(1-.10*y),y,z],26)
  oval(cream,0,.246,.109,.184,.211,.129,0,null,24)
  for(const s of sides){
    oval(stripes,s*.15,.119,.118,.127,.117,.132,s*.21,null,20)
    oval(stripes,s*.182,.321,.168,.083,.09,.121,.22*s,
      (x,y,z)=>[x-s*.32*z,y,z],20)
    oval(cream,s*.145,.307,.298,.075,.082,.084,-s*.4,
      (x,y,z)=>[x*(1+.09*y),y-.065*z*z,z],20)
    // Floppy, slightly flattened white soles, with four satin beans.
    const start=parts.length
    oval(cream,0,0,0,.093,.087,.089,0,(x,y,z)=>[x*(1+.062*y),y,z*(1-.10*z*z)],22)
    for(const i of [-1.5,-.5,.5,1.5]){
      const x=.026*i,y=.031-.008*i*i
      const z=.081*Math.sqrt(1-(x/.093)**2-(y/.087)**2)
      oval(pink,x,y,z,.009,.012,.0047,-.26*i,
        (u,v,w)=>[u,v,w-u*x*19-v*y*26],10)
    }
    oval(pink,0,-.014,.079,.031,.021,.005,0,
      (x,y,z)=>[x*(1-.18*y),y+.22*Math.cos(4*x),z-x*x*.95+y*.43],16)
    for(const p of parts.slice(start))p.rotateZ(-s*.37).rotateY(.13*s).translate(s*.15,.09,.213)
  }
  section='Cape'
  const outfit=coats[index].outfit??hood
  cuddleCape({hood:outfit,trim},helpers)
  tailoring(index,helpers)
  section='Velour'
  for(const s of sides){
    oval(bow,s*.039,.418,.258,.05,.038,.029,s*.23,
      (x,y,z)=>[x,y*(1+.44*s*x),z*(1+.28*s*x)],16)
  }
  oval(bow,0,.415,.284,.025,.027,.021)
  section='Accessory'
  if(index<5)cuddleProps(index,helpers)
  else accessories(index,helpers)

  const headStart=parts.length
  section='Hood'
  const panel=hoodPanel(hood,trim)
  panel.userData.panel=section
  parts.push(panel)
  section='Velour'
  // Each motif changes the silhouette of the hood, without a second face.
  costumeHood(index,helpers)
  if(index===0){
    oval(hood,0,.925,-.031,.047,.107,.1,0,
      (x,y,z)=>[x*(1-.47*y),y,z*(1-.58*y)-.49*y-.20*y*y],22)
    for(const s of sides){
      oval(0x3f5163,s*.311,.707,.192,.012,.013,.011)
      for(let j=0;j<3;j++){
        const z=.174-j*.024, x=.329+j*.003
        cord(0x669dbb,.0038,[[s*(x-.006),.639,z],[s*x,.622,z],[s*(x-.002),.606,z]])
      }
    }
  }else if(index===1){
    // Low, downy chick crest like the folded towel in the reference.
    oval(0xffcf32,-.027,.951,-.065,.042,.062,.04,.54)
    oval(0xffd435,.018,.959,-.039,.037,.078,.043,-.41,
      (x,y,z)=>[x+.24*y*y,y,z])
  }else if(index<5){
    const bunny=index===3,panda=index===4
    for(const s of sides){
      const shape=(x,y,z)=>[x*(1+.15*y),y,z-.19*y*y]
      if(bunny){
        const start=parts.length
        oval(hood,0,0,0,.069,.15,.061,0,shape,23)
        oval(trim,0,.009,.035,.044,.114,.03,0,shape,19)
        for(const p of parts.slice(start))p.rotateZ(s===1?-.44:.26).translate(.162*s,.941,-.009)
      }else{
        oval(panda?0x526369:hood,s*.218,.903,-.06,.086,.086,.07,-s*.34,shape,24)
        oval(panda?0x8aa49e:0xffc4ca,s*.222,.91,-.016,.056,.054,.034,-s*.33,shape,18)
      }
    }
  }

  section='Face'
  const face=oval(0xffffff,0,.655,.198,.271,.234,.145,0,null,48)
  const {position,uv}=face.attributes
  for(let i=0;i<position.count;i++){
    const u=position.getX(i)/.271,v=(position.getY(i)-.655)/.234
    uv.setXY(i,.5+u*.47,.5+v*.47)
    position.setX(i,u*headWidth(v))
    position.setZ(i,position.getZ(i)+cheek(u,v))
  }
  face.computeVertexNormals()
  section='Velour'
  for(const s of sides){
    // A soft folded ear is tucked into each side of the hood.
    const fold=(x,y,z)=>[x*(1-.18*y),y-.25*x*x,z-.45*y-s*.49*x]
    oval(fur,.144*s,.813,.269,.064,.030,.028,-.46*s,fold,21)
    oval(0xffb8bc,.141*s,.805,.288,.049,.017,.013,-.46*s,fold,18)
  }
  // Satin stitch eyes. The outline, fill and catchlight hug the cheek.
  // The outer corner slopes gently upwards; no protruding glass sphere.
  section='Thread'
  const cocoa=new THREE.Color(0x35212a), blue=new THREE.Color(0x263a40)
  const iris=(x,y,z)=>cocoa.clone().lerp(blue,
    smooth(z,.47,.66)*(.90-.08*y+.079*Math.sin(28*y)))
  for(const s of sides){
    const cx=s*.096,cy=.594
    const curve=(x,y,z)=>{
      const u=x*(1+.21*s*x*y)
      const v=y+.14*s*x+.07*x*x+.10*x*x*y
      const a=cx+.046*u,b=cy+.041*v
      return [u,v,z+(faceZ(a,b)-.332)/.009]
    }
    oval(iris,cx,cy,.332,.046,.041,.009,0,curve,32)
    const lid=[[-.97,-.65],[-.87,.04],[-.58,.71],[-.13,1.0],[.51,.91],[1,.59]]
    cord(ink,.0035,lid.map(([x,y])=>{
      const a=cx+x*.046*s,b=cy+.041*y
      return [a,b,faceZ(a,b)+.0025]
    }))
    const gx=cx-.019*s,gy=cy+.017
    oval(0xfff9ec,gx,gy,faceZ(gx,gy)+.0077,.0048,.0052,.0024,0,null,10)
  }
  const stitch=(color,r,path)=>cord(color,r,path.map(([x,y])=>[x,y,faceZ(x,y)+.003]))
  const nose=(x,y,z)=>[x*(1+.53*y),y,z]
  oval(ink,0,.537,faceZ(0,.537)+.002,.013,.0086,.003,0,nose,14)
  oval(0xff98a6,0,.54,faceZ(0,.54)+.0046,.0108,.0064,.0025,0,nose,14)
  if([1,3,5,7,10,14,18].includes(index)){
    oval(ink,0,.515,faceZ(0,.515)+.002,.013,.009,.003)
    oval(pink,0,.515,faceZ(0,.515)+.004,.0086,.005,.002)
  }
  for(const s of sides){
    stitch(ink,.0029,[[s*.012,.536],[0,.526],[-s*.013,.518]])
  }
  for(const p of parts.slice(headStart))p.translate(0,-.655,0).rotateZ(tilt).translate(0,.655,0)
  }
  if(bake)softSeams(parts)

  const geometry=mergeGeometries(parts)
  // Exact panel boundaries survive batching for the editable Blender master.
  geometry.userData.panels=parts.map(p=>[p.userData.panel,p.attributes.position.count])
  for(const part of parts)part.dispose()
  geometry.computeBoundingBox()
  const {min,max}=geometry.boundingBox
  const scale=1/(max.y-min.y)
  geometry.translate(0,-min.y,0).scale(scale,scale,scale)
  const kitten=new THREE.Group()
  kitten.name=prizes[index].id
  const material=new THREE.MeshStandardMaterial({vertexColors:true,map:furMap(coats[index],index),roughness:.92})
  kitten.add(new THREE.Mesh(geometry,material))
  return kitten
}
