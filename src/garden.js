import * as T from 'three'
import { grove } from './orchard.js'
import { sanctuary } from './sanctuary.js'
import { yatai } from './yatai.js'
import { river, sky } from './river.js'
import { district, nights } from './district.js'
import { eaves } from './bells.js'
import { festivalBoat } from './skiff.js'

const {clamp,radToDeg}=T.MathUtils
function garden(index) {
  const scene=new T.Scene(),palette=nights[index]
  scene.background=new T.Color(palette.sky)
  scene.fog=new T.Fog(new T.Color(palette.horizon).lerp(scene.background,.75),19,41)
  const key=new T.DirectionalLight(0xffdab3,1.3)
  key.position.set(-4,6,5)
  scene.add(key,new T.HemisphereLight(0xffedff,0xca98ae,1.4))
  const skyTime=sky(scene,palette,index)
  const water=river(scene,palette)
  const occupied=festivalBoat(scene,index)
  const updates=[district(scene,index,occupied),sanctuary(scene,index),grove(scene,index),yatai(scene,index),eaves(scene,index)]
  const camera=new T.PerspectiveCamera(40,1,.07,90)

  function paint(renderer,aspect,clock,mode,still,tour,angle,lift,magnify){
    const t=still?0:clock
    const tall=clamp((1-aspect)*1.95,0,1)
    const wide=tour?T.MathUtils.smoothstep(aspect,.76,1.35):0
    // Off-axis views pass the branches at a different speed to the shrine.
    const arc=angle*.36+[0,.109,-.129,.035,-.065,.091][index]
    const rise=(tour?lift*2.3:lift*.5)+[0,.09,.48,-.27,-.38,.3][index]
    const focusX=angle*2.45+[0,1.19,-.68,.45,-.41,.65][index]
    camera.position.set(focusX-15*Math.sin(arc),3.2+rise-.42*wide,15*Math.cos(arc))
    camera.lookAt(focusX,(tour?2.22-.22*wide:2.77)+.32*rise,0)
    const span=tour?Math.max(10.5+1.96*wide,10.48/aspect):11.95
    camera.aspect=aspect
    camera.fov=radToDeg(2*Math.atan(span/(30*magnify)))
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    skyTime(t,tall,tour?0:.015)
    for(const update of updates)update?.(t,still,mode)
    water.reflect(renderer,camera,mode,tour)
    renderer.render(scene,camera)
  }

  function dispose(){
    const resources=new Set()
    scene.traverse(o=>{
      if(o.isInstancedMesh)resources.add(o)
      if(o.geometry)resources.add(o.geometry)
      if(!o.material)return
      for(const m of [].concat(o.material)){
        resources.add(m)
        for(const prop of Object.values(m))if(prop?.isTexture)resources.add(prop)
      }
    })
    for(const item of resources)item.dispose()
    water.dispose()
    scene.clear()
  }
  return {index,paint,dispose}
}

// Only the scenic viewer builds a garden. Release it before returning to
// the arcade, including the still-water render target on low-memory phones.
export function festivalWindows(renderer) {
  let view
  const screen=new T.Vector2()
  function close(){
    view?.dispose()
    view=null
  }
  function tour(index,clock,mode,still,pose){
    const shadows=renderer.shadowMap.enabled
    try {
      if(view?.index!==index){
        close()
        view=garden(index)
      }
      renderer.shadowMap.enabled=false
      renderer.getSize(screen)
      view.paint(renderer,screen.x/screen.y,clock,mode,still||mode==='eco',true,pose.angle,pose.lift,pose.zoom)
    } finally {
      renderer.shadowMap.enabled=shadows
    }
  }
  return {tour,close}
}
