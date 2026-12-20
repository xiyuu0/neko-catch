import * as T from 'three'

const V=T.Vector3, C=T.Color, tau=2*Math.PI
const up=new V(0,1,0), sky=new V(-.35,.76,.54).normalize()
const {clamp,lerp,smoothstep}=T.MathUtils

// Shadow, body, moonlit edge, illuminated petal, foliage.
const palettes=[
  [0x572149,0xba426f,0xff85a8,0xffe3d8,0x893658],
  [0x56214a,0xbe4b63,0xff9068,0xffe6ae,0x843956],
  [0x172865,0x334baf,0x699dff,0xc7f8ff,0x237481],
  [0x26194a,0x703db2,0xc599ff,0xffdfff,0x43578c],
  [0x102948,0x11776f,0x4fd8ac,0xd1fff1,0x309979],
  [0x44102b,0xac1529,0xff4d17,0xffc348,0xca4717]
]

// Two tiles, a single open bloom and a loose spray. Only the cutouts use
// this atlas. Their cups, orientation and the volume beneath them are 3D.
function blossoms(index) {
  const canvas=document.createElement('canvas')
  canvas.width=512
  canvas.height=256
  const c=canvas.getContext('2d')
  function bloom(x,y,r,angle) {
    c.save()
    c.translate(x,y)
    c.rotate(angle)
    c.scale(r,r)
    const tint=c.createLinearGradient(0,0,0,-1)
    tint.addColorStop(0,index===2?'#b4d5ff':'#edabbf')
    tint.addColorStop(.52,'#fff3f7')
    tint.addColorStop(1,'#ffffff')
    if(index===5) {
      // Seven pointed lobes and a single stem on each autumn maple leaf.
      c.beginPath()
      c.moveTo(0,.22)
      for(let i=-3;i<=3;i++){
        const a=i*.594,l=1-.063*i*i
        for(const [offset,d] of [[-.30,.29],[-.244,.49],[-.132,.46],[0,1],[.132,.46],[.244,.49],[.30,.29]]){
          c.lineTo(.94*Math.sin(a+offset)*d*l,.16-1.09*Math.cos(a+offset)*d*l)
        }
      }
      c.fillStyle=tint
      c.fill()
      c.strokeStyle='#ffe398'
      c.lineWidth=.026
      c.beginPath()
      c.moveTo(.042,.69);c.lineTo(0,.17)
      for(let i=-2;i<=2;i++){
        const a=i*.594,l=.85-.067*i*i
        c.moveTo(0,.17);c.lineTo(Math.sin(a)*l,.16-Math.cos(a)*l)
      }
      c.stroke()
      c.restore()
      return
    }
    const n=index===2?4:5
    for(let i=0;i<n;i++) {
      c.rotate(tau/n)
      c.beginPath()
      c.moveTo(0,.06)
      if(index===2) {
        c.bezierCurveTo(-.75,-.41,-.5,-.86,0,-.97)
        c.bezierCurveTo(.53,-.85,.74,-.38,0,.06)
      } else {
        c.bezierCurveTo(-.56,-.38,-.49,-1,-.075,-.94)
        c.lineTo(0,-.81)
        c.lineTo(.09,-.94)
        c.bezierCurveTo(.48,-.99,.55,-.33,0,.06)
      }
      c.fillStyle=tint
      c.fill()
      c.strokeStyle='#b35e9a48'
      c.lineWidth=.018
      c.stroke()
    }
    c.fillStyle='#f7aa67'
    c.beginPath()
    c.arc(0,0,.153,0,tau)
    c.fill()
    for(let i=0;i<8;i++) {
      c.rotate(tau/8)
      c.beginPath()
      c.arc(.234,0,.041,0,tau)
      c.fillStyle='#fff7ae'
      c.fill()
    }
    c.restore()
  }
  if(index===2) {
    // White star running from the throat to the rim of a morning glory.
    const iris=c.createRadialGradient(128,128,7,128,128,122)
    iris.addColorStop(0,'#fff8cc')
    iris.addColorStop(.35,'#bad7ff')
    iris.addColorStop(.85,'#5578f7')
    iris.addColorStop(1,'#a2dbff')
    c.fillStyle=iris
    c.beginPath()
    for(let i=0;i<=100;i++) {
      const a=i*tau/100, r=112-10*Math.cos(a*5)
      c.lineTo(128+r*Math.cos(a),128+r*Math.sin(a))
    }
    c.fill()
    c.beginPath()
    for(let i=0;i<10;i++) {
      const a=i*tau/10,r=i%2?26:101
      c.lineTo(128+r*Math.cos(a),128+r*Math.sin(a))
    }
    c.fillStyle='#fffef4d9'
    c.fill()
  } else bloom(128,128,127,.17)
  for(const [x,y,r] of [[-47,-58,61],[59,-47,65],[61,55,55],[-52,55,68],[-3,1,53]]) {
    bloom(x+384,128+y,r,x)
  }
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  return map
}

// Batch even the little stems with the wood. Flexibility is baked into
// each vertex, so a branch, its lamp and its flowers ride the same gust.
function batch(scene,breeze,map=null) {
  const xyz=[],rgb=[],flex=[],uv=[],faces=[]
  function vertex(p,c,w=0,u=0,v=0) {
    xyz.push(p.x,p.y,p.z)
    rgb.push(c.r,c.g,c.b)
    if(map)uv.push(u,v)
    return flex.push(w)-1
  }
  function finish() {
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
    geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
    geo.setAttribute('flex',new T.Float32BufferAttribute(flex,1))
    if(map)geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    geo.setIndex(faces)
    const mat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,map,alphaTest:map?.39:0})
    animate(mat,breeze)
    scene.add(new T.Mesh(geo,mat))
  }
  return {vertex,faces,finish}
}

function animate(mat,breeze) {
  mat.onBeforeCompile=shader=>{
    shader.uniforms.orchardWind=breeze
    shader.vertexShader='uniform vec2 orchardWind;\nattribute float flex;\n'+shader.vertexShader
      .replace('#include <begin_vertex>',`#include <begin_vertex>
        float t = orchardWind.x;
        float a = .82*position.x + .58*position.y + .43*position.z;
        float wave = sin(1.13*t+a) + .36*sin(1.73*t+.73*a);
        float bend = min(.12,.00136*position.y*position.y) + .087*flex;
        transformed += orchardWind.y * bend * vec3(wave, .17*sin(a-1.77*t), .4*cos(a+t));`)
  }
}

function lights(scene,breeze,entries,size,fireflies=false) {
  if(!entries.length)return
  const texture=new Uint8Array(32*32*4).fill(255)
  for(let i=0;i<1024;i++) {
    const r=Math.hypot(i%32-15.5,(i>>5)-15.5)/16
    texture[i*4+3]=255*(1-smoothstep(r,0,1))*(fireflies?.34+.66*Math.exp(-21*r*r):.62)
  }
  const map=new T.DataTexture(texture,32,32)
  map.minFilter=map.magFilter=T.LinearFilter
  map.needsUpdate=true
  const geo=new T.BufferGeometry().setFromPoints(entries)
  geo.setAttribute('flex',new T.Float32BufferAttribute(entries.map((p,i)=>fireflies?1.4+i%4:.12),1))
  const mat=new T.PointsMaterial({map,size,color:fireflies?0x88fff0:0xff903a,
    blending:T.AdditiveBlending,transparent:true,depthWrite:false})
  animate(mat,breeze)
  const points=new T.Points(geo,mat)
  scene.add(points)
  return points
}

export function grove(scene,index) {
  let seed=14091+index*53
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const jitter=a=>(rand()*2-1)*a
  const palette=palettes[index].map(h=>new C(h))
  const warm=new C(0xffaa58), bark=new C(0x201735), rim=new C(0x795065)
  const breeze={value:new T.Vector2()}
  const wood=batch(scene,breeze), petals=batch(scene,breeze,blossoms(index))
  const lamps=[],motes=[]
  const ico=new T.IcosahedronGeometry(1,0)
  const normals=ico.attributes.position
  const offset=(p,x,y,z)=>p.clone().add(new V(x,y,z))
  let local=[]
  function warmth(p) {
    let lit=0
    for(const source of local)lit+=1/(1+4.1*source.distanceToSquared(p))
    return lit
  }
  function pigment(value,p) {
    const k=clamp(value,0,2.999),i=Math.floor(k)
    return palette[i].clone().lerp(palette[i+1],k-i).lerp(warm,.46*warmth(p))
  }
  // Parallel-transport the cross-section along the crooked centre line.
  function limb(path,radii,sides=4,paint=null,flex=0) {
    let u=new V(1,0,0),last
    path.forEach((p,i)=>{
      const tangent=path[Math.min(i+1,path.length-1)].clone().sub(path[Math.max(i-1,0)]).normalize()
      if(Math.abs(tangent.dot(u))>.99)u.set(0,0,1)
      const v=tangent.clone().cross(u).normalize()
      u=v.clone().cross(tangent)
      let start
      for(let j=0;j<sides;j++) {
        const a=tau*j/sides
        const normal=u.clone().multiplyScalar(Math.cos(a)).addScaledVector(v,Math.sin(a))
        const pt=p.clone().addScaledVector(normal,radii[i])
        const light=clamp(.29+.44*normal.dot(sky)+.13*Math.sin(22*j),0,1)
        const color=paint?paint[i].clone().multiplyScalar(.74+.26*light):
          bark.clone().lerp(rim,.59*light).lerp(warm,.15*warmth(pt))
        const id=wood.vertex(pt,color,flex*i/(path.length-1))
        if(!j)start=id
      }
      if(i)for(let j=0;j<sides;j++) {
        const k=(j+1)%sides
        wood.faces.push(last+j,start+j,last+k,last+k,start+j,start+k)
      }
      last=start
    })
  }

  function lamp(anchor,p,s) {
    const pink=new C(0xfb5528),gold=new C(0xffaa45),paper=new C(0xffefb2)
    const rings=[-.28,-.23,-.19,-.15,-.065,.075,.16,.20,.238,.27]
    const widths=[.012,.057,.077,.124,.153,.153,.119,.077,.077,.01]
    limb([anchor,offset(p,0,.26*s,0)],[.011,.009],3)
    limb(rings.map(h=>offset(p,0,h*s,0)),widths.map(r=>r*s),9,
      [gold,bark,bark,pink,gold,paper,pink,bark,bark,gold])
    lamps.push(offset(p,0,0,.17*s))
  }

  function leaf(p,dir,w,tone,flex=.32) {
    const side=dir.clone().cross(new V(.25,.1,1)).normalize().multiplyScalar(w)
    const mid=p.clone().addScaledVector(dir,.4)
    const tip=p.clone().add(dir)
    const a=wood.vertex(p,tone.clone().multiplyScalar(.53),flex*.2)
    const b=wood.vertex(mid.clone().add(side),tone,flex*.55)
    const c=wood.vertex(tip,tone.clone().multiplyScalar(1.65),flex)
    const d=wood.vertex(mid.sub(side),tone,flex*.55)
    wood.faces.push(a,b,c,a,c,d)
  }

  function flower(p,n,r,shade,spray,flex=.26) {
    const a=rand()*tau, right=up.clone().cross(n).normalize()
    const vertical=n.clone().cross(right)
    const u0=spray?.5:0
    const mid=petals.vertex(p.clone().addScaledVector(n,-r*.26),shade.clone().multiplyScalar(.73),flex,u0+.25,.5)
    for(let j=0;j<4;j++) {
      const t=a+j*Math.PI*.5
      const q=p.clone().addScaledVector(right,Math.cos(t)*r*1.414).addScaledVector(vertical,Math.sin(t)*r*1.414)
      petals.vertex(q,shade,flex,u0+(j===1||j===2?.5:0),j>1?1:0)
      petals.faces.push(mid,mid+1+j,mid+1+(j+1)%4)
    }
  }

  // A curved stem with heavy lavender racemes, or a winding blue-flower vine.
  function vine(p,length) {
    const blue=index===2
    if(Math.abs(p.x)<3.62)length=Math.min(length,p.y-10.04)
    if(length<.36)return
    const drift=jitter(.23),phase=rand()*tau
    const count=Math.ceil(length*(blue?4.1:7.4))
    const path=[],widths=[],colors=[]
    for(let j=0;j<=count;j++) {
      const t=j/count, a=j*2.4
      const x=t*drift+(blue?.18:.068)*Math.sin(phase+t*7)*Math.sin(t*3)
      const q=offset(p,x,-length*t,.17*Math.sin(t*3.5))
      if(blue && j && Math.abs(p.x)>3.62)q.x=Math.sign(p.x)*Math.max(3.73,Math.abs(q.x))
      path.push(q)
      widths.push((blue?.022:.015)*(1-.75*t))
      colors.push(palette[4])
      if(blue) {
        const sign=j%2?1:-1
        leaf(q,new V(-sign*.29,-.17,jitter(.12)),.118,palette[4],t)
        const bloom=offset(q,sign*.097,-.04,.087)
        flower(bloom,new V(.45*sign,-.3,1).normalize(),.159+jitter(.046),new C(0xdaf7ff),false,t)
      } else {
        const bloom=offset(q,.048*Math.cos(a),.01,.06*Math.sin(a))
        flower(bloom,new V(Math.sin(a)*.65,.16,1).normalize(),.229-.15*t,
          pigment(1.11+1.63*t+jitter(.34),bloom),t<.81,t)
      }
    }
    limb(path,widths,3,colors,1)
  }

  function crown(center,size,near) {
    const hydrangea=index===2, wisteria=index===3
    const radii=new V(1,(hydrangea?.82:.58)+jitter(.11),.86).multiplyScalar(size)
    const bias=jitter(.37)
    // Overlapping faceted kernels are recessed behind the flower surfaces.
    for(let j=0;j<3;j++) {
      const core=offset(center,(j-1)*size*.34,j===1?.06:-.035,jitter(.09))
      for(let i=0;i<normals.count;i++) {
        const n=new V().fromBufferAttribute(normals,i)
        const pt=n.clone().multiply(radii).multiplyScalar(j===1?.94:.68).add(core)
        const color=pigment(.89+.49*n.dot(sky)+bias,pt)
        if(wisteria)color.lerp(palette[4],.61)
        wood.faces.push(wood.vertex(pt,color,.11))
      }
    }
    const count=wisteria?(near?32:18):(near?48:33)
    for(let j=0;j<count;j++) {
      const t=(j+.5)/count, a=j*2.39996+bias, r=Math.sqrt(1-(1-2*t)**2)
      const n=new V(Math.cos(a)*r,1-2*t,Math.sin(a)*r)
      const p=n.clone().multiply(radii).multiplyScalar(.96+jitter(.18)).add(center)
      const facing=n.dot(sky), spray=j%3!==0
      const tone=pigment(1.56+facing*.84+bias+jitter(.52)+(spray?0:.56),p)
      if(wisteria)tone.lerp(palette[4],.48)
      n.z+=n.z>0?.42:-.42
      n.normalize()
      flower(p,n,size*(spray?(wisteria?.45:.38):.188)*(1+jitter(.24)),tone,spray)
      if(j%4===0) {
        leaf(p,new V(jitter(.28),jitter(.22)-.12,jitter(.13)),.054,palette[4])
      }
    }
    if(wisteria && !near) {
      vine(offset(center,0,-size*.33,size*.25),.72+rand()*.75)
    }
  }

  function tree(side,x,z,height,near) {
    const s=height/7.4
    const point=(a,b,c)=>new V(side*(x-a*s),b*s,z+c*s)
    const trunk=[[0,-.04,0],[.11,.4,.08],[-.13,1.16,0],[-.04,1.76,.06],[.28,2.36,.02],
      [.09,3.09,-.11],[-.38,3.72,-.05],[-.51,4.18,.17],[-.86,4.84,.09],
      [-.57,5.46,-.07],[-.22,5.93,-.18]].map(([a,b,c])=>point(a+jitter(.11),b,c+jitter(.085)))
    const branches=[
      [3,[.55,2.38,.22],[.81,2.91,.26],[1.42,3.25,.32]],
      [4,[-.47,2.63,-.35],[-1.04,3.24,-.18],[-1.86,3.72,-.43]],
      [5,[.61,3.63,-.19],[1.22,3.94,-.36],[1.55,4.47,-.31]],
      [7,[-.14,4.62,.42],[.41,4.88,.68],[.73,5.35,.74]],
      [8,[-1.31,5.05,.11],[-1.45,5.63,.24],[-1.94,6.21,.13]],
      [9,[.28,5.95,-.15],[1.11,6.21,-.17],[1.61,6.56,.09]],
      [10,[-.35,6.54,-.31],[.19,6.97,-.23],[.07,7.39,-.48]]
    ].map(([k,...path])=>[trunk[k],...path.map(([a,b,c])=>point(a+jitter(.14),b+jitter(.16),c+jitter(.22)))])
    // Beyond the lower fork the tree climbs the portrait frame. Only the
    // highest limbs arch inwards, leaving sky around the moon and the shrine.
    if(near) {
      const high=(x,y,d)=>new V(side*(x+jitter(.095)),y+side*.1+jitter(.14),z+d)
      const top=[trunk[10],high(5.54,6.82,.12),high(5.27,7.54,.22),high(5.7,8.32,.04),
        high(5.31,9.12,.19),high(5.34,10.08,.34),high(4.66,10.63,.35)]
      limb(top,[.125,.111,.096,.084,.073,.06,.044],6)
      branches.push(
        [top[1],high(4.98,7.17,.52),high(4.66,7.67,.85),high(4.03,7.78,.88)],
        [top[3],high(5.03,8.69,.44),high(4.42,8.79,.72),high(4.02,9.18,.64)],
        [top[4],high(5.76,9.65,.19),high(5.63,10.28,.53),high(5.14,10.76,.61)],
        [top[6],high(4.12,10.81,.72),high(3.52,11.15,.79),high(2.59,11.34,.51)])
    }
    const anchors=near?[branches[0][3],branches[5][3]]:[branches[2][3]]
    local=anchors.map(p=>offset(p,0,-(.78+rand()*.25)*s,0))
    anchors.forEach((p,i)=>lamp(p,local[i],near?1.03:.87))
    limb(trunk,[.37,.27,.23,.21,.19,.18,.163,.151,.131,.126,.122].map(r=>r*s),7)
    for(let j=0;j<4;j++) {
      const a=j*1.57+side*.38
      limb([trunk[1],point(.32*Math.cos(a),.14,.32*Math.sin(a)),point(.71*Math.cos(a),-.04,.68*Math.sin(a))],
        [.165*s,.126*s,.034],5)
    }
    for(const [i,branch] of branches.entries()) {
      const end=branch[3],sign=Math.sign(end.x-branch[1].x)
      const width=(i<4?.117:.092)*s
      const tips=near?3:2
      for(let j=0;j<tips;j++) {
        const base=branch[2+j%2]
        const target=j===0?end:offset(base,sign*(j===1?.34:-.25)*s,(.28+jitter(.35))*s,(j===1?.39:-.44)*s)
        const size=(j===0?.57+jitter(.08):.56+jitter(.16))*s*(i>5?1.16:1.02)
        if(near) {
          const sunset=index===1 && side<0 && target.y>5.7 && target.y<8.8
          const inner=(sunset?3.85:3.61)+size*1.13-smoothstep(target.y,10.32,10.95)*1.47
          target.x=side*Math.max(inner,Math.abs(target.x))
        }
        if(j)limb([base,offset(base,jitter(.19),.15,jitter(.14)),target],[.041*s,.025*s,.009],3)
        else limb(branch,[width,width*.72,width*.5,width*.24],5)
        crown(target,size,near)
      }
      if(!near)continue
      // Small stalks connect the sprays on the exposed bough, breaking up
      // the silhouette between the larger clusters.
      for(let j=0;j<3;j++) {
        const p=branch[1].clone().lerp(branch[2],j*.43)
        const tip=offset(p,jitter(.27),jitter(.38),.26)
        limb([p,tip],[.024,.008],3)
        for(let k=0;k<6;k++) {
          const q=offset(tip,jitter(.19),jitter(.14),jitter(.15))
          flower(q,new V(jitter(.61),jitter(.48),1).normalize(),.15+jitter(.04),
            pigment(1.91+jitter(.88),q),k<4)
        }
      }
      if((index===2||index===3) && [2,5,7,8,10].includes(i)) {
        const count=index===3?5:2
        for(let j=0;j<count;j++) {
          const stem=branch[1].clone().lerp(end,(j+.5)/count)
          const p=offset(stem,0,-.05,.56+jitter(.18))
          if(i>=5 && j===count-1)p.x=side*(3.71+jitter(.064))
          limb([stem,p],[.021,.012],3)
          const length=i===2?1.04:i===5?1.75:i===7?2.44:3.08
          vine(p,length*(.57+.5*rand()))
        }
      }
    }
  }

  for(const side of [-1,1]) {
    tree(side,5.77,-1.39,side<0?7.59:7.08,true)
    tree(side,8.49,-4.06,side<0?5.76:6.58,false)
    tree(side,12.16,-1.83,side<0?6.66:5.43,false)
  }
  if(index===4) {
    const green=new C(0x206b62),joint=new C(0x97d6a2)
    const lit=new C(0x52c99b),dark=new C(0x165264)
    for(const side of [-1,1])for(let k=0;k<10;k++) {
      // A near stand in front of the cherry canopy, with another staggered
      // stand across the back. Sweep bamboo fans out from the raised joints.
      const front=k<3
      const base=front?new V(side*[3.81,4.95,5.51][k],0,-.39+jitter(.18)):
        new V(side*(5.92+(k-3)*1.12+jitter(.3)),0,-2.65+jitter(1.2))
      const h=front?[9.72,12.03,10.83][k]+jitter(.64):5.8+rand()*4.6
      const lean=side*(front?[.38,-.48,.45][k]:.17+jitter(.7))
      const path=[],widths=[],cols=[]
      for(let j=0;j<9;j++) {
        const t=j/8,p=offset(base,lean*t*t+.075*side*Math.sin(t*5),h*t,t*.18)
        const r=(front?.099:.077)-.044*t
        if(front) {
          path.push(offset(p,0,-.042,0))
          widths.push(r)
          cols.push(dark)
        }
        path.push(p,offset(p,0,.049,0))
        widths.push(r*1.29,r)
        cols.push(joint,front?lit:green)
        if(front && j>=2)for(const sign of [-1,1]) {
          const dir=k===0?side:sign
          const end=offset(p,dir*(.48+jitter(.15)),.33+jitter(.22),sign*.36)
          limb([p,end],[.027,.009],3,[green,lit],.6)
          for(let n=0;n<7;n++) {
            const start=p.clone().lerp(end,(n+1)/7)
            const a=(n-3)*.33+jitter(.15), len=.41+rand()*.46
            const delta=new V(dir*len*Math.cos(a),len*Math.sin(a),jitter(.31))
            leaf(start,delta,.052+rand()*.049,[lit,green,dark][n%3],.95)
          }
        }
        if(!front && j>3)for(let n=0;n<6;n++) {
          leaf(p,new V(jitter(.67),jitter(.46),jitter(.32)),.057,palette[4],.95)
        }
      }
      limb(path,widths,5,cols)
      for(let j=0;j<3;j++)motes.push(offset(base,jitter(.31),.4+rand()*4.63,front?.27:1.93+jitter(.73)))
    }
  }
  ico.dispose()
  wood.finish()
  petals.finish()
  const glow=lights(scene,breeze,lamps,3.42)
  const flies=lights(scene,breeze,motes,.57,true)
  return (seconds,still,mode)=>{
    const moving=!still && mode!=='eco'
    breeze.value.set(moving?seconds:0,moving?1:0)
    glow.material.opacity=moving?.89+.055*Math.sin(seconds*2.12):.89
    if(flies)flies.material.opacity=moving?.86+.14*Math.cos(1.78*seconds):.84
  }
}
