import * as T from 'three'
import { prizes } from './prizes.js'
import { detail } from './plush.js'
import { studioArt } from './art.js'
import { unboxing } from './unboxing.js'
import { plinth } from './plinth.js'
import { frameGate } from './responsiveness.js'

// Created on first use. The main game keeps its existing pose while this
// independent camera shows a clone of the selected shelf figure.
export function showcase(gallery, packs, cue, settings) {
  const shouldDraw=frameGate()
  const stage=document.getElementById('turntable')
  const canvas=document.getElementById('figure')
  const inspect=document.getElementById('readPrint')
  const print=document.getElementById('boxPrint')
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const confetti=document.querySelector('.celebrate')
  const palette=['#ff6588','#48c9cd','#ffb926','#a694ef']
  for(let i=0;i<20;i++){
    const piece=document.createElement('i')
    piece.style.background=palette[i%4]
    piece.style.left=(3+(i*23)%94)+'%'
    piece.style.animationDelay=(i*39%330)+'ms'
    piece.style.animationDuration=(1150+i*41%500)+'ms'
    confetti.append(piece)
  }
  const scene=new T.Scene()
  scene.environment=studioArt()
  scene.environmentIntensity=.19
  const camera=new T.OrthographicCamera(-.61,.61,.61,-.61,.1,10)
  camera.position.set(0,.85,3)
  camera.lookAt(0,.48,0)
  const key=new T.DirectionalLight(0xfff4e5,1.59)
  key.position.set(-3,4,5)
  const rim=new T.DirectionalLight(0xfff6ee,1.42)
  rim.position.set(2,2,-3)
  scene.add(new T.HemisphereLight(0xfffaff,0xffe6ed,1.58),key,rim)
  const stand=new T.Group()
  scene.add(stand)
  const podium=plinth(scene)
  let generation=0,loaded=null,requestTimer
  function releaseDetail(){
    generation++
    clearTimeout(requestTimer)
    if(loaded)loaded.traverse(o=>{
      if(o.geometry?.isInstancedBufferGeometry){o.geometry.dispose();o.material.dispose()}
    })
    loaded=null
    stand.clear()
  }
  const label=canvas.getAttribute('aria-label')
  const instruction=stage.querySelector('span').lastChild
  const defaultInstruction=instruction.textContent
  function explainOpening(open) {
    instruction.textContent=open?'輕撳跳過開盒':defaultInstruction
    canvas.setAttribute('aria-label',open?'開盒中，撳一下跳過或拖動旋轉公仔':label)
  }
  let carton,animation,started,lastCueAt=0
  let mode='balanced',selected=0,zoom=0,target=0,tap=null,press
  let renderer,model,pointer=null,raf=0,lastX=0,velocity=0,lastMove=0,lastFrame=0
  function draw() {
    if(!renderer)return
    const cap={eco:448,balanced:800,high:1152}[mode]
    const px=Math.min(cap,Math.ceil(canvas.clientWidth*Math.max(mode==='high'?2:1.5,devicePixelRatio)))
    if(canvas.width!==px)renderer.setSize(px,px,false)
    camera.zoom=1+.67*zoom
    camera.updateProjectionMatrix()
    camera.lookAt(0,.463+.143*zoom,0)
    renderer.render(scene,camera)
  }
  function upgrade(index) {
    releaseDetail()
    const token=generation
    const preview=new T.Group()
    stand.add(preview)
    gallery.mount(preview,index,()=>{
      if(generation===token && !loaded && stage.closest('dialog[open]'))draw()
    })
    if(mode==='eco')return
    // Rapid browsing only needs the shelf preview. A win already has a
    // detail preload in flight, so present that model immediately.
    requestTimer=setTimeout(async()=>{
      const toy=await detail(index,()=>token===generation)
      if(token!==generation||!toy)return
      toy.traverse(node=>{
        if(node.geometry?.isInstancedBufferGeometry)node.geometry.instanceCount=mode==='high'?5:2
      })
      loaded=toy
      stand.clear().add(toy)
      if(stage.closest('dialog[open]'))draw()
    },stage.closest('#win')?0:115)
  }
  function quality(value) {
    mode=value
    if(mode==='eco')skip()
    if(model && stage.closest('dialog[open]')) {
      upgrade(selected)
      draw()
    }
  }
  function present(now) {
    if(!shouldDraw(now,settings.fps)){
      raf=requestAnimationFrame(present)
      return
    }
    raf=0
    const t=(now-started)*.001
    podium.raise(t)
    for(const [at,name] of [[.35,'unwrap'],[.81,'fold'],[1.85,'seat']]){
      if(lastCueAt<at && t>=at && t-at<.23)cue?.(name)
    }
    lastCueAt=t
    if(animation(t))raf=requestAnimationFrame(present)
    else {
      animation=null
      explainOpening(false)
    }
    draw()
  }
  function skip(redraw=true) {
    if(!animation)return
    cancelAnimationFrame(raf)
    animation(Infinity)
    podium.raise(Infinity)
    animation=null
    explainOpening(false)
    if(redraw)draw()
  }
  reduced.addEventListener('change',()=>{if(reduced.matches)skip()})
  // The carton map is already a full-size canvas. Reuse it as a readable
  // label without another raster, network request or WebGL context.
  inspect.addEventListener('click',()=>{
    const panel=packs[selected][3].map?.image
    if(!panel)return
    skip()
    const {jp,story,widthCm}=prizes[selected]
    panel.lang='ja'
    panel.setAttribute('role','img')
    panel.setAttribute('aria-label',jp+'。'+story+' 高さ約20cm、幅約'+widthCm+'cm。')
    print.prepend(panel)
    print.showModal()
    print.scrollTop=0
  })
  print.addEventListener('close',()=>print.querySelector('canvas')?.remove())
  function coast(now=performance.now()) {
    if(lastFrame && !shouldDraw(now,settings.fps)){
      raf=requestAnimationFrame(coast)
      return
    }
    raf=0
    // Integrate the same spin at 60 and 120 Hz, including the last fraction
    // of a turn after a flick. Pausing a finger before release stops it.
    const elapsed=lastFrame?T.MathUtils.clamp((now-lastFrame)*.06,.1,3):60/settings.fps
    lastFrame=now
    const decay=.87**elapsed
    model.rotation.y+=velocity*(1-decay)/.13
    velocity*=decay
    zoom+=(1-.74**elapsed)*(target-zoom)
    if(Math.abs(target-zoom)<.004)zoom=target
    draw()
    if((zoom!==target || Math.abs(velocity)>.001) && pointer===null)raf=requestAnimationFrame(coast)
  }
  function toggleZoom() {
    target=1-target
    velocity=0
    lastFrame=0
    cancelAnimationFrame(raf)
    if(reduced.matches)zoom=target
    coast()
  }
  function dragFrame(stamp){
    if(!shouldDraw(stamp,settings.fps)){
      raf=requestAnimationFrame(dragFrame)
      return
    }
    raf=0
    draw()
  }
  canvas.addEventListener('pointerdown',e=>{
    if(pointer!==null||e.button!==0)return
    e.preventDefault()
    cancelAnimationFrame(raf)
    raf=0
    skip()
    pointer=e.pointerId
    press={x:e.clientX,y:e.clientY,t:e.timeStamp}
    velocity=0
    lastX=e.clientX
    lastMove=e.timeStamp
    canvas.setPointerCapture(pointer)
  })
  canvas.addEventListener('pointermove',e=>{
    if(e.pointerId!==pointer)return
    if(press && Math.hypot(e.clientX-press.x,e.clientY-press.y)>7)press=null
    const step=(e.clientX-lastX)*Math.PI*1.52/canvas.clientWidth
    lastX=e.clientX
    velocity=T.MathUtils.clamp(step/Math.max(.5,(e.timeStamp-lastMove)*.06),-.128,.128)
    lastMove=e.timeStamp
    model.rotation.y+=step
    if(!raf)raf=requestAnimationFrame(dragFrame)
  })
  canvas.addEventListener('pointerup',e=>{
    if(pointer!==e.pointerId)return
    if(e.timeStamp-lastMove>90)velocity=0
    if(press && e.timeStamp-press.t<310){
      if(tap && press.t-tap.t<360 && Math.hypot(tap.x-press.x,tap.y-press.y)<36){
        tap=null
        toggleZoom()
      } else tap=press
    } else tap=null
  })
  canvas.addEventListener('pointercancel',()=>{velocity=0; tap=null})
  canvas.addEventListener('lostpointercapture',e=>{
    if(pointer!==e.pointerId)return
    pointer=null
    lastFrame=0
    if(!reduced.matches){
      cancelAnimationFrame(raf)
      raf=requestAnimationFrame(coast)
    }
  })
  canvas.addEventListener('keydown',e=>{
    if(e.key==='Enter' || e.key===' '){
      e.preventDefault()
      if(animation)return skip()
      if(!e.repeat)toggleZoom()
    }
    if(['ArrowLeft','ArrowRight'].includes(e.key)){
      e.preventDefault()
      skip(false)
      model.rotation.y+=e.key==='ArrowLeft'?-.25:.25
      draw()
    }
  })
  function show(panel,index,{unbox=false,profile,facing}={}) {
    skip(false)
    stage.hidden=false
    panel.querySelector('.showcase').append(stage)
    if(!panel.open) {
      panel.showModal()
      const heading=panel.querySelector('h2')
      heading.tabIndex=-1
      heading.focus({preventScroll:true})
    }
    cancelAnimationFrame(raf)
    try {
      renderer ??= new T.WebGLRenderer({canvas,alpha:true,antialias:true})
    } catch {
      // A phone with a one-context GPU limit can still select a prize.
      const img=new Image()
      img.src=gallery.thumbs[index]
      img.alt=prizes[index].name
      img.width=180
      panel.querySelector('.showcase').replaceChildren(img)
      return
    }
    selected=index
    inspect.hidden=!packs?.[index]?.[3]?.map
    model=stand
    podium.stock(prizes[index],panel.id==='win')
    tap=null
    target=zoom=0
    lastFrame=0
    upgrade(index)
    if(unbox&&packs&&!reduced.matches&&mode!=='eco') {
      carton??=unboxing(scene,packs)
      camera.lookAt(0,.463,0)
      const initial=facing?camera.quaternion.clone().multiply(facing):null
      const lead=initial ? .5 : 0
      animation=carton(index,model,profile,initial)
      explainOpening(true)
      velocity=0
      animation(-lead)
      lastCueAt=0
      podium.raise(0)
      draw()
      started=performance.now()+lead*1000
      raf=requestAnimationFrame(present)
      return
    }
    if(unbox) {
      model.rotation.y=velocity=0
      draw()
      return
    }
    model.rotation.y=reduced.matches?0:-.44
    velocity=reduced.matches?0:.063
    coast()
  }
  function close() {
    cancelAnimationFrame(raf)
    skip(false)
    releaseDetail()
    pointer=null
  }
  return {show,close,quality}
}
