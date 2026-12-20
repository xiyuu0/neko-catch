import * as T from 'three'
import { print, waves } from './season.js'
import { shadowArt } from './art.js'

function inlay(p,award){
  return print(512,512,(c,w,h)=>{
    const cream=award?'#ffecaa':p.light
    const g=c.createRadialGradient(245,229,14,256,252,236)
    g.addColorStop(0,'#fffdf5')
    g.addColorStop(.75,cream+'60')
    g.addColorStop(1,cream+'24')
    c.save()
    c.beginPath()
    c.arc(256,253,224,0,2*Math.PI)
    c.fillStyle=g;c.fill()
    c.clip()
    c.translate(0,247)
    waves(c,w,h,44,'#fffef672')
    c.restore()
    for(const [r,weight,colour] of [[227,2,'#d4a56096'],[221,5,'#ffffffc5']]){
      c.beginPath();c.arc(256,253,r,Math.PI*.66,Math.PI*2.34)
      c.strokeStyle=colour;c.lineWidth=weight;c.stroke()
    }
    c.fillStyle=award?'#e3a432':p.main
    for(const [x,y,r] of [[65,119,15],[97,81,6],[435,363,12],[465,157,5],[66,336,6],[394,74,11]]){
      c.save()
      c.translate(x,y);c.scale(r,r)
      c.fill(new Path2D('M0 -1 Q.11 -.12 .78 0Q.11 .11 0 1Q-.11 .11 -.78 0Q-.11 -.11 0 -1Z'))
      c.restore()
    }
  })
}

// A small physical podium sits in the same lens as the toy. The stationary
// inset remains behind the revolving model and clears the box during reveal.
export function plinth(scene) {
  const base=new T.Group()
  const brass=new T.MeshStandardMaterial({color:0xf7c879,metalness:.49,roughness:.31})
  const ivory=new T.MeshStandardMaterial({color:0xfff9ee,roughness:.35})
  const stripe=new T.MeshStandardMaterial({roughness:.25})
  const pedestal=new T.Mesh(new T.LatheGeometry([
    [.003,-.072],[.433,-.072],[.457,-.067],[.466,-.058],[.472,-.047],
    [.474,-.026],[.469,-.015],[.452,-.005],[.429,0],[.001,0]
  ].map(([x,y])=>new T.Vector2(x,y)),80),ivory)
  base.add(pedestal)
  for(const [y,r,rim,mat] of [[-.04,.472,.012,stripe],[-.056,.466,.004,brass],[-.014,.469,.004,brass]]){
    const ring=new T.Mesh(new T.TorusGeometry(r,rim,6,80),mat)
    ring.rotation.x=Math.PI/2
    ring.position.y=y
    base.add(ring)
  }
  const occlusion=new T.Mesh(new T.PlaneGeometry(.934,.834),
    new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:shadowArt('#643515'),opacity:.91}))
  occlusion.rotation.x=-Math.PI/2
  occlusion.position.set(0,.002,.015)
  base.add(occlusion)
  const medallion=new T.Mesh(new T.PlaneGeometry(1.234,1.234),
    new T.MeshBasicMaterial({transparent:true,depthWrite:false}))
  medallion.position.set(0,.411,-.635)
  medallion.renderOrder=-10
  scene.add(medallion,base)
  function stock(prize,award){
    stripe.color.set(prize.main).lerp(new T.Color(award?0xfcb65e:0xfffef9),.28)
    medallion.material.map?.dispose()
    medallion.material.map=inlay(prize,award)
    medallion.material.needsUpdate=true
    base.position.y=0
  }
  function raise(t){
    base.position.y=-.18*(1-T.MathUtils.smoothstep(t,1.46,1.944))
  }
  return {stock,raise}
}
