// Show the exact balance up to seven digits. Use local units for very
// large values on small badges, with the exact total on the dispenser.
export function badgeAmount(count){
  if(count<1e7)return String(count)
  const [unit,suffix]=count>=1e12?[1e12,'兆']:count>=1e8?[1e8,'億']:[1e4,'萬']
  const digits=count<100*unit?10:1
  return String(Math.floor(count/(unit/digits))/digits)+suffix
}
export function showBalance(button,count,atMachine=false){
  const amount=String(count)
  const label='代幣餘額 '+amount+' 枚'+(atMachine?'':'，去免費取幣')
  button.querySelector('b').textContent=badgeAmount(count)
  button.dataset.digits=String(Math.min(7,amount.length))
  button.setAttribute('aria-label',label)
  button.title=label
}
export function creditState(book,station,state){
  if(state==='ready'){
    if(book.paid(station))return 'paid'
    return book.coins?'waiting':'empty'
  }
  // An old X lock and a new one both own the vertical leg of the turn.
  return ['right','aim','in'].includes(state)?'paid':'running'
}
export function deckTokens(book,station,state){
  const cabinet=document.querySelector('.machine')
  const wallet=document.getElementById('machineWallet')
  const coin=document.getElementById('coinSlot')
  const available=state==='ready'
  const condition=creditState(book,station,state)
  const paid=condition==='paid'
  cabinet.dataset.credit=condition
  wallet.disabled=!available&&state!=='aim'
  showBalance(wallet,book.coins,wallet.disabled)
  const text={empty:'去取幣',waiting:'投 1 枚',paid:'已投幣',running:'遊戲中'}[condition]
  document.getElementById('coinLabel').textContent=text
  coin.disabled=!available||paid
  coin.title=condition==='empty'?'去取幣機免費領取代幣':condition==='waiting'?'投 1 枚代幣開始一鋪':text
  coin.setAttribute('aria-label',coin.title)
  if(!available)return
  document.getElementById('x').disabled=!paid
  document.getElementById('status').textContent=paid?'撳住 ① 向右移，放手鎖定':
    book.coins?'撳中間投 1 枚開始':'每鋪 1 枚 · 撳中間免費取幣'
}
