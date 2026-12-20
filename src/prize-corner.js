import * as T from 'three'
import { sideZ,shelfX,shelfPosition } from './arcade-layout.js'
import { fixture, print, type, paw, surface, glow, sign, red, berry, navy, cream, brass, white, cyan, pi } from './promenade-kit.js'

const aqua=0x119caa,peach=0xffaec4,plum=0x3f2542
const {smoothstep:smooth}=T.MathUtils
const colors=[0xff3d6a,0x27d6d9,0xffb843,0x9a7be5,0x4684e7]
function pivot(parent,x,y,z,angle=0){
  const m=new T.Group()
  m.position.set(x,y,z);m.rotation.y=angle;parent.add(m)
  return m
}
function plate(parts,x,y,z,r,d,color,lit=false){
  parts.solid(new T.CylinderGeometry(r,r,d,32).rotateX(pi/2),x,y,z,color,lit)
}
function capsule(parts,x,y,z,r,col,tilt=0){
  for(const s of [-1,1]){
    const g=new T.SphereGeometry(r,14,6,0,2*pi,0,pi/2).rotateZ(tilt+(s<0?pi:0))
    parts.solid(g,x,y,z,s<0?col:white)
  }
  parts.solid(new T.CylinderGeometry(r*1.02,r*1.02,r*.157,14).rotateZ(tilt),x,y,z,col)
}
function glass(parent,x,y,z,w,h,opacity=.21){
  const map=print(192,256,(c,w,h)=>{
    const grad=c.createLinearGradient(0,0,w,h*.43)
    for(const [t,a] of [[0,.8],[.17,.05],[.27,.09],[.28,.96],[.33,.93],[.34,.09],[.36,.06],[.37,.78],[.38,.05],[.78,.01],[1,.58]])grad.addColorStop(t,'rgba(232,255,255,'+a+')')
    c.fillStyle=grad;c.fillRect(0,0,w,h)
    c.lineWidth=4;c.strokeStyle='white';c.strokeRect(3,3,w-6,h-6)
  })
  const pane=surface(parent,map,x,y,z,w,h)
  pane.material.opacity=opacity
  pane.renderOrder=4
}
function counter(room,assets,neon){
  const rear=pivot(room,0,0,-18.51)
  const f=fixture(rear),{box,tube,done}=f
  box(0,3.74,-.055,11.74,7.7,.38,berry)
  for(let i=-16;i<=16;i++)box(i*.35,3.63,.157,.058,7.25,.12,red)
  box(0,5.95,.48,8.75,1.86,.33,brass,false,.082)
  surface(rear,neon,0,5.95,.667,8.61,1.74)
  for(const side of [-1,1]){
    box(side*5.48,3.67,1.8,.33,7.66,4.12,berry)
    box(side*4.62,2.45,.49,1.39,4.83,.5,brass,false,.063)
    box(side*4.62,2.43,.78,1.22,4.55,.142,plum)
    for(let k=0;k<3;k++){
      box(side*4.62,1.01+k*1.4,.92,1.12,1.22,.13,peach,true)
      box(side*4.62,.39+k*1.4,1.05,1.21,.081,.48,cream)
      const index=k+(side===1?4:19)
      surface(rear,print(164,164,c=>c.drawImage(assets.toys.portraits[index],0,0,164,164)),side*4.62,1.01+k*1.4,1.13,1.12,1.12)
    }
    for(let k=0;k<4;k++){
      const x=side*(.456+k*.942)
      box(x,4.42,.338,.9,.978,.12,k%2?cream:berry,false,.046)
      surface(rear,print(112,112,c=>paw(c,56,56,36,k%2?'#d11f41':'#ffe4ae')),x,4.42,.409,.86,.86)
    }
    for(let k=0;k<3;k++){
      const x=side*(2.78+k*.325),y=3.78-(k%2)*.196
      tube(x,y*.5,.68,.122,y,k%2?brass:aqua)
      for(let n=0;n<5;n++)tube(x,.38+.66*n,.68,.138,.066,cream)
    }
    box(side*5.18,3.48,1.68,.136,6.96,.16,cream,true)
  }
  // Lacquered desk, bell and a card terminal.
  box(0,.843,2.52,5.79,1.63,1.12,berry,false,.138)
  box(0,.84,3.069,5.33,1.22,.101,red,false,.051)
  box(0,.198,3.111,5.52,.079,.08,brass,true)
  box(0,1.651,2.52,6.05,.207,1.29,brass,false,.062)
  box(0,1.739,2.52,6.12,.161,1.34,cream,false,.068)
  surface(rear,sign('景品カウンター','#ba123a','#fff4cd','N E K O   ·   S E R V I C E',860,217),0,.864,3.134,4.4,1.113)
  for(const x of [-2.46,2.46])for(let i=0;i<3;i++)plate(f,x,.516+.34*i,3.13,.065,.05,cream,true)
  box(-2.15,2.064,2.474,.89,.486,.586,navy,false,.056)
  box(-2.15,2.243,2.765,.784,.124,.038,cyan,true)
  box(-2.15,1.942,2.764,.562,.034,.012,brass)
  tube(-.36,1.865,2.94,.222,.086,navy)
  f.solid(new T.SphereGeometry(.199,22,8,0,2*pi,0,pi/2),-.36,1.898,2.94,brass)
  tube(-.36,2.114,2.94,.044,.075,navy)
  tube(-.36,2.167,2.94,.073,.041,cream)
  tube(1.35,1.894,2.48,.971,.16,red)
  tube(1.35,1.975,2.48,.929,.046,brass,true)
  glow(rear,1.35,3.07,1.10,3.92,3.63,0xffba75,.42)
  const cat=pivot(rear,1.35,2,2.47,-.23)
  cat.scale.setScalar(2.09)
  assets.toys.mount(cat,18)
  done()
  return cat
}
function tokens(root,parts,x){
  const {box}=parts
  box(x,2.217,0,1.684,4.41,1.567,0x145281,false,.122)
  box(x,2.34,.759,1.541,3.849,.17,0x189bc2,false,.061)
  box(x,3.738,.838,1.471,.951,.16,white,false,.055)
  surface(root,sign('取幣機','#063d77','#fff9d4','F R E E   M E D A L',480,264),x,3.731,.93,1.385,.801)
  box(x,2.635,.903,1.348,.965,.12,navy,false,.041)
  const meter=print(480,260,()=>{})
  surface(root,meter,x,2.64,.981,1.152,.651)
  let last=''
  function display(text){
    if(text===last)return
    last=text
    const c=meter.image.getContext('2d')
    const ink=text.startsWith('+')?'#ffe778':'#5ffaff'
    c.fillStyle='#141732';c.fillRect(0,0,480,260)
    c.strokeStyle=ink;c.lineWidth=4;c.strokeRect(10,10,460,240)
    type(c,text,240,108,Math.min(126,675/(text.length+1)),ink)
    type(c,'N E K O   M E D A L',240,204,38,ink)
    meter.needsUpdate=true
  }
  box(x,1.826,.934,1.29,.303,.242,cream,false,.043)
  box(x,1.822,1.064,1.01,.084,.037,navy)
  box(x,1.769,1.093,.938,.019,.016,cyan,true)
  box(x,1.10,.889,1.164,.766,.103,navy,false,.05)
  box(x,.789,1.031,1.243,.126,.479,0x96a5ce,false,.048)
  box(x,.89,1.26,1.243,.185,.051,0x819aba,false,.025)
  plate(parts,x+.55,2.022,.935,.096,.069,brass,true)
  for(let j=0;j<4;j++)box(x,.318+j*.061,.872,1.04,.022,.049,0x094b75)
  // Show a short cascade even for a very large custom withdrawal.
  // The meter carries the exact number without creating one mesh per token.
  const coins=[]
  for(let j=0;j<9;j++){
    const coin=pivot(root,x+[0,-1,1][j%3]*.301,1.42,1.05)
    const geometry=fixture(coin)
    plate(geometry,0,0,0,.139,.053,brass)
    plate(geometry,0,0,.031,.112,.012,0xffdf75,true)
    plate(geometry,0,0,.04,.058,.012,brass)
    geometry.done();coins.push(coin)
  }
  return {coins,display}
}
function gacha(root,parts,x,tone,index,assets){
  const {box}=parts
  box(x,1.01,0,1.711,2.025,1.727,tone,false,.149)
  box(x,1.061,.806,1.517,1.832,.183,white,false,.071)
  box(x,3.062,-.204,1.612,2.12,1.173,plum,false,.099)
  box(x,3.115,.399,1.559,2.104,.17,0xffdfd9,true)
  for(const a of [-1,1])box(x+.789*a,3.19,.778,.079,2.27,.139,cream,false,.035)
  box(x,4.251,0,1.736,.509,1.775,tone,false,.119)
  box(x,4.018,.783,1.655,.067,.199,cream,true)
  surface(root,sign(index?'にゃんこ':'カプセル',index?'#078e8f':'#e11b4b','#fffcdf'),x,4.259,.894,1.35,.389)
  surface(root,print(270,174,(c,w,h)=>{
    c.fillStyle=index?'#9cf3f7':'#ffb4ce';c.fillRect(0,0,w,h)
    for(let i=0;i<3;i++)c.drawImage(assets.toys.portraits[[5,2,3,19,0,1][index*3+i]],i*85-10,i%2?7:22,120,120)
    type(c,'N E K O   ★   2 5',w/2,h-23,24,'#6a2934')
  }),x,3.444,.548,1.456,.962)
  for(let row=0;row<3;row++){
    for(let j=0;j<5-row%2;j++){
      const px=x+(j-2+row%2*.5)*.294
      const py=2.196+row*.265+.026*Math.sin(4.12*j+index)
      capsule(parts,px,py,.695,.144,colors[(j+row*2+index)%5],Math.sin(j*4.7+row)*1.19)
    }
  }
  glass(root,x,3.011,.882,1.525,2.022,.42)
  plate(parts,x,1.339,.928,.468,.142,navy)
  plate(parts,x,1.339,1.002,.398,.128,tone)
  plate(parts,x,1.339,1.081,.303,.083,brass)
  plate(parts,x+.511,1.713,.984,.123,.057,0xa6afc4)
  box(x+.511,1.713,1.017,.023,.16,.019,plum)
  const handle=pivot(root,x,1.339,1.139),h=fixture(handle)
  h.box(0,0,0,.569,.174,.163,white,false,.079)
  h.done()
  box(x,.582,.942,1.096,.54,.14,navy,false,.069)
  box(x,.334,1.054,1.128,.094,.418,tone,false,.041)
  const ball=pivot(root,x,.62,1.109)
  const b=fixture(ball)
  capsule(b,0,0,0,.219,tone,-.409);b.done()
  return {handle,ball}
}
function caseOfToys(world,assets,slots){
  const shelf=pivot(world,shelfX,0,sideZ,-pi/2)
  const f=fixture(shelf),{box}=f
  box(0,.282,1.17,5.283,.557,1.67,berry,false,.083)
  box(0,.102,1.995,5.122,.062,.061,brass,true)
  box(0,2.645,0,5.469,5.29,1.562,0x811f49,false,.125)
  box(0,2.787,.757,5.149,4.602,.237,brass,false,.102)
  box(0,2.694,.857,4.962,4.138,.084,0xffc5d0,true)
  for(const x of [-2.563,2.563]){
    box(x,2.736,1.213,.184,4.326,.91,berry,false,.046)
    box(x,2.736,1.682,.036,4.234,.047,cream,true)
  }
  for(let j=0;j<3;j++){
    const y=.711+j*1.912
    box(0,y,1.216,5.142,.117,1.037,cream,false,.05)
    box(0,y-.1,1.744,5.06,.116,.033,brass)
    box(0,y-.151,1.605,4.873,.066,.081,white,true)
  }
  box(0,5.065,1.148,5.588,.852,1.29,red,false,.11)
  surface(shelf,sign('ぬいぐるみ','#ae103b','#fff5bd','P L U S H   G A L L E R Y',832,158),0,5.071,1.806,4.38,.778)
  for(let i=-7;i<=7;i++)plate(f,.335*i,.222,2.012,.045,.047,cream,true)
  const stock=slots.map((_,i)=>{
    const {x,y}=shelfPosition(i)
    f.tube(x,y+.053,1.368,.608,.112,berry)
    f.tube(x,y+.096,1.368,.61,.036,brass,true)
    const base=pivot(shelf,x,y+.11,1.359)
    base.scale.setScalar(1.418)
    box(x,y-.249,1.861,.712,.302,.334,brass,false,.034)
    surface(shelf,sign('0'+(i+1),'#751439','#ffefaf','',160,64),x,y-.249,2.038,.676,.272)
    return base
  })
  f.done()
  glass(shelf,0,2.6,1.998,5.002,3.879,.23)
  // At the entrance only the shelf end is visible. Its models share the
  // same shelf assets as the machines. Mount them once we turn to the case.
  let synced=false
  return {
    sync(){synced=false},
    pose(t,camera){
      const near=camera.position.z< -2.95
      if(near&&!synced){
        stock.forEach((base,i)=>assets.toys.mount(base,slots[i].choice))
        synced=true
      }
      stock.forEach((base,i)=>{
        base.visible=near
        base.rotation.y=.209*Math.sin(t*.6+i*1.27)-.176*(i%3-1)
      })
    }
  }
}
export function prizeCorner(room,world,assets,slots,neon){
  const cat=counter(room,assets,neon)
  const tokensWall=pivot(world,-4.575,0,sideZ,pi/2)
  const f=fixture(tokensWall)
  const {coins,display}=tokens(tokensWall,f,-1.806)
  const games=[gacha(tokensWall,f,0,red,0,assets),gacha(tokensWall,f,1.806,aqua,1,assets)]
  f.box(0,5.173,0,5.727,.902,1.78,brass,false,.126)
  surface(tokensWall,sign('ガチャガチャ','#ae123d','#fff3cb','N E K O   C A P S U L E',800,140),0,5.183,.899,5.53,.828)
  for(let j=-8;j<=8;j++)plate(f,j*.313,4.711,.727,.046,.148,white,true)
  f.done()
  const showcase=caseOfToys(world,assets,slots)
  return {
    sync:showcase.sync,
    draw(camera,t,animation){
      const {kind,progress:p,index}=animation
      cat.rotation.y=-.22+.137*Math.sin(t*.76)
      showcase.pose(t,camera)
      // The coin and capsule exit the actual slots, then settle in their trays.
      const n=animation.quantity
      display(kind==='tokens'?'+'+Math.floor(index*smooth(p,0,.88)):n===null?'FREE':n?'×'+n:'—')
      coins.forEach((coin,j)=>{
        const delay=j*.073
        coin.visible=kind==='tokens'&&j<index&&p>delay
        if(!coin.visible)return
        const row=Math.floor(j/3)
        const q=smooth(p-delay,0,.4)
        const bounce=q>.65?Math.sin(pi*(q-.65)/.35):0
        coin.position.y=1.389-(.416-.064*row)*q+.091*bounce
        coin.position.z=1.017+.088*q
        coin.rotation.set(-q*1.3,.134*Math.sin(j)*q,q*7+j)
      })
      games.forEach(({ball,handle},i)=>{
        const active=kind==='gacha'&&animation.handle===i
        handle.rotation.z=active?-pi*2*smooth(p,0,.62):0
        ball.visible=active&&p>.52
        if(ball.visible){
          const d=smooth(p,.52,.91)
          ball.position.y=.871-.269*d+.086*Math.abs(Math.sin(2*pi*d))
          ball.position.z=.894+.253*d
          ball.rotation.x=4.1*d
        }
      })
    }
  }
}
