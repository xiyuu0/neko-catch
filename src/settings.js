import { prepareOffline } from './offline-ui.js'
const $=id=>document.getElementById(id)
const modes={
  high:'細緻絨毛、景深同玻璃倒影，適合效能較高嘅裝置。',
  balanced:'保留陰影、地板倒影同絨毛，兼顧細節同流暢度。',
  eco:'降低解像度，減少動態光影同花瓣。夾力同移動速度維持不變。'
}

export function saveError(){
  if($('saveInfo').classList.contains('failed'))return
  $('saveInfo').classList.add('failed')
  $('saveInfo').querySelector('span').textContent='部分進度未能讀取或儲存'
  $('saveNotice').hidden=false
  setTimeout(()=>$('saveNotice').hidden=true,4500)
}
export function setupPreferences({settings,apply,camera,change,canOpen,pause,resume}){
  const modal=$('preferences')
  const buttons=document.querySelectorAll('#quality [data-mode]')
  function setMode(mode){
    for(const b of buttons)b.setAttribute('aria-pressed',mode===b.dataset.mode)
    $('qualityHint').textContent=modes[mode]
    document.body.dataset.quality=mode
    apply(mode)
  }
  for(const btn of buttons)btn.onclick=()=>setMode(btn.dataset.mode)
  setMode(settings.quality)
  for(const name of ['lighting','fps']){
    const options=modal.querySelectorAll('[data-'+name+']')
    function syncChoice(value){
      for(const btn of options)btn.setAttribute('aria-pressed',btn.dataset[name]===String(value))
      if(name==='lighting'){
        const current=Math.max(0,Array.from(options).findIndex(btn=>btn.dataset.lighting===value))
        const next=options[(current+1)%options.length]
        $('hallLight').querySelector('span').textContent=options[current].textContent
        $('hallLight').setAttribute('aria-label',options[current].textContent+'燈光，轉為'+next.textContent)
        $('hallLight').onclick=()=>syncChoice(next.dataset.lighting)
      }
      if(value!==settings[name])change(name,value)
    }
    for(const btn of options)btn.onclick=()=>syncChoice(name==='fps'?Number(btn.dataset[name]):btn.dataset[name])
    syncChoice(settings[name])
  }
  const haptics=$('haptics')
  haptics.hidden=typeof navigator.vibrate!=='function'
  function syncVibration(){
    haptics.setAttribute('aria-pressed',settings.haptics)
    haptics.querySelector('b').textContent=settings.haptics?'已開啟':'已關閉'
  }
  haptics.onclick=()=>{change('haptics',!settings.haptics);syncVibration()}
  syncVibration()

  const views=document.querySelectorAll('#cameraMode [data-camera]')
  function setCamera(value){
    for(const b of views)b.setAttribute('aria-pressed',value===b.dataset.camera)
    $('cameraHint').textContent=value==='auto'?'向右後轉側面，落爪時轉正面睇近啲。':'移爪同落爪期間，保留你揀嘅視角。'
    if(value!==settings.camera)camera(value)
  }
  for(const b of views)b.onclick=()=>setCamera(b.dataset.camera)
  setCamera(settings.camera)

  const full=$('full')
  let native=!!(document.fullscreenEnabled && document.documentElement.requestFullscreen)
  function sync(){
    const enabled=!!document.fullscreenElement||document.body.classList.contains('fill')
    full.querySelector('span').textContent=native?'全螢幕':'滿版顯示'
    full.querySelector('b').textContent=enabled?'退出':'開啟'
    full.setAttribute('aria-pressed',enabled)
  }
  document.addEventListener('fullscreenchange',sync)
  full.onclick=async()=>{
    if(document.fullscreenElement)await document.exitFullscreen().catch(()=>{})
    else if(native){
      try {await document.documentElement.requestFullscreen()}
      catch {native=false;document.body.classList.add('fill')}
    }else document.body.classList.toggle('fill')
    sync()
  }
  $('hallPrefs').onclick=$('prefs').onclick=()=>{
    if(!canOpen())return
    pause()
    sync()
    modal.showModal()
  }
  $('closePrefs').onclick=()=>modal.close()
  modal.addEventListener('close',resume)
  prepareOffline()
}
