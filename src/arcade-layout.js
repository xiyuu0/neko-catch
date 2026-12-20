import * as T from 'three'

// Keep camera stops, the six cabinet centres and shelf hit targets in the
// same coordinate system. +Z points towards the entrance, +X to the right.
const pi=Math.PI
const {clamp,smoothstep}=T.MathUtils
const blend=t=>smoothstep(t,0,1)
const rows=[1.5,-2.65,-6.8]
export const levels=[19.7,7.3,3.68,-.47,-4.62,-11.69]
export const sideZ=-11.78
export function slotAt(i){
  const side=i%2?1:-1
  return {side,x:side*4.26,z:rows[Math.floor(i/2)]}
}
export function cabinetBox(i){
  const {x,z}=slotAt(i)
  return new T.Box3(new T.Vector3(x-1.48,0,z-1.82),new T.Vector3(x+1.48,5.56,z+1.82))
}
export function pickCabinet(boxes,ray){
  const hit=new T.Vector3()
  let index=-1,near=Infinity
  boxes.forEach((box,i)=>{
    if(!ray.intersectBox(box,hit))return
    const dist=hit.distanceToSquared(ray.origin)
    if(dist<near){index=i;near=dist}
  })
  return index
}

// v and h describe the minimum vertical and horizontal half extents at
// unit distance. Preserve the more restrictive one when rotating a phone.
export function pose(level,index,look,place){
  if(index>=0){
    const {side,z}=slotAt(index)
    return {x:-side*1.97,y:3.3,z,yaw:side*pi/2,pitch:-.183,v:.79,h:.49,privacy:1}
  }
  if(level===5){
    if(place==='staff')return {x:0,y:3.25,z:levels[5],yaw:0,pitch:-.137,v:.798,h:.655,privacy:1}
    const right=place==='case',token=place==='tokens'
    return {x:right?-1.94:token?.743:1.26,y:3.03,z:token?-10.11:sideZ,
      yaw:right?pi/2:-pi/2,pitch:token?-.281:-.209,v:token?.699:.8,h:right?.68:token?.402:.637,privacy:1}
  }
  if(!level)return {x:0,y:3.72,z:levels[0],yaw:0,pitch:.045,v:.846,h:.675,privacy:0}
  return {x:0,y:3.65,z:levels[level],yaw:look,pitch:-.082,v:.665,h:.694,privacy:0}
}
export function frameWalk(camera,c,width,height,zoom=1,bob=0,lift=0,shift=0){
  camera.aspect=width/height
  camera.zoom=zoom
  camera.fov=T.MathUtils.radToDeg(2*Math.atan(Math.max(c.v,c.h/camera.aspect)))
  const portrait=clamp((1-camera.aspect)*2,0,1)
  const outdoors=blend((c.z-10)/9)
  camera.position.set(c.x,c.y+bob+1.06*(1-portrait)*outdoors,c.z)
  camera.rotation.set(c.pitch-.085*portrait*outdoors+lift,-c.yaw-shift,0,'YXZ')
  camera.updateProjectionMatrix();camera.updateMatrixWorld()
}

export const shelfX=4.615
export const shelfPosition=i=>({x:(i%3-1)*1.566,y:.783+(i<3?1.912:0)})
// The glass front faces -X. A tap on a little number plate underneath
// the toy should select the same machine, even from an oblique angle.
export function shelfTarget(i){
  const {x,y}=shelfPosition(i)
  const toy=new T.Sphere(new T.Vector3(shelfX-1.359,y+.787,sideZ+x),.77)
  const badge=new T.Box3().setFromCenterAndSize(
    new T.Vector3(shelfX-2.038,y-.249,sideZ+x),new T.Vector3(.097,.44,1.04))
  return {toy,badge}
}
export function pickShelf(displayed,ray){
  const label=displayed.findIndex(s=>ray.intersectsBox(s.badge))
  return label>=0?label:displayed.findIndex(s=>ray.intersectsSphere(s.toy))
}
