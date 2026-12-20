// Six seasonal mon for the arcade's illuminated signs, shelf cards and
// prize bay. Rendered onto the sign materials only when stock changes.
import {CanvasTexture,SRGBColorSpace} from 'three'
import {prizes,companions} from './prizes.js'

export function print(w,h,paint) {
  const canvas=document.createElement('canvas')
  canvas.width=w
  canvas.height=h
  paint(canvas.getContext('2d'),w,h)
  const map=new CanvasTexture(canvas)
  map.colorSpace=SRGBColorSpace
  map.anisotropy=4
  return map
}

const tau=Math.PI*2
const fonts='"Yu Gothic","Hiragino Kaku Gothic ProN","Microsoft JhengHei",sans-serif'
export function mon(c,theme,x,y,r,ink='#fffcf0',accent=theme.dark){
  c.save()
  c.translate(x,y)
  c.scale(r/50,r/50)
  c.fillStyle=c.strokeStyle=ink
  c.lineWidth=3
  c.lineCap=c.lineJoin='round'
  const draw=path=>c.fill(new Path2D(path))
  function dot(x,y,r,color=ink){
    c.beginPath();c.arc(x,y,r,0,tau)
    c.fillStyle=color;c.fill()
    c.fillStyle=ink
  }
  switch(theme.motif){
    case '櫻':
      for(let k=0;k<5;k++){
        draw('M0 -5Q-24 -25 -6 -48L0 -41L6 -48Q24 -25 0 -5')
        dot(0,-15,3,accent)
        c.rotate(tau/5)
      }
      dot(0,0,6)
      break
    case '花':
      for(let k=0;k<12;k++){
        const y=k%2?-30:-37
        c.beginPath();c.moveTo(0,-13);c.lineTo(0,y+6);c.stroke()
        dot(0,y,k%2?3:4)
        if(k%2===0)dot(0,-47,2.3)
        c.rotate(tau/12)
      }
      dot(0,0,6)
      break
    case '朝':
      for(let k=0;k<5;k++){
        draw('M0 0L-30 -28Q-17 -51 2 -44Q20 -49 30 -28Z')
        c.rotate(tau/5)
      }
      c.fillStyle=accent
      for(let k=0;k<5;k++){
        draw('M-10 0Q0 -14 0 -37Q2 -14 10 0Z')
        c.rotate(tau/5)
      }
      dot(0,0,6)
      break
    case '藤':
      for(const s of [-1,1]){
        c.save();c.scale(s,1)
        draw('M1 -30Q19 -54 38 -32Q16 -16 1 -30')
        for(let i=0;i<4;i++){
          c.save()
          c.translate(0,-24+i*16);c.scale(1-.15*i,1-.12*i)
          draw('M3 0Q24 -2 27 18Q4 19 3 0')
          c.restore()
        }
        c.restore()
      }
      draw('M0 37Q10 43 0 51Q-10 43 0 37')
      break
    case '嵐':
      c.rotate(.39)
      c.stroke(new Path2D('M-6 49L-6 -46M-7 -18L23 -36M-7 21L-33 -3M-7 7L31 16'))
      for(const [x,y,a] of [[-5,-11,-.42],[-23,-17,1.4],[26,-29,.4],[13,-24,.8],[-24,11,-.32],[13,9,-.89],[32,16,-.12]]){
        c.save()
        c.translate(x,y);c.rotate(a)
        draw('M0 0Q12 9 0 30Q-8 13 0 0')
        c.restore()
      }
      break
    default:
      draw('M-2 19L-38 30L-29 15L-50 -2L-23 0L-35 -31L-11 -17L0 -51L10 -18L35 -31L23 0L50 -2L29 15L38 30L2 19L3 47L-3 47Z')
      c.strokeStyle=accent
      c.stroke(new Path2D('M0 14L0 -22M0 14L-16 -8M0 14L16 -8'))
  }
  c.restore()
}

export function waves(c,w,h,size,ink) {
  c.save()
  c.strokeStyle=ink;c.lineWidth=size/19
  for(let row=0;row<h/size*2+3;row++){
    const y=row*size*.5
    for(let x=-(row%2)*size;x<w+size;x+=2*size){
      c.beginPath()
      for(let n=0;n<4;n++){
        const r=size*(1-.166*n)
        c.moveTo(x-r,y)
        c.arc(x,y,r,Math.PI,tau)
      }
      c.stroke()
    }
  }
  c.restore()
}

export function pennant(theme) {
  return print(168,360,(c,w,h)=>{
    c.beginPath();c.moveTo(0,0);c.lineTo(w,0);c.lineTo(w,h);c.lineTo(w/2,h-39);c.lineTo(0,h);c.clip()
    c.fillStyle=theme.dark;c.fillRect(0,0,w,h)
    waves(c,w,h,33,'#fff6e327')
    c.strokeStyle='#fff3cf';c.lineWidth=4
    c.stroke(new Path2D('M9 0V344L84 309L159 344V0'))
    mon(c,theme,w/2,66,46)
    c.font='900 61px '+fonts;c.fillStyle='white';c.textAlign='center'
    c.fillText(theme.title[0],w/2,194)
    c.fillText(theme.title[1],w/2,270)
    const fold=c.createLinearGradient(0,0,w,0)
    for(const [v,s] of [[0,'#31122744'],[.17,'#ffffff32'],[.6,'#ffffff00'],[.85,'#310e2e33'],[1,'#fffffe44']])fold.addColorStop(v,s)
    c.fillStyle=fold;c.fillRect(0,0,w,h)
  })
}

export function hatchSign() {
  return print(768,168,(c,w,h)=>{
    const g=c.createLinearGradient(0,0,0,h)
    for(const [t,tint] of [[0,'#13071a7a'],[.06,'#fff5db42'],[.38,'#fff4e507'],[.95,'#190d2336'],[1,'#ffffff77']])g.addColorStop(t,tint)
    c.fillStyle=g;c.fillRect(0,0,w,h)
    c.fillStyle='#fffcf2';c.textAlign='center'
    c.font='1000 84px '+fonts
    c.fillText('景 品 取 出 口',384,93,496)
    c.font='900 42px Arial, sans-serif'
    c.fillText('P R I Z E   O U T',384,143)
    for(const x of [73,695]){
      c.save();c.translate(x,66)
      c.fill(new Path2D('M-30 0L0 22L30 0V15L0 37L-30 15ZM-30 -27L0 -5L30 -27V-12L0 10L-30 -12Z'))
      c.restore()
    }
  })
}

export function diffuser(theme) {
  return print(1024,352,(c,w,h)=>{
    // Frost sits low on the glass. The open top edge keeps the distant
    // arcade in view. Offset the motifs from the three plush silhouettes.
    const ink=c.createLinearGradient(0,0,0,h)
    for(const [v,t] of [[0,'#f8fdff00'],[.25,'#fffcfc30'],[.56,theme.wall+'d9'],[.88,theme.color],[1,theme.dark]])ink.addColorStop(v,t)
    c.fillStyle=ink;c.fillRect(0,0,w,h)
    c.globalCompositeOperation='source-atop'
    c.save()
    c.translate(0,175)
    waves(c,w,200,48,'#ffffff56')
    c.restore()
    for(const [x,y,r] of [[41,142,87],[208,115,27],[363,196,52],[663,154,63],[766,59,31],[982,183,96]]){
      c.globalAlpha=.7
      mon(c,theme,x,y,r,'#ffffff',theme.color)
    }
    c.globalAlpha=1
    for(let k=0;k<3;k++){
      c.strokeStyle=k===1?'#fff4b9':'#ffffff'
      c.lineWidth=k===2?8:2.7
      c.beginPath()
      c.moveTo(-12,257+k*9)
      c.bezierCurveTo(284,162+k*9,569,396+k*9,1048,183+k*9)
      c.stroke()
    }
  })
}

// The ceramic frit on the side glass is strongest near its sill. Do not
// draw crosshairs, graduations or light spots in the central viewing area.
export function sideFilm(theme) {
  return print(1024,128,(c,w,h)=>{
    const ink=c.createLinearGradient(0,0,0,h)
    ink.addColorStop(0,'#fffafa00');ink.addColorStop(.69,theme.wall+'77')
    ink.addColorStop(1,theme.color+'dd')
    c.fillStyle=ink;c.fillRect(0,0,w,h)
    c.globalCompositeOperation='source-atop'
    waves(c,w,h,32,'#fffdfab0')
    c.fillStyle='#ffffff';c.fillRect(0,113,w,5)
    c.fillStyle=theme.dark;c.fillRect(0,120,w,3)
    for(const x of [123,900])mon(c,theme,x,65,49,'#ffffff',theme.color)
  })
}

export function shelfStrip(theme,chosen) {
  return print(1536,64,(c,w,h)=>{
    const metal=c.createLinearGradient(0,0,0,h)
    for(const [v,t] of [[0,'#8993a1'],[.095,'#fbffff'],[.55,'#fafbff'],[.91,'#dae0e9'],[1,'#9daabe']])metal.addColorStop(v,t)
    c.fillStyle=metal;c.fillRect(0,0,w,h)
    const ids=companions(chosen)
    c.textAlign='center'
    for(let j=0;j<3;j++){
      const x=768+(j-1)*462, p=prizes[ids[j]]
      c.fillStyle=j===1?theme.dark:'#38404d'
      c.beginPath();c.roundRect(x-174,5,348,53,13);c.fill()
      c.font='900 39px Arial,sans-serif'
      c.fillStyle='#fffffb'
      c.fillText(p.title,x+24,46,239)
      c.fillStyle=theme.light
      c.beginPath();c.roundRect(x-165,10,55,42,8);c.fill()
      c.fillStyle='#2f3042';c.font='bold 32px Arial,sans-serif'
      c.fillText(String(ids[j]+1).padStart(2,'0'),x-138,43)
    }
    for(const x of [87,1449])mon(c,theme,x,32,25,theme.dark,'white')
  })
}
