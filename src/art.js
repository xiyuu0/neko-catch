import * as T from 'three'
import { mural, paperLamp } from './festival.js'

export { prizes } from './prizes.js'


function paper(w,h) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  return canvas.getContext('2d')
}
function print(ctx) {
  const texture = new T.CanvasTexture(ctx.canvas)
  texture.colorSpace = T.SRGBColorSpace
  texture.anisotropy = 4
  return texture
}
function fade(ctx, colors) {
  const gradient = ctx.createLinearGradient(0,0,0,ctx.canvas.height)
  colors.forEach((c,i) => gradient.addColorStop(i/(colors.length-1), c))
  ctx.fillStyle = gradient
  ctx.fillRect(0,0,ctx.canvas.width,ctx.canvas.height)
}
function circle(c, x, y, r, color) {
  c.fillStyle = color
  c.beginPath()
  c.arc(x,y,r,0,2*Math.PI)
  c.fill()
}
function star(c,x,y,r,color,points=4) {
  c.save()
  c.translate(x,y)
  c.lineJoin = 'round'
  c.lineWidth = r*.22
  c.beginPath()
  for (let i=0; i<points*2;i++) {
    const a = Math.PI*i/points, s = r * (i%2===0 ? .88 : .38)
    c.lineTo(s*Math.sin(a), -s*Math.cos(a))
  }
  c.closePath()
  c.fillStyle = c.strokeStyle = color
  c.stroke()
  c.fill()
  c.restore()
}
const murals=new Map()
export function wallArt(front=true,motif='櫻') {
  const id=front?motif:'side'
  if(!murals.has(id)){
    const size=motif==='櫻'?1024:768
    const c=paper(size,size)
    c.scale(size/1024,size/1024)
    mural(c,front,motif)
    murals.set(id,print(c))
  }
  return murals.get(id)
}

export function lampArt() {
  const c=paper(512,256)
  paperLamp(c)
  return print(c)
}

export function binArt() {
  const c=paper(512,512)
  const g=c.createRadialGradient(256,205,15,256,205,344)
  g.addColorStop(0,'#444756')
  g.addColorStop(.59,'#343647')
  g.addColorStop(1,'#111624')
  c.fillStyle=g
  c.fillRect(0,0,512,512)
  // Perforated dark rubber. The brushed threshold and felt stay fixed
  // under both rails, independent of the grapple's position.
  for(let row=0;row<38;row++){
    for(let x=42+row%2*6;x<472;x+=12){
      const y=74+row*10
      c.beginPath();c.arc(x,y+1,2.3,0,Math.PI*2);c.fillStyle='#b2c9e426';c.fill()
      c.beginPath();c.arc(x,y,2.2,0,Math.PI*2);c.fillStyle='#09092263';c.fill()
    }
  }
  for(const side of [-1,1]){
    const x=256+side*191
    const strip=c.createLinearGradient(x-62,0,x+62,0)
    for(const [t,col] of [[0,'#efdaed00'],[.43,'#ffecd820'],[.5,'#fff0db84'],[.57,'#ffecd820'],[1,'#efdaed00']])strip.addColorStop(t,col)
    c.fillStyle=strip
    c.fillRect(x-62,0,124,512)
  }
  return print(c)
}

export function chuteArt() {
  const c=paper(1024,256)
  fade(c,['#54545c','#3b3d45','#22232d'])
  c.lineWidth=9
  c.lineCap=c.lineJoin='round'
  c.font='bold 33px "Yu Gothic","Microsoft JhengHei",sans-serif'
  c.textAlign='center'
  c.fillStyle='#fff2d0'
  c.fillText('景品取出口',512,100)
  for(const x of [411,613])for(const y of [71,89]){
    c.beginPath();c.moveTo(x-10,y);c.lineTo(x,y+7);c.lineTo(x+10,y)
    c.strokeStyle='#fff3ba';c.lineWidth=5;c.stroke()
  }
  for (const x of [60,80,100,924,944,964]) {
    c.beginPath()
    c.moveTo(x,55)
    c.lineTo(x,125)
    c.strokeStyle='#151633'
    c.lineWidth=10
    c.stroke()
  }
  return print(c)
}
export function panelArt(side=false) {
  const c = paper(1024,128)
  c.fillStyle = side ? '#ffb4bb' : '#fff0c3'
  c.fillRect(0,0,1024,128)
  for(let i=-1;i<22;i++) {
    const x = i*54
    c.fillStyle = side?'#fff8e9':'#ffdd87'
    c.beginPath()
    c.moveTo(x,0)
    c.lineTo(x+26,0)
    c.lineTo(x-28,128)
    c.lineTo(x-54,128)
    c.fill()
  }
  if (!side) {
    c.fillStyle = '#fff9e8'
    c.beginPath()
    c.roundRect(180,8,664,112,56)
    c.fill()
    for(const x of [254,383,512,641,770]) star(c,x,65,40,'#ff8e97',5)
  }
  return print(c)
}

export function portrait(renderer, kitten) {
  const scene = new T.Scene()
  const camera = new T.OrthographicCamera(-.53,.53,.53,-.53,.1,15)
  camera.position.set(.36,.94,4)
  camera.lookAt(0,.5,0)
  const sun = new T.DirectionalLight(0xfff5ee,2.2)
  sun.position.set(-3,5,4)
  scene.add(new T.HemisphereLight(0xfffaff,0xffded5,1.88),sun,kitten.clone())
  renderer.render(scene,camera)
  const c = paper(512,512)
  c.drawImage(renderer.domElement,0,0,512,512)
  return c.canvas
}

// A painted studio reflection keeps the stainless rails legible at phone sizes.
export function metalArt() {
  const c = paper(128,256)
  fade(c,['#314057','#7489a1','#cce7f6','#f7ffff','#fff','#c3deee','#899ab5','#3c485b','#65788a','#d5edff','#ffffff','#9ab3c4','#455570'])
  for(const x of [12,63,113]) {
    const shine=c.createLinearGradient(x-16,0,x+16,0)
    shine.addColorStop(0,'#fff0')
    shine.addColorStop(.5,x===63?'#fff5':'#fff9')
    shine.addColorStop(1,'#fff0')
    c.fillStyle=shine
    c.fillRect(x-16,0,32,256)
  }
  return print(c)
}

// Reflection cards for the lacquered carriage and plastic fairings.
export function studioArt() {
  const c=paper(512,256)
  fade(c,['#353847','#aab5d0','#d5d3d3','#685a67','#dac3c5'])
  // Ceiling baffles and paired fluorescent tubes reflected in the enamel.
  for(let i=0;i<8;i++){
    const x=64*i
    c.fillStyle='#373340'
    c.fillRect(x,14,54,47)
    c.fillStyle=i%2?'#ffece5':'#e6fbff'
    for(const y of [36,46])c.fillRect(x+3,y,49,6)
    c.fillStyle=i%2?'#ffb3d0':'#95e6ef'
    c.fillRect(x+50,84,8,75)
    c.fillStyle='#403d4d'
    c.fillRect(x+61,78,3,82)
  }
  for(const [x,y,w,h] of [[3,65,32,80],[103,65,92,22],[232,58,21,74],[318,68,26,70],[406,68,41,37],[67,166,310,12]]) {
    c.fillStyle='#fffdf8'
    c.fillRect(x,y,w,h)
  }
  const tex=print(c)
  tex.mapping=T.EquirectangularReflectionMapping
  return tex
}

export function shadowArt(tint) {
  const c = paper(128,128)
  const g = c.createRadialGradient(64,64,0,64,64,64)
  g.addColorStop(0,(tint || '#1a4574')+'aa')
  g.addColorStop(.48,(tint || '#104b6a')+'66')
  g.addColorStop(1,(tint || '#235075')+'00')
  c.fillStyle = g
  c.fillRect(0,0,128,128)
  return print(c)
}

// A seigaiha lining in the lower bay and a lit badge on its front edge.
export function trayArt(sign=false) {
  const c=paper(1024,sign?192:512)
  fade(c,sign?['#ff99a5','#ee507c','#ab3864']:['#3c3869','#615888','#3e3b6a'])
  if(sign) {
    c.lineWidth=5
    c.strokeStyle='#ffefae'
    c.beginPath()
    c.roundRect(11,10,1002,172,77)
    c.stroke()
    c.textAlign='center'
    c.font='1000 104px system-ui, sans-serif'
    c.fillStyle='#8f3258'
    c.fillText('PRIZE OUT',512,140)
    c.fillStyle='#fff8d5'
    c.fillText('PRIZE OUT',512,132)
    for(const x of [113,911])star(c,x,96,39,'#fff8c2',5)
  } else {
    for(let i=0;i<13;i++)for(let j=-1;j<9;j++){
      const x=j*128+(i%2)*64,y=i*48
      c.strokeStyle='#ffdee423'
      c.lineWidth=2
      for(const r of [64,54,44,34]) {
        c.beginPath()
        c.arc(x,y,r,Math.PI*1.22,Math.PI*1.78)
        c.stroke()
      }
      if((i*7+j*3)%5===0)star(c,x,y-20,6,'#ffd491aa')
    }
    for(const y of [9,18,494,503]) {
      c.fillStyle='#f6b691'
      c.fillRect(0,y,1024,3)
    }
  }
  return print(c)
}

export function rampArt() {
  const c=paper(1024,824)
  // Indigo lacquer, with a band of fine gold and scattered sakura inlay.
  fade(c,['#171733','#3b3266','#514278','#3c3968','#1f2346'])
  for(const side of [-1,1]) {
    const x=512+side*412
    const shine=c.createLinearGradient(x-105,0,x+105,0)
    shine.addColorStop(0,'#989eff00')
    shine.addColorStop(.5,'#bd9bff42')
    shine.addColorStop(1,'#989eff00')
    c.fillStyle=shine
    c.fillRect(x-105,0,210,824)
    for(let i=0;i<10;i++) {
      const y=65+79*i+(side===1?27:0)
      c.save()
      c.translate(512+side*(218+Math.cos(i*4.112)*37),y)
      c.rotate(i*2.15)
      const r=12+7*Math.sin(i*1.74)
      c.fillStyle=i%3?'#fabbdb4a':'#ffe2ac69'
      for(let j=0;j<5;j++) {
        c.rotate(2*Math.PI/5)
        c.beginPath()
        c.moveTo(0,0)
        c.quadraticCurveTo(-r*.81,-r*.66,-r*.26,-r)
        c.lineTo(0,-r*.82)
        c.lineTo(r*.26,-r)
        c.quadraticCurveTo(r*.81,-r*.66,0,0)
        c.fill()
      }
      c.restore()
    }
    for(let i=0;i<10;i++) {
      const tx=512+side*323,ty=37+i*81.3
      const halo=c.createRadialGradient(tx,ty,0,tx,ty,49)
      halo.addColorStop(0,i%2?'#ffbfd5bd':'#ffd370bd')
      halo.addColorStop(1,'#ffa27300')
      c.fillStyle=halo
      c.fillRect(tx-49,ty-49,98,98)
    }
  }
  return print(c)
}
export function lowerTrimArt() {
  const c=paper(1024,256)
  fade(c,['#ac677a','#ffb6b6','#ffddc6','#fff1d9','#ffe1d2'])
  c.fillStyle='#fff6d2'
  c.fillRect(0,22,1024,6)
  for(let i=-15;i<=15;i++) {
    const x=512+i*28
    if(Math.abs(i)<3)continue
    c.lineCap='round'
    c.lineWidth=9
    for(const [y,color] of [[68,'#fffadf'],[65,'#a45f72']]) {
      c.beginPath()
      c.moveTo(x,y)
      c.lineTo(x,y+73)
      c.strokeStyle=color
      c.stroke()
    }
  }
  for(const [y,color] of [[107,'#fff8dd'],[102,'#f08199']]) {
    circle(c,512,y,22,color)
    for(let i=-1.5;i<=1.5;i++)circle(c,512+i*23,y-39+7*i*i,9,color)
  }
  return print(c)
}
