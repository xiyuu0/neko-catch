import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { carton, claw, STEP } from './game.js'
import { gallery } from './gallery.js'
import { glazing, shopLights } from './shop.js'
import { acrossAisle } from './room-photo.js'
import { prizes } from './prizes.js'
import { studioArt } from './art.js'
import { floorShadow } from './grounding.js'
import { closeup,cameraRig,suspension } from './direction.js'
import { lens } from './lens.js'
import { packageArt, paperFinish } from './carton-art.js'
import { booth, makeClaw, loadHardware } from './models.js'
import { contactShading } from './hardware.js'
import { finale } from './finale.js'
import { renderBudget } from './responsiveness.js'
import { festivalWindows } from './garden.js'

const {clamp,lerp,degToRad,radToDeg}=T.MathUtils
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
export async function createScene(canvas,invalidate) {
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'})
  renderer.setSize(512,512,false)
  const photos=new T.TextureLoader()
  const [kit,toys,mural,row]=await Promise.all([loadHardware(),gallery(()=>{
    oldState=''
    invalidate()
  }),photos.loadAsync('./art/arcade.jpg'),photos.loadAsync(acrossAisle)])
  mural.colorSpace=row.colorSpace=T.SRGBColorSpace
  const scene=new T.Scene()
  scene.background=new T.Color(0x162149)
  scene.environment=studioArt()
  scene.environmentIntensity=.43
  renderer.shadowMap.enabled=true
  renderer.shadowMap.autoUpdate=false
  renderer.shadowMap.type=T.PCFSoftShadowMap
  const sun=new T.DirectionalLight(0xfff4ed,1.78)
  sun.position.set(-3.8,7,3.45)
  sun.castShadow=true
  sun.shadow.mapSize.set(1024,1024)
  Object.assign(sun.shadow.camera,{left:-5,right:5,top:5,bottom:-5,near:.5,far:18})
  sun.shadow.normalBias=.019
  sun.shadow.bias=-.00045
  const edge=new T.DirectionalLight(0xffc8d6,1.28)
  edge.position.set(3,3,-5)
  // One non-shadowing practical shared by the top fascia and the hatch.
  // No aiming light is attached to the claw or projected on the carton.
  const stripLamp=new T.PointLight(0xffeee6,1.62,8,2)
  stripLamp.position.set(0,4.23,3.43)
  const sky=new T.HemisphereLight(0xfbfbff,0xf0e6e1,1.285)
  scene.add(sun,edge,stripLamp,sky)
  const lighting=shopLights(scene,sun,sky)
  const {rear,leftWall,rightWall,bridge,configure,arrange,ad,steel,showBay,illuminate,cutaway}=booth(scene,toys,kit,row)
  const glass=glazing(scene,mural,row)
  const gardens=festivalWindows(renderer)
  let mode='balanced',optics
  const celebrate=finale(scene,stripLamp)
  let {w,h,d}=carton
  let activeBox=null,selected=-1
  const finish=paperFinish()
  const packs=prizes.map(()=>finish.map(map=>new T.MeshStandardMaterial({
    roughness:1,roughnessMap:map,bumpMap:map,bumpScale:.0032,metalness:.54,metalnessMap:map
  })))
  const shade=contactShading(packs.flat())
  const box=new T.Mesh(new RoundedBoxGeometry(w,h,d,3,carton.radius),packs[0])
  box.castShadow=box.receiveShadow=true
  const rackBase=new T.Quaternion(),pitch=new T.Quaternion()
  const along=new T.Vector3(),up=new T.Vector3()
  function setup(layout,theme,profile){
    configure(layout,theme)
    rackBase.copy(bridge.quaternion)
    along.set(1,0,0).applyQuaternion(rackBase)
    up.set(0,1,0).applyQuaternion(rackBase)
    edge.color.set(theme.color).lerp(new T.Color(0xe8f7ff),.81)
    // Changing cabinets can move the supports even with an identical box.
    oldState=''
    if(profile!==activeBox){
      activeBox=profile
      w=profile.w;h=profile.h;d=profile.d
      box.geometry.dispose()
      box.geometry=new RoundedBoxGeometry(w,h,d,3,profile.radius)
      steel.halfSize.value.set(w/2,h/2,d/2)
    }
  }
  const shadow=floorShadow(scene)
  scene.add(box)
  function select(index) {
    if(selected===index)return
    if(selected!==-1)for(const mat of packs[selected]){mat.map?.dispose();mat.map=null}
    selected=index
    const print=packageArt(index,toys.portraits[index])
    packs[index].forEach((mat,i)=>{mat.map=print[i];mat.needsUpdate=true})
    arrange(index)
    oldState=''
    const [side,top,end,back]=packs[index]
    box.material=[side,side,top,back,end,end]
    steel.sidePrint.value=side.map
    steel.coverPrint.value=top.map
    steel.backPrint.value=back.map
    steel.endPrint.value=end.map
  }
  const mechanism=new T.Group()
  scene.add(mechanism)
  const place=makeClaw(mechanism,kit,true)
  const camera=new T.PerspectiveCamera(27,1,.1,65)
  const sway={x:0,y:0,z:0}
  const swayRight=suspension(),swayIn=suspension()
  const track=cameraRig()
  let last=0,stretch=0,tilt=.4,viewHeight=7,oldState=''
  let previousView=-1,resolution=1
  const budget=renderBudget(scale=>{resolution=scale;resize()})
  function resize() {
    const w=canvas.clientWidth, h=canvas.clientHeight
    if(!w||!h)return
    camera.aspect=w/h
    // Include the outer bearing at both horizontal stops on a narrow screen.
    viewHeight=Math.max(6.48,7.09/camera.aspect)
    stretch=clamp((viewHeight-6.6)*.48,.29,1.58)
    tilt=.398+stretch*.051
    ad.pose(stretch)
    const [min,max,limit]=mode==='high'?[1.9,2.6,2750000]:mode==='eco'?[1,1.12,640000]:[1.4,2,1550000]
    const target=Math.min(clamp(window.devicePixelRatio||1,min,max),Math.sqrt(limit/(w*h)))
    const ratio=Math.min(target,Math.max(.9,target*resolution))
    if(canvas.width!==Math.floor(w*ratio)||canvas.height!==Math.floor(h*ratio)){
      renderer.setDrawingBufferSize(w,h,ratio)
    }
  }
  function quality(next) {
    if(mode===next)return
    mode=next
    stripLamp.visible=mode!=='eco'
    budget.reset()
    resolution=1
    if(next==='high')optics=lens(renderer)
    else {optics?.dispose();optics=null}
    const res=mode==='high'?1536:1024
    if(sun.shadow.mapSize.x!==res) {
      sun.shadow.map?.dispose()
      sun.shadow.map=null
      sun.shadow.mapSize.set(res,res)
    }
    oldState=''
    resize()
  }
  function draw(g,pose,now=performance.now(),film=null) {
    renderer.shadowMap.enabled=mode!=='eco'
    const still=reduced.matches||mode==='eco'
    const dt=clamp((now-last)/1000,0,.1)
    last=now
    const view=Math.abs(Math.sin(pose.yaw))
    const close=clamp((pose.scale-1)/.58,0,1)
    const extra=Math.max(1,pose.scale/1.58)
    if(view!==previousView) {
      canvas.parentElement.style.setProperty('--parallax',(-13*view)+'%')
      previousView=view
    }
    const delivery=film?.delivery
    const comparison=film?.comparison
    mechanism.visible=!comparison
    showBay(delivery,still,film?.elapsed)
    illuminate(g,still,lighting.current)
    celebrate(delivery,film?.elapsed,still,mode)
    if(!delivery){
      const strain=still?0:Math.max(g.drive.tension,.63*g.drive.squeeze)
      stripLamp.intensity=1.62+strain*1.15
    }
    glass(pose.yaw,pose.tilt,pose.scale,camera.aspect,delivery,mode,still||film?0:now/1000,lighting.current)
    edge.intensity=film?.winning&&!still?1.6+.38*Math.sin(film.elapsed*8):1.28
    const movingX=g.state==='right' && g.x < -claw.homeX
    const movingZ=g.state==='in' && g.z > -claw.homeZ
    const suspended=!still && !film && g.state!=='return'
    const recorded=!still && (film?.kind==='replay'||g.state==='return')
    sway.x=swayRight(+movingX,suspended?dt:0)+(recorded?g.sway?.x??0:0)
    sway.z=swayIn(+movingZ,suspended?dt:0)+(recorded?g.sway?.z??0:0)
    sway.y=reduced.matches ? 0 : g.heave
    sway.flex=still||delivery?null:g.flex
    const body=delivery?.box||g.box
    box.position.copy(body.translation())
    box.quaternion.copy(body.rotation())
    // Independent bearing displacement gives the supported carton the
    // same heave and pitch as its two contact points. Leave free flight
    // in the world frame, and never integrate a second time on playback.
    bridge.quaternion.copy(rackBase)
    bridge.position.set(0,0,0)
    const flex=sway.flex
    if(flex&&(flex.front||flex.rear)){
      const angle=(flex.rear-flex.front)/(2*bridge.userData.offset)
      bridge.position.copy(up).multiplyScalar(.5*(flex.front+flex.rear))
      bridge.quaternion.premultiply(pitch.setFromAxisAngle(along,angle))
      if(flex.ride){
        pitch.setFromAxisAngle(along,angle*flex.ride)
        box.position.applyQuaternion(pitch).addScaledVector(bridge.position,flex.ride)
        box.quaternion.premultiply(pitch)
      }
    }
    bridge.updateMatrix()
    box.updateMatrixWorld()
    steel.boxInverse.value.copy(box.matrixWorld).invert()
    steel.pads.value.forEach((p,i)=>comparison?p.set(0,20,0):p.copy(g.pads[i].translation()))
    const m=box.matrixWorld.elements
    const boxTop=box.position.y+.5*(w*Math.abs(m[1])+h*Math.abs(m[5])+d*Math.abs(m[9]))
    const {x:bx,y:by,z:bz}=box.position
    shadow(box,steel.halfSize.value,delivery)
    shade(g,bridge,!!comparison)
    if(mechanism.visible)place(g,stretch,sway,boxTop)

    const zoomHeight=Math.max(4.25,4.54/camera.aspect)
    let framing=lerp(viewHeight,zoomHeight,close)*(1+.06*Math.sin(view*Math.PI))/extra
    let distance=lerp(20,36,view)
    let panX=close*clamp(bx,-1.45,1.45)
    let panZ=close*clamp(bz,-.68,.68)
    let y=lerp(1.9+.34*view+stretch*.34,.74,close)
    // From the back of the machine the homed claw is on the far side.
    const back=Math.max(0,-Math.cos(pose.yaw))*(1-close)
    y+=.42*back
    framing*=1+.07*back
    let arc=pose.yaw
    let angle=lerp(tilt,.29,view)+close*degToRad(10)+Math.sin(view*Math.PI)*.09+pose.tilt
    const lesson=film?.lesson&&!film.detail&&!comparison
    const focus=still?0:lesson&&film.guided?
      closeup(g.state,g.ticks*STEP,film.elapsed-film.lesson.at(-1).time):
      pose.follow&&!film?closeup(g.state,g.ticks*STEP,g.elapsed??0):0
    const push=track(focus,dt,still || film?.kind==='replay' || ['ready','aim','right','in'].includes(g.state))
    const frameX=g.pullOriginX??bx
    if(push>0){
      const gripX=clamp(g.x*.24+frameX*.54,-1.54,1.54)
      panX+=gripX*push
      panZ+=clamp(bz*.45,-.65,.65)*push
      y=lerp(y,1.27+.12*view,push)
      framing*=1-.158*push
      distance*=1-.068*push
      angle+=.032*push
    }
    if(film?.kind==='replay'&&!lesson) {
      // The second angle keeps both contact points legible, even if the
      // winning grab was played from the side or in a magnified view.
      panX=clamp(frameX*.78+g.x*.12,-1.74,1.74)
      panZ=clamp(bz*.68,-.86,.86)
      y=1.11+.48*Math.min(.2,by-.48)
      angle=.52+pose.tilt-.17*view
      arc=pose.yaw
      distance=18
      framing=Math.max(5.15,4.9/camera.aspect)/pose.scale
      if(comparison){
        const {center,span}=comparison
        panX=center.x
        panZ=center.z
        y=center.y+.08
        angle=.62+pose.tilt-.21*view
        distance=21
        framing=Math.max(span,span/camera.aspect)/pose.scale
      }else if(film.detail?.pivot){
        const p=film.detail.pivot
        panX=p.x
        panZ=p.z
        y=p.y+.21
        angle=.23+pose.tilt
        distance=13
        framing=Math.max(2.16,2.12/camera.aspect)/pose.scale
      }else if(film.detail){
        const hand=film.detail.hand
        const fixed=film.shot.lid?.hand===hand
        const p=fixed?film.shot.lid.center:g.pads[hand].translation()
        panX=p.x
        panZ=p.z
        y=p.y+.09
        angle=.115+pose.tilt
        distance=11
        framing=(fixed?Math.max(1.32,1.4/camera.aspect):Math.max(1.18,1.16/camera.aspect))/pose.scale
      }
    } else {
      // Ease into the tracking shot while the box is already passing
      // through the bars. The graphic front panel cuts away upon winning.
      const follow=reduced.matches?Number(!!delivery):T.MathUtils.smoothstep(-by,.63,3.42)
      if(follow>0) {
        // Follow the sliding carton, then ease to a stable view of the hatch
        // after actual tray contact. Use the shortest arc from a manual view.
        const age=delivery?.trayAt==null ? 0 : film.elapsed-delivery.trayAt/.78
        const dock=reduced.matches?1:T.MathUtils.smoothstep(age,0,.58)
        const lead=delivery?clamp(delivery.box.linvel().z*.08,0,.33):0
        const center=lerp(clamp(bx*.84,-1.55,1.55),clamp(bx*.6,-.7,.7),dock)
        panX=lerp(panX,reduced.matches?0:center,follow)
        panZ=lerp(panZ,reduced.matches?2.28:lerp(bz+lead,3.75,dock),follow)
        y=lerp(y,reduced.matches?-4.35:lerp(by-.08,-4.52,dock),follow)
        angle=lerp(angle,lerp(.6,.53,dock),follow)
        arc-=Math.atan2(Math.sin(arc),Math.cos(arc))*follow
        distance=lerp(distance,18,follow)
        const wide=Math.max(5.75,6.55/camera.aspect)
        framing=lerp(framing,reduced.matches?Math.max(7.9,wide):lerp(Math.max(4.74,4.45/camera.aspect),wide,dock),follow)
      }
    }
    camera.position.set(panX+distance*Math.sin(arc)*Math.cos(angle), y+distance*Math.sin(angle),
      panZ+distance*Math.cos(angle)*Math.cos(arc))
    const wasVisible=rear.visible
    const sideLimit=distance*.37
    rightWall.visible=camera.position.x<sideLimit
    leftWall.visible=camera.position.x>-sideLimit
    rear.visible=camera.position.z>-distance*.19
    cutaway(film?.detail||comparison,arc,delivery)
    camera.lookAt(panX,y,panZ)
    camera.fov=radToDeg(2*Math.atan(framing/(distance*2)))
    camera.updateProjectionMatrix()
    // While aiming only stationary objects cast shadows. Keep the cached
    // map when the carriage crosses the playfield, including during a hold.
    renderer.shadowMap.needsUpdate=!!film || wasVisible!==rear.visible || g.state!==oldState ||
      ['down','close','lift','return'].includes(g.state)
    oldState=g.state
    if(optics)optics.render(scene,camera,box,film?1:Math.max(close,push*.63),arc,row)
    else renderer.render(scene,camera)
    return pose.moving || (suspended && (
      (!movingX && Math.abs(sway.x)>.01) || (!movingZ && Math.abs(sway.z)>.01)))
  }
  resize()
  function facing(rotation){
    return camera.quaternion.clone().invert().multiply(new T.Quaternion().copy(rotation)).normalize()
  }
  return {draw,resize,quality,lighting,facing,sampleFrame:budget.frame,get mode(){return mode},toys,mural,row,select,setup,renderer,kit,packs,gardens,environment:scene.environment}
}
