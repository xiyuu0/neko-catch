import { prizes,defaultToys } from './prizes.js'

// Balance, stickers and tokens already in the six acceptors use one write.
// Physics journals and replays stay independent of the wallet.
export const counterKey='neko-catch.v1.counter'
export const defaultAmount=10
const valid=i=>Number.isInteger(i)&&i>=0&&i<prizes.length
const station=i=>Number.isInteger(i)&&i>=0&&i<defaultToys.length
function safeList(values,check=valid){
  return Array.isArray(values)?Array.from(new Set(values.filter(check))):[]
}
export function tokenAmount(text){
  const digits=String(text).trim().replace(/[０-９]/g,c=>String(c.charCodeAt(0)-0xff10))
  const n=Number(digits)
  return /^\d+$/.test(digits)&&Number.isSafeInteger(n)&&n>0?n:0
}

export function visitorBook(onError=()=>{},storage=()=>window.localStorage,random=Math.random){
  let stickers=[],wins=[],credits=[],coins=0,quiet=false
  let current,localOnly=false
  function reload(){
    if(localOnly)return false
    try{
      const raw=storage().getItem(counterKey)
      if(raw===current)return false
      const value=JSON.parse(raw)
      current=raw
      stickers=safeList(value?.stickers)
      wins=safeList(value?.wins)
      credits=safeList(value?.credits,station)
      coins=Number.isSafeInteger(value?.coins)&&value.coins>0?value.coins:0
      quiet=value?.quiet===true
      return true
    }catch{onError();return false}
  }
  reload()
  function save(){
    current=JSON.stringify({coins,credits,stickers,wins,quiet})
    try{storage().setItem(counterKey,current);localOnly=false}
    catch{localOnly=true;onError()}
  }
  return {
    reload,
    get coins(){return coins},
    get quiet(){return quiet},
    get stickers(){return stickers.slice()},
    get wins(){return wins.slice()},
    get complete(){return stickers.length===prizes.length},
    crowd(show){reload();quiet=!show;save()},
    exchange(n=defaultAmount){
      reload()
      if(!Number.isSafeInteger(n)||n<=0||!Number.isSafeInteger(coins+n))return 0
      coins+=n
      save()
      return n
    },
    paid(i){return credits.includes(i)},
    insert(i){
      reload()
      if(!station(i)||!coins||credits.includes(i))return false
      credits.push(i)
      coins--
      save()
      return true
    },
    // Until the first direction locks, leaving or reloading the cabinet
    // preserves its credit. The saved X lock then owns the rest of the turn.
    start(i){
      reload()
      const at=credits.indexOf(i)
      if(at<0)return false
      credits.splice(at,1)
      save()
      return true
    },
    draw(){
      reload()
      if(!coins||this.complete)return null
      const pool=prizes.map((_,i)=>i).filter(i=>!stickers.includes(i))
      const i=pool[Math.floor(random()*pool.length)]
      coins--
      stickers.push(i)
      save()
      return i
    },
    win(i){
      reload()
      if(!valid(i)||wins.includes(i))return false
      wins.push(i);save()
      return true
    }
  }
}
