import { STEP } from './game.js'
import { Delivery } from './delivery.js'
import { highlight } from './direction.js'

const $=id=>document.getElementById(id)
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const inspectable=p=>p?.hand!=null||!!p?.pivot

// A replay controls only presentation. Even the delivery after a win has
// its own dynamics world, so playback never advances the live game.
export function cinema({scene,orbit,sound,session,invalidate,exit}) {
  const cabinet=document.querySelector('.machine')
  const scrub=$('scrub'),toggle=$('toggleTape')
  const marks=$('marks'),moment=$('moment'),detail=$('detail')
  let film=null,returnPose
  function show(kind) {
    cabinet.dataset.film=kind
    $('skip').querySelector('span').textContent=kind==='delivery'?'略過':'返回'
    $('cinema').hidden=false
    $('transport').hidden=kind!=='replay'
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
    // Scrubbing and stepping are presentation-only seeks. Do not play
    // sounds or advance the saved machine while selecting a key contact.
    const index=film.points.findLastIndex(p=>p.time<=film.elapsed+.001)
    const point=film.points[index]
    const selected=point && (!film.paused || film.elapsed-point.time<.06)?index:-1
    if(selected!==film.selected){
      film.selected=selected
      detailLabel()
      Array.from(marks.children).forEach((mark,k)=>mark.classList.toggle('active',k===selected))
      $('status').textContent=selected===-1?'拖動轉鏡 · 撳關鍵位停格':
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
  function review(auto=false) {
    const slot=session()
    if(!slot.canReplay)return
    const {tape,last}=slot
    film?.delivery?.dispose()
    returnPose=orbit.sample(performance.now())
    orbit.reset({yaw:.24,tilt:0,scale:1.1})
    const elapsed=auto?Math.max(0,tape.duration-3.3):0
    const points=tape.moments(slot.game.bridge,slot.game.carton)
    film={kind:'replay',tape,points,elapsed,rate:.5,auto,paused:false,winning:last.state==='won',shot:tape.shot()}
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
    $('shot').textContent='重播'
    scrub.max=tape.duration
    sync()
    show('replay')
    sound.cue('replay')
  }
  function finish(){
    if(!film)return
    overview()
    detail.hidden=true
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
    exit()
    invalidate()
  }
  function sample(dt) {
    const game=session().game
    if(!film)return game
    const {delivery}=film
    if(delivery){
      film.elapsed+=dt
      while(!delivery.done && delivery.time+STEP<=film.elapsed*.78)delivery.step()
      const linger=reduced.matches ? .3 : 1.08
      const finaleEnd=delivery.trayAt!==null && !reduced.matches?delivery.trayAt/.78+1.95:0
      if(!delivery.done||film.elapsed<Math.max(delivery.time/.78+linger,finaleEnd))return game
      if(reduced.matches){finish();return game}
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
        if(film.auto){finish();return game}
        film.elapsed=tape.duration
        film.paused=true
        sync()
      }
      timecode()
    }
    if(film.auto && !reduced.matches && scene.mode!=='eco'){
      const {first,side}=film.shot
      orbit.reset(highlight(film.elapsed,first,tape.duration,side))
    }
    return tape.sample(film.elapsed)
  }
  function interact(){
    if(film?.kind==='replay')film.auto=false
  }
  function overview(){
    if(!film.detail)return
    orbit.reset(film.overview)
    film.detail=null
    detailLabel()
  }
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
    const top=point.kind==='edge'||point.kind==='face'||pad.y-box.y>.61
    // On a high corner look across the shoe. For a hook look along the
    // exposed flank, so that the carton itself cannot hide the lip.
    const sign=point.hand===0?-1:1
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
    interact()
    if(film.elapsed>=film.tape.duration-.001){overview();film.elapsed=0}
    film.paused=!film.paused
    sync()
  }
  $('rewind').onclick=()=>{interact();overview();film.elapsed=0;film.paused=false;sync()}
  moment.onclick=()=>{
    interact()
    const next=film.points.find(p=>p.time>film.elapsed+STEP/2)??film.points[0]
    film.elapsed=next.time
    film.paused=true
    if(film.detail)inspect(next)
    sync()
  }
  $('speed').onclick=()=>{interact();film.rate=film.rate===1 ? .25 : film.rate*2;sync()}
  scrub.oninput=()=>{interact();film.elapsed=scrub.valueAsNumber;film.paused=true;sync()}
  for(const v of ['reviewFront','reviewSide'])$(v).onclick=()=>{interact();overview();orbit.snap(v==='reviewSide',false)}
  $('skip').onclick=finish
  for(const target of [scrub,$('game')])target.addEventListener('pointerdown',interact)
  return {get film(){return film},sample,review,deliver,interact}
}
