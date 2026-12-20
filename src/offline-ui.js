// A slow connection can take several minutes. Only time out a stalled
// download, and ignore notifications from a different worker or revision.
function monitor(worker,progress,expire,delay=180000) {
  let timer
  const reset = ()=>{
    clearTimeout(timer)
    timer = setTimeout(expire,delay)
  }
  const update = ({source,data})=>{
    if (source!==worker || data?.type!=='neko-download') return
    reset()
    progress(data)
  }
  reset()
  navigator.serviceWorker.addEventListener('message',update)
  return ()=>{
    clearTimeout(timer)
    navigator.serviceWorker.removeEventListener('message',update)
  }
}

// Checking an existing installation doesn't register a worker or download assets.
function check(worker,repair,progress) {
  return new Promise(resolve=>{
    const {port1,port2} = new MessageChannel()
    const finish = ready=>{
      stop()
      port1.close()
      resolve(ready)
    }
    const stop = monitor(worker,progress,()=>finish(false),repair ? undefined : 5000)
    port1.onmessage = e=>finish(e.data===true)
    worker.postMessage({type:'neko-status',repair},[port2])
  })
}

function activated(worker,progress) {
  return new Promise((resolve,reject)=>{
    const finish = ()=>{
      stop()
      worker.removeEventListener('statechange',changed)
      if (worker.state==='activated') resolve()
      else reject(new Error('Offline installation failed'))
    }
    const changed = ()=>{
      if (worker.state==='activated' || worker.state==='redundant') finish()
    }
    const stop = monitor(worker,progress,finish)
    worker.addEventListener('statechange',changed)
    changed()
  })
}

export function prepareOffline() {
  const button = document.getElementById('cache')
  const label = button.querySelector('b')
  const info = document.getElementById('offlineInfo')
  function show(text,message,disabled=false) {
    button.disabled = disabled
    label.textContent = text
    info.textContent = message
  }
  if (!window.isSecureContext) {
    return show('未支援','區域網絡 HTTP 只可以連線玩。離線遊玩需要 HTTPS 或本機 127.0.0.1。',true)
  }
  if (!('serviceWorker' in navigator) || !('caches' in window)) {
    return show('未支援','呢個瀏覽器未能儲存離線版本。',true)
  }

  const scope = new URL('./',location.href).href
  const url = new URL('offline.js',scope).href
  const progress = ({done,total})=>show('準備中','已儲存 '+done+' / '+total+' 個檔案，請保持連線。',true)
  async function prepare(download) {
    show(download?'準備中':'檢查中',download?'下載約 128 MB，可能需要幾分鐘。請保持連線。':'',true)
    try {
      let reg = await navigator.serviceWorker.getRegistration(scope)
      if (reg && reg.scope!==scope) reg = undefined
      if (reg && [reg.installing,reg.waiting,reg.active].some(w=>w && w.scriptURL!==url)) {
        return show('未支援','呢個網址已有其他離線應用程式。',true)
      }
      if (download) {
        if (!reg) reg = await navigator.serviceWorker.register(url,{scope,updateViaCache:'none'})
        else if (!reg.installing && !reg.waiting) await reg.update()
      }
      if (!reg) return show('準備','下載約 128 MB 遊戲同全部公仔，之後可以離線玩。')
      const worker = reg.installing || reg.waiting || reg.active
      if (!worker) throw new Error('No offline worker')
      await activated(worker,progress)
      if (await check(worker,download,progress)) {
        show('更新','已可離線玩。用同一部裝置同瀏覽器，開返呢個網址。')
      } else {
        show('重試','離線檔案未齊。請檢查連線同儲存空間，再試一次。')
      }
    } catch {
      show('重試','未能完成離線準備。請檢查連線同瀏覽器儲存設定，再試一次。')
    }
  }
  button.addEventListener('click',()=>prepare(true))
  prepare(false)
}
