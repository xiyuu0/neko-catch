import * as T from 'three'
import {fixture,print,type,paw,surface,glow,sign,red,berry,navy,cream,brass,pi} from './promenade-kit.js'

const wood=0x66343b,lacquer=0x391e33,gold=0xffc061
function shopWindow(c,w,h,cafe){
  const wall=c.createLinearGradient(0,0,0,h)
  wall.addColorStop(0,cafe?'#613342':'#8e3130')
  wall.addColorStop(.38,cafe?'#ffce84':'#ffb253')
  wall.addColorStop(1,'#68373c')
  c.fillStyle=wall;c.fillRect(0,0,w,h)
  for(let row=0;row<2;row++){
    const y=145+row*97
    c.fillStyle='#673248';c.fillRect(0,y,w,17)
    for(let i=0;i<21;i++){
      const x=8+i*36
      const size=28+16*Math.sin(i*4.5+row)
      c.fillStyle=['#914343','#56576b','#9b6161','#f5cca0','#ba5b40','#524749'][(i*5+row)%6]
      c.beginPath();c.roundRect(x,y-size,25,size,6);c.fill()
      c.fillRect(x+6,y-size-11,13,13)
      c.fillStyle='#ffdea2';c.fillRect(x+1,y-size*.68,23,size*.45)
    }
  }
  c.fillStyle='#4d2636';c.fillRect(0,302,w,103)
  c.fillStyle='#ffcc9a';c.fillRect(0,302,w,9)
  for(let i=0;i<5;i++){
    const x=27+165*i
    c.fillStyle='#643646';c.fillRect(x,367,11,95)
    c.fillStyle='#91303f';c.beginPath();c.roundRect(x-34,339,78,51,12);c.fill()
    c.fillStyle='#31192c';c.fillRect(x+3,0,3,84+i%2*46)
    const y=85+i%2*46
    const lamp=c.createRadialGradient(x,y,6,x,y,95)
    lamp.addColorStop(0,'#ffefaa');lamp.addColorStop(1,'#ffaa3300')
    c.fillStyle=lamp;c.fillRect(x-95,y-95,190,190)
    c.fillStyle='#fff2a1';c.beginPath();c.arc(x,y,23,0,pi,true);c.fill()
  }
  const reflection=c.createLinearGradient(0,h,w,0)
  for(const [t,a] of [[0,.25],[.35,.03],[.36,.28],[.41,.24],[.42,.05],[.7,.02],[.71,.15],[.73,0],[1,.19]])reflection.addColorStop(t,'rgba(255,245,216,'+a+')')
  c.fillStyle=reflection;c.fillRect(0,0,w,h)
}
function bowl(c){
  function oval(x,y,w,h,col,tilt=0){
    c.fillStyle=col;c.beginPath();c.ellipse(x,y,w,h,tilt,0,2*pi);c.fill()
  }
  c.fillStyle='#361f35';c.fillRect(0,0,320,445)
  c.strokeStyle='#ffd277';c.lineWidth=6;c.strokeRect(8,8,304,429)
  type(c,'本日限定',160,57,53,'#ffdb93')
  oval(160,257,120,86,'#ffa654')
  oval(160,243,135,87,'#fff0db')
  oval(160,227,121,75,'#c0511e')
  for(let i=0;i<13;i++)oval(105+Math.sin(i*3.96)*33,193+i*6,59,4,'#ffc669',.09*Math.sin(i))
  for(let i=0;i<3;i++){
    oval(183+i*28,250-12*i,31,28,'#ff9b7b')
    oval(183+i*28,250-12*i,19,16,'#bd563b')
  }
  oval(195,191,34,28,'#fff7cd',.3);oval(195,191,20,18,'#ff992c')
  for(let j=0;j<12;j++)oval(105+48*Math.sin(j*8.04),208+41*Math.cos(j*.91),9,4,'#56996c',j)
  c.strokeStyle='#fff9d5';c.lineWidth=7;c.lineCap='round'
  for(let i=-1;i<=1;i++){
    c.beginPath();c.moveTo(160+i*43,148)
    c.bezierCurveTo(120+i*43,120,197+i*43,120,160+i*43,95);c.stroke()
  }
  type(c,'ねこラーメン',160,383,42,'#fff1cd')
}
// Two neighbouring shop windows frame the door on wide screens and when
// leaning left or right. Their little objects are printed on the glass.
export function nightMarket(room){
  const facade=new T.Group()
  room.add(facade)
  const f=fixture(facade),{box,tube,solid}=f
  const lantern=new T.SphereGeometry(1,20,13).scale(.424,.701,.425)
  for(const side of [-1,1]){
    const cafe=side<0
    const x=side*11.628
    const cloth=cafe?0x27617a:berry,ivory=cafe?0xffdb93:0xffe0b5
    box(x,3.214,8.991,7.177,6.426,.69,wood)
    box(x,2.785,9.345,6.929,4.683,.172,lacquer)
    surface(facade,print(768,450,(c,w,h)=>shopWindow(c,w,h,cafe)),x,2.725,9.457,6.606,4.38)
    for(let j=-3;j<=3;j++)box(x+j*1.084,2.52,9.51,.092,4.454,.126,wood)
    box(x,2.425,9.511,6.668,.091,.143,wood)
    box(x,.368,9.494,7.106,.746,.16,lacquer)
    box(x,.754,9.576,7.078,.092,.167,gold)
    box(x,6.048,9.42,7.23,1.736,.57,cloth,false,.063)
    surface(facade,sign(cafe?'珈 琲  日 和':'麺 処  た ま',cafe?'#146373':'#992039','#ffe7b4',cafe?'K I S S A   B I Y O R I':'ら ー め ん   ・   餃 子',900,214),x,6.056,9.724,6.797,1.52)
    box(x,7.041,9.26,7.45,.142,1.095,lacquer)
    for(let j=-8;j<=8;j++){
      solid(new T.BoxGeometry(.43,.147,1.823).rotateX(.28),x+j*.43,4.956,9.938,cafe&&Math.abs(j)%2?ivory:cloth)
      box(x+j*.43,4.521,10.81,.43,.383,.102,cafe&&Math.abs(j)%2?ivory:cloth)
      tube(x+j*.43,4.282,10.826,.036,.06,brass,true)
    }
    if(!cafe){
      for(let j=-3;j<=3;j++){
        const a=x+j*.93
        box(a,4.093,9.875,.898,1.318,.047,red)
        const tile=print(160,200,c=>{
          c.fillStyle='#b41637';c.fillRect(0,0,160,200)
          if(Math.abs(j)<2)type(c,['麺','処','玉'][j+1],80,106,106,'#fff6cb')
          else paw(c,80,100,49,'#ffd699')
        })
        surface(facade,tile,a,4.094,9.91,.857,1.25)
      }
      for(const u of [-2.73,.906,2.73]){
        const a=x+u
        tube(a,4.2,10.469,.041,1.131,navy)
        solid(lantern.clone(),a,3.417,10.47,0xff5732,true)
        for(const h of [2.74,4.092])tube(a,h,10.47,.179,.097,lacquer)
        for(let j=-5;j<=5;j++)tube(a,3.417+.116*j,10.47,.428*Math.sqrt(1-(.116*j/.701)**2),.013,berry)
        glow(facade,a,3.483,10.792,2.136,2.8,0xff9031,.67)
        surface(facade,print(152,172,c=>type(c,'麺',76,88,115,'#511e34')),a,3.436,10.915,.523,.581)
      }
    }
    for(let j=-2;j<=2;j++){
      const u=x+j*1.177
      tube(u,5.28,9.834,.064,.08,cream,true)
      glow(facade,u,5.28,9.834,.88,.66,0xffb66f,.61)
    }
    for(let j=0;j<4;j++){
      const pos=side*(16.55+j*3.08)
      box(pos,7.47,8.195,3.085,14.94,1.27,j%2?navy:0x383150)
      for(let k=0;k<6;k++)box(pos,1.83+k*2.416,8.863,2.548,1.78,.162,((j+k)%3)?0x474364:0xf29b77,true)
    }
  }
  for(const side of [-1,1]){
    box(8.208+side*.721,1.359,11.11,.102,2.718,.231,wood)
    solid(new T.BoxGeometry(.107,2.82,.14).rotateX(.333),8.208+side*.721,1.341,10.68,wood)
  }
  box(8.208,1.59,11.113,1.625,2.358,.216,wood,false,.055)
  surface(facade,print(320,445,bowl),8.208,1.59,11.236,1.471,2.138)
  f.done()
  return facade
}
