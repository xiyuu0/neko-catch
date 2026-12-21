import { CanvasTexture, NoColorSpace, SRGBColorSpace } from 'three'
import { collections, prizes } from './prizes.js'

const cocoa = '#492832', cream = '#fffcf1'
const jpFont='"Hiragino Maru Gothic ProN","Yu Gothic","Microsoft JhengHei",sans-serif'
const series=prizes.map(({group,title,jp,dark,main,light,pop})=>({
  name:title+(group===4?'':' CAT'),jp,collection:collections[group][1],edge:dark,main,glow:light,pop
}))

function paper(w, h, density=1) {
  const el = document.createElement('canvas')
  el.width = w*density
  el.height = h*density
  const c = el.getContext('2d')
  c.scale(density,density)
  c.lineCap = c.lineJoin = 'round'
  c.textAlign = 'center'
  return c
}

function dot(c, x, y, r, tint) {
  c.fillStyle = tint
  c.beginPath()
  c.arc(x, y, r, 0, Math.PI*2)
  c.fill()
}

function capsule(c, x, y, w, h, tint) {
  c.fillStyle = tint
  c.beginPath()
  c.roundRect(x-w/2, y-h/2, w, h, h/2)
  c.fill()
}

function layer(c, path, fill, trim, width) {
  c.lineWidth = width
  c.strokeStyle = trim
  c.stroke(path)
  c.fillStyle = fill
  c.fill(path)
}

// Round lettering drawn as a single mark, identical on all mobile font stacks.
function brand(c, x, y, width, mask=false) {
  const mark = new Path2D(
    // Neko
    'M9 72V10L54 72V10 '+
    'M116 49H72C72 15 117 17 116 49M72 49C72 74 99 79 114 65 '+
    'M134 8V72M171 27L134 55M150 43L174 72 '+
    'M230 49C230 17 186 17 186 49S230 81 230 49Z '+
    // Catch
    'M306 18C276 -6 254 15 254 42C254 70 283 82 306 62 '+
    'M365 27V72M365 49C365 17 321 17 321 49S365 81 365 49Z '+
    'M391 12V57Q391 77 408 71M381 29H408 '+
    'M458 32C438 16 420 29 420 49C420 70 441 81 458 65 '+
    'M474 8V72M474 47C476 20 514 18 514 48V72')
  c.save()
  c.translate(x-width/2, y-width*.09)
  c.scale(width/520, width/465)
  const strokes = mask ? [[39,'#a04f00',0],[13,'#b93300',0]] :
    [[43,'#411e4935',5],[39,cream,0],[13,cocoa,0]]
  for (const [line, colour, offset] of strokes) {
    c.translate(0,offset)
    c.lineWidth = line
    c.strokeStyle = colour
    c.stroke(mark)
    c.translate(0,-offset)
  }
  c.restore()
}

// Dilate the portrait's alpha once, then reuse that cutout at three scales.
function cutout(portrait,density) {
  const c = paper(512,512,density)
  for (let i=0; i<16; i++) {
    const a = i*Math.PI/8
    c.drawImage(portrait, 10*Math.cos(a), 10*Math.sin(a), 512, 512)
  }
  c.globalCompositeOperation = 'source-in'
  c.fillStyle = cream
  c.fillRect(0,0,512,512)
  c.globalCompositeOperation = 'source-over'
  c.drawImage(portrait,0,0,512,512)
  return c.canvas
}

function sticker(c, photo, x, y, size, angle) {
  c.save()
  c.translate(x,y)
  c.rotate(angle)
  c.shadowColor = '#2d175c52'
  c.shadowOffsetY = c.shadowBlur = 9*photo.width/512
  c.drawImage(photo, -size/2, -size/2, size, size)
  c.restore()
}

function sparkle(c, x, y, r, colour, mask=false) {
  c.save()
  c.translate(x,y)
  c.scale(r,r)
  c.rotate(-.13)
  layer(c, new Path2D('M0 -1 Q.16 -.18 .82 0Q.16 .18 0 1Q-.16 .18 -.82 0Q-.16 -.18 0 -1Z'),
    mask?'#d529ef':colour,mask?'#ac3b36':cream,.25)
  c.restore()
}

function badge(c, index, x, y) {
  c.save()
  c.translate(x,y)
  c.rotate(.13)
  dot(c,0,6,56,'#35103935')
  dot(c,0,0,56,cream)
  dot(c,0,0,50,series[index].pop)
  const foil = c.createLinearGradient(-29,-45,29,45)
  for (const [p,colour] of [[0,'#ae602d'],[.37,'#fff9da'],[.56,'#f3bc61'],[.72,'#fffada'],[1,'#be743f']])
    foil.addColorStop(p,colour)
  c.strokeStyle = foil
  c.lineWidth = 4
  c.stroke()
  c.fillStyle = cocoa
  c.font = 'bold 16px Arial,sans-serif'
  c.fillText('No.',0,-17)
  c.font = '900 53px Arial,sans-serif'
  c.fillText(String(index+1).padStart(2,'0'),0,27)
  c.restore()
}

function stock(w, h, palette,density) {
  const c = paper(w,h,density)
  const wash = c.createLinearGradient(0,0,0,h)
  wash.addColorStop(0, palette.edge)
  wash.addColorStop(.35, palette.main)
  wash.addColorStop(1, palette.glow)
  c.fillStyle = wash
  c.fillRect(0,0,w,h)
  if(density<.5)return c // Fine linework aliases in the distant aisle.
  // Scalloped seigaiha underprint, kept quiet behind the figure and logotype.
  c.strokeStyle='#fff0da47'
  c.lineWidth=2.2
  for(let y=0;y<=h+45;y+=24) {
    for(let x=((y/24)%2)*42-84;x<w+60;x+=84){
      c.fillStyle=wash
      c.beginPath()
      c.arc(x,y,42,Math.PI,2*Math.PI)
      c.fill()
      for(let r=7;r<=42;r+=7){
        c.beginPath()
        c.arc(x,y,r,Math.PI,2*Math.PI)
        c.stroke()
      }
    }
  }
  return c
}

function title(c, x, y, palette, japanese) {
  c.save()
  c.translate(x,y)
  capsule(c,0,7,424,93,'#371e5750')
  capsule(c,0,0,424,93,cream)
  capsule(c,0,0,410,79,palette.pop)
  const size = palette.name.length > 9 ? 45 : 60
  c.font = japanese?'900 46px '+jpFont:'900 '+size+'px "Arial Black", Arial, sans-serif'
  c.fillStyle = cocoa
  c.fillText(japanese?palette.jp:palette.name,0,japanese?16:size*.35,365)
  c.restore()
}

// EAN-8 in the store's internal numbering range, including the check digit.
function barcode(c,index) {
  const code=String(2000001+index)
  const sum=[...code].reduce((n,d,i)=>n+d*(i%2?1:3),0)
  const digits=code+(10-sum%10)%10
  const left=['0001101','0011001','0010011','0111101','0100011',
    '0110001','0101111','0111011','0110111','0001011']
  const encode=s=>[...s].map(d=>left[d]).join('')
  const bars='101'+encode(digits.slice(0,4))+'01010'+encode(digits.slice(4)).replace(/[01]/g,b=>1-b)+'101'
  c.fillStyle='#34242c'
  for(let i=0;i<bars.length;i++)if(bars[i]==='1'){
    c.fillRect(55+3*i,740,3,i<3||i>63||i>=31&&i<36?72:63)
  }
  c.font='bold 20px monospace'
  c.fillText(digits.slice(0,4).split('').join(' '),106,825)
  c.fillText(digits.slice(4).split('').join(' '),205,825)
}

function profile(c,index,photo,palette) {
  const {jp,story,widthCm}=prizes[index]
  c.fillStyle=cream
  c.beginPath()
  c.roundRect(34,134,444,720,28)
  c.fill()
  capsule(c,256,148,292,47,palette.pop)
  c.fillStyle=cocoa
  c.font='bold 23px '+jpFont
  c.fillText(palette.collection+'　No.'+String(index+1).padStart(2,'0'),256,156)
  c.font='900 43px '+jpFont
  c.fillText(jp,256,226,384)
  const x=228, y=419, half=widthCm*7.8
  dot(c,x,y,170,palette.glow)
  dot(c,x,y,164,'#ffffff82')
  c.drawImage(photo,x-189,y-189,378,378)
  c.strokeStyle=palette.edge
  c.lineWidth=3
  c.beginPath()
  for(const s of [-1,1]) {
    c.moveTo(x+s*half,603); c.lineTo(x+s*half,621)
    c.moveTo(397,y+s*156); c.lineTo(415,y+s*156)
  }
  c.moveTo(406,263); c.lineTo(406,575)
  c.moveTo(x-half,612); c.lineTo(x+half,612)
  c.stroke()
  capsule(c,x,612,127,40,palette.edge)
  capsule(c,406,y,122,40,palette.edge)
  c.fillStyle=cream
  c.font='bold 23px '+jpFont
  c.fillText('約'+widthCm+' cm',x,620)
  c.fillText('約20 cm',406,y+8)
  c.fillStyle=cocoa
  c.font='bold 24px '+jpFont
  c.fillText(story,256,681,394)
  c.setLineDash([6,8])
  c.strokeStyle=palette.main
  c.beginPath()
  c.moveTo(57,711); c.lineTo(455,711); c.stroke()
  c.setLineDash([])
  barcode(c,index)
  capsule(c,364,758,178,41,palette.pop)
  c.fillStyle=cocoa
  c.font='bold 23px '+jpFont
  c.fillText('景品専用',364,766)
  c.font='bold 20px '+jpFont
  c.fillText('ぬいぐるみ 全25種',364,816,179)
}

// Keep foil registration identical across every colourway and material map.
const panels = [
  {size:[896,384], brand:[623,129,448], title:[623,262], stars:[[58,92,27],[326,250,26]]},
  {size:[512,896], brand:[256,95,445], title:[256,762], stars:[[65,253,37],[102,206,15],[447,604,33]]},
  {size:[512,384], brand:[256,79,444], stars:[[64,256,30],[92,221,13],[447,301,28]]},
  {size:[512,896], brand:[256,77,298], stars:[[65,83,16],[447,83,16]]}
]

// A single seeded tile is enough to break up the sheen of coated paper.
// Red encodes height, green roughness. All values are linear.
let fibres
function stockGrain() {
  if(fibres)return fibres
  const c=paper(128,128)
  const image=c.createImageData(128,128)
  let seed=193
  for(let i=0;i<image.data.length;i+=4) {
    seed=Math.imul(seed,1664525)+1013904223|0
    const grain=(seed>>>24)-128
    image.data[i]=125+grain*.066
    image.data[i+1]=122-grain*.115
    image.data[i+3]=255
  }
  c.putImageData(image,0,0)
  fibres=c.canvas
  return fibres
}

// A shallow recessed fold with a lit lip. The end has two locking tabs
// and a semicircular release cut, the long panel a glued overlap.
function folds(c,i,mask) {
  const [w,h]=panels[i].size
  const path=new Path2D()
  path.roundRect(9,9,w-18,h-18,3)
  if(i===0)path.addPath(new Path2D('M9 25L27 41V343L9 359M887 24L866 40V344L887 360'))
  if(i===1||i===3)path.addPath(new Path2D(
    'M9 43Q26 30 43 9M469 9Q486 29 503 43M9 853Q26 866 43 887M469 887Q486 867 503 853'))
  if(i===2)path.addPath(new Path2D(
    'M10 46L22 32Q26 29 35 29H477Q486 29 490 32L502 46 '+
    'M10 352L27 369H231C239 346 273 346 281 369H485L502 352'))
  c.save()
  c.strokeStyle=mask?'#ac6600':'#fffbdf94'
  c.lineWidth=2.5
  c.translate(1.2,1.8)
  c.stroke(path)
  c.translate(-1.2,-1.8)
  c.strokeStyle=mask?'#368f00':'#26132275'
  c.lineWidth=2.2
  c.stroke(path)
  c.restore()
}

// The same short exposed fibres appear in the ink, relief and varnish
// channels. Keep the print and lettering intact, with wear along the scores.
function scoredEdges(c,i,mask){
  const [w,h]=panels[i].size
  let seed=2837+i*119
  const next=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296
  for(let side=0;side<4;side++){
    c.save()
    c.translate(side===1||side===2?w:0,side>=2?h:0)
    c.rotate(side*Math.PI/2)
    const length=side%2?h:w
    const sheen=c.createLinearGradient(0,0,0,13)
    const colors=mask?['#57bb00','#a26c00','#915800','#539100','#87950000']:
      ['#3118293d','#fff4d254','#ffffff13','#46232f21','#46232f00']
    for(const [j,t] of [0,.22,.50,.72,1].entries())sheen.addColorStop(t,colors[j])
    c.fillStyle=sheen
    c.fillRect(0,0,length,13)
    for(let k=0;k<length/33;k++){
      const x=next()*length,y=2+next()*8
      const size=1+next()**2*12
      c.lineWidth=.45+next()*1.5
      c.strokeStyle=mask?'#68c100':'#fff0ca84'
      c.beginPath()
      c.moveTo(x,y)
      c.lineTo(x+size*.7,y-.6)
      c.lineTo(x+size,y+.45)
      c.stroke()
    }
    c.restore()
  }
}

function tape(c,top,mask) {
  c.save()
  c.translate(256,top?896:0)
  if(top)c.scale(1,-1)
  const film=new Path2D('M-58 -1V32L-56 30L-53 32H50L53 30L54 32H58V-1')
  const sheen=c.createLinearGradient(-58,0,58,0)
  for(const [x,alpha] of [[0,.26],[.05,.08],[.32,.12],[.37,.25],[.54,.1],[.92,.08],[1,.21]])
    sheen.addColorStop(x,'rgba(255,252,222,'+alpha+')')
  layer(c,film,mask?'#ba3200':sheen,mask?'#db4d00':'#fffae69c',1.7)
  c.strokeStyle=mask?'#774c00':'#6130474c'
  c.lineWidth=1.5
  c.stroke(new Path2D('M59 0V33H-58M-58 9H58M-29 11L-21 29M41 10L37 22'))
  c.strokeStyle=mask?'#dd1500':'#ffffffba'
  c.stroke(new Path2D('M-27 11L-19 29M43 10L39 22M-52 29H-36'))
  c.restore()
}

function finish(c,i,palette,index) {
  const panel=panels[i], mask=!palette
  const [w,h]=panels[i].size
  if(mask) {
    c.fillStyle=c.createPattern(stockGrain(),'repeat')
    c.fillRect(0,0,w,h)
  }
  brand(c,...panel.brand,mask)
  for(const [x,y,r] of panel.stars)sparkle(c,x,y,r,r<20?cream:palette?.pop,mask)
  if(panel.title) {
    if(mask) {
      capsule(c,...panel.title,424,93,'#a34200')
      capsule(c,...panel.title,410,79,'#983800')
    } else title(c,...panel.title,palette,i===1)
  }
  if(i===1) {
    if(mask) {
      dot(c,421,232,56,'#bf3e00')
      dot(c,421,232,52,'#e126ff')
      dot(c,421,232,48,'#b53b00')
    } else badge(c,index,421,232)
  }
  c.strokeStyle=mask?'#629900':palette.edge
  c.lineWidth=13
  c.strokeRect(0,0,w,h)
  const foil=c.createLinearGradient(0,0,w,h)
  for(const [stop,colour] of [[0,'#e7a940'],[.18,'#fff8db'],[.45,'#f4be5d'],[.65,'#fff0bc'],[1,'#c27830']])foil.addColorStop(stop,colour)
  c.strokeStyle=mask?'#b93af5':foil
  c.lineWidth=3.8
  c.beginPath()
  c.roundRect(16,16,w-32,h-32,19)
  c.stroke()
  for(const x of [34,w-34])for(const y of [34,h-34]){
    c.save()
    c.translate(x,y)
    c.fillStyle=mask?'#bd38d0':foil
    for(let k=0;k<5;k++){
      c.rotate(Math.PI*2/5)
      c.beginPath();c.ellipse(0,7,3.4,6.3,0,0,2*Math.PI);c.fill()
    }
    c.restore()
  }
  if(mask||c.canvas.width>=w*.5)scoredEdges(c,i,mask)
  folds(c,i,mask)
  if(i!==0)tape(c,i===1,mask)
  const texture = new CanvasTexture(c.canvas)
  texture.colorSpace = mask?NoColorSpace:SRGBColorSpace
  texture.anisotropy = 4
  return texture
}

// R = relief, G = roughness, B = metallic foil. Order matches packageArt.
export function paperFinish() {
  return panels.map((panel,i)=>finish(paper(...panel.size),i))
}

export function packageArt(index, portrait, density=1) {
  const palette = series[index], photo = cutout(portrait,density)
  // The underside never reads at the aisle's 1/4 scale.
  const faces=panels.slice(0,density<.5?3:4).map(panel=>stock(...panel.size,palette,density))
  const [side,top,front,back]=faces
  if(back)profile(back,index,photo,palette)
  dot(top,256,452,227,'#ffffff52')
  dot(top,256,452,209,'#ffffff7a')
  layer(top, new Path2D('M0 707Q78 667 158 699T316 699T512 695V896H0Z'),palette.edge,cream,13)
  sticker(top,photo,254,426,593,-.095)
  top.fillStyle = cream
  top.font = 'bold 24px '+jpFont
  top.fillText(palette.collection+'　ぬいぐるみ',256,849,390)

  // At a player's eye level the short end is the clearest face. Fill it with
  // an enlarged portrait so that the eyes still read on a narrow phone.
  sticker(front,photo,249,308,462,.075)

  layer(side, new Path2D('M400 0L316 384H896V0Z'),palette.edge,cream,12)
  sticker(side,photo,177,191,362,-.08)
  return faces.map((c,i)=>finish(c,i,palette,index))
}
