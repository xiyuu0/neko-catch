import * as T from 'three'
import { shadowArt } from './art.js'
import { petal, festivalLights } from './atmosphere.js'

// y=0 is the embankment, the river is twelve centimetres below it.
export const nights=[
  {title:'夜櫻參道',sky:0x161440,horizon:0xe4809e,river:0x2b2257,moon:0xffe6b3,orb:[.067,.201,.056],lamp:0xff939c},
  {title:'花火屋台',sky:0x14112c,horizon:0xd4514e,river:0x301941,moon:0xffc476,orb:[-.045,.201,.036],lamp:0xff9d52},
  {title:'朝顏涼夜',sky:0x081e4a,horizon:0x4dbbdf,river:0x0a355d,moon:0xd5fbff,orb:[-.064,.22,.064],lamp:0x97deff},
  {title:'藤月燈祭',sky:0x241147,horizon:0xaf76ec,river:0x301b4a,moon:0xffe4f7,orb:[.105,.203,.058],lamp:0xecadff},
  {title:'青嵐竹林',sky:0x081d36,horizon:0x52bea9,river:0x0f3949,moon:0xe0fff2,orb:[.078,.216,.043],lamp:0x75ffd6},
  {title:'錦秋月夜',sky:0x16152e,horizon:0xc44932,river:0x381c36,moon:0xffdc88,orb:[-.094,.216,.074],lamp:0xff9f48}
]
const wave=i=>.5+.5*Math.sin(i*31.375+18.1)
function instances(parent,geo,mat,count) {
  const object=new T.InstancedMesh(geo,mat,count)
  object.frustumCulled=false
  parent.add(object)
  const pose=new T.Object3D()
  return {object,write(i,x,y,z,w,h,d,yaw=0,roll=0,tilt=0) {
    pose.position.set(x,y,z)
    pose.rotation.set(tilt,yaw,roll)
    pose.scale.set(w,h,d)
    pose.updateMatrix()
    object.setMatrixAt(i,pose.matrix)
  },color(i,c){object.setColorAt(i,c.isColor?c:new T.Color(c))},
  done(){object.instanceMatrix.needsUpdate=true}}
}

function quay(scene,index) {
  const base=instances(scene,new T.BoxGeometry(),new T.MeshLambertMaterial(),512)
  let n=0
  function block(x,y,z,w,h,d,c,r=0){
    base.color(n,c)
    base.write(n++,x,y,z,w,h,d,r)
  }
  block(0,-.465,-16,74,.9,31.93,0x523958)
  const stone=[0x897093,0x63577c,0x5e4a66,0x79648a]
  for(let i=-26;i<=26;i++){
    const x=i*.71
    block(x,-.13,-.13,.701,.3,.34,stone[(i+26)%4])
    block(x,.044,-.13,.708,.07,.39,0xb8908c)
    block(x,.087,-.135,.68,.012,.325,0x6a5669)
  }
  // Distant, staggered, warm windows between the trees.
  for(let i=0;i<39;i++){
    const x=(i-19)*1.15, y=1+wave(i)*3, z=-15.6+wave(i+1)*3
    block(x,y/2,z,1.21,y,1.6,0x241e3e)
    block(x,y,z,1.3,.15,1.88,0x161836)
    for(let j=0;j<4;j++)block(x-.38+.247*j,y-.36,z+.809,.18,.31,.03,(j+i)%5===0?0x44354f:0xffbd78)
  }
  base.object.count=n
  const wash=instances(scene,new T.PlaneGeometry(),new T.MeshBasicMaterial({
    map:shadowArt('#ff943e'),transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.54
  }),8)
  for(let i=0;i<8;i++){
    const x=[-8.7,-5.7,-3.15,1.1,3.53,6.7,9.35,12.2][i]
    wash.write(i,x,.094,-.6,2.65,1.93,1,0,0,-Math.PI/2)
  }
}

// Candle floats have real timber frames and translucent-looking paper panes.
// In the wisteria district another set of lamps drifts high above the river.
function floats(scene,index,occupied) {
  const total=index===3?39:18
  const glass=instances(scene,new T.BoxGeometry(),new T.MeshBasicMaterial(),total)
  const wood=instances(scene,new T.BoxGeometry(),new T.MeshBasicMaterial(),total*7)
  const diffuse=instances(scene,new T.PlaneGeometry(),new T.MeshBasicMaterial({
    map:shadowArt('#ffdab5'),depthWrite:false,transparent:true,blending:T.AdditiveBlending,opacity:.45
  }),total)
  const tint=new T.Color(nights[index].lamp)
  const lamp=new T.Color(),orange=new T.Color(0xff8652),gold=new T.Color(0xffefad)
  for(let i=0;i<total;i++){
    diffuse.color(i,i%2?tint:0xffb367)
    for(let j=0;j<7;j++)wood.color(i*7+j,j===6?0xffecab:j>1?0x813e46:0x532536)
  }
  function place(i,t){
    const flying=i>=18,phase=i*2.4
    const x=flying?9*Math.sin(phase)+.65*Math.cos(.31*t+phase):
      (i===0?-2.1:i===1?1.85:((i*11%17)-8)*1.04)+.19*Math.sin(phase)
    let z=flying?-5+3*Math.sin(i):i===0?6.6:i===1?8:1.1+(i*7%17)*.51
    if(!flying && occupied?.(x,z))z-=2.15
    const y=flying?4.8+((i*2.62+t*.17)%7.2):-.067
    const w=(flying ? .31 : .258)*(.73+.42*wave(i))
    const a=phase+.17*Math.sin(.54*t+phase)
    const h=w*(flying?1.35:1.07)
    const c=Math.cos(a),s=Math.sin(a)
    glass.color(i,lamp.copy(i%2?tint:orange).lerp(gold,.42+.22*Math.sin(t*2+i)))
    glass.write(i,x,y+h*.5,z,w,h,w,a)
    wood.write(i*7,x,y,z,w*1.33,.044,w*1.33,a)
    wood.write(i*7+1,x,y+h,z,w*1.095,.023,w*1.095,a)
    for(let k=0;k<4;k++){
      const u=(k<2?-.5:.5)*w,v=(k%2?-.5:.5)*w
      wood.write(i*7+2+k,x+c*u+s*v,y+h*.5,z-s*u+c*v,.017,h,.017,a)
    }
    wood.write(i*7+6,x,y+h+.012,z,w*.87,.013,w*.87,a)
    diffuse.write(i,x,y+h*.62,z+.16,w*4,w*4,1)
  }
  // Water lanterns are stationary. Only the airborne lanterns need updates.
  for(let i=0;i<18;i++)place(i,0)
  return (t,eco)=>{
    const visible=eco?10:total
    wood.object.count=visible*7
    glass.object.count=diffuse.object.count=visible
    if(visible<=18)return
    for(let i=18;i<visible;i++)place(i,t)
    glass.object.instanceColor.needsUpdate=true
    for(const k of [glass,wood,diffuse])k.done()
  }
}

function drift(scene,index) {
  const petals=instances(scene,petal(),new T.MeshBasicMaterial({
    side:T.DoubleSide,vertexColors:true,color:[0xffb6d4,0xffd6a2,0x9cf8ff,0xf9bcff,0xccffba,0xff8f40][index]
  }),148)
  function place(i,t,afloat){
    const r=.064+.061*wave(i)
    const k=t*(.57+wave(i)*.42)+i*2.4
    const x=((i*41%149)-74)*.19+.56*Math.sin(.88*k)
    const z=(i*13%31)*.32+.32*Math.cos(k*.93)
    const y=afloat?-.105:10.8-((i*1.385+t*(.42+.31*wave(i+1)))%10.9)
    petals.write(i,x,y,z,r,r,r,afloat?0:k,afloat?k*.18:k*.8,afloat?Math.PI*.5:Math.sin(k*.77))
  }
  for(let i=0;i<148;i+=3)place(i,0,true)
  return (t,mode)=>{
    petals.object.count=mode==='high'?148:mode==='eco'?28:79
    for(let i=0;i<petals.object.count;i++){
      if(i%3!==0)place(i,t,false)
    }
    petals.done()
  }
}

export function district(world,index,occupied){
  quay(world,index)
  const lights=floats(world,index,occupied),drifting=drift(world,index)
  const bloom=index===1?festivalLights(world,[
    [0,-.19,6.21,2.66,-4.1],[.49,4.29,6.2,2.48,-5.5],
    [1.41,2.49,8.78,3.04,-5.7],[2.69,-1.18,7.48,2.12,-4.1],
    [3.29,3.8,5.94,2.51,-5.2]
  ]):null
  return (t,still,mode)=>{
    lights(t,mode==='eco')
    drifting(t,mode)
    bloom?.(t,still ? .84 : (t+.93)%4.97)
  }
}
