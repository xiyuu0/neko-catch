import { STEP, initPhysics, claw } from './game.js'
import { createScene } from './scene.js'
import { prizes,collections } from './prizes.js'
import { cartons } from './boxes.js'
import { ArcadeSound, motorLoad } from './sound.js'
import { pressLabel } from './pad.js'
import { showcase } from './display.js'
import { journal } from './session.js'
import { practice, station03 } from './practice.js'
import { practiceUI } from './practice-ui.js'
import { playGuide } from './guide.js'
import { languageUI } from './language.js'
import { cinema } from './cinema.js'
import { saveError, setupPreferences } from './settings.js'
import { preloadDetail } from './plush.js'

import { arcadeBridges, profileName } from './bridges.js'
import { themes } from './themes.js'
import { observe } from './orbit.js'
import { makeHall } from './hall.js'
import { counterKey,visitorBook } from './visitor-book.js'
import { deckTokens } from './token-deck.js'
import { roundDisplay } from './cabinet-trim.js'
import { inputTime, frameGate } from './responsiveness.js'

const $ = id => document.getElementById(id)
const sound = new ArcadeSound()
const messages = {
  ready: '撳住 ① 向右移，放手鎖定',
  right: '放手鎖定左右位置',
  aim: '撳住 ② 向入移，放手落爪',
  in: '放手即刻落爪',
  down: '落爪中…',
  close: '夾緊喇！',
  lift: '提爪中…',
  return: '回到起點，保留盒位',
  won: '成功出獎！'
}
const motors={right:'x',in:'z',down:'down',close:'close',lift:'up',return:'home'}
const sounds={ready:'ready',aim:'lock',down:'drop',close:'close',won:'win'}
const lockIcon='<svg aria-label="已鎖定"><use href="#lock"/></svg>'
let scene, display, active=null, side=false, zoom=false, choice=0, pictures
let dirty=true, last=0, delta=0, frame=0
let ambientTimer=0,clock=0,previous=0
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const cabinet=document.querySelector('.machine')
const trial=new URLSearchParams(location.search).get('trial')==='03'?practice(saveError):null
const db=trial?.preferences??journal(saveError)
const practiceDB=journal(saveError,undefined,'neko-catch.warmup.')
const book=trial?null:visitorBook(saveError)
const settings=db.preferences()
const shouldDraw=frameGate()
let hall,orbit,slots,station=trial?station03:settings.station,movies,coach
let unbox=false,followGrab=false,quick=false,quickSlot,guide
const session=()=>quick?quickSlot:slots[station]
const save=()=>trial?trial.save():(quick?practiceDB:db).save(session())
function refreshReview(){
  $('previous').hidden=!(session().canReplay && ['ready','aim'].includes(machine.state))
}
export let machine

function vibrate(duration) {
  if (settings.haptics && sound.enabled && navigator.vibrate && document.hasFocus() && !document.hidden) navigator.vibrate(duration)
}

function setView(isSide) {
  followGrab=false
  side=isSide
  $('front').setAttribute('aria-pressed',side===false)
  $('side').setAttribute('aria-pressed',side===true)
  orbit.snap(side,zoom)
  invalidate()
}

function checkLimit() {
  if(!active)return
  const {axis}=active
  const start=axis==='x'?claw.homeX:claw.homeZ
  if(machine[axis]===-start && !active.limit) {
    active.limit=true
    sound.motor(null)
    sound.cue('limit')
    vibrate(12)
    $('status').textContent=axis==='x'?'已到最右，放手鎖定':'已到最入，放手落爪'
  }
}

// The standalone walk sketch has no service counter.
function syncDeck(){
  if(coach)return coach.sync()
  if(quick){
    const ready=machine.state==='ready'
    $('watchLesson').disabled=$('formal').disabled=!ready||!!movies.film
    if(ready){
      $('status').textContent='免費練習 · 撳住 ① 向右'
      $('x').disabled=false
    }
    return
  }
  if(hall.refill)deckTokens(book,station,machine.state)
}
function exitMovie(facing){
  last=previous=0
  $('status').textContent=messages[machine.state]
  syncDeck()
  if(machine.state==='won'){
    sound.cue('prize')
    display.show($('win'),choice,{unbox,profile:machine.carton,facing})
    unbox=false
  }
}

function update(state, silent=false) {
  guide?.clear()
  cabinet.dataset.phase=state
  if(settings.camera==='auto'){
    if(state==='aim')setView(true)
    if(state==='down'||state==='ready')setView(false)
    if(state==='down')followGrab=!zoom
  }
  $('status').textContent=messages[state]
  if(!trial)$('restart').disabled=!['ready','aim'].includes(state)
  roundDisplay($('round'),machine.round)
  for(const [i,id] of ['x','z'].entries()) {
    const btn=$(id)
    const held=state===(i?'in':'right')
    const locked=!['ready','right'].includes(state) && !(i && ['aim','in'].includes(state))
    btn.disabled=!(state===(i?'aim':'ready') || held)
    btn.toggleAttribute('data-held',held)
    btn.classList.toggle('locked',locked)
    btn.querySelector('.num').innerHTML=locked?lockIcon:String(i+1)
  }
  syncDeck()
  sound.motor(motors[state] || null)
  if(!silent && sounds[state])sound.cue(sounds[state])
  refreshReview()
  $('choose').disabled=!['ready','aim'].includes(state)
  if(state==='won') {
    if(!trial&&!quick)book.win(choice)
    unbox=true
    vibrate([25,60,45])
    $('win').querySelector('p').textContent=(quick||trial?'練習成功 · 第 '+machine.round+' 鋪 · '+prizes[choice].name:
      '用咗 '+machine.round+' 鋪，成功帶走'+prizes[choice].name+'！')
    if(settings.quality!=='eco')preloadDetail(choice)
    movies.deliver()
  }
  invalidate()
}

function invalidate() {
  clearTimeout(ambientTimer)
  dirty=true
  if(!frame)frame=requestAnimationFrame(loop)
}
function stopped() {
  return ['ready','aim','won'].includes(machine.state)
}
function advance(now) {
  if(active) {
    machine.aimAt((now-active.started)/(STEP*1000))
    dirty=true
    return
  }
  if (!last || stopped()) { last=now; delta=0; return }
  delta+=Math.max(0,Math.min(.3,(now-last)/1000))
  last=now
  while (delta>=STEP && !stopped()) {
    session().step()
    if(stopped()){
      refreshReview()
      if(machine.state==='ready')(coach??guide)?.result()
    }
    if(stopped() || session().last.steps%60===0)save()
    delta-=STEP
    dirty=true
  }
}
function loop(stamp) {
  frame=0
  if (document.hidden || document.querySelector('dialog[open]')) {
    scene.sampleFrame(stamp,false)
    if(dirty && !document.hidden){
      if(hall.active)hall.draw(performance.now(),clock)
      else if(machine.state!=='won')scene.draw(machine,orbit.sample(performance.now()),clock)
      dirty=false
    }
    previous=0
    last=0
    return
  }
  if(!shouldDraw(stamp,settings.fps)){
    frame=requestAnimationFrame(loop)
    return
  }
  const now=performance.now()
  const elapsed=previous?Math.max(0,Math.min(250,now-previous)):0
  const eco=settings.quality==='eco'
  clock+=elapsed
  previous=now
  if(hall.active) {
    scene.sampleFrame(stamp,!eco && hall.moving,settings.fps)
    last=0
    dirty=false
    hall.draw(now,clock)
    if(!frame&&!reduced.matches&&!eco)ambientTimer=setTimeout(invalidate,40)
    return
  }
  const playing=!!movies.film
  scene.sampleFrame(stamp,!eco && (!stopped() || (playing && !movies.film.paused)),settings.fps)
  if(!playing)advance(now)
  checkLimit()
  if(dirty && !playing)sound.load(motorLoad(machine))
  let pose=movies.sample(playing?elapsed/1000:0)
  const film=movies.film
  // Interpolate only after the two locks, one solver tick behind real time.
  // The grip physics, input timestamps and win check never use render poses.
  if(!film && !active && !stopped() && session().last?.steps){
    const tape=session().tape
    pose=tape.sample(tape.duration-STEP+delta)??pose
  }
  if($('win').open)return
  const camera=orbit.sample(now)
  camera.follow=followGrab && settings.camera==='auto' && !zoom
  sound.listen(film?.delivery?0:camera.yaw,pose.x,pose.z)
  const replay=film?.kind==='replay'
  if(replay){
    sound.motor(film.paused?null:motors[pose.state]||null,film.rate)
    if(!film.paused)sound.load(motorLoad(pose))
  }
  const rubbing=film?.delivery?.scrape ?? (replay && !film.paused ? pose.scrape :
    !film && !stopped() ? machine.scrape : null)
  sound.scrape(rubbing,rubbing && (film?.delivery?.box??pose.box).translation(),replay?film.rate:0)
  if(side===null&&!film)zoomUI(camera.scale>1.04)
  const animate=(dirty || film) && scene.draw(pose,camera,clock,film)
  dirty=animate
  if(frame || document.hidden || document.querySelector('dialog[open]'))return
  if((film && !film.paused) || !stopped() || animate){
    if(eco && !active && settings.fps===60)ambientTimer=setTimeout(invalidate,17)
    else frame=requestAnimationFrame(loop)
  }
}

function eventTime(event) {
  return inputTime(event?.timeStamp,performance.now(),performance.timeOrigin)
}
function press(axis, id, event) {
  const started=eventTime(event)
  if(hall.active || movies.film || active || document.querySelector('dialog[open]'))return false
  // Gate the input itself, including keyboard and captured pointer events.
  // An existing horizontal lock already owns its vertical move.
  if(axis==='x'&&hall.refill&&!quick){
    book.reload()
    if(!book.paid(station)){syncDeck();return false}
  }
  if(!machine.press(axis))return false
  active={axis,id,limit:false,started}
  vibrate(7)
  sound.cue('start')
  last=performance.now()
  delta=0
  return true
}
function release(id,event) {
  if(!active || active.id!==id)return
  advance(eventTime(event))
  checkLimit()
  const {axis}=active
  active=null
  last=performance.now()
  const locked=session().release(axis)
  vibrate(axis==='x'?10:16)
  save()
  if(locked&&axis==='x'&&hall.refill&&!quick)book.start(station)
  delta=0
}
function canUseWallet(){
  return !quick&&!hall.active&&!active&&!movies.film&&!document.querySelector('dialog[open]')&&
    (machine.state==='ready'||machine.state==='aim')
}
function dispenser(){
  if(!canUseWallet()||!hall.refill)return
  sound.unlock()
  sound.cue('view')
  last=previous=0
  hall.refill(station,()=>{
    last=previous=0
    sound.environment('play')
    syncDeck()
    invalidate()
  })
}
function insertCoin(event){
  if(!canUseWallet()||machine.state!=='ready')return
  book.reload()
  if(!book.coins&&!book.paid(station))return dispenser()
  if(!book.insert(station))return
  guide?.clear()
  sound.unlock()
  sound.cue('insert')
  vibrate([8,55,14])
  syncDeck()
  const wallet=$('machineWallet')
  wallet.classList.add('spent')
  setTimeout(()=>wallet.classList.remove('spent'),910)
  if(event.detail===0)$('x').focus({preventScroll:true})
  invalidate()
}
function setZoom(enabled) {
  followGrab=false
  zoomUI(enabled)
  orbit.snap(side,enabled)
}

function zoomUI(enabled) {
  if(zoom===enabled && $('zoom').getAttribute('aria-pressed')===String(enabled))return
  zoom=enabled
  $('zoom').setAttribute('aria-pressed',enabled)
  $('zoom').title=enabled?'睇全機':'放大盒位'
  $('zoom').setAttribute('aria-label',$('zoom').title)
  $('zoom').querySelector('use').setAttribute('href',enabled?'#zoom-out':'#zoom-in')
}

function reset() {
  if(movies.film)return
  setZoom(false)
  active=null
  const slot=session()
  if(slot.legacy&&slot.alternate){
    try{slot.reset()}catch{saveError();return}
    save()
    play(station)
    return
  }
  machine.onPhase=()=>{}
  slot.reset()
  scene.setup(machine.bridge,themes[station],machine.carton)
  save()
  machine.onPhase=update
  last=0
  update(machine.state,true)
  sound.cue('reset')
}

function select(i) {
  choice=i
  if(session().choice!==i){
    session().choice=i
    save()
  }
  $('choose').querySelector('img').src=pictures[i]
  $('choose').querySelector('span').textContent=prizes[i].name
  $('choose').toggleAttribute('data-long',prizes[i].name.length>=4)
  const group=prizes[i].group
  Array.from($('groups').children).forEach((b,k)=>b.setAttribute('aria-pressed',k===group))
  Array.from($('options').children).forEach((button,j)=>{
    button.hidden=prizes[j].group!==group
    button.setAttribute('aria-pressed',j===i)
  })
  $('prizeTitle').textContent=prizes[i].name
  $('series').textContent=collections[group][1]
  $('choose').setAttribute('aria-label','更換公仔款式 · '+prizes[i].name)
  boxUI()
  scene.select(i)
  invalidate()
}

function boxUI(){
  const slot=session()
  const box=$('boxType')
  box.disabled=!!trial||quick||!slot.canChangeBox
  box.value=slot.game.boxIndex
  if(quick){
    $('boxNote').textContent='02 號快速試玩 · 光面盒 · 換公仔會保留盒位'
    return
  }
  if(trial){
    $('boxNote').textContent='試玩固定用扁平盒，換公仔會保留盒位'
    return
  }
  $('boxNote').textContent=profileName(slot.game.bridge.generation)+' · '+(slot.legacy?
    '返機廳可切換'+profileName(slot.layout.generation)+'，保留舊局':slot.canChangeBox?slot.game.carton.note:'已鎖盒型，換公仔會保留盒位')
}
function switchDifficulty(i,index){
  const slot=slots[i]
  try{
    if(!slot.switchProfile(index))return false
  }catch{saveError();return false}
  if(i===station)machine=slot.game
  db.save(slot)
  return true
}
function back() {
  if(movies.film||active||hall.active)return
  guide?.clear()
  session().view={pose:orbit.sample(performance.now()),side,zoom}
  save()
  sound.motor(null)
  sound.cue('view')
  last=previous=0
  hall.open(station)
}

function play(i,warmup=false) {
  sound.environment('play')
  followGrab=false
  station=i
  quick=warmup===true&&!trial&&i===1
  if(quick&&!quickSlot)quickSlot=connectMachine(practiceDB.load(arcadeBridges[1],1))
  if(!trial){
    $('machineWallet').hidden=$('coinSlot').hidden=quick||!hall.refill
    $('watchLesson').hidden=$('formal').hidden=!quick
    $('paidHelp').hidden=$('stationHelp').hidden=$('cartonHelp').hidden=quick
    $('freeHelp').hidden=$('practiceBoxHelp').hidden=!quick
    $('back').querySelector('span').textContent=quick?'快速試玩':'遊戲中心'
    cabinet.toggleAttribute('data-warmup',quick)
    if(quick)delete cabinet.dataset.credit
  }
  const slot=session()
  machine=slot.game
  if(!quick)settings.station=station
  db.configure(settings)
  const theme=themes[i]
  cabinet.style.setProperty('--accent',theme.color)
  cabinet.style.setProperty('--shade',theme.dark)
  $('station').textContent='0'+(i+1)
  $('back').title=machine.bridge.name+' · 返回遊戲中心'
  scene.setup(machine.bridge,theme,machine.carton)
  const view=settings.camera==='manual'?slot.view:null
  orbit.reset(view?.pose)
  zoomUI(view?.zoom??false)
  side=view?view.side:settings.camera==='auto' && machine.state==='aim'
  $('front').setAttribute('aria-pressed',side===false)
  $('side').setAttribute('aria-pressed',side===true)
  select(slot.choice)
  update(machine.state,true)
  scene.draw(machine,orbit.sample(performance.now()),clock,movies.film)
  if(guide&&!settings.introSeen&&machine.state==='ready'&&!slot.turns.length){
    settings.introSeen=true
    db.configure(settings)
    guide.welcome(pictures[slot.choice])
  }
  last=previous=0
  invalidate()
}

function connect() {
  orbit=observe($('game'),{
    enabled:()=>!hall.active&&!movies?.film?.delivery&&!document.querySelector('dialog[open]'),
    invalidate,
    change(){
      if(movies.film)return movies.interact()
      followGrab=false
      side=null
      $('side').setAttribute('aria-pressed',false)
      $('front').setAttribute('aria-pressed',false)
    }
  })
  movies=cinema({scene,orbit,sound,session,invalidate,exit:exitMovie,vibrate})
  scene.lighting.set(settings.lighting)
  setupPreferences({
    settings,
    canOpen:()=>!active&&!movies.film,
    change(name,value){
      settings[name]=value
      if(name==='lighting')scene.lighting.set(value)
      if(name==='fps')scene.sampleFrame(0,false)
      if(name==='haptics' && value)vibrate(12)
      db.configure(settings)
      invalidate()
    },
    camera(value){
      settings.camera=value
      db.configure(settings)
      if(!hall.active && value==='auto')setView(machine.state==='aim')
    },
    apply(mode){
      scene.quality(mode)
      display.quality(mode)
      if(mode!==settings.quality){settings.quality=mode;db.configure(settings)}
      invalidate()
    },
    pause(){sound.motor(null);sound.cue('select')},
    resume(){
      if(!hall.active)sound.motor(motors[machine.state]||null)
      last=previous=0
      invalidate()
    }
  })
  $('back').onclick=back
  $('machineWallet').hidden=$('coinSlot').hidden=!hall.refill
  $('machineWallet').onclick=dispenser
  $('formal').onclick=()=>{
    if(!quick||movies.film||active||machine.state!=='ready')return
    save()
    sound.cue('select')
    play(1)
  }
  $('coinSlot').onclick=insertCoin
  window.addEventListener('storage',event=>{
    if(book&&(event.key===counterKey||event.key===null)&&book.reload()){
      if(hall.active)hall.refreshWallet?.()
      else if(!movies.film)syncDeck()
    }
  })
  $('winBack').onclick=()=>{ $('again').click();back() }
  document.addEventListener('pointerdown',e=>{
    if(!e.target.closest('#sound,#music,#hallSound'))sound.unlock()
  },{capture:true})
  for(const axis of ['x','z']) {
    const btn=$(axis)
    btn.addEventListener('pointerdown',ev=>{
      if(ev.button!==0)return
      ev.preventDefault()
      if(press(axis,ev.pointerId,ev)){
        // A short tap may already have ended at the OS by the time a busy
        // GPU lets us process it. The window listener handles that case.
        try{btn.setPointerCapture(ev.pointerId)}catch{}
      }
    })
    btn.addEventListener('lostpointercapture',e=>release(e.pointerId,e))
    btn.addEventListener('contextmenu',e=>e.preventDefault())
    btn.addEventListener('keydown',ev=>{
      if(ev.code!=='Space' && ev.code!=='Enter')return
      ev.preventDefault()
      if(!ev.repeat) { sound.unlock(); press(axis,ev.code,ev) }
    })
    btn.addEventListener('blur',()=>{if(typeof active?.id==='string')release(active.id)})
  }
  for(const type of ['pointerup','pointercancel']){
    window.addEventListener(type,e=>release(e.pointerId,e),{capture:true})
  }
  window.addEventListener('keyup',ev=>release(ev.code,ev))
  window.addEventListener('blur',()=>release(active?.id))
  function checkpoint(){
    if(hall.active)return
    release(active?.id)
    if(!stopped())save()
  }
  window.addEventListener('pagehide',checkpoint)
  document.addEventListener('visibilitychange',()=>{
    sound.setHidden(document.hidden)
    previous=0
    if(document.hidden) {
      checkpoint()
      sound.motor(null)
    } else if(!hall.active&&!document.querySelector('dialog[open]'))sound.motor(motors[machine.state]||null)
    last=0
    invalidate()
  })
  for(const view of ['front','side']) {
    $(view).onclick=()=>{
      setView(view==='side')
      sound.cue('view')
    }
  }
  $('zoom').onclick=()=>{
    setZoom(!zoom)
    sound.cue('view')
  }
  function soundUI(){
    for(const id of ['sound','hallSound']){
      $(id).setAttribute('aria-pressed',sound.enabled)
      $(id).querySelector('use').setAttribute('href',sound.enabled?'#audio':'#mute')
    }
    $('music').disabled=!sound.enabled
    $('music').setAttribute('aria-pressed',sound.musicEnabled)
    $('ambience').setAttribute('aria-pressed',sound.ambientEnabled)
    $('ambience').querySelector('b').textContent=sound.ambientEnabled?'已開啟':'已關閉'
  }
  sound.enabled=settings.sound
  sound.musicEnabled=settings.music
  sound.ambientEnabled=settings.ambience
  soundUI()
  $('ambience').onclick=()=>{
    settings.ambience=!settings.ambience
    sound.environment(sound.location,settings.ambience)
    db.configure(settings)
    soundUI()
    sound.cue('select')
  }
  $('hallSound').onclick=$('sound').onclick=()=>{
    sound.setEnabled(!sound.enabled)
    settings.sound=sound.enabled
    db.configure(settings)
    soundUI()
    if(sound.enabled){sound.unlock();sound.cue('select')}
  }
  $('music').onclick=()=>{
    sound.setMusicEnabled(!sound.musicEnabled)
    settings.music=sound.musicEnabled
    db.configure(settings)
    $('music').setAttribute('aria-pressed',sound.musicEnabled)
    sound.unlock()
    sound.cue('select')
  }
  reduced.addEventListener('change',invalidate)
  if(!trial)guide=playGuide({session,movies,quick:()=>quick,sync:syncDeck,reset,invalidate})
  $('previous').onclick=()=>{
    if(active||movies.film||!stopped()||!session().canReplay)return
    const contact=cabinet.hasAttribute('data-result')
    guide?.clear()
    previous=0
    movies.review(false,null,contact)
  }
  $('watch').onclick=()=>{
    $('win').close()
    display.close()
    previous=0
    movies.review()
  }
  $('again').onclick=()=>{ $('win').close(); display.close(); reset() }
  $('win').addEventListener('cancel',e=>{e.preventDefault();$('again').click()})
  for(const [id,panel] of [['help','instructions'],['choose','prizes']]) {
    $(id).onclick=()=>{
      if(active||movies.film)return
      sound.motor(null)
      sound.cue('select')
      if(panel==='prizes'){
        boxUI()
        display.show($(panel),choice)
      }
      else{
        if(!trial)$('helpLesson').disabled=!['ready','aim'].includes(machine.state)
        $(panel).showModal()
      }
      last=0
    }
    $(panel).querySelector('[data-dismiss]').onclick=()=>$(panel).close()
    $(panel).addEventListener('close',()=>{
      if(panel==='prizes') display.close()
      sound.motor(motors[machine.state]||null)
      last=0
      invalidate()
    })
  }
  collections.forEach(([label],i)=>{
    const b=document.createElement('button')
    b.textContent=label
    b.onclick=()=>{
      if(prizes[choice].group===i)return
      select(i*5)
      sound.cue('select')
      display.show($('prizes'),choice)
    }
    $('groups').append(b)
  })
  cartons.forEach(({name},i)=>$('boxType').add(new Option(name,i)))
  $('boxType').onchange=()=>{
    if(session().setBox(Number($('boxType').value))){
      scene.setup(machine.bridge,themes[station],machine.carton)
      save()
      sound.cue('select')
      invalidate()
    }
    boxUI()
  }
  prizes.forEach(({name},i)=>{
    const btn=document.createElement('button')
    const img=new Image()
    img.src=pictures[i]
    img.alt=''
    btn.append(img,name)
    btn.onclick=()=>{ select(i); sound.cue('select'); display.show($('prizes'),i) }
    $('options').append(btn)
  })
  new ResizeObserver(()=>{scene.resize();invalidate()}).observe($('game'))
}

function connectMachine(slot){
    const game=slot.game
    game.onPhase=update
    let vibrationAt=-Infinity
    function feedback(name,data) {
      sound.cue(name,data)
      if((name==='press'||name==='crease') && machine===slot.game && !movies?.film){
        $('status').textContent=(data.side?'右爪':'左爪')+pressLabel[data.mode]
      }
      const at=performance.now()
      if(at-vibrationAt<155 || movies?.film || document.hidden)return
      const force=Math.min(1,data.impulse/.34)
      const ms=name==='contact'?7+Math.round(force*12):
        name==='metal'?6+Math.round(force*4):name==='rail' && data.impulse>.68?11:
        name==='skid'?7:name==='release'?5:name==='clutch'?8:0
      if(ms){
        const land=name==='rail'&&data.impulse>1.2
        vibrate(land?[Math.min(21,Math.round(9+data.impulse*3)),34,5]:ms)
        vibrationAt=at
      }
    }
    game.onContact=(_,data)=>feedback('contact',data)
    game.onRail=game.onMechanism=feedback
    return slot
}

try {
  // Overlap the physics runtime, model textures and sign decoding. The
  // gallery can finish a thumbnail before the hall is ready to draw it.
  const [renderScene]=await Promise.all([
    createScene($('game'),()=>{if(hall)invalidate()}),initPhysics(),$('logo').decode()
  ])
  scene=renderScene
  if(trial){
    slots=[]
    slots[station03]=connectMachine(trial.open())
  }else slots=arcadeBridges.map((bridge,i)=>connectMachine(db.load(bridge,i)))
  machine=session().game
  pictures=scene.toys.thumbs
  display=showcase(scene.toys,scene.packs,name=>sound.cue(name),settings)
  hall=trial?{active:false,open:()=>location.assign('./')}:
    makeHall(scene,slots,{book,invalidate,play,switchDifficulty,cue:name=>sound.cue(name),environment:place=>sound.environment(place)})
  connect()
  document.body.classList.remove('opening')
  if(trial){
    coach=practiceUI({trial,session,movies,invalidate,reset,
      change(slot){
        if(!slot)return
        slots[station03]=connectMachine(slot)
        sound.cue('view')
        play(station03)
      }
    })
    scene.resize()
    play(station03)
  }else hall.open(station)
  languageUI(settings.language,value=>{
    settings.language=value
    db.configure(settings)
    invalidate()
  })
  $('loading').hidden=true
} catch(err) {
  console.error(err)
  $('loading').querySelector('span').textContent='開機失敗，請使用支援 WebGL 2 嘅瀏覽器再試。'
}
