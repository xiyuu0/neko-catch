import { bridges, pullTrial, profileName } from './bridges.js'
import { Session, journal } from './session.js'

// V14 shipped with the generation-12 contact model. Keep each practice
// journal outside the arcade, including its paid, locked and legacy games.
export const station03=2
const layouts={14:bridges[station03],15:pullTrial}
export const trialName=v=>v===15?profileName(15):'V14'
export function practice(onError,storage){
  // Keep the input journals available in this tab if the browser blocks
  // saving. Only the selected version has a live physics world.
  const local=new Map()
  const store=v=>journal(onError,storage,'neko-catch.practice03.v'+v+'.')
  const preferences=store(15)
  let version=15,slot
  function replace(next){
    slot?.game.world.free()
    slot=next
    return slot
  }
  function save(){
    if(store(version).save(slot)){local.delete(version);return true}
    local.set(version,slot.pack())
    return false
  }
  function open(next=15){
    if(!Object.hasOwn(layouts,next))throw Error('Unknown practice version')
    if(slot&&version===next)return slot
    if(slot){
      if(!canChange())return null
      save()
    }
    const updated=local.has(next)?new Session(layouts[next],station03):store(next).load(layouts[next],station03)
    if(local.has(next))updated.restore(local.get(next))
    version=next
    return replace(updated)
  }
  function canChange(){return ['ready','aim'].includes(slot.game.state)}
  function undo(){
    if(!canChange()||(!slot.last&&slot.lock===null))return null
    // Reconstruct from the same inputs. Teleporting only the carton would
    // leave Rapier contact caches and the previous replay out of sync.
    const prior=slot.record()
    if(prior.lock===null)prior.turns=prior.turns.slice(0,-1)
    prior.lock=null
    const next=new Session(slot.layout,station03)
    try{next.restore(prior)}
    catch(error){next.game.world.free();onError?.(error);return null}
    replace(next)
    save()
    return slot
  }
  return {open,undo,save,preferences,get version(){return version}}
}

// Examples are held-button durations at 120 Hz. No pre-computed poses,
// success flags or special-cased outcomes are supplied to the simulation.
export const lessons=[
  {name:'向左拉盒',hint:'睇右爪點樣帶住盒面向左移',moves:[[65,100]]},
  {name:'向右拉盒',hint:'用左爪拉右，留意放爪後嘅盒位',moves:[[240,110]]},
  {name:'借桿轉角',hint:'偏夾盒尾，睇吓兩端點樣轉',moves:[[115,35]]},
  {name:'卡橋救盒',hint:'由斜搭前桿開始，睇最後一爪點出獎',moves:[[183,205],[185,205],[134,118]]}
]

export function demonstration(index,version){
  const lesson=lessons[index]
  if(!lesson||!Object.hasOwn(layouts,version)||version===14&&lesson.moves.length>1)throw Error('Unknown example')
  const demo=new Session(layouts[version],station03)
  try{
    for(const [x,z] of lesson.moves){
      for(const [axis,ticks] of [['x',x],['z',z]]){
        demo.game.press(axis)
        demo.game.aimAt(ticks)
        if(!demo.release(axis))throw Error('Invalid practice move')
      }
      for(let i=0;i<1200&&!demo.canReplay;i++)demo.step()
      if(!demo.canReplay)throw Error('Practice move did not settle')
    }
    const {game,tape,last}=demo
    return {tape,last,bridge:game.bridge,carton:game.carton,title:trialName(version)+' · '+lesson.name}
  }finally{demo.game.world.free()}
}
