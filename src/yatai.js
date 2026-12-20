import * as T from 'three'

const tau=2*Math.PI
const menus=[
  ['りんご飴','#771948','#ef416c','#ffbd9a'],
  ['たこ焼き','#872723','#f37926','#ffdf7e'],
  ['かき氷','#123572','#209bc8','#99f8ff'],
  ['たい焼き','#462050','#9655b9','#ffc1d9'],
  ['三色団子','#0f3a48','#13927c','#b0f7bd']
]
const sites=[
  [3.6,-1.25,-.155],[6.61,-1.52,-.19],[9.54,-1.85,-.22],
  [-5.8,-1.4,.17],[-8.8,-1.93,.23]
]
function paint(size,draw) {
  const el=document.createElement('canvas')
  el.width=el.height=size
  draw(el.getContext('2d'))
  const map=new T.CanvasTexture(el)
  map.colorSpace=T.SRGBColorSpace
  return map
}

// Cloth, paper, shop interiors and the ribbed lanterns share one atlas.
function printShop(c) {
  function wash(x,y,w,h,...colors) {
    const gradient=c.createLinearGradient(0,y,0,y+h)
    colors.forEach((color,i)=>gradient.addColorStop(i/(colors.length-1),color))
    c.fillStyle=gradient
    c.fillRect(x,y,w,h)
  }
  function letter(text,x,y,size,color,edge,weight) {
    c.font='900 '+size+'px "Yu Mincho","Hiragino Mincho ProN","Noto Serif JP",serif'
    c.fillStyle=color
    c.strokeStyle=edge
    c.lineWidth=weight
    c.strokeText(text,x,y)
    c.fillText(text,x,y)
  }
  c.textAlign='center'
  c.textBaseline='middle'
  c.lineJoin='round'
  c.fillStyle='white'
  c.fillRect(0,0,1024,1024)
  menus.forEach(([name,deep,mid,light],i)=>{
    const y=144*i
    wash(0,y,608,141,deep,mid,mid)
    wash(615,y,408,141,deep,mid,deep)
    c.save()
    c.beginPath()
    c.rect(0,y,1024,141)
    c.clip()
    for(let row=0;row<4;row++) {
      c.strokeStyle='#ffe4ad3d'
      c.lineWidth=2
      c.beginPath()
      for(let x=27*(row%2);x<=1050;x+=54)for(let r=8;r<=25;r+=6) {
        const cy=y+101+row*16
        c.moveTo(x-r,cy)
        c.arc(x,cy,r,Math.PI,tau)
      }
      c.stroke()
    }
    c.fillStyle=light
    for(const dy of [9,131])c.fillRect(0,y+dy,1024,3)
    const w=608/name.length
    for(const [j,s] of [...name].entries()) {
      const x=(j+.5)*w
      letter(s,x+2,y+79,106,deep,deep,10)
      letter(s,x,y+74,106,'#fff8d3','#fff8d3',2)
    }
    // A shop crest repeated on the counter skirt, picked out in gold leaf.
    c.fillStyle=deep
    c.strokeStyle=light
    c.lineWidth=5
    c.beginPath()
    c.arc(819,y+70,54,0,tau)
    c.fill()
    c.stroke()
    letter('祭',819,y+74,81,'#ffebb2','#ffebb2',1)
    c.fillStyle=light
    for(const x of [691,947])for(let j=0;j<5;j++) {
      const a=j*tau/5
      c.beginPath()
      c.ellipse(x+Math.sin(a)*15,y+71+Math.cos(a)*15,9,15,-a,0,tau)
      c.fill()
    }
    c.restore()
  })
  wash(0,728,512,296,'#683037','#ffaf4d','#fff4ab','#ce6531','#522032')
  c.fillStyle='#78302877'
  for(let j=0;j<17;j++)c.fillRect(j*32,728,j%4?2:6,296)
  for(let j=1;j<9;j++)c.fillRect(0,728+j*33,512,3)
  wash(520,728,320,296,'#331a28','#ff6b2c','#ffe984','#fff8a9','#ffde6a','#ff6326','#341932')
  for(let j=0;j<19;j++) {
    c.fillStyle='#d6411c66'
    c.fillRect(520,758+j*13,320,2)
  }
  letter('祭',680,880,114,'#9c2a24','#9c2a24',6)
  c.fillStyle='#26162a'
  for(const y of [728,998])c.fillRect(520,y,320,26)
  for(const [x,words] of [[850,'名物'],[940,'特製']]) {
    wash(x,857,78,164,'#ffb351','#fff4ba','#ffc072')
    for(let j=0;j<2;j++)letter(words[j],x+39,904+72*j,63,'#65232c','#65232c',2)
  }
}

// Emit coloured timber, turned pottery and cloth directly into one indexed
// buffer per moving part. The fourth coordinate is baked local illumination.
export function batch() {
  const p=[],uv=[],rgb=[],indices=[],inks=new Map()
  let ox,oz,sn,cs
  function site([x,z,yaw]) {
    ox=x;oz=z;sn=Math.sin(yaw);cs=Math.cos(yaw)
  }
  function grid(nx,ny,point,tint,rect=[914,782,0,0]) {
    if(!inks.has(tint))inks.set(tint,new T.Color(tint))
    const ink=inks.get(tint)
    for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++) {
      const u=i/nx,v=j/ny
      const [x,y,z,f=1]=point(u,v)
      const k=p.length/3
      p.push(ox+cs*x+sn*z,y,oz-sn*x+cs*z)
      rgb.push(ink.r*f,ink.g*f,ink.b*f)
      uv.push((rect[0]+rect[2]*u)/1024,1-(rect[1]+rect[3]*v)/1024)
      if(i&&j)indices.push(k-nx-2,k-1,k,k-nx-2,k,k-nx-1)
    }
  }
  function box(x,y,z,w,h,d,tint,front) {
    const X=u=>x+(u-.5)*w,Y=v=>y+(.5-v)*h,Z=u=>z+(u-.5)*d
    for(const side of [0,1]) {
      grid(1,1,(u,v)=>[X(u),Y(v),Z(side),side ? 1.14-.36*v : .42],side&&front?'white':tint,side?front:undefined)
      grid(1,1,(u,v)=>[X(side),Y(v),Z(u),.73-v*.31],tint)
      grid(1,1,(u,v)=>[X(u),Y(side),Z(v),side?.33:1.35],tint)
    }
  }
  function oval(x,y,z,w,h,d,tint) {
    grid(7,4,(u,v)=>{
      const r=Math.sin(Math.PI*v),a=u*tau
      const nx=r*Math.sin(a),ny=Math.cos(Math.PI*v),nz=r*Math.cos(a)
      return [x+w*nx,y+h*ny,z+d*nz,.67+.39*ny+.14*nz-.18*nx]
    },tint)
  }
  function mesh(scene,map,name) {
    const g=new T.BufferGeometry()
    g.setIndex(indices)
    for(const [key,a,size] of [['position',p,3],['uv',uv,2],['color',rgb,3]])
      g.setAttribute(key,new T.Float32BufferAttribute(a,size))
    const obj=new T.Mesh(g,new T.MeshBasicMaterial({map,vertexColors:true,side:T.DoubleSide,toneMapped:false}))
    obj.name=name
    scene.add(obj)
    return g.getAttribute('position')
  }
  return {site,grid,box,oval,mesh}
}

function stall({box,grid},cloth,id) {
  const [name,deep,mid,light]=menus[id]
  const cedar='#97462f',umber='#3a1b29',amber='#ffab49'
  // A sheltered, illuminated kitchen set behind the deep service counter.
  box(0,1.26,-.66,2.34,1.89,.08,umber,[4,732,504,287])
  box(0,.46,.055,2.38,.84,1.32,cedar,[619,id*144+3,400,135])
  box(0,.902,.1,2.59,.1,1.46,cedar)
  box(0,.948,.102,2.6,.026,1.47,amber)
  box(0,.134,.725,2.42,.072,.06,umber)
  for(const sign of [-1,1]) {
    for(const z of [-.6,.588]) {
      box(1.15*sign,1.17,z,.11,2.34,.12,cedar)
      box(1.15*sign,1.15,z+.061,.041,2.27,.006,'#d97937')
      for(const y of [.1,1.02,2.16])box(1.15*sign,y,z,.126,.092,.13,umber)
    }
    box(sign*1.14,2.27,0,.1,.13,1.59,umber)
    box(sign*1.13,1.456,-.52,.18,.74,.021,amber,[sign>0?943:853,859,72,159])
    box(sign*.97,1.35,.25,.19,.8,.028,amber,[sign>0?853:943,859,72,159])
    for(let j=0;j<6;j++)box(sign*1.197,.46,-.51+j*.223,.033,.74,.068,umber)
  }
  for(const x of [-.57,0,.57])box(x,1.46,-.59,.035,1.06,.044,cedar)
  for(const y of [1.02,1.46]) {
    box(0,y,-.45,2.16,.055,.32,umber)
    for(let j=0;j<8;j++) {
      const x=(j-3.5)*.244,h=.15+.069*((j*7+id)%3)
      const tint=['#941f2c','#4e7161','#ffecad',deep][(j+id)%4]
      box(x,y+.024+h*.44,-.43,.127,h*.88,.12,tint)
      box(x,y+.024+h,-.43,.062,.108,.064,tint)
      box(x,y+.02+h*.41,-.365,.119,.068,.012,'#ffc574')
    }
  }
  // Pitched canvas roof, raised seams, painted eave and bamboo hanging rail.
  for(const sign of [-1,1])for(let j=0;j<13;j++) {
    const x=(j-6.5)*.21
    grid(3,3,(u,v)=>[x+u*.21,2.692-v*.332-.062*Math.sin(Math.PI*v)
      -.018*Math.sin(Math.PI*u),sign*v*.86,.52+.38*v+.1*Math.cos(u*tau)],j%2?deep:mid)
  }
  box(0,2.696,0,2.78,.05,.081,umber)
  box(0,2.337,.823,2.75,.107,.097,deep)
  box(0,2.372,.876,2.765,.021,.022,light)
  box(0,2.245,.758,2.69,.034,.038,amber)
  const n=name.length
  for(let j=0;j<n;j++) {
    const w=2.04/n
    cloth.grid(8,4,(u,v)=>{
      const fold=Math.cos(u*tau*1.5+j*7)
      return [-1.02+j*w+.009+(w-.018)*u,2.3-.538*v+.027*v*(u-.5)**2,
        .816+fold*.017-.025*v,1-.17*v+.14*fold]
    },'white',[j*608/n+2,id*144+2,608/n-4,137])
  }
}

function display({box,oval,grid},id) {
  // A brass stockpot or ice hopper behind the servings.
  oval(0,1.082,-.018,.29,.15,.21,id===2?'#77bcd4':'#cc6d37')
  oval(0,1.193,-.018,.327,.052,.247,'#ffe295')
  oval(0,1.24,-.018,.051,.039,.051,'#50253a')
  for(const side of [-1,1]) {
    const x=side*.468
    box(x,1,.54,.88,.081,.44,id===1?'#322131':'#9e4928')
    box(x,.996,.771,.88,.065,.028,'#ffc15c')
    for(let j=0;j<4;j++) {
      const a=x+(j-1.5)*.198
      const z=.57+.04*(j%2)
      if(id===0) {
        box(a,1.205,z,.014,.35,.014,'#ffe49e')
        oval(a,1.15,z,.096,.108,.088,j===2?'#ff862a':'#ff1733')
        oval(a-.023,1.19,z+.074,.019,.023,.014,'#fff5a9')
      } else if(id===1) {
        for(let n=0;n<3;n++)oval(a,1.088,.381+n*.14,.085,.074,.07,n%2?'#d87126':'#ffb647')
      } else if(id===2) {
        oval(a,1.119,z,.104,.084,.104,'#87ebf9')
        oval(a,1.209,z,.104,.113,.104,'#fff9e3')
        oval(a,1.273,z,.093,.067,.094,['#ff456f','#4dbeff','#fea531','#76dd6e'][j])
      } else if(id===3) {
        const y=1.16+j%2*.052
        box(a,1.109,z,.019,.185,.02,'#ffbe63')
        oval(a,y,z,.083,.119,.05,'#fba633')
        grid(1,1,(u,v)=>[a+(u-.5)*(.041+.136*v),y+.08+.086*v,z,.86+u*.4],'#ffbf43')
        oval(a-.021,y-.049,z+.045,.012,.012,.012,'#602319')
      } else {
        box(a,1.205,z,.014,.374,.014,'#ffe6a2')
        for(let n=0;n<3;n++)oval(a,1.139+.102*n,z,.063,.06,.063,['#98db65','#fff7cf','#ff95ad'][n])
      }
    }
  }
}

function lamps(scene,map,booths) {
  const profile=[[.076,-.245],[.076,-.207],[.107,-.184],[.142,-.105],[.147,0],
    [.142,.105],[.107,.184],[.076,.207],[.076,.245],[.012,.245],[.009,.343]]
  const lamp=new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),16,-Math.PI,tau)
  const {uv,position}=lamp.attributes
  for(let i=0;i<uv.count;i++) {
    const y=T.MathUtils.clamp(.5-position.getY(i)/.49,0,1)
    uv.setXY(i,(524+312*uv.getX(i))/1024,(294-292*y)/1024)
  }
  const aura=paint(128,c=>{
    const g=c.createRadialGradient(64,64,0,64,64,64)
    for(const [r,a] of [[0,.7],[.21,.41],[.55,.089],[1,0]])g.addColorStop(r,'rgba(255,255,255,'+a+')')
    c.fillStyle=g
    c.fillRect(0,0,128,128)
  })
  const steam=paint(128,c=>{
    c.lineCap='round'
    for(let j=1;j<=8;j++) {
      c.strokeStyle='#fff0bd10'
      c.lineWidth=j*5
      c.beginPath()
      c.moveTo(58,115-j)
      c.bezierCurveTo(114,77,15,72,72,18+j)
      c.stroke()
    }
  })
  function instances(name,g,map,count,add=false) {
    const m=new T.MeshBasicMaterial({map,toneMapped:false,transparent:add,depthWrite:!add,
      blending:add?T.AdditiveBlending:T.NormalBlending})
    const obj=new T.InstancedMesh(g,m,count)
    obj.name=name
    obj.instanceMatrix.setUsage(T.DynamicDrawUsage)
    obj.frustumCulled=false
    scene.add(obj)
    return obj
  }
  const lanterns=instances('Chōchin',lamp,map,10)
  const square=new T.PlaneGeometry(1,1)
  const glow=instances('Lantern light',square,aura,15,true)
  const wisps=instances('Steam',square,steam,8,true)
  const pose=new T.Object3D(),color=new T.Color()
  return (t,mode)=>{
    wisps.visible=mode!=='eco'
    let p=0
    for(const [i,id] of booths.entries()) {
      const [ox,oz,yaw]=sites[i]
      const cs=Math.cos(yaw),sn=Math.sin(yaw)
      function place(mesh,n,x,y,z,rx,rz,sx,sy) {
        pose.position.set(ox+cs*x+sn*z,y,oz-sn*x+cs*z)
        pose.rotation.set(rx,yaw,rz,'YXZ')
        pose.scale.set(sx,sy,1)
        pose.updateMatrix()
        mesh.setMatrixAt(n,pose.matrix)
      }
      for(const s of [-1,1]) {
        const n=2*i+(s+1)/2
        const wind=.083*Math.sin(2.22*t+i)+.037*Math.sin(3.08*t+n)
        const x=1.174*s+.343*Math.sin(wind),y=2.336-.343*Math.cos(wind)
        place(lanterns,n,x,y,.868,0,wind,1,1)
        place(glow,n,x,y,.992,0,wind,1.04,1.25)
        glow.setColorAt(n,color.setHex(0xff6b24).multiplyScalar(.77+.06*Math.sin(t*4+n)))
      }
      place(glow,10+i,0,.013,.57,-Math.PI/2,0,2.88,.871)
      glow.setColorAt(10+i,color.setHex(0xff8526).multiplyScalar(.43))
      if(id!==2&&wisps.visible)for(let j=0;j<2;j++) {
        const f=(t*.61+.18*i+.5*j)%1
        place(wisps,p,.105*Math.sin(t*1.34+i+f*3),1.297+.388*f,-.021,0,.32*Math.sin(4*f),
          .16+.27*f,.31+.17*f)
        wisps.setColorAt(p++,color.setScalar(.59*Math.sin(Math.PI*f)))
      }
    }
    for(const m of [lanterns,glow,wisps]) {
      m.instanceMatrix.needsUpdate=true
      if(m.instanceColor)m.instanceColor.needsUpdate=true
    }
  }
}

export function yatai(scene,index) {
  const map=paint(1024,printShop)
  map.anisotropy=2
  const booths=sites.map((_,i)=>(index+i)%menus.length)
  const frame=batch(),cloth=batch()
  booths.forEach((id,i)=>{
    frame.site(sites[i])
    cloth.site(sites[i])
    stall(frame,cloth,id)
    display(frame,id)
  })
  frame.mesh(scene,map,'Yatai')
  const hem=cloth.mesh(scene,map,'Noren')
  const rest=hem.array.slice()
  hem.setUsage(T.DynamicDrawUsage)
  const light=lamps(scene,map,booths)
  let last=-1,lastMode
  function update(seconds,still,mode) {
    const t=still||mode==='eco'?0:seconds
    if(t===last&&mode===lastMode)return
    last=t
    lastMode=mode
    light(t,mode)
    for(let i=0;i<rest.length;i+=3) {
      const hemWeight=Math.max(0,(2.30-rest[i+1])/.538)
      const angle=rest[i]*3.75+t*2.07
      hem.array[i]=rest[i]+hemWeight*.016*Math.sin(angle*.64)
      hem.array[i+2]=rest[i+2]+hemWeight*(.034*Math.sin(angle)+.015*Math.cos(angle*2.2))
    }
    hem.needsUpdate=true
  }
  update(0,true,'balanced')
  return update
}
