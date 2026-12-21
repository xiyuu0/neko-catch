import { Machine } from './game.js'
import { classicBridge, bridges, previousBridges, v5Bridges, v9Bridges, v10Bridges, v11Bridges } from './bridges.js'
import { prizes, defaultToys } from './prizes.js'
import { cartons } from './boxes.js'
import { Replay } from './replay.js'
import { motionModel } from './hoist.js'

// Fixed-time controls make a compact record. Run them through a fresh world
// to recover the solver's contacts as well as the visible pose. No external
// input is passed to the physics engine's binary snapshot decoder.
const layouts={3:previousBridges,4:previousBridges,5:v5Bridges,7:v9Bridges,10:v10Bridges,11:v11Bridges,12:bridges}
// Up to seven previous sets of hardware can coexist with the active one.
const profileKeys=['alternate','reserve','archive','history','legacy','older','original']
const whole=(n,max)=>Number.isInteger(n)&&n>=0&&n<=max
const stopped=g=>g.state==='ready'||g.state==='won'
const hold=(g,axis,ticks,motion)=>{
  if(!g.press(axis))throw Error('Unexpected move')
  g.aimAt(ticks)
  g.release(axis,motion)
}

function replayTurn(g,turn,tape) {
  if(!turn||!whole(turn.x,400)||!whole(turn.z,400)||!whole(turn.choice,prizes.length-1)||!whole(turn.steps,7200))throw Error('Invalid move')
  hold(g,'x',turn.x)
  // Existing saves contain input ticks. Finish each saved grab under its
  // original contact rules. Further grabs keep this saved rack and material.
  const compatible=g.bridge.classic?[1,2]:g.bridge.generation===4?[3,4]:
    [g.defaultContactModel,...(g.bridge.previousContacts??[])]
  if(!compatible.includes(turn.model??1))throw Error('Unknown contact model')
  g.contactModel=turn.model??1
  // A previous run keeps the exact travel that produced its contact history.
  // A new grab gets the guided hoist even on a cabinet with older materials.
  if(turn.motion!==undefined&&turn.motion!==8&&turn.motion!==motionModel)throw Error('Unknown motion model')
  hold(g,'z',turn.z,turn.motion??7)
  tape?.record(g)
  for(let i=0;i<turn.steps;i++){
    if(stopped(g))throw Error('Invalid duration')
    g.step()
    tape?.record(g)
  }
  if(g.state!==turn.state)throw Error('Incompatible move')
}

export class Session {
  constructor(bridge,index) {
    this.game=new Machine(undefined,bridge)
    this.index=index
    this.layout=bridge
    this.choice=defaultToys[index]
    this.tape=new Replay()
    this.turns=[]
    this.lock=null
    this.savedProfiles=[]
  }
  get canReplay() {return !!this.last && stopped(this.last)}
  get legacy() {return this.game.bridge!==this.layout}
  // Old cabinets can open the current game in one tap even when several
  // versions already have progress. An empty slot represents a fresh run.
  get switches() {
    if(!this.legacy)return this.savedProfiles
    const current=this.savedProfiles.find(s=>s.version===this.layout.generation) ??
      this.savedProfiles.find(s=>!s.turns?.length && s.lock===null)
    return [current,...this.savedProfiles.filter(s=>s!==current)]
  }
  get alternate(){return this.switches[0]}
  get otherLegacy(){return this.switches[1]}
  get last() {return this.turns.at(-1)}
  release(axis) {
    const g=this.game, ticks=Math.min(400,g.ticks)
    if(!g.release(axis))return false
    if(axis==='x')this.lock=ticks
    else {
      this.turns.push({x:this.lock,z:ticks,choice:this.choice,state:g.state,steps:0,model:g.contactModel,motion:motionModel})
      this.lock=null
      this.tape.clear()
      this.tape.record(g)
    }
    return true
  }
  step() {
    const g=this.game
    if(stopped(g)||['aim','right','in'].includes(g.state))return
    g.step()
    const turn=this.last
    turn.steps++
    turn.state=g.state
    this.tape.record(g)
  }
  get canChangeBox(){
    return !this.legacy && this.game.state==='ready' && !this.turns.length
  }
  setBox(i) {
    if(!this.canChangeBox || !whole(i,cartons.length-1))return false
    if(this.game.boxIndex!==i)this.game.reset(i)
    return true
  }
  // Only the selected world is live. Validate the next one before disposing it.
  switchProfile(index=0){
    const target=this.switches[Number(index)]
    if(!target && (index||!this.legacy))return false
    const next=new Session(this.layout,this.index)
    try{
      if(target)next.restore(target)
      else{
        next.choice=this.choice
        if(!this.game.bridge.classic)next.setBox(this.game.boxIndex)
      }
      if(next.game.bridge.generation===this.game.bridge.generation)throw Error('Duplicate profile')
    }catch(error){
      next.game.world.free()
      throw error
    }
    next.savedProfiles=[this.record(),...this.savedProfiles.filter(s=>s!==target)]
    for(const key of ['onPhase','onContact','onRail','onMechanism'])next.game[key]=this.game[key]
    this.game.world.free()
    Object.assign(this,next)
    this.view=null
    return true
  }
  reset() {
    if(this.legacy&&this.alternate){
      // Finishing the old run must not overwrite the player's newer one.
      this.switchProfile()
      this.savedProfiles.shift()
      return
    }
    this.turns=[]
    this.tape.clear()
    this.lock=null
    const box=this.game.bridge.classic?this.layout.box:this.game.boxIndex
    this.game.bridge=this.layout
    this.game.reset(box)
  }
  // Earlier inputs are needed to restore the current box pose. Only the
  // latest turn gets a playback tape.
  record() {
    return {version:this.game.bridge.classic?2:this.game.bridge.generation,box:this.game.boxIndex,
      choice:this.choice,lock:this.lock,turns:this.turns}
  }
  pack(){
    const data=this.record()
    this.savedProfiles.forEach((p,i)=>{data[profileKeys[i]]=p})
    return data
  }
  restore(data) {
    if(!data)return
    if(!whole(data.choice,prizes.length-1)||!Array.isArray(data.turns)||data.turns.length>8192)throw Error('Invalid save')
    const {turns,choice,lock}=data
    if(Number.isInteger(data.version)&&(Object.hasOwn(layouts,data.version)||data.version===this.layout.generation)) {
      if(!whole(data.box,cartons.length-1))throw Error('Invalid carton')
      // Even the initial contact cache depends on rail spacing. Never replay
      // a recorded turn on different rails. An unused cabinet upgrades freely.
      const original=layouts[data.version]
      const bridge=original && (turns.length||lock!==null)?original[this.index]:this.layout
      if(this.game.bridge!==bridge || this.game.boxIndex!==data.box){
        this.game.bridge=bridge
        this.game.reset(data.box)
      }
    } else if(data.version===undefined||data.version===2) {
      if(turns.length||lock!==null){
        this.game.bridge=classicBridge(this.index)
        this.game.reset(0)
      }
    } else throw Error('Invalid journal version')
    for(let i=0;i<turns.length;i++)replayTurn(this.game,turns[i],i===turns.length-1?this.tape:null)
    if(lock!==null) {
      if(!whole(lock,400))throw Error('Invalid lock')
      hold(this.game,'x',lock)
    }
    this.choice=choice
    this.lock=lock
    this.turns=turns
    this.savedProfiles=profileKeys.map(k=>data[k]).filter(Boolean)
  }
}

// Isolate each cabinet so a second tab on a different machine or an invalid
// entry cannot replace all games. A blocked save must not stop play.
export function journal(onError=()=>{},storage=()=>window.localStorage,key='neko-catch.v1.') {
  function read(name){
    try {return JSON.parse(storage().getItem(key+name))}
    catch(error){onError(error);return null}
  }
  function write(name,data){
    try {storage().setItem(key+name,JSON.stringify(data));return true}
    catch(error){onError(error);return false}
  }
  return {
    load(bridge,index) {
      const session=new Session(bridge,index)
      try {session.restore(read('station.'+index))}
      catch(error){session.reset();onError(error)}
      return session
    },
    save(session){return write('station.'+session.index,session.pack())},
    preferences(){
      const p=read('preferences')
      return {
        station:whole(p?.station,bridges.length-1)?p.station:0,
        language:p?.language==='tw'?'tw':'hk',introSeen:p?.introSeen===true,
        quality:['high','balanced','eco'].includes(p?.quality)?p.quality:'balanced',
        camera:p?.camera==='manual'?'manual':'auto',
        lighting:['day','dusk','night'].includes(p?.lighting)?p.lighting:'day',
        fps:p?.fps===30?30:60, haptics:p?.haptics!==false,
        sound:p?.sound!==false, music:p?.music!==false, ambience:p?.ambience!==false
      }
    },
    configure(p){return write('preferences',p)}
  }
}
