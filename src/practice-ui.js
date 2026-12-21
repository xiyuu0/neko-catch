import { demonstration,lessons,trialName } from './practice.js'

const $=id=>document.getElementById(id)
const paw='<svg aria-hidden="true"><use href="#paw"/></svg>'
const play='<svg aria-hidden="true"><use href="#playIcon"/></svg>'

export function practiceUI({trial,session,movies,invalidate,reset,change}){
  const cabinet=document.querySelector('.machine')
  const demo=$('coinSlot')
  const ready='免費試玩 · 撳住 ① 向右'
  document.title='Neko Catch! ｜ 03 號拉盒試玩'
  $('back').querySelector('span').textContent='拉盒試玩'
  $('back').setAttribute('aria-label','退出試玩，返回遊戲中心')
  $('restart').title='退一鋪或重置試玩'
  $('restart').setAttribute('aria-label',$('restart').title)
  $('machineWallet').insertAdjacentHTML('afterend',`
    <div id="trialVersions" role="group" aria-label="切換試玩手感">
      <button data-version="14" title="第 14 版原有手感">V14</button>
      <button data-version="15" title="${trialName(15)} 拉盒手感">${trialName(15)}</button>
    </div>`)
  demo.hidden=false
  demo.setAttribute('aria-haspopup','dialog')
  demo.title='睇拉盒示範'
  demo.innerHTML='<span class="demoLamp">'+play+'</span>睇示範'
  const help=$('instructions')
  const close=help.querySelector('[data-dismiss]')
  help.innerHTML=`
    <span class="badge">${paw}</span><h2>03 號 · 拉盒試玩</h2>
    <p>免費練習，唔扣代幣，亦唔計入正式圖鑑。上面可以切換 V14 原版同 ${trialName(15)} 拉盒版，兩個版本會分開記住你嘅盒位。</p>
    <ol>
      <li>撳住粉紅掣向右移，放手鎖定。撳住藍色掣向入移，放手落爪。</li>
      <li>試吓只用一隻爪掂近盒角嘅位置。想向左拉就用右爪，想向右拉就用左爪。交替拉兩端，等盒身逐少轉入桿罅。</li>
      <li>拖動畫面轉鏡，雙指放大。撳「重播」睇關鍵位，撳右上角迴轉掣可以退一鋪或重新開始。</li>
    </ol>
    <p>「睇示範」用相同按掣時間比較兩版，唔會改動你嘅進度。顯示嘅左右方向以正面為準。</p>
    <p><strong>前後對比</strong>　撳「落爪前」同「停定後」比較盒位。出獎嗰鋪可以睇埋跌過雙桿嘅一刻。撳「返慢鏡」會返到頭先嗰格。</p>`
  help.append(close)
  document.body.insertAdjacentHTML('beforeend',`
    <dialog id="lessons" aria-labelledby="lessonTitle">
      <header><h2 id="lessonTitle">拉盒示範</h2><button data-close aria-label="關閉示範選單">×</button></header>
      <p>同一個落點，揀版本睇效果。試玩進度會保留。</p>
      <div id="lessonList"></div>
    </dialog>
    <dialog id="retry" aria-labelledby="retryTitle">
      <h2 id="retryTitle">再試一爪？</h2>
      <p></p>
      <button id="undoMove" class="action"></button>
      <button id="resetTrial" class="action">由第一鋪再玩</button>
      <button data-close>繼續目前進度</button>
    </dialog>`)
  const retry=$('retry'),lessonsPanel=$('lessons')
  for(const panel of [retry,lessonsPanel]){
    panel.querySelector('[data-close]').onclick=()=>panel.close()
    panel.addEventListener('close',invalidate)
  }
  lessons.forEach((lesson,i)=>{
    const row=document.createElement('div')
    row.innerHTML=`<strong>${lesson.name}</strong><small>${lesson.hint}</small>`
    for(const version of lesson.moves.length>1?[15]:[14,15]){
      const b=document.createElement('button')
      b.dataset.version=version
      b.innerHTML=play+trialName(version)
      b.setAttribute('aria-label',lesson.name+' '+trialName(version))
      b.onclick=()=>{
        const clip=demonstration(i,version)
        lessonsPanel.close()
        movies.review(false,clip)
      }
      row.append(b)
    }
    $('lessonList').append(row)
  })
  const available=()=>!movies.film&&['ready','aim'].includes(session().game.state)
  const versions=Array.from($('trialVersions').children)
  for(const b of versions)b.onclick=()=>{
    const v=Number(b.dataset.version)
    if(available()&&trial.version!==v)change(trial.open(v))
  }
  demo.onclick=()=>{if(available())lessonsPanel.showModal()}
  $('restart').onclick=()=>{
    if(!available())return
    const slot=session(),locked=slot.lock!==null
    $('undoMove').textContent=locked?'重新對位':'退一鋪'
    retry.querySelector('p').textContent=trialName(trial.version)+' · 第 '+slot.game.round+' 鋪。'+
      (locked?'重新對位會解除左右鎖定，保留盒位。':'退一鋪會還原上一次落爪之前嘅盒位。')+
      '由第一鋪再玩會清除呢個版本嘅試玩進度。'
    retry.showModal()
  }
  $('undoMove').onclick=()=>{retry.close();change(trial.undo())}
  $('resetTrial').onclick=()=>{retry.close();reset()}
  let timer
  function sync(){
    clearTimeout(timer)
    const g=session().game
    cabinet.dataset.practice=trial.version
    $('preferences').querySelector('h2 small').textContent=trialName(trial.version)+' 試玩'
    for(const b of versions){
      b.setAttribute('aria-pressed',b.dataset.version===String(trial.version))
      b.disabled=!available()
    }
    $('restart').disabled=!available()||g.state==='ready'&&g.round===1
    demo.disabled=!available()
    if(g.state==='ready')$('status').textContent=ready
  }
  function result(){
    const {game,tape}=session()
    $('status').textContent=trial.version===15?tape.feedback(game.bridge,game.carton):tape.result(game.bridge,game.carton)
    timer=setTimeout(()=>{
      if(!movies.film&&game===session().game&&game.state==='ready')$('status').textContent=ready
    },4200)
  }
  return {sync,result}
}
