import * as T from 'three'
import { petal, festivalLights } from './atmosphere.js'

const {smoothstep,lerp} = T.MathUtils
const pulse = x=>Math.exp(-x*x)

// Light spills on the cloth and on the existing brass lamp sockets. Keep the
// opaque surfaces intact so the passing carton can occlude these highlights.
function glowMap(cloth=false) {
  const n=128, data=new Uint8Array(n*n*4)
  for(let j=0;j<n;j++)for(let i=0;i<n;i++) {
    const x=(i+.5)/64-1, y=(j+.5)/64-1, r=Math.hypot(x,y)
    const edge=(1-smoothstep(Math.abs(x),.85,1))*(1-smoothstep(Math.abs(y),.77,1))
    const a=cloth ? edge*(.14+.30*pulse((Math.abs(x)-.62)*4)+.17*pulse((y+.7)*3)) :
      .66*(1-smoothstep(r,.12,.21))+.52*pulse(r*2.65)+.12*pulse(r*1.75)
    data.set([255,255,255,Math.min(255,a*255)],4*(j*n+i))
  }
  const map=new T.DataTexture(data,n,n)
  map.magFilter=map.minFilter=T.LinearFilter
  map.needsUpdate=true
  return map
}

function lighting(group) {
  const light={transparent:true,depthWrite:false,blending:T.AdditiveBlending}
  const wash=new T.Mesh(new T.PlaneGeometry(6.42,3.21),
    new T.MeshBasicMaterial({...light,map:glowMap(true),color:0xff945d}))
  wash.position.set(0,-5.822,3.945)
  wash.rotation.x=-Math.PI/2
  wash.renderOrder=-1
  const bulbs=new T.InstancedMesh(new T.PlaneGeometry(),
    new T.MeshBasicMaterial({...light,map:glowMap()}),46)
  group.add(wash,bulbs)
  const pose=new T.Object3D(), slope=Math.atan(.5)
  const upRamp=new T.Vector3(1,0,0)
  // Two runs, each with ten on the ramp, seven on the tray, six on the fascia.
  for(let i=0;i<23;i++)for(const side of [-1,1]) {
    pose.scale.setScalar(i<17?.71:.83)
    pose.rotation.x=i<17 ? -Math.PI/2 : 0
    if(i<10) {
      pose.rotation.x+=slope
      pose.position.set(side*2.025,.053,-2.35+i*.51).applyAxisAngle(upRamp,slope)
      pose.position.y-=4.675
      pose.position.z+=.03
    } else if(i<17) {
      pose.position.set(side*2.025,-5.769,2.49+(i-10)*.46)
    } else {
      pose.position.set(side*(1.743+(i-17)*.289),-6.427,6.17)
    }
    pose.updateMatrix()
    bulbs.setMatrixAt(2*i+Number(side===1),pose.matrix)
  }
  const amber=new T.Color(0xff8c44), cream=new T.Color(0xffed9b), tint=new T.Color()
  return (t,age,still,strike)=>{
    const lit=age<0 ? 0 : still ? 1 : smoothstep(age,0,.18)
    wash.visible=lit>0
    wash.material.opacity=lit*(still ? .6 : .49+.31*pulse((age-.22)*3)+.19*strike)
    for(let i=0;i<23;i++) {
      // The first wave travels along the slope. Only real tray contact
      // launches the second wave outwards through the PRIZE OUT marquee.
      const wave=still ? 0 : i<10 ? pulse((i-10*t)/2.25) :
        lit*(pulse((i-10-age*15)/2.46)+.65*pulse((i-10-(age-.75)*15)/2.46))
      const base=i<10 ? .13 : .025+lit*.23
      const bumper=i>=17?strike:0
      tint.copy(amber).lerp(cream,Math.min(1,wave+.7*bumper)).multiplyScalar(base+wave*.84+bumper*.65)
      bulbs.setColorAt(i*2,tint)
      bulbs.setColorAt(i*2+1,tint)
    }
    bulbs.instanceColor.needsUpdate=true
  }
}

function shower(group) {
  const mesh=new T.InstancedMesh(petal(),new T.MeshLambertMaterial({
    vertexColors:true,side:T.DoubleSide,emissive:0x762238
  }),30)
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.frustumCulled=false
  group.add(mesh)
  const pose=new T.Object3D()
  return (age,high)=>{
    mesh.count=0
    for(let i=0;i<(high?30:20);i++) {
      const side=i%2 ? -1 : 1, phase=i*2.39996
      const t=(age-.018*(i%13))/(1.17+.105*(i%6))
      if(t<=0 || t>=1)continue
      const drift=phase+7*t, lift=1.97+.61*Math.sin(phase)
      const height=lift*(1-Math.exp(-6*t))-(lift+1.42)*Math.pow(t,1.7)
      pose.position.set(
        side*(1.51+.81*Math.sin(phase*.41)*t+.42*Math.sin(3*t))+.17*Math.sin(drift),
        -4.28+height+.062*Math.cos(drift*2),
        2.54+t*(1.72+.94*Math.cos(phase))+.18*Math.cos(drift))
      pose.rotation.set(phase+4*t,.96*Math.sin(drift),drift)
      pose.scale.setScalar((.134+.018*(i%5))*smoothstep(t,0,.1)*(1-smoothstep(t,.81,1)))
      pose.updateMatrix()
      mesh.setMatrixAt(mesh.count++,pose.matrix)
    }
    mesh.visible=mesh.count>0
    mesh.instanceMatrix.needsUpdate=true
  }
}

export function finale(scene,lamp) {
  const group=new T.Group(), effects=new T.Group()
  group.visible=false
  scene.add(group)
  group.add(effects)
  const glow=lighting(group), petals=shower(effects)
  const fireworks=festivalLights(effects,[
    [0,-1.72,-3.68,1.13,2.34], [.18,1.77,-3.76,1.14,2.36], [.59,.03,-3.43,1.22,2.11]
  ])
  // Borrow the fascia light during the tracking shot. Keeping the light
  // count fixed avoids compiling another material variant at the transition.
  const home={y:lamp.position.y,z:lamp.position.z,color:lamp.color.clone(),power:lamp.intensity}
  const peach=new T.Color(0xffbf87)
  return (delivery,elapsed,still,mode)=>{
    if(!delivery) {
      if(group.visible) {
        lamp.position.y=home.y
        lamp.position.z=home.z
        lamp.color.copy(home.color)
        lamp.intensity=home.power
      }
      group.visible=false
      return
    }
    group.visible=true
    const age=delivery.trayAt==null ? -1 : elapsed-delivery.trayAt/.78
    const quiet=still || mode==='eco'
    // The landing and bumper are separate contacts. One soft pulse per
    // impact, scaled by transferred momentum. No flash in reduced motion.
    const stopAge=delivery.stopAt==null?-1:elapsed-delivery.stopAt/.78
    const strike=quiet?0:Math.max(
      Math.min(1,delivery.trayImpulse/5)*pulse((age-.1)*8),
      Math.min(1,delivery.stopImpulse/3)*pulse((stopAge-.07)*9))
    glow(elapsed,age,quiet,strike)
    if(lamp.visible) {
      // Follow the camera down, then light the carton from the hatch lip.
      const pan=quiet ? 1 : smoothstep(elapsed,.03,.34)
      lamp.position.y=lerp(home.y,-2.22,pan)
      lamp.position.z=lerp(home.z,5.31,pan)
      lamp.color.copy(home.color).lerp(peach,pan)
      const boost=age<0 ? 0 : quiet ? 3.1 : smoothstep(age,0,.14)*(3+2.8*pulse((age-.25)*3))
      lamp.intensity=lerp(home.power,1.1+boost+2.2*strike,pan)
    }
    effects.visible=!quiet && age>=0 && age<2.05
    if(!effects.visible)return
    petals(age,mode==='high')
    fireworks(elapsed,age)
  }
}
