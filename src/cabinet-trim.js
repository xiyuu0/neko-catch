import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { print, mon, waves } from './season.js'

const fonts='"Yu Gothic","Microsoft JhengHei",sans-serif'
const segments=[63,6,91,79,102,109,125,7,127,111]
const strokes=[[5,0,18,4],[23,4,4,16],[23,24,4,16],[5,40,18,4],[0,24,4,16],[0,4,4,16],[5,20,18,4]]

function digits(c,number){
  for(const digit of number){
    strokes.forEach(([x,y,w,h],i)=>{
      c.fillStyle=segments[+digit]&(1<<i)?'#ff825f':'#4b2c32'
      c.fillRect(x,y,w,h)
    })
    c.translate(34,0)
  }
}
// Preserve the actual round in the DOM for assistive technologies.
export function roundDisplay(element,round){
  const number=String(round).padStart(2,'0')
  if(element.dataset.round===number)return
  const plate=document.createElement('canvas')
  plate.width=number.length*34-6
  plate.height=44
  plate.setAttribute('aria-hidden','true')
  digits(plate.getContext('2d'),number)
  element.dataset.round=number
  element.textContent=number
  element.append(plate)
}

// Lit segments are painted only when a machine is revisited after a play.
function counter(c,round,theme){
  c.clearRect(0,342,307,72)
  const face=c.createLinearGradient(0,342,0,414)
  for(const [t,color] of [[0,'#7a7780'],[.07,'#120f1a'],[.42,'#38343d'],[.45,'#211c2a'],[.92,'#100e1e'],[1,'#d8d3d4']])face.addColorStop(t,color)
  c.fillStyle=face
  c.beginPath();c.roundRect(0,342,306,72,14);c.fill()
  c.fillStyle='#fff6ec';c.font='bold 25px Arial'
  c.fillText('PLAY',25,387)
  const number=String(round).padStart(2,'0')
  const scale=Math.min(1,158/(number.length*34))
  c.save()
  c.translate(192-number.length*17*scale,356)
  c.scale(scale,1)
  digits(c,number)
  c.restore()
  c.fillStyle=theme.color
  c.beginPath();c.arc(282,378,6,0,Math.PI*2);c.fill()
}

function artwork(theme,i,logo){
  return print(768,640,c=>{
    const g=c.createLinearGradient(0,0,670,345)
    g.addColorStop(0,theme.dark);g.addColorStop(.65,theme.color);g.addColorStop(1,theme.dark)
    c.fillStyle=g;c.fillRect(0,0,768,330)
    c.save()
    c.beginPath();c.rect(0,0,768,330);c.clip()
    waves(c,768,330,42,'#fff9e637')
    c.fillStyle='#fffdf8f8'
    c.fill(new Path2D('M-2 -2H620Q490 7 441 120Q355 307 -2 272Z'))
    c.fillStyle=theme.dark;c.font='900 42px '+fonts
    c.fillText(theme.title+'　0'+(i+1),54,192)
    c.drawImage(logo,28,35,389,94)
    c.fillStyle=theme.dark;c.beginPath();c.arc(598,161,138,0,Math.PI*2);c.fill()
    c.strokeStyle=theme.light;c.lineWidth=4;c.stroke()
    mon(c,theme,598,161,112)
    c.restore()

    // The top side insert and two illuminated button lenses occupy the
    // remaining rows of the same texture as the seasonal service door.
    c.fillStyle=theme.wall;c.fillRect(0,449,556,132)
    c.drawImage(logo,8,1+449,540,129)
    for(let k=0;k<2;k++){
      c.save()
      c.translate(610+106*k,516)
      c.fillStyle='#fffaf8'
      c.strokeStyle='#332236'
      c.lineWidth=5;c.lineJoin='round'
      if(k)c.rotate(-Math.PI/2)
      const arrow=new Path2D('M-40 -13H8V-34L44 0L8 34V13H-40Z')
      c.stroke(arrow);c.fill(arrow)
      c.restore()
    }
    c.fillStyle='#302b35';c.font='900 30px '+fonts
    c.fillText('コイン',332,383)
    c.fillText('返 却',332,427)
    c.fillStyle='#ffcc3b'
    c.fill(new Path2D('M488 396L520 344L552 396Z'))
    c.fillStyle='#342731';c.font='900 40px Arial';c.fillText('!',514,390)
    c.font='900 30px '+fonts;c.fillText('手をはさまない',559,384,202)
    c.fillStyle='#433e4c';c.font='900 36px '+fonts
    c.fillText('① みぎへ',12,625)
    c.fillText('② おくへ',269,625)
    c.fillStyle='#66626b';c.font='bold 24px Arial'
    c.fillText('NEKO CATCH   /   NC–0'+(i+1),500,622)
  })
}

// One UV atlas and draw per cabinet, including both oblique side faces.
// Each decal is fixed to the cabinet. Nothing is a screen-space overlay.
export function fittedTrim(shell,theme,i,logo){
  const map=artwork(theme,i,logo)
  const patches=[]
  function fit(u,v,w,h,x,y,z,width,height,ry=0,flat=false){
    const plate=new T.PlaneGeometry(width,height)
    const coords=plate.attributes.uv
    for(let j=0;j<coords.count;j++){
      coords.setXY(j,(u+coords.getX(j)*w)/768,1-(v+(1-coords.getY(j))*h)/640)
    }
    if(flat)plate.rotateX(-Math.PI/2)
    plate.rotateY(ry).translate(x,y,z)
    patches.push(plate)
  }
  for(const s of [-1,1]){
    fit(1,1,766,328,s*1.661,.827,0,1.906,.824,s*Math.PI/2)
    fit(1,450,554,130,s*1.724,5.025,0,1.952,.453,s*Math.PI/2)
    fit(s<0?561:667,467,98,98,s*.721,1.904,1.183,.291,.291,0,true)
    fit(s<0?8:265,589,177,43,s*.792,1.574,1.491,.485,.118)
  }
  fit(0,342,307,72,0,1.57,1.495,.768,.179)
  fit(329,352,102,36,1.214,1.106,1.214,.234,.086)
  fit(329,398,102,36,1.214,.788,1.214,.218,.079)
  fit(485,340,282,62,0,1.182,1.214,.568,.126)
  fit(493,588,270,47,-1.214,.483,1.214,.319,.055)
  const mesh=new T.Mesh(mergeGeometries(patches),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}))
  patches.forEach(g=>g.dispose())
  shell.add(mesh)
  let last
  return round=>{
    if(last===round)return
    last=round
    counter(map.image.getContext('2d'),round,theme)
    map.needsUpdate=true
  }
}
