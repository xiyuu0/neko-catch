import { STEP } from './game.js'
import { Delivery } from './delivery.js'
import { highlight,lessonView } from './direction.js'

const $=id=>document.getElementById(id)
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const inspectable=p=>p?.hand!=null||!!p?.pivot

// A replay controls only presentation. Even the delivery after a win has
// its own dynamics world, so playback never advances the live game.
export function cinema({scene,orbit,sound,session,invalidate,exit,vibrate}) {
  const cabinet=document.querySelector('.machine')
  const scrub=$('scrub'),toggle=$('toggleTape')
  const marks=$('marks'),moment=$('moment'),detail=$('detail')
  const compare=$('compare'),views=$('compareViews'),before=$('beforeGrab'),after=$('afterGrab')
  let film=null,returnPose
  function show(kind) {
    cabinet.dataset.film=kind
    $('skip').querySelector('span').textContent=kind==='delivery'||film.lesson?'略過':'返回'
    $('cinema').hidden=false
    $('transport').hidden=kind!=='replay'
    compare.hidden=kind!=='replay'
    document.querySelector('.controls').inert=true
    $('restart').disabled=true
    invalidate()
  }
  function deliver(){
    const delivery=new Delivery(session().game.box,(name,data)=>sound.cue(name,data),session().game.carton)
    film={kind:'delivery',delivery,elapsed:0,winning:true}
    $('timecode').textContent=''
    $('shot').textContent='成功出獎！'
    $('status').textContent='公仔盒跌落出獎口喇！'
    show('delivery')
  }
  function detailLabel(){
    if(detail.hidden)return
    const pivot=film.points[film.selected]?.pivot||!film.points.some(p=>p.hand!=null)
    const close=!!film.detail
    detail.setAttribute('aria-pressed',String(close))
    detail.querySelector('span').textContent=close?'全景':pivot?'支點特寫':'爪尖特寫'
    detail.querySelector('use').setAttribute('href',close?'#zoom-out':'#zoom-in')
    detail.title=close?'返回重播全景':pivot?'停格睇盒角搭住邊條桿':'停格睇爪尖接觸盒身嘅位置'
  }
  function timecode(){
    // Leave the close shot before the empty claw travels home.
    if(film.detail && Math.abs(film.elapsed-film.detail.time)>.8)overview()
    scrub.value=film.elapsed
    const current=film.elapsed.toFixed(2),end=film.tape.duration.toFixed(2)
    $('timecode').textContent=current+' / '+end+'s'
    scrub.setAttribute('aria-valuetext',current+' 秒，共 '+end+' 秒')
    if(film.comparison){
      const last=film.comparison.after
      before.setAttribute('aria-pressed',String(!last))
      after.setAttribute('aria-pressed',String(last))
      $('shot').textContent=last?(film.winning?'出獎時':'停定後'):'落爪前'
      $('status').textContent=last?film.result:'原有盒位 · 同一角度對比'
      return
    }
    // Scrubbing and stepping are presentation-only seeks. Do not play
    // sounds or advance the saved machine while selecting a key contact.
    const index=film.points.findLastIndex(p=>p.time<=film.elapsed+.001)
    const point=film.points[index]
    if(film.lesson&&!point){
      const cue=film.lesson.findLast(c=>c.time<=film.elapsed)
      if(cue!==film.cue){
        film.cue=cue
        $('status').textContent=cue.label
        film.selected=-1
        for(const mark of marks.children)mark.classList.remove('active')
        detailLabel()
      }
      return
    }
    film.cue=null
    const released=film.elapsed>=film.shot.released
    const ended=released&&!film.winning&&film.elapsed>=film.shot.settled
    // Contact captions describe a loaded shoe, not the empty lift. Leave
    // support and pivot markers available while the carton is still moving.
    const hold=point?.kind==='release'&&!film.paused ? .32 : .06
    const pastContact=released&&point?.hand!=null&&film.elapsed-point.time>hold
    const selected=point&&!pastContact&&(!film.paused||film.elapsed-point.time<.06)?index:-1
    const fallback=ended?film.result:released?'提爪 · 留意盒身':'拖動轉鏡 · 撳關鍵位停格'
    if(selected!==film.selected||fallback!==film.fallback){
      film.selected=selected
      film.fallback=fallback
      detailLabel()
      Array.from(marks.children).forEach((mark,k)=>mark.classList.toggle('active',k===selected))
      $('status').textContent=selected===-1?fallback:
        (selected+1)+'/'+film.points.length+' · '+point.label
    }
  }
  function sync() {
    const {rate,paused}=film
    // Don't charge time spent dragging the slider or waiting while paused.
    film.resume=true
    $('speed').textContent=rate+'×'
    toggle.querySelector('use').setAttribute('href',paused?'#playIcon':'#pauseIcon')
    toggle.setAttribute('aria-label',paused?'播放':'暫停')
    timecode()
    invalidate()
  }
  function review(auto=false,demo=null,atContact=false) {
    const slot=session()
    if(!demo&&!slot.canReplay)return
    const {tape,last}=demo??slot
    const {bridge,carton}=demo??slot.game
    film?.delivery?.dispose()
    returnPose=orbit.sample(performance.now())
    orbit.reset(demo?.cues?undefined:{yaw:.24,tilt:0,scale:1.1})
    const shot=tape.shot()
    const elapsed=auto?Math.max(0,tape.duration-3.3):atContact?Math.max(0,shot.first-.34):0
    const points=tape.moments(bridge,carton)
    const result=bridge.generation>=15?tape.feedback(bridge,carton):tape.result(bridge,carton)
    if((demo||bridge.generation===15||cabinet.hasAttribute('data-practice'))&&last.state!=='won'){
      if(points.at(-1)?.time===tape.duration)points.at(-1).label=result
      else points.push({time:tape.duration,label:result})
    }
    film={kind:'replay',tape,points,elapsed,rate:demo?1:.5,auto,paused:false,winning:last.state==='won',shot,result}
    film.lesson=demo?.cues
    film.bridge=bridge
    film.carton=carton
    film.title=demo?.title??'重播'
    film.guided=!!film.lesson&&!reduced.matches
    detail.hidden=!points.some(inspectable)
    moment.disabled=!points.length
    let above=false
    marks.replaceChildren(...points.map((p,i)=>{
      const mark=document.createElement('i')
      mark.style.left=(100*p.time/tape.duration)+'%'
      // Alternate sides for nearby events on narrow phone timelines.
      above=!above && i>0 && p.time-points[i-1].time<tape.duration*.07
      if(above)mark.className='above'
      return mark
    }))
    scene.select(last.choice)
    $('shot').textContent=film.title
    scrub.max=tape.duration
    sync()
    show('replay')
    sound.cue('replay')
  }
  function finish(){
    if(!film)return
    const d=film.delivery
    const facing=d&&d.trayAt!==null&&!reduced.matches?scene.facing(d.box.rotation()):null
    leaveComparison()
    overview()
    compare.hidden=detail.hidden=true
    sound.motor(null)
    sound.scrape(null)
    film.delivery?.dispose()
    if(returnPose){
      orbit.reset(returnPose)
      returnPose=null
      scene.select(session().choice)
    }
    film=null
    delete cabinet.dataset.film
    $('cinema').hidden=$('transport').hidden=true
    $('restart').disabled=false
    document.querySelector('.controls').inert=false
    exit(facing)
    invalidate()
  }
  function sample(dt) {
    const game=session().game
    if(!film)return game
    const {delivery}=film
    if(delivery){
      film.elapsed+=dt
      while(!delivery.done && delivery.time+STEP<=film.elapsed*.78)delivery.step()
      if(delivery.trayAt!==null&&!film.docked){
        film.docked=true
        $('status').textContent='公仔盒到咗取物口！'
        $('skip').querySelector('span').textContent='開盒'
        if(!reduced.matches)vibrate?.(Math.min(20,8+Math.round(delivery.trayImpulse*2)))
      }else if(delivery.stopAt!==null&&!film.bumped){
        film.bumped=true
        if(!reduced.matches&&delivery.stopImpulse>.45)vibrate?.(Math.min(16,5+Math.round(delivery.stopImpulse*2)))
      }
      const direct=game.contactModel>=20
      const linger=reduced.matches ? .3 : direct ? .52 : 1.08
      const finaleEnd=delivery.trayAt!==null && !reduced.matches?delivery.trayAt/.78+1.95:0
      if(!delivery.done||film.elapsed<Math.max(delivery.time/.78+linger,finaleEnd))return game
      if(direct||reduced.matches){finish();return game}
      review(true)
      dt=0
    }
    const {tape}=film
    if(!film.paused){
      if(!film.resume){
        const from=film.elapsed
        film.elapsed+=dt*film.rate
        tape.cues(from,film.elapsed,(name,data)=>sound.cue(name,data,.66))
      }
      film.resume=false
      if(film.elapsed>=tape.duration){
        if(film.auto||film.lesson){finish();return game}
        film.elapsed=tape.duration
        film.paused=true
        sync()
      }
      timecode()
    }
    if(film.guided&&!film.detail){
      orbit.reset(lessonView(film.elapsed,film.lesson))
    }else if(film.auto && !reduced.matches && scene.mode!=='eco'){
      const {first,side}=film.shot
      orbit.reset(highlight(film.elapsed,first,tape.duration,side))
    }
    return tape.sample(film.elapsed)
  }
  function interact(){
    if(film?.kind==='replay')film.auto=film.guided=false
  }
  function overview(){
    if(!film.detail)return
    orbit.reset(film.overview)
    film.detail=null
    detailLabel()
  }
  // Compare the recorded endpoints from a single stationary camera. The
  // interrupted shot and time are restored on return, including a close-up.
  function leaveComparison(){
    const state=film?.comparison
    if(!state)return
    orbit.reset(state.pose)
    film.elapsed=state.elapsed
    film.detail=state.detail
    film.comparison=null
    film.selected=film.cue=undefined
    $('shot').textContent=film.title
    compare.setAttribute('aria-expanded','false')
    compare.querySelector('span').textContent='前後對比'
    compare.title='用同一角度比較落爪前後嘅盒位'
    views.hidden=true
    detail.hidden=!film.points.some(inspectable)
    detailLabel()
  }
  function endpoint(last){
    if(!film?.comparison)return
    film.comparison.after=last
    film.elapsed=last?film.comparison.end:0
    sync()
  }
  compare.onclick=()=>{
    if(film?.kind!=='replay')return
    if(film.comparison){
      leaveComparison()
      sync()
      return
    }
    interact()
    const state=film.comparison=film.tape.comparison(film.bridge,film.carton)
    state.pose=orbit.sample(performance.now())
    state.elapsed=film.elapsed
    state.detail=film.detail
    film.detail=null
    film.paused=true
    detail.hidden=true
    orbit.reset({yaw:.14,tilt:.08,scale:1})
    for(const mark of marks.children)mark.classList.remove('active')
    views.hidden=false
    compare.setAttribute('aria-expanded','true')
    compare.querySelector('span').textContent='返慢鏡'
    compare.title='返回原本重播位置'
    after.textContent=state.won?'出獎時':'停定後'
    endpoint(false)
  }
  before.onclick=()=>endpoint(false)
  after.onclick=()=>endpoint(true)
  function inspect(point){
    if(!inspectable(point))return overview()
    if(!film.detail)film.overview=orbit.sample(performance.now())
    film.detail=point
    detailLabel()
    const frame=film.tape.sample(point.time)
    const box=frame.box.translation()
    if(point.pivot){
      const p=point.pivot
      orbit.reset({yaw:(p.x>box.x?1:-1)*(p.z>box.z ? .68 : Math.PI-.68),tilt:0,scale:1})
      return
    }
    const pad=frame.pads[point.hand].translation()
    const sign=point.hand===0?-1:1
    const lid=film.shot.lid
    if(lid&&lid.hand===point.hand){
      orbit.reset({yaw:-sign*(lid.near ? .61 : Math.PI-.61),tilt:.19,scale:1})
      return
    }
    const top=point.kind==='edge'||point.kind==='face'||point.kind==='release'||pad.y-box.y>.61
    // On a high corner look across the shoe. For a hook look along the
    // exposed flank, so that the carton itself cannot hide the lip.
    const near=pad.z>=box.z
    const yaw=top?-sign*(near?1.18:1.96):sign*(near ? .86 : 2.28)
    orbit.reset({yaw,tilt:top ? .13 : 0,scale:1})
  }
  detail.onclick=()=>{
    interact()
    if(film.detail)overview()
    else{
      const candidates=film.points.filter(inspectable)
      const selected=film.points[film.selected]
      const point=(film.paused||selected?.pivot)&&inspectable(selected)?selected:
        candidates.find(p=>p.kind==='edge'||p.kind==='face')??
        candidates.find(p=>p.kind==='hook')??candidates.find(p=>p.hand!=null)??candidates[0]
      film.elapsed=point.time
      film.paused=true
      inspect(point)
    }
    sync()
  }
  toggle.onclick=()=>{
    leaveComparison()
    interact()
    if(film.elapsed>=film.tape.duration-.001){overview();film.elapsed=0}
    film.paused=!film.paused
    sync()
  }
  $('rewind').onclick=()=>{leaveComparison();interact();overview();film.elapsed=0;film.paused=false;sync()}
  moment.onclick=()=>{
    leaveComparison()
    interact()
    const next=film.points.find(p=>p.time>film.elapsed+STEP/2)??film.points[0]
    film.elapsed=next.time
    film.paused=true
    if(film.detail)inspect(next)
    sync()
  }
  $('speed').onclick=()=>{interact();film.rate=film.rate===1 ? .25 : film.rate*2;sync()}
  scrub.oninput=()=>{leaveComparison();interact();film.elapsed=scrub.valueAsNumber;film.paused=true;sync()}
  for(const v of ['reviewFront','reviewSide'])$(v).onclick=()=>{interact();overview();orbit.snap(v==='reviewSide',false)}
  $('skip').onclick=finish
  for(const target of [scrub,$('game')])target.addEventListener('pointerdown',interact)
  return {get film(){return film},sample,review,deliver,interact}
}
