// Shadowed flowers high in the canopy, warmer ones facing the lanterns.
const colours = [
  ['#522f63', '#983d71', '#713157'],
  ['#8b447e', '#d55689', '#ac3265'],
  ['#c24881', '#fa789e', '#c0386c'],
  ['#f779b0', '#ffb2bf', '#df4d80'],
  ['#ffafc9', '#ffe2d2', '#f65d8b'],
  ['#ffdae1', '#fff3d9', '#ff7496']
]

// Reuse the same little pieces of artwork for all the trees and textures.
const stamps = []
function stamp(c, shade) {
  if (stamps[shade]) return stamps[shade]
  const tile = c.canvas.ownerDocument?.createElement('canvas') ??
    (typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(96,96) : document.createElement('canvas'))
  tile.width = tile.height = 96
  const g = tile.getContext('2d')
  g.translate(48,48)
  const [top, bottom, blush] = colours[shade]
  const light = g.createLinearGradient(0,-44,0,44)
  light.addColorStop(0,top)
  light.addColorStop(1,bottom)
  const centre = g.createRadialGradient(0,0,1,0,0,32)
  centre.addColorStop(0,blush)
  centre.addColorStop(1,blush+'00')
  for (let i=0;i<5;i++) {
    g.beginPath()
    g.moveTo(0,0)
    g.bezierCurveTo(-31,-17,-18,-52,-6,-44)
    g.lineTo(0,-37)
    g.lineTo(6,-44)
    g.bezierCurveTo(20,-50,28,-17,0,0)
    g.fillStyle = light
    g.fill()
    g.fillStyle = centre
    g.fill()
    g.rotate(2*Math.PI/5)
  }
  if(shade>1) {
    g.lineWidth = 1.65
    g.strokeStyle = '#ffedd7ab'
    g.fillStyle = '#ffedaf'
    for(let i=0;i<5;i++) {
      const t = i%2===0 ? -12 : -16
      g.beginPath()
      g.moveTo(0,0)
      g.lineTo(0,t)
      g.stroke()
      g.beginPath()
      g.arc(0,t,2.8,0,Math.PI*2)
      g.fill()
      g.rotate(2*Math.PI/5)
    }
  }
  stamps[shade] = tile
  return tile
}

export function flower(ctx,x,y,r,angle=0) {
  bloom(ctx,x,y,r,angle,4,1)
}

function bloom(c,x,y,r,angle,shade,aspect) {
  c.save()
  c.translate(x,y)
  c.rotate(angle)
  c.drawImage(stamp(c,shade),-r,-r*aspect,r*2,r*aspect*2)
  c.restore()
}

// The painted crown extends to the right of the anchor. Mirror it with dir = -1.
export function branch(ctx,x,y,size,dir=1,seed=1) {
  const random = () => ((seed = (Math.imul(seed,1664525)+1013904223)>>>0) / 4294967296)
  ctx.save()
  ctx.translate(x,y)
  ctx.scale(dir*size/1000,size/1000)
  ctx.lineCap = ctx.lineJoin = 'round'

  function spray(u,v,w,h,n,r,shade) {
    const offset = random()*6
    for(let i=n;i>0;i--) {
      const a = offset + i*2.4
      const d = Math.sqrt(i/n)*(.66+.39*random())
      const dx = Math.cos(a)*d, dy = Math.sin(a)*d
      const tint = Math.min(5,shade + (random()+dy*.43>.58?1:0))
      bloom(ctx,u+w*dx,v+h*dy,r*(.65+.54*random()),random()*1.4-.7,tint,.64+random()*.36)
    }
  }
  // A tapered, faceted branch with a narrow reflection on the underside.
  function wood(points) {
    const upper=[],lower=[]
    for(let i=0;i<points.length;i++) {
      const [a,b,r]=points[i]
      const before=points[i-1] || points[i], after=points[i+1] || points[i]
      const angle=Math.atan2(after[1]-before[1],after[0]-before[0])
      const nx=-Math.sin(angle), ny=Math.cos(angle)
      upper.push([a-nx*r,b-ny*r])
      lower.push([a+nx*r,b+ny*r])
    }
    ctx.beginPath()
    for(const p of upper) ctx.lineTo(...p)
    for(const p of lower.reverse()) ctx.lineTo(...p)
    ctx.closePath()
    ctx.fillStyle='#321f43'
    ctx.fill()
    ctx.save()
    ctx.clip()
    ctx.beginPath()
    for(const p of lower)ctx.lineTo(...p)
    ctx.lineWidth=points[0][2]*.57
    ctx.strokeStyle='#753755'
    ctx.stroke()
    ctx.restore()
  }

  // Silhouette and darker, more distant blossoms.
  const crowns = [[33,-68,168,130],[202,-108,130,89],[361,-91,124,100],
    [500,-105,136,64],[648,-52,95,65],[738,55,132,102],[858,120,82,69],
    [70,168,118,87],[191,188,80,59],[339,252,104,62],[515,74,86,63]]
  for(const [u,v,w,h] of crowns) {
    spray(u,v,w,h,18,51,0)
    spray(u,v+11,w*.95,h*.95,24,30,1)
  }
  wood([[-56,0,60],[69,21,42],[143,4,36],[231,-29,29],[331,-17,21],
    [421,21,19],[517,25,15],[586,51,10],[719,62,8],[837,137,5],[968,158,1]])
  wood([[66,14,23],[109,84,19],[202,185,14],[289,206,11],[371,265,7],[471,271,2]])
  wood([[101,81,12],[123,159,9],[97,231,6],[114,293,2]])
  wood([[206,-17,16],[275,-95,11],[328,-98,8],[486,-152,2]])
  wood([[392,9,12],[501,-51,8],[610,-76,5],[691,-50,1]])
  wood([[587,52,9],[649,117,7],[708,139,4],[769,146,1]])
  wood([[680,58,6],[740,20,5],[793,46,2]])

  // Pendulous flowering twigs of varying lengths.
  for (const [u,v,length,lean] of [[49,166,216,-23],[105,230,246,55],[196,189,118,20],
    [308,224,130,-19],[375,258,209,56],[464,271,96,52],[512,44,138,-24],
    [706,138,169,-29],[792,109,215,38],[872,144,100,60],[941,150,75,42]]) {
    const height=length*(.84+random()*.27)
    ctx.beginPath()
    ctx.moveTo(u,v)
    ctx.quadraticCurveTo(u+lean,v+height*.27,u+lean,v+height)
    ctx.strokeStyle='#6f3559'
    ctx.lineWidth=3
    ctx.stroke()
    const count=Math.ceil(height/20)
    for(let i=0;i<=count;i++) {
      const t=i/count
      const px=u+lean*t*(2-t)+(i%2?1:-1)*(11+random()*17)*(1-t)
      const py=v+height*(.54*t+.46*t*t)
      bloom(ctx,px,py,27-t*17+random()*9,random()-.5,2+Math.round(random()+t),.84)
    }
  }

  for(const [u,v,w,h] of crowns) {
    spray(u,v+h*.34,w,h*.67,21,32,2)
    spray(u-w*.39,v+h*.74,w*.50,h*.42,9,27,3)
    spray(u+w*.5,v+h*.64,w*.36,h*.32,6,25,3)
  }
  for(const [u,v] of [[116,0],[288,-43],[464,-88],[529,41],[175,225],[371,273],
    [74,261],[430,289],[721,113],[845,155],[918,148]]) {
    spray(u,v,40,27,5,24,3)
    bloom(ctx,u,v+18,29+random()*11,random()-.5,4,1)
  }
  ctx.restore()
}
