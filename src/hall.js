import { aisle } from './aisle.js'
import { themes } from './themes.js'
import { prizes } from './prizes.js'
import { nights } from './district.js'
import { profileName } from './bridges.js'
import { makeWalk } from './walk.js'

const $=id=>document.getElementById(id)
const wrap=(n,length)=>((n%length)+length)%length
const smooth=t=>t*t*(3-2*t)
const clamp=(n,min,max)=>Math.min(max,Math.max(min,n))
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
export function makeHall(scene,slots,controls) {
  const {invalidate,play,switchDifficulty,cue,environment,book}=controls
  const root=$('lobby'),canvas=$('game'),cabinet=document.querySelector('.machine')
  const show=aisle(scene,slots,$('logo'))
  const street=makeWalk(scene,slots,controls,show,toCarousel)
  let roaming=true
  const n=slots.length
  let active=false,destination=0,position=0,entry=0,scroll,drag
  let touring=false,inspecting=false,focus
  const pose={angle:0,lift:0,zoom:1,tilt:0,pan:0,center:.43,height:.68,span:10}
  let framingDirty=true
  const resize=new ResizeObserver(()=>{
    framingDirty=true
    if(inspecting)invalidate()
  })
  for(const el of [root,root.querySelector('.hall-panel'),$('hallLight')])resize.observe(el)
  const fingers=new Map()
  const index=()=>wrap(destination,n)
  const canMove=()=>active&&!entry&&!document.querySelector('dialog[open]')
  function info() {
    const i=index(),slot=slots[i],theme=themes[i]
    environment(touring?i:'hall')
    const {state,bridge,round}=slot.game
    root.style.setProperty('--tint',theme.color)
    $('number').textContent='0'+(i+1)
    $('scenic').querySelector('span').textContent=nights[i].title
    $('title').textContent=touring?nights[i].title:bridge.name
    const stars=$('difficulty')
    const dim=document.createElement('small')
    dim.textContent='★'.repeat(n-theme.difficulty)
    stars.setAttribute('aria-label','難度 '+theme.difficulty+' 星')
    stars.replaceChildren('★'.repeat(theme.difficulty),dim)
    const tip=$('tip')
    if(touring)tip.textContent='拖動轉視角 · 雙指或滾輪縮放'
    else if(inspecting)inspectionTip()
    else if(slot.switches.length){
      const current=profileName(bridge.generation)
      const options=slot.switches
      tip.textContent=options.length>1?current:current+' · '+slot.game.carton.name
      options.forEach((target,index)=>{
        const swap=document.createElement('button')
        swap.id=['swapDifficulty','swapOlder','swapOldest','swapHistory'][index]??'swapProfile'+index
        swap.className='swap-profile'
        const latest=slot.legacy&&index===0
        const version=latest?slot.layout.generation:target.version
        swap.textContent=latest?(target?.version===version?'返 ':'試 ')+profileName(version):profileName(version)
        swap.setAttribute('aria-label','切換到'+profileName(version)+'，保留目前進度')
        swap.title='分開儲存，保留盒位同重播'
        swap.onclick=()=>{
          if(!canMove()||!switchDifficulty(i,index))return
          cue('view')
          show.sync()
          info()
          $(swap.id)?.focus({preventScroll:true})
        }
        tip.append(swap)
      })
    }else{
      tip.textContent=prizes[slot.choice].name+' · '+slot.game.carton.name+' · '+(book.paid(i)?'已投幣':profileName(bridge.generation))
    }
    const continued=state!=='won'&&state!=='aim'&&(state!=='ready'||round>1)
    $('enter').classList.toggle('continued',!touring&&continued)
    $('enter').querySelector('span').textContent=state==='won'?'領取公仔':state==='aim'?'繼續向入':state==='ready'&&book.paid(i)?'已投幣 · 開始':continued?'繼續第 '+round+' 鋪':'開始挑戰'
    Array.from($('pages').children).forEach((b,k)=>b.setAttribute('aria-pressed',k===i))
    if(touring)$('enter').querySelector('span').textContent='玩'+bridge.name
    invalidate()
  }
  function move(to) {
    if(!canMove())return
    drag=null
    if(to!==destination)cue('view')
    destination=to
    if(inspecting){
      fingers.clear()
      focus=null
      Object.assign(pose,{zoom:1,lift:0,pan:0})
    }
    if(reduced.matches||touring)position=to
    scroll=touring?null:{start:performance.now(),from:position}
    if(touring)resetPose()
    info()
  }
  function jump(i) {
    const half=Math.floor(n/2)
    move(destination+wrap(i-index()+half,n)-half)
  }
  function enter() {
    if(!canMove())return
    drag=null
    cue('select')
    if(touring||inspecting){
      if(touring)setTour(false)
      else setInspect(false)
      entry=performance.now()-530
      return
    }
    entry=performance.now()
    root.classList.add('entering')
    invalidate()
  }
  function open(i) {
    if(roaming)return street.open(i)
    position=destination=i
    scroll=drag=null
    active=true
    show.sync()
    entry=0
    root.classList.remove('entering')
    root.hidden=false
    cabinet.hidden=true
    cabinet.classList.remove('arrive')
    $('aisle').append(canvas)
    canvas.setAttribute('aria-label','左右掃揀機，撳機台開始')
    scene.renderer.shadowMap.enabled=false
    scene.resize()
    info()
  }
  function toCarousel(i){
    roaming=false
    show.dock()
    open(i)
  }
  function refill(i,resume){
    // Borrow the walk camera for the same 3D dispenser in both modes.
    // The cabinet's game and view remain live while the canvas is away.
    const previous=roaming
    roaming=true
    street.refill(i,()=>{
      roaming=previous
      if(!roaming){
        $('walkUI').hidden=true
        delete root.dataset.walk
        show.dock()
      }
      resume()
    })
  }
  function refreshWallet(){if(roaming)street.refreshWallet();else if(active)info()}
  $('toStreet').hidden=false
  $('toStreet').onclick=()=>{
    if(!canMove()||touring||inspecting)return
    cue('view')
    fingers.clear()
    scroll=drag=null
    active=false
    roaming=true
    street.open(index(),true)
  }
  function resetPose(){
    fingers.clear()
    focus=null
    Object.assign(pose,{angle:0,lift:0,zoom:1,pan:0,tilt:0})
  }
  function inspectionTip(){
    const zoomed=(focus?.to.zoom??pose.zoom)>1.05
    root.classList.toggle('magnified',zoomed)
    $('tip').textContent=zoomed?'拖動睇細節 · 輕撳睇全機':'拖動轉角度 · 輕撳放大細節'
  }
  function setInspect(enabled){
    if(!canMove()||touring)return
    resetPose()
    inspecting=enabled
    framingDirty=true
    if(enabled)pose.angle=.29
    drag=scroll=null
    position=destination
    root.classList.toggle('inspecting',enabled)
    root.classList.remove('magnified')
    $('hallLight').hidden=!enabled
    $('scenic').hidden=enabled
    $('inspect').setAttribute('aria-pressed',enabled)
    $('inspect').querySelector('span').textContent=enabled?'返門口':'睇機台'
    $('inspect').querySelector('use').setAttribute('href',enabled?'#chevron':'#rotate')
    canvas.setAttribute('aria-label',enabled?'近睇機台，拖動轉角度，輕撳或雙指縮放':'左右掃揀機，撳機台開始')
    info()
  }
  function framing(){
    if(!framingDirty)return
    framingDirty=false
    const h=canvas.clientHeight
    const top=canvas.clientWidth>h?12:$('hallLight').getBoundingClientRect().bottom+8
    const bottom=$('pages').getBoundingClientRect().top-6
    pose.height=clamp((bottom-top)/h,.38,.92)
    pose.center=(top+bottom)/(2*h)
  }
  function magnify(x,y){
    const zoom=pose.zoom>1.05?1:2.08
    const to={zoom,lift:0,pan:0}
    if(zoom>1){
      to.lift=clamp((pose.center-y/canvas.clientHeight)*pose.span,-2.05,2.05)
      to.pan=clamp((x-canvas.clientWidth/2)/canvas.clientHeight*pose.span,-1.34,1.34)
    }
    if(reduced.matches||scene.mode==='eco')Object.assign(pose,to)
    else focus={from:{...pose},to,start:performance.now()}
    inspectionTip()
    invalidate()
  }
  function setTour(enabled){
    if(!canMove())return
    resetPose()
    touring=enabled
    drag=scroll=null
    position=destination
    root.classList.toggle('touring',enabled)
    $('leaveScenic').hidden=!enabled
    canvas.setAttribute('aria-label',enabled?'拖動觀賞祭典，雙指縮放':'左右掃揀機，撳機台開始')
    Array.from($('pages').children).forEach((b,k)=>b.setAttribute('aria-label',enabled?nights[k].title:slots[k].game.bridge.name))
    if(!enabled)scene.gardens.close()
    info()
  }
  $('scenic').onclick=()=>{cue('view');setTour(true)}
  $('inspect').onclick=()=>{cue('view');setInspect(!inspecting)}
  $('leaveScenic').onclick=()=>{cue('view');setTour(false)}
  function draw(now,clock) {
    if(roaming)return street.draw(now,clock)
    if(touring){
      scene.gardens.tour(index(),clock/1000,scene.mode,reduced.matches,pose)
      return
    }
    if(scroll) {
      const u=reduced.matches?1:Math.min(1,(now-scroll.start)/370)
      position=scroll.from+(destination-scroll.from)*smooth(u)
      if(u===1)scroll=null
    }
    const t=entry ? reduced.matches?1:Math.min(1,Math.max(0,(now-entry)/530)):0
    if(t>=1) {
      active=false
      entry=0
      root.hidden=true
      cabinet.hidden=false
      document.querySelector('.window').prepend(canvas)
      canvas.setAttribute('aria-label','單指拖動觀察機台，雙指縮放')
      scene.renderer.shadowMap.enabled=true
      scene.renderer.shadowMap.needsUpdate=true
      scene.resize()
      cabinet.classList.add('arrive')
      play(index())
      return
    }
    if(inspecting){
      framing()
      if(focus){
        const u=clamp((now-focus.start)/270,0,1)
        for(const key of ['zoom','lift','pan'])pose[key]=focus.from[key]+(focus.to[key]-focus.from[key])*smooth(u)
        if(u===1)focus=null
      }
    }
    show.draw(clock/1000,position,smooth(t),reduced.matches,scene.mode,inspecting?pose:null)
    if(entry||scroll||focus)invalidate()
  }

  slots.forEach(({game},i)=>{
    const b=document.createElement('button')
    b.setAttribute('aria-label',game.bridge.name)
    b.onclick=()=>jump(i)
    $('pages').append(b)
  })
  $('prev').onclick=()=>move(destination-1)
  $('next').onclick=()=>move(destination+1)
  $('enter').onclick=enter
  window.addEventListener('keydown',e=>{
    if(!canMove())return
    if(touring && e.key==='Escape')return setTour(false)
    if(inspecting){
      if(e.key==='Escape')return setInspect(false)
      if(e.key==='ArrowUp'||e.key==='ArrowDown'){
        e.preventDefault()
        return setScale(e.key==='ArrowUp'?1.2:1/1.2)
      }
      if(e.shiftKey&&(e.key==='ArrowLeft'||e.key==='ArrowRight')){
        e.preventDefault()
        pose.angle=clamp(pose.angle+(e.key==='ArrowRight' ? .14 : -.14),-.85,.85)
        return invalidate()
      }
    }
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
      e.preventDefault()
      move(destination+(e.key==='ArrowRight'?1:-1))
    }else if(e.key==='Enter'&&e.target===document.body)enter()
  })
  canvas.addEventListener('pointerdown',e=>{
    if(!canMove()||drag||e.button!==0)return
    canvas.setPointerCapture(e.pointerId)
    if(touring||inspecting){
      if(focus){focus=null;inspectionTip()}
      if(fingers.size<2)fingers.set(e.pointerId,{x:e.clientX,y:e.clientY,travel:0})
      if(fingers.size>1)for(const point of fingers.values())point.travel=Infinity
      return
    }
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,from:position,at:performance.now()}
    scroll=null
  })
  canvas.addEventListener('pointermove',e=>{
    const last=fingers.get(e.pointerId)
    if((touring||inspecting)&&last&&canMove()){
      const other=Array.from(fingers.values()).find(f=>f!==last)
      const dx=last.x-e.clientX,dy=last.y-e.clientY
      last.travel+=Math.hypot(dx,dy)
      if(other){
        const before=Math.hypot(last.x-other.x,last.y-other.y)
        const after=Math.hypot(e.clientX-other.x,e.clientY-other.y)
        if(before>10&&after>10)setScale(after/before,(e.clientX+other.x)*.5,(e.clientY+other.y)*.5)
      }else if(inspecting){
        const span=Math.min(canvas.clientWidth,canvas.clientHeight)
        if(pose.zoom>1.05){
          const scale=pose.span/(canvas.clientHeight*pose.zoom)
          pose.lift=clamp(pose.lift-dy*scale,-2.26,2.26)
          pose.pan=clamp(pose.pan+dx*scale,-1.56,1.56)
        }else{
          pose.angle=clamp(pose.angle+dx*2.1/span,-.85,.85)
          pose.tilt=clamp(pose.tilt+dy*6.5/span,-2.12,3.45)
        }
      }else{
        const span=Math.min(canvas.clientWidth,canvas.clientHeight)*pose.zoom
        pose.angle=Math.max(-1.26,Math.min(1.26,pose.angle+(last.x-e.clientX)*1.84/span))
        pose.lift=Math.max(-.92,Math.min(1.3,pose.lift+(last.y-e.clientY)*1.8/span))
      }
      last.x=e.clientX
      last.y=e.clientY
      invalidate()
      return
    }
    if(!drag||e.pointerId!==drag.id)return
    const width=Math.min(canvas.clientWidth*.79,canvas.clientHeight*.433)
    position=drag.from+Math.max(-1.05,Math.min(1.05,(drag.x-e.clientX)/width))
    invalidate()
  })
  function end(e){
    const point=fingers.get(e.pointerId)
    fingers.delete(e.pointerId)
    if(inspecting&&point&&point.travel<8&&e.type==='pointerup'&&canMove()){
      return magnify(e.clientX,e.clientY)
    }
    if(!drag||e.pointerId!==drag.id)return
    const {x,y,at}=drag
    drag=null
    const dx=x-e.clientX
    if(e.type!=='pointerup')return move(destination)
    if(Math.hypot(dx,e.clientY-y)<9){
      const i=show.hit(e)
      if(i===index())return enter()
      return i<0?move(destination):jump(i)
    }
    const threshold=performance.now()-at<370?25:Math.min(86,canvas.clientWidth*.18)
    move(destination+(Math.abs(dx)>=threshold?Math.sign(dx):0))
  }
  function setScale(factor,x=canvas.clientWidth/2,y=pose.center*canvas.clientHeight){
    if(inspecting){
      focus=null
      const zoom=clamp(pose.zoom*factor,1,2.65)
      const span=(1/pose.zoom-1/zoom)*pose.span
      // Return to the fitted frame progressively after panning a detail.
      const range=clamp((zoom-1.05)*1.45,0,1)
      pose.lift=clamp(pose.lift+span*(pose.center-y/canvas.clientHeight),-2.26*range,2.26*range)
      pose.pan=clamp(pose.pan+span*(x-canvas.clientWidth/2)/canvas.clientHeight,-1.56*range,1.56*range)
      const changed=(pose.zoom>1.05)!==(zoom>1.05)
      pose.zoom=zoom
      if(changed)inspectionTip()
    }else pose.zoom=clamp(pose.zoom*factor,.85,2.35)
    invalidate()
  }
  canvas.addEventListener('wheel',e=>{
    if(!(touring||inspecting)||!canMove())return
    e.preventDefault()
    setScale(Math.exp(-e.deltaY*(e.deltaMode===1 ? .036 : .002)),e.clientX,e.clientY)
  },{passive:false})
  for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,end)
  return {open,draw,refill,refreshWallet,get active(){return roaming?street.active:active},get moving(){return roaming?street.moving:!!(drag||scroll||entry||focus||fingers.size)}}
}
