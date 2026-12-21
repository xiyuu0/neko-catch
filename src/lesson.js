import {Machine,STEP} from './game.js'
import {Replay} from './replay.js'

// Build a throwaway take from actual button holds. Use the player's cabinet,
// carton and artwork, but never touch their journal, credit or current pose.
export function lesson(slot){
  const {bridge,boxIndex}=slot.game
  const g=new Machine(undefined,bridge,boxIndex)
  const tape=new Replay()
  const cues=[]
  function label(text){cues.push({time:tape.duration,label:text})}
  function hold(axis,count){
    g.press(axis)
    for(let i=1;i<=count;i++){g.aimAt(i);tape.record(g)}
    g.release(axis)
  }
  try{
    tape.record(g)
    label('① 撳住粉紅掣向右移')
    hold('x',240)
    label('放手鎖定 · 準備向入')
    for(let i=0;i<Math.round(.65/STEP);i++)tape.record(g)
    label('② 撳住藍色掣向入移')
    hold('z',110)
    label('放手落爪 · 留意左爪')
    for(let i=0;i<1440&&!['ready','won'].includes(g.state);i++){
      g.step()
      tape.record(g)
    }
    return {tape,cues,last:{state:g.state,choice:slot.choice},bridge,carton:g.carton,title:'操作示範'}
  }finally{g.world.free()}
}

export function resumableStation(slots,book,last){
  const ongoing=i=>slots[i]&&(slots[i].game.state!=='ready'||slots[i].game.round>1||book.paid(i))
  return ongoing(last)?last:slots.findIndex((_,i)=>ongoing(i))
}
