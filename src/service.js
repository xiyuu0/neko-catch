import * as T from 'three'
import { prizes } from './prizes.js'
import { themes } from './themes.js'
import { defaultAmount,tokenAmount } from './visitor-book.js'
import { shelfTarget,pickShelf } from './arcade-layout.js'

export const places={tokens:'取幣機',gacha:'扭蛋機',staff:'店員',case:'展示櫃'}
const $=id=>document.getElementById(id)
const icons={
  tokens:'<circle cx="10" cy="13" r="8"/><path d="M10 9v8m-2-6 2-2M10 3a8 8 0 0 1 11 10"/>',
  gacha:'<circle cx="12" cy="12" r="9"/><path d="M4 16 20 8M6.5 11a6 6 0 0 1 4-4.5"/>',
  staff:'<path d="M4 13v-3a8 8 0 0 1 16 0v4a6 6 0 0 1-6 6h-3M7 11H4a2 2 0 0 0-2 2v2a2 2 0 0 0 2 2h3zm10 0h3a2 2 0 0 1 2 2v2a2 2 0 0 1-2 2h-3z"/>',
  case:'<rect x="4" y="3" width="16" height="17" rx="2"/><path d="M4 12h16M8 20v2m8-2v2M9 9V7m6 2V7m-6 9v-1m6 1v-1"/>'
}
function directions(){
  return Object.entries(places).map(([id,name])=>'<button data-spot="'+id+'"><svg viewBox="0 0 24 24" aria-hidden="true">'+icons[id]+'</svg>'+name+'</button>').join('')
}
const volumes={
  staff:[-2.98,0,-18.05,2.98,4.92,-15.33],
  tokens:[-5.41,0,-10.85,-3.25,4.6,-9.1],
  gacha:[-5.41,0,-14.52,-3.14,4.71,-10.85],
  case:[2.38,0,-14.54,5.46,5.53,-9.02]
}
const targets=Object.entries(volumes).map(([name,[x,y,z,u,v,w]])=>[name,new T.Box3(new T.Vector3(x,y,z),new T.Vector3(u,v,w))])
export function serviceUI(assets,slots,{cue,invalidate,book},{visit,inspect,leave,canUse,balance}){
  const pic=i=>assets.toys.thumbs[i]
  const panel=$('counterPanel')
  panel.innerHTML=`<div id="counterNav">${directions()}</div>
    <div id="tokenAmounts" role="group" aria-label="領取代幣數量" hidden>
      ${[1,5,10,50].map(n=>'<button type="button" value="'+n+'" aria-label="'+n+' 枚">'+n+'</button>').join('')}
      <label><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m3 16 13-13 5 5-13 13H3zM13 6l5 5"/></svg>
        <input id="tokenQty" type="text" autocomplete="off" inputmode="numeric" enterkeyhint="done" aria-label="自訂領取數量" aria-describedby="counterText" placeholder="自訂" value="${defaultAmount}">枚
      </label>
    </div>
    <div id="counterText" role="status"></div>
    <div id="counterActions">
      <button id="leaveCounter"><svg><use href="#chevron"/></svg><span>返通道</span></button>
      <button id="counterAction"></button>
    </div>`
  $('services').innerHTML=directions()
  for(const b of document.querySelectorAll('[data-spot]')){
    b.onclick=()=>{
      if($('floorplan').open)$('floorplan').close()
      visit(b.dataset.spot)
    }
  }
  $('leaveCounter').onclick=leave
  $('counterAction').onclick=()=>act()
  document.body.insertAdjacentHTML('beforeend',`
    <dialog class="walkSheet" id="concierge" aria-labelledby="staffTitle">
      <header><span id="staffTitle">店員推介</span><button data-close aria-label="關閉">×</button></header>
      <p>第一次玩？試吓 02 號，兩條桿之間嘅空位大啲。想挑戰高難度，可以揀 06 號。</p>
      <div id="suggestions"></div>
      <button class="wideAction" id="tryGacha">去取幣扭蛋</button>
    </dialog>
    <dialog class="walkSheet" id="album" aria-labelledby="albumTitle">
      <header><span id="albumTitle">公仔展示櫃</span><button data-close aria-label="關閉">×</button></header>
      <div id="albumPages"><button data-page="floor">機台公仔</button><button data-page="wins">夾到手</button><button data-page="stickers">扭蛋貼紙</button></div>
      <p id="albumInfo"></p>
      <div id="albumGrid"></div>
      <button id="moreStickers" class="wideAction"></button>
    </dialog>
    <dialog id="souvenir" class="walkSheet" aria-labelledby="newTitle">
      <header><span id="newTitle">新貼紙</span><button data-close aria-label="收好貼紙">×</button></header>
      <div id="stickerArt"><img alt=""><strong></strong></div>
      <p id="newCount"></p>
      <div id="souvenirActions"><button id="toAlbum">睇貼紙簿</button><button id="takeSticker">收好</button></div>
    </dialog>`)
  for(const d of [$('concierge'),$('album'),$('souvenir')]){
    d.querySelector('[data-close]').onclick=()=>d.close()
    d.addEventListener('close',invalidate)
  }
  let place=null,job=null
  const animation={kind:null,progress:0,index:0,quantity:null}
  const qty=$('tokenQty'),claim=$('counterAction')
  const amounts=$('tokenAmounts')
  const presets=Array.from(amounts.querySelectorAll('button'))
  function amount(){
    const n=tokenAmount(qty.value)
    return Number.isSafeInteger(book.coins+n)?n:0
  }
  function chooseAmount(){
    if(job||place!=='tokens')return
    const n=amount()
    const length=qty.value.length
    amounts.classList.toggle('wideQty',length>4)
    amounts.classList.toggle('longQty',length>8)
    for(const option of presets)option.setAttribute('aria-pressed',Number(option.value)===n)
    qty.setAttribute('aria-invalid',String(!n))
    claim.disabled=!n
    animation.kind=null
    animation.quantity=n
    info()
    invalidate()
  }
  for(const b of presets)b.onclick=()=>{
    qty.value=b.value
    cue('view')
    chooseAmount()
  }
  // Some mobile browsers shrink only the visual viewport when the numeric
  // keyboard opens. Keep both quantity and claim buttons above it.
  const viewport=window.visualViewport
  function fitKeyboard(){
    if(!viewport||place!=='tokens')return
    const inset=Math.round(innerHeight-viewport.height-viewport.offsetTop)
    const lifted=viewport.scale===1&&inset>60
    panel.toggleAttribute('data-keyboard',lifted)
    if(lifted)panel.style.setProperty('--keyboard',inset+'px')
  }
  viewport?.addEventListener('resize',fitKeyboard)
  viewport?.addEventListener('scroll',fitKeyboard)
  qty.addEventListener('focus',()=>{qty.select();fitKeyboard()})
  qty.oninput=e=>{
    if(!e.isComposing)chooseAmount()
  }
  qty.oncompositionend=()=>{
    const n=tokenAmount(qty.value)
    if(n)qty.value=n
    chooseAmount()
  }
  qty.onchange=()=>{
    const n=tokenAmount(qty.value)
    if(n&&qty.value!==String(n)){
      qty.value=n
      chooseAmount()
    }
  }
  qty.onkeydown=e=>{
    if(e.key==='Escape'){e.stopPropagation();qty.blur()}
    if(e.key==='Enter'&&!e.isComposing&&!e.repeat){
      e.preventDefault();e.stopPropagation()
      if(amount()){qty.blur();act()}
    }
  }
  function info(received=0){
    if(!place||job)return
    const count=book.coins
    const wallet='餘額 '+count+' 枚'
    const invalid=tokenAmount(qty.value)?'數量太大，請輸入較細嘅數目':'請輸入 1 或以上嘅整數'
    const messages={
      tokens:[received?'已領取 '+received+' 枚 · '+wallet:amount()?wallet+' · 可以自訂領取數量':invalid,'免費領取'],
      gacha:[book.complete?'已集齊全部貼紙':'扭一次用 1 枚 · 餘下 '+count+' 枚',book.complete?'睇貼紙簿':count?'扭一粒':'去取幣'],
      staff:['歡迎光臨！想試邊款機？','問吓店員'],
      case:['撳公仔揀機 · 已夾到 '+book.wins.length+' 款','打開圖鑑']
    }
    const [hint,title]=messages[place]
    $('counterText').textContent=hint
    claim.textContent=title
    $('tryGacha').textContent=book.complete?'睇貼紙簿':count?'去扭蛋':'去免費取幣'
  }
  function refresh(){
    if(place==='tokens')chooseAmount()
    else info()
  }
  function enter(name,back,trip){
    place=name
    animation.kind=null
    animation.quantity=null
    if(!place)return
    panel.dataset.spotName=place
    panel.classList.toggle('quickTrip',trip)
    claim.disabled=false
    $('leaveCounter').querySelector('span').textContent=back
    $('counterNav').hidden=trip
    $('tokenAmounts').hidden=place!=='tokens'
    for(const b of $('counterNav').children)b.setAttribute('aria-pressed',String(b.dataset.spot===name))
    if(place==='tokens'){
      if(!amount())qty.value=defaultAmount
      fitKeyboard()
    }
    refresh()
  }
  function plushButton(i,tips=false){
    const b=document.createElement('button')
    const k=slots[i].choice,t=themes[i]
    b.style.setProperty('--tone',t.dark)
    b.innerHTML='<img alt="" src="'+pic(k)+'"><span><b>0'+(i+1)+' '+prizes[k].name+'</b><small>'+slots[i].game.bridge.name+'</small><em>'+'★'.repeat(t.difficulty)+'</em>'+(tips?'<small>'+t.tip+'</small>':'')+'</span>'
    b.onclick=()=>{
      b.closest('dialog').close()
      inspect(i)
    }
    return b
  }
  function staff(){
    $('suggestions').replaceChildren(...[1,0,5].map(i=>plushButton(i,true)))
    $('concierge').showModal()
  }
  function page(key){
    for(const b of $('albumPages').children)b.setAttribute('aria-pressed',String(b.dataset.page===key))
    const floor=key==='floor',stickers=key==='stickers'
    const collection=stickers?book.stickers:book.wins
    const grid=$('albumGrid')
    grid.dataset.page=key
    grid.replaceChildren()
    $('albumInfo').textContent=floor?'撳公仔，可以直接行到嗰部機。':stickers?'已收集 '+collection.length+' / '+prizes.length+' 款 · 撳貼紙放大睇。':'已夾到 '+collection.length+' / '+prizes.length+' 款 · 由第 13 版開始記錄。'
    if(floor)grid.replaceChildren(...slots.map((_,i)=>plushButton(i)))
    else prizes.forEach((toy,i)=>{
      const owned=collection.includes(i)
      const item=document.createElement(owned?'button':'div')
      item.className=owned?'owned':'undiscovered'
      if(owned)item.onclick=()=>{cue('view');reveal(i,key)}
      item.style.setProperty('--paper',toy.light)
      item.innerHTML='<img src="'+pic(i)+'" alt=""><small>'+(owned?toy.name:String(i+1).padStart(2,'0'))+'</small>'
      grid.append(item)
    })
    $('moreStickers').hidden=floor||stickers&&book.complete
    $('moreStickers').textContent=stickers?(book.coins?'去扭蛋':'免費取幣'):'睇機台公仔'
  }
  function album(key){
    page(key)
    if(!$('album').open)$('album').showModal()
  }
  $('moreStickers').onclick=()=>{
    if($('albumGrid').dataset.page==='wins')return page('floor')
    $('album').close()
    visit(book.coins?'gacha':'tokens')
  }
  for(const b of $('albumPages').children)b.onclick=()=>page(b.dataset.page)
  $('tryGacha').onclick=()=>{
    $('concierge').close()
    if(book.complete)return album('stickers')
    visit(book.coins?'gacha':'tokens')
  }
  $('toAlbum').onclick=()=>{$('souvenir').close();album('stickers')}
  $('takeSticker').onclick=()=>$('souvenir').close()
  function reveal(i,collection=null){
    const art=$('stickerArt'),p=prizes[i]
    $('newTitle').textContent=!collection?'新貼紙':collection==='wins'?'夾到手嘅公仔':'扭蛋貼紙'
    $('toAlbum').hidden=!!collection
    $('takeSticker').textContent=collection?'返圖鑑':'收好'
    $('souvenir').querySelector('[data-close]').setAttribute('aria-label',collection?'返回圖鑑':'收好貼紙')
    art.querySelector('img').src=assets.toys.portraits[i].toDataURL()
    art.querySelector('strong').textContent=p.name
    art.style.setProperty('--paper',p.light)
    art.style.setProperty('--tone',p.dark)
    $('newCount').textContent=collection?'No. '+String(i+1).padStart(2,'0')+'　'+p.jp:book.complete?'集齊晒 '+prizes.length+' 款貼紙喇！':'貼紙 '+book.stickers.length+' / '+prizes.length+'　·　仲有 '+book.coins+' 枚代幣'
    $('souvenir').showModal()
  }
  function act(handle=book.stickers.length%2){
    if(!canUse()||!place)return
    cue('select')
    if(place==='staff')return staff()
    if(place==='case')return album('floor')
    if(place==='tokens'&&!amount()){chooseAmount();qty.focus();return}
    if(place==='gacha'&&book.complete)return album('stickers')
    if(place==='gacha'&&!book.coins)return visit('tokens')
    // Commit once before the animation. Reloading while the handle is
    // turning must never lose a token or grant the same souvenir twice.
    const index=place==='tokens'?book.exchange(amount()):book.draw()
    balance()
    if(index===null||place==='tokens'&&!index){refresh();return}
    Object.assign(animation,{kind:place,progress:0,index,handle})
    job={time:performance.now(),duration:place==='tokens'?990:1470}
    panel.inert=true
    panel.classList.add('dispensing')
    $('counterText').textContent=place==='tokens'?'正在派發 '+index+' 枚代幣…':'扭緊蛋…'
    cue(place==='tokens'?'coins':'ratchet')
    invalidate()
  }
  function update(now,still){
    if(!job)return
    animation.progress=still?1:T.MathUtils.clamp((now-job.time)/job.duration,0,1)
    invalidate()
    if(animation.progress<1)return
    job=null
    panel.inert=false;panel.classList.remove('dispensing')
    if(animation.kind==='tokens')claim.disabled=!amount()
    info(animation.kind==='tokens'?animation.index:0)
    if(animation.kind==='gacha'){cue('seat');reveal(animation.index)}
    else cue('ready')
  }
  const displayed=slots.map((_,i)=>shelfTarget(i))
  function tap(ray){
    if(place==='case'){
      const i=pickShelf(displayed,ray)
      if(i!==-1)return inspect(i)
    }
    const hit=new T.Vector3()
    let found=null,near=Infinity
    for(const [id,box] of targets){
      if(ray.intersectBox(box,hit)){
        const d=ray.origin.distanceTo(hit)
        if(d<near){found=id;near=d}
      }
    }
    if(!found)return false
    if(!place){visit(found);return true}
    if(found==='gacha'&&place===found)return act(ray.at(near,hit).z< -12.68?1:0)
    return found===place?act():visit(found)
  }
  return {act,enter,refresh,update,animation,tap,get busy(){return !!job}}
}
