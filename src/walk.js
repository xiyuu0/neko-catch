import * as T from 'three'
import { prizes } from './prizes.js'
import { themes } from './themes.js'
import { profileName } from './bridges.js'
import { arcade } from './promenade.js'
import { levels,slotAt,pose,frameWalk,cabinetBox,pickCabinet } from './arcade-layout.js'
import { serviceUI,places } from './service.js'
import { showBalance } from './token-deck.js'
import { resumableStation } from './lesson.js'

const $=id=>document.getElementById(id)
const icon=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>'
const {clamp,smoothstep}=T.MathUtils
const pi=Math.PI
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const labels=['街口','前排 · 01 / 02','中排 · 03 / 04','後排 · 05 / 06','服務區']
const num=i=>'0'+(i+1)
const blend=t=>smoothstep(t,0,1)
export function makeWalk(assets,slots,controls,show,toCarousel){
  const {cue,play,invalidate,environment,switchDifficulty,book}=controls
  const lobby=$('lobby'),canvas=$('game'),machine=document.querySelector('.machine')
  const scene=arcade(assets,show,slots)
  const camera=new T.PerspectiveCamera(55,1,.065,100)
  const nodes=slots.map((_,i)=>cabinetBox(i))
  lobby.insertAdjacentHTML('beforeend',`<div id="walkUI" hidden>
    <button id="plan" aria-haspopup="dialog"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3zM9 2v17M15 5v17" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>機廳地圖</button>
    <div id="route" role="status"></div>
    <button id="hallWallet" class="purse"><span class="medal" aria-hidden="true">${icon('paw')}</span><b>0</b><i aria-hidden="true">＋</i><span>取幣</span></button>
    <div id="pins"></div>
    <button id="toCorner">${icon('paw')}扭蛋同展示櫃${icon('chevron')}</button>
    <div id="guide">
      <button id="resumeCabinet" hidden></button>
      <div id="walkHint"></div>
      <div id="walkbar">
        <button id="out">${icon('chevron')}<span>退後</span></button>
        <button id="quick02" hidden>${icon('playIcon')}<span>快速試玩<small>02 號 · 新手推薦</small></span></button>
        <button id="go"></button>
        <button id="turn" aria-label="轉身望另一邊">${icon('rotate')}<span>轉身</span></button>
      </div>
    </div>
    <div id="decision">
      <div id="target"><img alt=""><div><strong></strong><p></p></div></div>
      <div id="versions"></div>
      <div id="act"><button id="cancel">${icon('chevron')}返通道</button><button id="start">${icon('paw')}<span></span></button></div>
    </div>
    <div id="counterPanel"></div>
  </div>`)
  // Modal sheets live outside the touch-action:none 3D viewport. Even a
  // short landscape phone can scroll to the last destination on the map.
  document.body.insertAdjacentHTML('beforeend',`
    <dialog id="floorplan" class="walkSheet" aria-labelledby="mapHeading">
      <header><span id="mapHeading">機廳地圖</span><button id="dismiss" aria-label="關閉">×</button></header>
      <div id="services"></div>
      <div id="bank"></div>
      <div id="mapFoot"><button id="gateHome">${icon('gate')}返門口</button><button id="classic">經典揀機・賞景</button></div>
      <button id="guests" aria-pressed="true"></button>
    </dialog>`)
  const marker=[],cards=[],fingers=new Map()
  let active=false,first=true,pos=0,choice=-1,station=0,looking=0,pan=0,zoom=1,lift=0,shift=0,move=null
  let place=null,from=1,oldYaw=0,current=pose(0,-1,0),pinsDirty=true
  let trip=null,returnView=-1
  const service=serviceUI(assets,slots,controls,{visit,inspect,leave,canUse:interact,balance})
  function balance(){
    const atDispenser=place==='tokens'
    showBalance($('hallWallet'),book.coins,atDispenser)
    $('hallWallet').disabled=atDispenser
  }
  function refreshWallet(){balance();setupMap();service.refresh();invalidate()}
  const desired=()=>pose(pos,choice,looking,place)
  function animate(dest,ms,done){
    const start={...current}
    const delta=dest.yaw-start.yaw
    dest.yaw=start.yaw+Math.atan2(Math.sin(delta),Math.cos(delta))
    const travel=Math.abs(dest.z-start.z)
    move={start,dest,ms:reduced.matches?0:ms,time:performance.now(),done,travel}
    lobby.classList.add('inmotion')
    fingers.clear()
    pinsDirty=true
    invalidate()
  }
  function versions(i){
    const holder=$('versions'),slot=slots[i]
    holder.replaceChildren()
    holder.hidden=i!==2&&!slot.switches.length
    if(holder.hidden)return
    if(slot.switches.length)holder.append(profileName(slot.game.bridge.generation))
    slot.switches.forEach((target,k)=>{
      const b=document.createElement('button')
      b.textContent=slot.legacy&&k===0?(target?.version===slot.layout.generation?'返 ':'試 ')+slot.layout.generation+' 版':profileName(target.version)
      b.title='保留依家嘅盒位同重播'
      b.onclick=()=>{
        if(!interact()||!switchDifficulty(i,k))return
        cue('view');scene.sync();sync()
        holder.children[k]?.focus({preventScroll:true})
      }
      holder.append(b)
    })
    if(i===2){
      const trial=document.createElement('button')
      trial.textContent='練習室 · 比較手感'
      trial.onclick=()=>{if(interact())location.assign('?trial=03')}
      holder.append(trial)
    }
  }
  function setupMap(){
    for(let i=0;i<slots.length;i++){
      const s=slots[i],t=themes[i],g=s.game
      const paid=book.paid(i)&&g.state==='ready'
      const content=g.state==='won'?'領取公仔':g.state==='aim'?'繼續向入':paid?'已投幣 · 可開始':g.round>1||g.state!=='ready'?'第 '+g.round+' 鋪':g.bridge.name
      cards[i].innerHTML='<img alt="" src="'+assets.toys.thumbs[s.choice]+'"><span><b>'+num(i)+' '+prizes[s.choice].name+'</b><small>'+content+'</small><em aria-label="難度 '+t.difficulty+' 星">'+'★'.repeat(t.difficulty)+'</em></span>'
      cards[i].classList.toggle('funded',paid)
      marker[i].classList.toggle('funded',paid)
      cards[i].setAttribute('aria-current',String(choice===i))
      marker[i].setAttribute('aria-label',num(i)+' '+g.bridge.name+' '+prizes[s.choice].name+(paid?'，已投幣':''))
    }
    $('guests').setAttribute('aria-pressed',String(!book.quiet))
    $('guests').textContent=book.quiet?'客人已隱藏 · 撳此顯示':'客人行緊街 · 撳此隱藏'
  }
  function sync(){
    const entry=pos===0,selected=choice>=0
    lobby.dataset.walk=entry?'street':selected?'detail':place?'counter':'inside'
    $('route').textContent=entry?'夜貓商店街':selected?num(choice)+' 號機':place?places[place]:labels[pos]
    $('guide').hidden=!!place||selected
    $('quick02').hidden=!entry
    const last=entry?resumableStation(slots,book,station):-1
    $('resumeCabinet').hidden=last<0
    if(last>=0){
      const g=slots[last].game
      const label=g.state==='won'?'領取公仔':g.state==='aim'?'繼續向入':'第 '+g.round+' 鋪'
      $('resumeCabinet').textContent='繼續上次遊戲 · '+num(last)+' 號 '+label+' ›'
    }
    $('decision').hidden=!selected
    $('counterPanel').hidden=!place
    $('out').hidden=$('turn').hidden=$('walkHint').hidden=$('toCorner').hidden=entry
    $('go').innerHTML=icon(entry?'paw':'chevron')+'<span></span>'
    if(selected){
      const s=slots[choice],t=themes[choice],g=s.game
      $('decision').style.setProperty('--tone',t.dark)
      $('target').querySelector('img').src=assets.toys.thumbs[s.choice]
      $('target').querySelector('strong').textContent=num(choice)+'  '+g.bridge.name
      $('target').querySelector('p').innerHTML=prizes[s.choice].name+' · '+g.carton.name+'　<b aria-label="難度 '+t.difficulty+' 星">'+'★'.repeat(t.difficulty)+'</b>'
      $('start').querySelector('span').textContent=g.state==='won'?'領取公仔':g.state==='aim'?'繼續向入':g.state==='ready'&&book.paid(choice)?'已投幣 · 開始':g.state!=='ready'||g.round>1?'繼續第 '+g.round+' 鋪':'玩呢部'
      versions(choice)
    }else if(!place)direction(true)
    $('plan').hidden=!!trip
    balance()
    const target=trip?station:returnView
    service.enter(place,target<0?'返通道':'返 '+num(target)+' 號機',!!trip)
    canvas.setAttribute('aria-label',selected?'拖動轉動視角，輕撳或雙指縮放':place?places[place]:entry?'撳自動門行入機廳':'左右拖動望四周，撳機台行近睇')
    setupMap()
    pinsDirty=true
    invalidate()
  }
  function resetView(){pan=lift=shift=0;zoom=1;fingers.clear()}
  function remember(){
    if(!place&&choice<0){from=pos||1;oldYaw=looking}
  }
  function leave(){
    if(!interact())return
    if(trip){
      const resume=trip
      trip=null
      cue('view')
      mountGame()
      resume()
      return
    }
    if(place&&returnView>=0)return inspect(returnView)
    walk(from,oldYaw)
  }
  function walk(level,yaw=0){
    if(!active||trip||level<0||level>5||move||service.busy)return
    if(level===5)return visit('staff')
    const n=pos
    place=null;choice=-1;returnView=-1;pos=level;looking=pos?yaw:0
    resetView()
    cue(n===0?'doors':'view')
    sync()
    animate(desired(),level===0||n===0?1510:Math.abs(n-level)>1?1050:730)
  }
  function visit(next){
    if(!interact()||trip||!Object.hasOwn(places,next))return
    if(!place)returnView=next==='tokens'?choice:-1
    remember()
    const distance=Math.abs(current.z-levels[5])
    place=next;pos=5;choice=-1;looking=0
    resetView()
    cue('view')
    sync()
    const arrive=()=>animate(desired(),800)
    if(distance>6&&next!=='staff')animate(pose(5,-1,0,'staff'),1260,arrive)
    else animate(desired(),distance>6?1390:790)
  }
  function inspect(i){
    if(!interact()||trip)return
    returnView=-1
    remember()
    const street=!pos
    const shelf=!!place||choice>=0||!pos||pos===4
    place=null;choice=i;pos=1+Math.floor(i/2);looking=0
    if(shelf||Math.abs(from-pos)>1){from=pos;oldYaw=0}
    resetView()
    const wasFar=Math.abs(levels[pos]-current.z)>3.8
    cue('view')
    sync()
    const focus=()=>animate(desired(),780)
    if(wasFar)animate(pose(pos,-1,0),street?1450:960,focus)
    else focus()
  }
  function begin(){
    if(choice<0||!interact())return
    cue('select')
    const i=choice
    const dest=desired()
    resetView()
    dest.x=slotAt(i).side*.96;dest.y=3.28;dest.pitch=-.01;dest.v=.49;dest.h=.42
    animate(dest,490,()=>{mountGame();play(i)})
  }
  function mountGame(){
    active=false;lobby.hidden=true;machine.hidden=false
    fingers.clear()
    document.querySelector('.window').prepend(canvas)
    canvas.setAttribute('aria-label','單指拖動觀察機台，雙指縮放')
    assets.renderer.shadowMap.enabled=true
    assets.renderer.shadowMap.needsUpdate=true
    assets.resize()
    machine.classList.add('arrive')
  }
  function refill(i,resume){
    trip=resume
    open(i)
  }
  function open(index,classic=false){
    active=true;environment('hall')
    lobby.hidden=false;machine.hidden=true;machine.classList.remove('arrive')
    $('walkUI').hidden=false
    $('aisle').append(canvas)
    assets.renderer.shadowMap.enabled=false
    assets.resize()
    resetView()
    station=index;returnView=-1
    if(trip){
      choice=-1;pos=5;place='tokens';looking=0
      current=desired()
    }else if(!first){
      choice=index;pos=1+Math.floor(index/2);place=null;looking=0
      if(classic){from=pos;oldYaw=0}
      current=desired()
    }
    first=false
    scene.sync()
    sync()
  }
  slots.forEach((_,i)=>{
    const m=document.createElement('button')
    m.innerHTML=num(i)
    m.style.setProperty('--tone',themes[i].dark)
    m.onclick=()=>inspect(i)
    m.hidden=true
    marker.push(m);$('pins').append(m)
    const b=document.createElement('button')
    b.onclick=()=>{$('floorplan').close();inspect(i)}
    b.style.setProperty('--tone',themes[i].dark)
    cards[i]=b
  })
  for(const i of [4,5,2,3,0,1])$('bank').append(cards[i])
  $('plan').onclick=()=>{if(interact()&&!trip)$('floorplan').showModal()}
  $('hallWallet').onclick=()=>visit('tokens')
  $('dismiss').onclick=()=>$('floorplan').close()
  $('floorplan').addEventListener('close',invalidate)
  $('gateHome').onclick=()=>{$('floorplan').close();walk(0)}
  $('toCorner').onclick=()=>visit('staff')
  $('classic').onclick=()=>{
    $('floorplan').close()
    $('walkUI').hidden=true
    active=false
    fingers.clear()
    delete lobby.dataset.walk
    cue('view')
    toCarousel(choice>=0?choice:station)
  }
  $('guests').onclick=()=>{
    book.crowd(book.quiet)
    cue('view');setupMap();invalidate()
  }
  let lastDirection
  function direction(force=false){
    const reverse=Math.cos(looking)<-.32
    if(!force&&reverse===lastDirection)return
    lastDirection=reverse
    const go=!pos?'行入機廳':reverse&&pos===1?'出門口':!reverse&&pos===4?'去櫃檯':'行前啲'
    const back=!reverse&&pos===1?'出門口':'退後'
    const main=$('go').querySelector('span'),other=$('out').querySelector('span')
    const message=reverse?'轉身望機廳，或者行返門口':pos===4?'左邊取幣扭蛋，右邊睇公仔':'左右拖動望四周，撳機台行近睇'
    if(pos){
      const route=reverse?'望向出口':labels[pos]
      if($('route').textContent!==route)$('route').textContent=route
      $('toCorner').hidden=pos===4
    }
    $('walkHint').textContent=message
    main.textContent=go
    other.textContent=back
    $('out').setAttribute('aria-label',back)
  }
  function step(amount){
    const reverse=Math.cos(looking)<-.32
    walk(pos+amount*(reverse?-1:1),reverse?pi:0)
  }
  $('go').onclick=()=>step(1)
  function direct(i,warmup=false){
    if(!interact()||pos!==0||i<0)return
    cue('select')
    from=1+Math.floor(i/2);oldYaw=0
    mountGame()
    play(i,warmup)
  }
  $('quick02').onclick=()=>direct(1,true)
  $('resumeCabinet').onclick=()=>direct(resumableStation(slots,book,station))
  $('out').onclick=()=>step(-1)
  $('turn').onclick=()=>walk(pos,Math.cos(current.yaw)<-.32?0:pi)
  $('cancel').onclick=leave
  $('start').onclick=begin
  function interact(){return active&&!move&&!service.busy&&!document.querySelector('dialog[open]')}
  function magnify(factor,x,y){
    const next=clamp(zoom*factor,1,2.65)
    const w=canvas.clientWidth,h=canvas.clientHeight
    const d=(1/zoom-1/next)*2*Math.max(current.v,current.h*h/w)
    const r=Math.min(1,(next-1)*2)
    lift=clamp(lift+(.5-y/h)*d,-.42*r,.42*r)
    shift=clamp(shift+(x-w*.5)/h*d,-.36*r,.36*r)
    zoom=next;invalidate()
  }
  canvas.addEventListener('wheel',e=>{
    if(!interact()||choice<0)return
    e.preventDefault()
    magnify(Math.exp(-e.deltaY*(e.deltaMode===1?.036:.002)),e.clientX,e.clientY)
  },{passive:false})
  // A numbered pin is a tap target and also part of the draggable view.
  // Keep capture on the canvas as a turn moves the pin out of sight.
  function startPointer(e){
    if(!interact()||e.button!==0||fingers.size>=(choice<0?1:2))return
    const point={x:e.clientX,y:e.clientY,x0:e.clientX,y0:e.clientY,travel:0,badge:marker.indexOf(e.currentTarget)}
    fingers.set(e.pointerId,point)
    if(fingers.size>1)for(const q of fingers.values())q.travel=Infinity
    try{canvas.setPointerCapture(e.pointerId)}catch{}
  }
  for(const el of [canvas,...marker])el.addEventListener('pointerdown',startPointer)
  // The 3D view handles the full drag. A native fling can otherwise consume
  // the next tap on the map, even though the page itself never scrolls.
  for(const el of [canvas,$('pins')])el.addEventListener('touchmove',e=>{
    if(active&&e.cancelable)e.preventDefault()
  },{passive:false})
  canvas.addEventListener('pointermove',e=>{
    const o=fingers.get(e.pointerId)
    if(!o||!interact())return
    const dx=(e.clientX-o.x)/canvas.clientWidth,dy=(e.clientY-o.y)/canvas.clientHeight
    o.travel+=Math.hypot(e.clientX-o.x,e.clientY-o.y)
    if(fingers.size>1){
      const q=[...fingers.values()].find(p=>p!==o)
      const d=Math.hypot(o.x-q.x,o.y-q.y)
      if(d>10)magnify(Math.hypot(e.clientX-q.x,e.clientY-q.y)/d,(e.clientX+q.x)/2,(e.clientY+q.y)/2)
    }else if(!pos){
      current.x=clamp(current.x-dx*6.5,-4.8,4.8)
      current.yaw=current.x*.065
    }else if(place){
      const dest=desired()
      current.yaw=clamp(current.yaw-1.12*dx,dest.yaw-.52,dest.yaw+.52)
      current.pitch=clamp(current.pitch+.69*dy,-.49,.27)
    }else if(choice<0){
      current.yaw=looking=current.yaw-3.25*dx
      direction()
      current.pitch=clamp(current.pitch+dy*.75,-.48,.39)
      pinsDirty=true
    }else if(zoom>1.045){
      shift=clamp(shift-dx*1.6/zoom,-.36,.36)
      lift=clamp(lift+dy*2.09/zoom,-.42,.42)
    }else{
      const a=slotAt(choice)
      pan=clamp(pan-dx*1.18,-.48,.48)
      current.z=a.z+Math.sin(pan)*a.side*5.91
      current.x=a.x-a.side*6.23*Math.cos(pan)
      current.yaw=a.side*pi/2-pan
      current.pitch=clamp(current.pitch+dy*.59,-.39,.05)
    }
    o.x=e.clientX;o.y=e.clientY
    invalidate()
  })
  function cancelPointer(e){
    if(fingers.delete(e.pointerId)&&!pos&&interact())animate(desired(),380)
  }
  for(const event of ['pointercancel','lostpointercapture'])canvas.addEventListener(event,cancelPointer)
  window.addEventListener('blur',()=>fingers.clear())
  const ray=new T.Raycaster()
  canvas.addEventListener('pointerup',e=>{
    const o=fingers.get(e.pointerId)
    fingers.delete(e.pointerId)
    if(!o||!interact())return
    const dx=e.clientX-o.x0,dy=e.clientY-o.y0
    const tap=Math.hypot(dx,dy)<10&&o.travel<16
    if(!pos){
      if(tap||dy<-46)walk(1)
      else animate(desired(),450)
      return
    }
    if(choice>=0){
      if(tap)magnify(zoom>1.05?1/zoom:2.04,e.clientX,e.clientY)
      return
    }
    if(!place&&Math.abs(dy)>60&&Math.abs(dy)>2*Math.abs(dx)){
      step(-Math.sign(dy));return
    }
    if(!tap)return
    if(o.badge>=0)return inspect(o.badge)
    const r=canvas.getBoundingClientRect()
    ray.setFromCamera(new T.Vector2(2*(e.clientX-r.left)/r.width-1,1-2*(e.clientY-r.top)/r.height),camera)
    if(place)return service.tap(ray.ray)
    const i=pickCabinet(nodes,ray.ray)
    if(i>=0)return inspect(i)
    if(pos===4&&service.tap(ray.ray))return
    const forward=ray.ray.direction.z<-.45
    const back=ray.ray.direction.z>.45
    if(forward||back)step((Math.cos(looking)<-.32)==back?1:-1)
  })
  window.addEventListener('keydown',e=>{
    if(!interact()||e.repeat||e.altKey||e.ctrlKey||e.metaKey||e.target.closest?.('input,textarea,select'))return
    if(/^[1-6]$/.test(e.key)){inspect(Number(e.key)-1);return}
    if(e.key==='Escape'&&pos)return choice>=0||place?leave():walk(0)
    if(e.code==='KeyM')return $('plan').click()
    if(e.key==='Enter'&&!e.target.closest('button'))return choice>=0?begin():place?service.act():step(1)
    if(place||choice>=0)return
    if(e.key==='ArrowUp'||e.code==='KeyW')step(1)
    if(e.key==='ArrowDown'||e.code==='KeyS')step(-1)
    if(pos&&['ArrowLeft','ArrowRight','KeyA','KeyD'].includes(e.code))walk(pos,current.yaw+(['KeyA','ArrowLeft'].includes(e.code)?-1:1)*pi/2)
  })
  const p=new T.Vector3()
  let width=0,height=0
  function pins(){
    if(!pinsDirty)return
    pinsDirty=false
    const used=[]
    const order=slots.map((_,i)=>i).sort((a,b)=>Math.abs(slotAt(a).z-current.z)-Math.abs(slotAt(b).z-current.z))
    for(const i of order){
      const m=marker[i],s=slotAt(i)
      // One pair at a time. Distant labels look like badges on the heads
      // of people standing in front of them. Distant glass is still tappable.
      const facing=Math.cos(current.yaw)
      const row=facing>.63?pos-1:facing<-.63?pos-3:Math.max(0,pos-2)
      if(!pos||choice>=0||place||move||Math.floor(i/2)!==row){m.hidden=true;continue}
      p.set(s.side*2.94,2.01,s.z+.17).project(camera)
      let x=(.5+p.x/2)*width,y=(.5-p.y/2)*height
      // The closest machines flank the player on portrait phones. Keep a
      // button on the visible edge even when its control panel is cropped.
      if(Math.abs(p.z)<=1&&Math.abs(current.z-s.z)<2.45&&Math.abs(Math.cos(current.yaw))>.94){
        x=clamp(x,37,width-37);y=clamp(y,height*.43,height*.61)
      }
      m.hidden=Math.abs(p.z)>1||x<24||x>width-24||y<71||y>height-111||used.some(q=>Math.hypot(x-q.x,y-q.y)<Math.max(49,Math.min(61,height*.074)))
      if(!m.hidden){
        m.style.left=x+'px';m.style.top=y+'px'
        used.push({x,y})
      }
    }
  }
  function draw(now,clock){
    const eco=assets.mode==='eco',time=eco||reduced.matches?0:clock/1000
    let bob=0
    if(move){
      const {start,dest,ms,time:t,done,travel}=move
      const raw=ms?clamp((now-t)/ms,0,1):1,u=blend(raw)
      for(const k of Object.keys(dest))current[k]=T.MathUtils.lerp(start[k],dest[k],u)
      if(travel>2)bob=.036*Math.sin(u*travel*2.98)*Math.sin(pi*u)
      if(raw===1){
        move=null;lobby.classList.remove('inmotion')
        // A map shortcut can stop in the aisle before turning to the cabinet.
        // Start the next leg at the pose we actually reached.
        current={...dest,yaw:Math.atan2(Math.sin(dest.yaw),Math.cos(dest.yaw))}
        pinsDirty=true
        done?.()
        if(!active)return
      }
      invalidate()
    }
    if(width!==canvas.clientWidth||height!==canvas.clientHeight){
      width=canvas.clientWidth;height=canvas.clientHeight;pinsDirty=true
    }
    if(!height||!width)return
    const c=current
    frameWalk(camera,c,width,height,zoom,bob,lift,shift)
    service.update(now,eco||reduced.matches)
    scene.draw(camera,time,eco,choice,book.quiet?1:c.privacy,place==='staff'&&!move ? .84 : 0,service.animation)
    pins()
  }
  return {open,draw,refill,refreshWallet,get active(){return active},get moving(){return !!(fingers.size||move||service.busy)}}
}
