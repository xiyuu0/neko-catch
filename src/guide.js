import {lesson} from './lesson.js'
const $=id=>document.getElementById(id)

// Only a completed grab can show a result. Clear it on the next interaction,
// even when the player navigates to another cabinet before the timer fires.
export function playGuide({session,movies,quick,sync,reset,invalidate}){
  const intro=$('welcome'),confirm=$('confirmReset')
  const replay=$('previous'),cabinet=document.querySelector('.machine')
  let timer
  function clear(){
    if(!timer)return
    clearTimeout(timer)
    timer=null
    delete cabinet.dataset.result
    replay.querySelector('span').textContent='重播'
  }
  function result(){
    const s=session(),g=s.game
    if(!s.canReplay||g.state!=='ready')return
    clear()
    $('status').textContent=s.tape.feedback(g.bridge,g.carton)
    cabinet.dataset.result='true'
    replay.querySelector('span').textContent='慢鏡'
    timer=setTimeout(()=>{
      clear()
      if(s===session()&&!movies.film&&s.game.state==='ready')sync()
    },4800)
  }
  function welcome(src){
    $('guideToy').src=src
    $('welcomeNote').textContent=quick()?'02 號闊距雙桿機 · 免費練習，唔扣代幣':'每鋪 1 枚代幣 · 撳金幣免費領取'
    intro.showModal()
  }
  function watch(){
    if(movies.film||!['ready','aim'].includes(session().game.state))return
    clear()
    intro.close()
    $('instructions').close()
    const clip=lesson(session())
    movies.review(false,clip)
  }
  function askReset(){
    const s=session()
    if(movies.film||!['ready','aim'].includes(s.game.state))return
    clear()
    sync()
    const which=quick()?'快速試玩':'0'+(s.index+1)+' 號機'
    $('resetTitle').textContent=which+' · 第 '+s.game.round+' 鋪'
    $('resetNote').textContent='重置會清除呢局嘅盒位、對位同重播。'+
      (s.legacy&&s.alternate?'重置後會返去新版進度。':'其他機台同收藏會保留。')
    confirm.showModal()
  }
  for(const dialog of [intro,confirm]){
    dialog.addEventListener('close',invalidate)
  }
  $('keepPosition').onclick=()=>confirm.close()
  $('confirmRestart').onclick=()=>{confirm.close();reset()}
  $('skipLesson').onclick=()=>intro.close()
  for(const id of ['helpLesson','watchLesson','showLesson'])$(id).onclick=watch
  $('restart').onclick=askReset
  return {clear,result,welcome}
}
