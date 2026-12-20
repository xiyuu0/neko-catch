import { branch, flower } from './sakura.js'

// Paint static scenery once. Separate artwork from the WebGL camera and physics
// so changing the viewport never changes a play or moves a hanging lantern.
const tau=Math.PI*2
const paperGold='#ffda91'
const roof='#221e43'
const shade='#171735'

function gradient(c,y,h,colors) {
  const g=c.createLinearGradient(0,y,0,y+h)
  colors.forEach((s,i)=>g.addColorStop(i/(colors.length-1),s))
  return g
}
function disc(c,x,y,r,color) {
  c.fillStyle=color
  c.beginPath()
  c.arc(x,y,r,0,tau)
  c.fill()
}
function halo(c,x,y,r,color) {
  const g=c.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,color)
  g.addColorStop(1,color.slice(0,7)+'00')
  c.fillStyle=g
  c.fillRect(x-r,y-r,2*r,2*r)
}
function line(c,x,y,u,v,width,color) {
  c.strokeStyle=color
  c.lineWidth=width
  c.beginPath()
  c.moveTo(x,y)
  c.lineTo(u,v)
  c.stroke()
}
const eveningTints=[
  ['#0f143c','#13245a','#293a78','#785293','#f18b95'],
  ['#160f34','#331946','#78354f','#b55045','#ffae59'],
  ['#071c4c','#0c356e','#186096','#349fc8','#97d9e8'],
  ['#1f0e3b','#412069','#69429a','#a861cf','#ffafe1'],
  ['#071533','#0d344a','#0e6a67','#238a82','#86efd6']
]
function stars(c,w,h,night=0) {
  c.fillStyle=gradient(c,0,h,eveningTints[night])
  c.fillRect(0,0,w,h)
  halo(c,w*.16,h*.77,h*.64,'#1776b746')
  halo(c,w*.91,h*.6,h*.57,'#af489744')
  for(let i=0;i<w*.19;i++) {
    const x=(i*197.5+19*Math.cos(i*5))%w,y=(i*117.9+45*Math.sin(i*2))%h
    const r=i%9===0?2.25:.5+(i%4)*.26
    const tint=i%3?'#ffe9c4':'#b6e5ff'
    if(i%9===0) {
      halo(c,x,y,13,'#ffe5a365')
      line(c,x-4,y,x+4,y,.9,tint)
      line(c,x,y-6,x,y+6,.9,tint)
    }
    disc(c,x,y,r,tint)
  }
}
function hills(c,w,h) {
  for(let k=0;k<3;k++){
    c.fillStyle=['#535394','#3a3a72','#262750'][k]
    c.beginPath()
    c.moveTo(0,h)
    for(let x=0;x<=w+8;x+=8) {
      const y=h*(.793+.048*k)+Math.sin(x*.021+k*9)*14+Math.cos(x*.01+k*3)*27+Math.sin(x*.23)*2
      c.lineTo(x,y)
    }
    c.lineTo(w,h)
    c.fill()
  }
}
function moon(c,x,y,r) {
  halo(c,x,y,r*3.8,'#ffcea467')
  halo(c,x,y,r*1.55,'#ffe7b991')
  disc(c,x,y,r,gradient(c,y-r,r*2,['#ffffe7','#ffefbf','#ffc58d']))
  for(const [u,v,d] of [[-.67,-.18,.14],[-.38,-.53,.25],[-.08,-.77,.12],[.47,.35,.22],[.75,.12,.077]]) {
    disc(c,x+u*r,y+v*r,d*r,'#f6b38730')
  }
  c.save()
  c.lineCap='round'
  for(const [u,v,len] of [[-1.77,.35,1.05],[-1.31,.51,.96],[.56,-.18,1.04],[.94,-.31,1.03]]){
    line(c,x+u*r,y+v*r,x+(u+len)*r,y+v*r,r*.065,'#ffd5cc80')
  }
  c.restore()
}

function pagoda(c,x,y,h) {
  c.save()
  c.translate(x,y)
  c.scale(h/270,h/270)
  line(c,0,-268,0,-209,3,shade)
  for(let j=0;j<7;j++)line(c,-3-j*.5,-253+4*j,3+j*.5,-253+4*j,2,shade)
  disc(c,0,-263,2.7,paperGold)
  for(let i=0;i<5;i++) {
    const w=52+i*7, top=-193+38*i
    c.fillStyle='#482b52'
    c.fillRect(-w*.6,top,w*1.2,46)
    for(let j=-3;j<=3;j++) {
      c.fillStyle=j%2?'#ffa15e':'#ffe095'
      c.fillRect(j*w*.147-w*.048,top+13,w*.092,11)
    }
    c.fillStyle=shade
    c.beginPath()
    c.moveTo(-w,top-4)
    c.quadraticCurveTo(-w*.45,top-2,0,top-(i===0?33:23))
    c.quadraticCurveTo(w*.45,top-2,w,top-4)
    c.lineTo(.9*w,top+5)
    c.quadraticCurveTo(0,top+13,-w*.9,top+5)
    c.closePath()
    c.fill()
    c.lineWidth=1.9
    c.strokeStyle='#a6566d'
    c.stroke()
    line(c,-w*.81,top+10,w*.81,top+10,3,'#ac3c53')
    for(const s of [-1,1]) {
      disc(c,s*w*.83,top+10,3,paperGold)
      halo(c,s*w*.83,top+10,11,'#ff804677')
    }
    halo(c,0,top+19,w*.61,'#ff976032')
  }
  c.restore()
}
function town(c,w,y) {
  c.fillStyle=roof
  c.fillRect(0,y-14,w,18)
  for(let i=0; i<w/54+2; i++) {
    const x=i*54-15, dy=y-25-(i*19)%29
    c.fillStyle=i%3?shade:roof
    c.fillRect(x,dy,54,y-dy)
    c.beginPath()
    c.moveTo(x-8,dy+4)
    c.lineTo(x+5,dy-14)
    c.lineTo(x+43,dy-14)
    c.lineTo(x+62,dy+4)
    c.fill()
    line(c,x,dy+6,x+54,dy+6,2,'#b54665')
    for(let j=0;j<5;j++) {
      c.fillStyle=['#ffa261','#ffe399','#fa5a54','#ffaf80'][(i+j)%4]
      c.fillRect(x+5+9*j,dy+9,6,9)
    }
    halo(c,x+27,dy+14,34,'#ff806754')
    disc(c,x+4,dy+10,3,paperGold)
  }
}
function petals(c,x,y,w,h,count,scale) {
  for(let i=1;i<=count;i++) {
    c.save()
    const a=i*137.19
    const u=(Math.sin(a)*736.7)%1,v=(Math.cos(a)*233.1)%1
    c.translate(x+w*Math.abs(u),y+h*Math.abs(v))
    c.rotate(a)
    const s=(.52+(i%7)*.17)*scale
    c.scale(s,s)
    c.fillStyle=['#ffcce8e0','#ffc4e8a5','#ff9dca96','#ffecdcc4'][i%4]
    c.beginPath()
    c.moveTo(-6,0)
    c.bezierCurveTo(-3,-4,3,-4,6,-1)
    c.lineTo(4,0)
    c.lineTo(6,1)
    c.quadraticCurveTo(0,5,-6,0)
    c.fill()
    c.restore()
  }
}

function lantern(c,x,y,s,cordTop) {
  line(c,x,cordTop,x,y,Math.max(1.7,s*3),'#281630')
  c.save()
  c.translate(x,y)
  c.scale(s,s)
  halo(c,0,4,125,'#ff8e426d')
  halo(c,0,0,72,'#ff924e66')
  line(c,0,42,0,70,2,paperGold)
  c.fillStyle='#ff9559'
  c.fillRect(-3.5,64,7,18)
  disc(c,0,64,4.5,paperGold)
  c.save()
  c.beginPath()
  c.ellipse(0,0,39,49,0,0,tau)
  c.clip()
  const light=c.createRadialGradient(0,6,5,0,4,49)
  light.addColorStop(0,'#fff6b7')
  light.addColorStop(.45,'#ffb84e')
  light.addColorStop(.77,'#ff6940')
  light.addColorStop(1,'#c4264c')
  c.fillStyle=light
  c.fillRect(-42,-50,84,100)
  for(let j=-7;j<=7;j++) {
    c.beginPath()
    c.moveTo(-39,j*5.65)
    c.quadraticCurveTo(0,j*7.4+2,39,j*5.65)
    c.lineWidth=1.14
    c.strokeStyle='#a72a386a'
    c.stroke()
  }
  c.restore()
  for(const d of [-1,1]) {
    c.fillStyle=shade
    c.fillRect(-19,43*d-4,38,9)
    c.fillStyle='#bb6151'
    c.fillRect(-18,41*d-1,36,2)
  }
  flower(c,0,2,16,.18)
  c.restore()
}

// Each cabinet has its own festival panel. The layers remain on the back
// board so there is no particle effect or marker following the moving claw.
function garden(c,motif) {
  if(motif==='花') {
    for(const [x,y,r,col] of [[343,398,137,'#ffe2a1'],[736,296,86,'#ff96bb'],[508,226,94,'#fcaf76']]) {
      halo(c,x,y,r*1.45,col+'31')
      for(let i=0;i<34;i++){
        const a=i*tau/34,len=(.78+.15*Math.sin(i*23))*r
        for(let j=1;j<11;j++) {
          const u=j/11
          disc(c,x+len*u*Math.cos(a),y+len*u*Math.sin(a)+u**3*15,1.35+u*1.13,col+(j<5?'70':'d8'))
        }
      }
    }
  }
  if(motif==='朝') {
    for(const [x,y,r] of [[140,317,63],[217,414,42],[789,335,63],[908,376,47],[286,261,55],[710,207,48]]) {
      c.save()
      c.translate(x,y)
      for(let j=0;j<5;j++){
        c.rotate(tau/5)
        disc(c,0,-r*.48,r*.47,j%2?'#7663d4':'#498ae0')
        disc(c,0,-r*.48,r*.38,'#98c7ff90')
        line(c,0,0,0,-.8*r,3,'#ecedff')
      }
      halo(c,0,0,r*.68,'#f0fffff3')
      disc(c,0,0,9,'#ffdf94')
      c.restore()
    }
  }
  if(motif==='藤') {
    for(const sign of [-1,1])for(let i=0;i<24;i++) {
      const x=512+sign*(143+14*i), start=200+34*Math.sin(i*2.7)
      const count=7+Math.floor((7+7*Math.sin(i*5.2+sign))*(1+i/40))
      line(c,x,start,x,start+count*10,2,'#598184')
      for(let j=0;j<count;j++) {
        const y=start+j*10,r=12*(1-j/count)+5
        disc(c,x+Math.cos(j*3)*r*.52,y,r,['#7356bd','#a383ff','#cca2f7','#efcbff'][(i+j)%4])
        disc(c,x+Math.cos(j*3)*r*.52,y-3,r*.46,'#ead4ff77')
      }
    }
  }
  if(motif==='嵐'){
    for(let i=0;i<380;i++){
      const side=i%2?1:-1,x=512+side*(173+(i*61)%362)
      const y=201+Math.abs(x-512)*.4+Math.cos(i*48)*63+Math.sin(i*21)*34
      c.save()
      c.translate(x,y)
      c.rotate(i*2.34)
      c.fillStyle=['#44b499','#65cfba','#a8e7b5','#3f9486','#428193'][i%5]
      c.beginPath()
      c.ellipse(0,0,7,15,0,0,tau)
      c.fill()
      line(c,0,-4,0,15,1.5,'#e2ffd479')
      c.restore()
    }
  }
}

export function mural(c,front,motif) {
  stars(c,1024,772)
  c.fillStyle=gradient(c,772,252,['#312957','#171738'])
  c.fillRect(0,772,1024,252)
  if(front)moon(c,626,465,61)
  hills(c,1024,770)
  pagoda(c,front?767:338,717,front?204:180)
  town(c,1024,767)
  branch(c,30,front?346:314,front?354:420,1,16)
  branch(c,1011,front?335:370,front?359:380,-1,33)
  if(front) {
    branch(c,994,116,457,-1,8)
    branch(c,15,74,378,1,5)
  } else {
    lantern(c,293,448,.67,240)
    lantern(c,744,490,.88,320)
    lantern(c,846,421,.54,330)
  }
  if(front)garden(c,motif)
  petals(c,73,160,879,505,51,.87)
}

// Spherical paper shade, lit from within. The caps and silk tassel are separate meshes.
export function paperLamp(c) {
  c.fillStyle=gradient(c,0,256,['#b82b45','#ff6042','#ffbf55','#ffe995','#ffbe54','#fa5640','#bd2b46'])
  c.fillRect(0,0,512,256)
  for(let y=0;y<256;y+=13){
    line(c,0,y,512,y,2,'#a3323166')
    line(c,0,y+2,512,y+2,.8,'#fff9cc66')
  }
  for(let i=0;i<512;i+=32)line(c,i,0,i,256,.85,'#82243c35')
  for(const x of [128,384])flower(c,x,126,34,0)
}

function water(c,w,top,h) {
  c.fillStyle=gradient(c,top,h,['#55386a','#253266','#111739'])
  c.fillRect(0,top,w,h)
  for(let i=0;i<w/8;i++){
    const x=i*8
    const len=h*(.24+.7*Math.abs(Math.sin(i*42)))
    c.fillStyle=gradient(c,top,len,['#ffb24d77','#ff617f47','#ffbed200'])
    c.fillRect(x,top,i%5+1,len)
  }
  for (let i=0;i<w*1.7;i++) {
    const x=(i*47.39)%w,v=Math.abs(Math.sin(i*41.23))**1.5
    line(c,x,top+v*h,x+4+v*9+(i%17),top+v*h,i%3+1,['#101942b0','#1e2452ad','#978ad24d','#ffc0a85d'][i%4])
  }
}
function bridge(c,x,y,w) {
  const rise=t=>.122*w*(1-t*t)
  for (const [offset,weight,color] of [[10,21,'#221932'],[0,12,'#a43755'],[-6,2,'#ff996d'],[-28,4,'#ce4053'],[-31,1.7,'#ff9a68']]){
    c.beginPath()
    for(let i=-60;i<=60;i++)c.lineTo(x+i*w/120,y-rise(i/60)+offset)
    c.lineWidth=weight
    c.strokeStyle=color
    c.stroke()
  }
  for(let i=-9;i<=9;i++) {
    const u=x+i*w/18,v=y-rise(i/9)
    line(c,u,v-36,u,v-4,4.4,'#af3b4e')
    if(i%3===0) {
      line(c,u,v-60,u,v-6,6,'#632342')
      c.fillStyle=paperGold
      c.fillRect(u-6,v-66,12,15)
      halo(c,u,v-59,27,'#ff925c88')
      line(c,u-9,v-67,u+9,v-67,4,shade)
    }
  }
}

export function festivalSky(canvas) {
  let w=0,h=0,night=0
  function paint(){
    const width=canvas.clientWidth,height=canvas.clientHeight
    if(!width || !height || (w===width && h===height))return
    w=width
    h=height
    // On a phone only a thin strip outside the cabinet is visible.
    if(w<680){
      canvas.width=1
      canvas.height=1
      return
    }
    const scale=Math.min(1.5,devicePixelRatio,2200/w,1560/h)
    canvas.width=Math.ceil(w*scale)
    canvas.height=Math.ceil(h*scale)
    const c=canvas.getContext('2d')
    const W=900*w/h, H=900, shore=686
    c.scale(canvas.width/W,canvas.height/H)
    stars(c,W,shore,night)
    hills(c,W,shore)
    if(w<680)return
    pagoda(c,Math.min(W*.114,Math.max(48,(W-730)/4)),shore-5,242)
    town(c,W,shore)
    water(c,W,shore,H-shore)
    bridge(c,W-130,shore+91,528)
    for (const s of [1,-1]) {
      const edge=s>0?0:W
      branch(c,edge-s*12,-3,502,s,s>0?30:54)
      branch(c,edge-s*10,s>0?105:84,s>0?256:312,s,s>0?75:93)
      for(const [x,y,r] of (s>0?[[54,257,.87],[151,168,.53],[237,226,.72]]:[[74,187,.75],[193,277,1.04],[306,177,.55]])) {
        lantern(c,edge+s*x,y,r,4)
      }
      c.save()
      c.translate(edge,H+20)
      c.scale(1,-1)
      branch(c,0,0,s>0?325:256,s,s>0?15:4)
      c.restore()
    }
    petals(c,0,85,W,814,Math.floor(W/12),1.3)
    for(let i=0;i<W/10;i++){
      const x=(i*119.12)%W,y=139+(i*133.4)%650
      halo(c,x,y,9+(i%12),'#ff995634')
      disc(c,x,y,1+i%3,'#ffdf9d9c')
    }
  }
  new ResizeObserver(paint).observe(canvas)
  paint()
  return index=>{
    if(index===night)return
    night=index
    w=0
    paint()
  }
}
