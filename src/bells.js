import * as T from 'three'
import {lampArt,shadowArt} from './art.js'

// A string hung across the stalls. The wind chimes have a glass shell, a
// porcelain bead, a clapper thread and a separate hinged indigo paper strip.
function slipArt(){
  const canvas=document.createElement('canvas')
  canvas.width=96; canvas.height=256
  const c=canvas.getContext('2d')
  const wash=c.createLinearGradient(0,0,0,256)
  wash.addColorStop(0,'#fffbe5');wash.addColorStop(1,'#8ee7ee')
  c.fillStyle=wash;c.fillRect(0,0,96,256)
  c.lineWidth=3;c.strokeStyle='#358dba';c.strokeRect(5,6,86,244)
  for(let i=0;i<5;i++){
    c.save()
    c.translate(37+Math.sin(i*2)*12,60+i*33)
    c.fillStyle=i%2?'#6878cd':'#386695'
    for(let j=0;j<5;j++){
      c.rotate(2*Math.PI/5)
      c.beginPath();c.ellipse(0,12,7,11,0,0,Math.PI*2);c.fill()
    }
    c.fillStyle='#fffacc';c.beginPath();c.arc(0,0,5,0,Math.PI*2);c.fill()
    c.restore()
  }
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  return map
}
export function eaves(scene,index){
  if(index!==1&&index!==2)return
  const glass=index===2
  const z=3.5
  const count=glass?6:14
  const y=x=>(glass?6.38:6.69)+.054*x*x
  const pts=Array.from({length:25},(_,i)=>new T.Vector3((i-12)*.65,y((i-12)*.65),z))
  scene.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),44,.013,5),new T.MeshBasicMaterial({color:0x492238})))
  function batch(geo,params,n=count){
    const result=new T.InstancedMesh(geo,new T.MeshBasicMaterial(params),n)
    result.frustumCulled=false
    result.instanceMatrix.setUsage(T.DynamicDrawUsage)
    scene.add(result)
    return result
  }
  const body=batch(glass?new T.SphereGeometry(1,24,14,0,Math.PI*2,0,2.16):new T.SphereGeometry(1,16,14),
    glass?{transparent:true,depthWrite:false,side:T.DoubleSide,color:0x8cebff,opacity:.36} : {map:lampArt()})
  const parts=batch(new T.CylinderGeometry(1,1,1,10),{},4*count)
  const detail=glass?batch(new T.PlaneGeometry(),{side:T.DoubleSide,map:slipArt()}):
    batch(new T.PlaneGeometry(),{map:shadowArt('#ff883b'),blending:T.AdditiveBlending,transparent:true,opacity:.73,depthWrite:false})
  const rim=glass?batch(new T.TorusGeometry(.85,.042,6,20),{color:0xc2faff}):null
  const anchor=new T.Object3D(),piece=new T.Object3D()
  const transform=(mesh,i,x,y,z,w,h,d,rx=0,ry=0)=>{
    piece.position.set(x,y,z)
    piece.scale.set(w,h,d)
    piece.rotation.set(rx,ry,0)
    piece.updateMatrix()
    mesh.setMatrixAt(i,piece.matrix.premultiply(anchor.matrix))
  }
  const list=Array.from({length:count},(_,i)=>{
    const sign=i%2?1:-1
    const x=sign*(glass?[2.1,3.36,5.1][i>>1]:.48+.93*(i>>1))
    const r=glass ? .221 : i%3===0 ? .21 : .172
    if(!glass)body.setColorAt(i,new T.Color(i%3===0?0xffe2c2:0xff824e))
    const colors=glass?[0x60678c,0xffdf99,0x314080,0x89ebff]:[0x3c263c,0x342339,0x452436,0xffcf87]
    for(let j=0;j<4;j++)parts.setColorAt(4*i+j,new T.Color(colors[j]))
    return {x,r,length:glass ? .46+.27*(i%3) : .33+.17*(i%3)}
  })
  return (time,still)=>{
    const t=still?0:time
    list.forEach(({x,r,length:l},i)=>{
      const turn=.17*Math.sin(t*1.57+x*1.35)+.071*Math.sin(t*2.14)
      anchor.position.set(x,y(x),z)
      anchor.rotation.set(0,0,turn)
      anchor.updateMatrix()
      transform(body,i,0,-l,0,r,r*(glass?1:1.22),r)
      transform(parts,4*i,0,-l/2,0,.008,l,.008)
      transform(parts,4*i+1,0,-l+r,0,.46*r,.034,.46*r)
      if(glass){
        transform(parts,4*i+2,0,-l-.158,0,.009,.35,.009)
        transform(parts,4*i+3,-.117,-l+.096,.148,.029,.075,.022)
        transform(rim,i,0,-l-.55*r,0,r,r,r,Math.PI/2)
        transform(detail,i,0,-l-.653,0,.186,.65,1,.09*Math.sin(t+i),.64*Math.sin(1.78*t+x))
      }else{
        transform(parts,4*i+2,0,-l-1.13*r,0,.5*r,.047,.5*r)
        transform(parts,4*i+3,0,-l-1.46*r,0,.067*r,.58*r,.067*r)
        transform(detail,i,0,-l,-.24,r*6,r*6,1)
      }
    })
    for(const mesh of [parts,body,detail,rim])if(mesh)mesh.instanceMatrix.needsUpdate=true
  }
}
