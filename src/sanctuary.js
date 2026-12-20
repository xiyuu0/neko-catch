import * as T from 'three'

const { sin, cos, PI, abs, pow } = Math
const tau = PI*2
const { lerp } = T.MathUtils
const lacquer = 0xe84827, hot = 0xff7840, shade = 0x812134, oxblood = 0x461833
const cedar = 0xa05349, ink = 0x171331, gold = 0xffbb5b, brass = 0xad6230, cream = 0xffeca8
const slate = 0x616184, stone = 0x9791a6

// Centre, half-span, pitch, corner uplift, porch width, gate X, gate height,
// glazed tile, moonlit tile, brocade, lantern silk.
const styles = [
  [.96,4.32,1.69,.57,1.72,-1.62,3.37,0x282447,0x726997,0xaf205f,0xff6a89],
  [.83,4.65,1.56,.46,1.94,-1.77,3.23,0x252038,0x856277,0xc53c20,0xff8135],
  [1.02,4.16,1.98,.49,1.62,-1.47,3.44,0x132950,0x5088ae,0x2056a2,0x61ccff],
  [.88,4.40,1.86,.69,1.81,-1.72,3.31,0x2b204e,0x886db7,0x772591,0xbb80ff],
  [.75,4.58,1.47,.41,1.73,-1.57,3.26,0x112d3d,0x398988,0x077466,0x5be5cf],
  [.61,4.51,1.75,.56,1.85,-1.83,3.54,0x22182b,0x885943,0xa52412,0xff9743],
]

// Vertex colours include the warm reflected light below the eaves. Build
// indexed triangles directly so the hundreds of fittings share one draw.
function batch(parent,name,options={}) {
  const positions=[], colours=[], indices=[], uv=[], palette=new Map()
  function point(p,c,k=1) {
    if(!palette.has(c))palette.set(c,new T.Color(c))
    const rgb=palette.get(c)
    colours.push(rgb.r*k,rgb.g*k,rgb.b*k)
    positions.push(...p)
    return positions.length/3-1
  }
  function quad(a,b,c,d,tint,lo=1,hi=lo) {
    const i=point(a,tint,lo)
    point(b,tint,lo)
    point(c,tint,hi)
    point(d,tint,hi)
    indices.push(i,i+1,i+2,i,i+2,i+3)
  }
  function connect(a,b,n,closed=true) {
    for(let j=0;j<(closed?n:n-1);j++) {
      const k=(j+1)%n
      indices.push(a+j,a+k,b+k,a+j,b+k,b+j)
    }
  }
  function finish() {
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
    geo.setAttribute('color',new T.Float32BufferAttribute(colours,3))
    if(uv.length)geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    geo.setIndex(indices)
    const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({
      vertexColors:true,side:T.DoubleSide,toneMapped:false,forceSinglePass:true,...options,
    }))
    mesh.name=name
    parent.add(mesh)
    return mesh
  }
  return { point,quad,connect,finish,positions,uv }
}

function radial() {
  const data=new Uint8Array(64*64*4)
  for(let i=0;i<4096;i++) {
    const r=Math.hypot(i%64-31.5,Math.floor(i/64)-31.5)/32
    const a=pow(Math.max(0,1-r*r),3)*Math.exp(-3.1*r)
    data.set([255,255,255,255*a],i*4)
  }
  const map=new T.DataTexture(data,64,64)
  map.magFilter=map.minFilter=T.LinearFilter
  map.needsUpdate=true
  return map
}

export function sanctuary(scene,index=0) {
  const [cx,width,rise,sweep,porch,gx,gate,roof,tile,silk,lamp]=styles[index] || styles[0]
  const group=new T.Group()
  group.name='Festival shrine'
  scene.add(group)
  const solid=batch(group,'Timber, stone and tile')
  const flags=batch(group,'Folded shide')
  const overlay={map:radial(),transparent:true,depthWrite:false,fog:false}
  const light=batch(group,'Lantern light',{...overlay,blending:T.AdditiveBlending})
  const dark=batch(group,'Contact shadows',{...overlay,opacity:.86})
  const {point,quad,connect}=solid
  const streamers=[]

  function spot(x,y,z,w,h,c,amount,ground=false) {
    const b=c===ink ? dark : light
    const a=ground?0:h/2, d=ground?h/2:0
    b.quad([x-w/2,y-a,z-d],[x+w/2,y-a,z-d],[x+w/2,y+a,z+d],[x-w/2,y+a,z+d],c,amount)
    b.uv.push(0,0,1,0,1,1,0,1)
  }

  function box(x,y,z,w,h,d,c,k=1) {
    const l=x-w/2,r=x+w/2,t=y+h/2,b=y-h/2,f=z+d/2,a=z-d/2
    quad([l,b,f],[r,b,f],[r,t,f],[l,t,f],c,.78*k,k)
    quad([l,b,a],[r,b,a],[r,t,a],[l,t,a],c,.51*k,.68*k)
    quad([l,b,a],[l,b,f],[l,t,f],[l,t,a],c,.58*k,.81*k)
    quad([r,b,a],[r,b,f],[r,t,f],[r,t,a],c,.37*k,.55*k)
    quad([l,t,a],[r,t,a],[r,t,f],[l,t,f],c,1.12*k)
    quad([l,b,a],[r,b,a],[r,b,f],[l,b,f],c,.32*k)
  }

  // Rows are [height, radius, colour, optional brightness, optional lateral
  // offset]. Octagonal stone, round lacquer, pleated paper and turned brass.
  function turn(x,y,z,rows,n=12,soft=false) {
    let last
    for(const [h,r,c,k=1,dx=0] of rows) {
      const first=solid.positions.length/3
      for(let j=0;j<n;j++) {
        const a=(j+.5)*tau/n
        const shade=soft ? .85+.15*cos(a) : .43+.47*Math.max(0,cos(a+.58))+.32*pow(Math.max(0,cos(a+.74)),22)
        point([x+dx+r*sin(a),y+h,z+r*cos(a)],c,shade*k)
      }
      if(last!==undefined)connect(last,first,n)
      last=first
    }
  }

  function tube(path,r,c,n=6,k=1) {
    const axis=new T.Vector3(), normal=new T.Vector3(), across=new T.Vector3()
    let last
    for(let i=0;i<path.length;i++) {
      const p=path[i], a=path[Math.max(0,i-1)], b=path[Math.min(path.length-1,i+1)]
      axis.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize()
      if(!i)normal.set(0,abs(axis.z)>.91?1:0,abs(axis.z)>.91?0:1)
      across.crossVectors(axis,normal).normalize()
      normal.crossVectors(across,axis)
      const first=solid.positions.length/3
      for(let j=0;j<n;j++) {
        const u=cos(tau*j/n), v=sin(tau*j/n)
        point([p[0]+r*(normal.x*u+across.x*v),p[1]+r*(normal.y*u+across.y*v),
          p[2]+r*(normal.z*u+across.z*v)],c,k*(.68+.35*u+.24*v))
      }
      if(i)connect(last,first,n)
      last=first
    }
  }
  const path=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n))
  const pole=(a,b,r,c,n)=>tube([a,b],r,c,n)
  const bar=(x,y,z,w,h,c)=>box(x,y,z,w,h,h,c)

  function crest(x,y,z,r) {
    // Five gold petals around a round centre.
    for(let j=0;j<5;j++) {
      const a=tau*j/5
      const p=(u,v)=>[x+r*(u*cos(a)+v*sin(a)),y+r*(v*cos(a)-u*sin(a)),z]
      quad(p(0,.11),p(.325,.58),p(0,1),p(-.325,.58),gold,.75,1.4)
    }
    quad([x-r*.18,y,z],[x,y+r*.18,z],[x+r*.18,y,z],[x,y-r*.18,z],cream)
  }

  function lantern(x,y,z,r,c=lamp) {
    const ribs=[]
    for(let i=0;i<=10;i++) {
      const f=i/10,h=(f-.5)*2.5, w=.58+.42*pow(sin(PI*f),.50)
      ribs.push([h*r,w*r,c,.63+.48*sin(PI*f)])
      if(i<10)ribs.push([(h+.056)*r,(w-.016)*r,c,.61+.18*sin(PI*f)])
    }
    turn(x,y,z,ribs,10,true)
    for(const s of [-1,1]) {
      turn(x,y,z,[[s*r*1.2,.68*r,ink],[s*r*1.32,.68*r,oxblood],[s*r*1.39,.44*r,gold],[s*r*1.39,0,gold]],8)
    }
    pole([x,y-1.36*r,z],[x,y-1.92*r,z],.095*r,gold,5)
    crest(x,y,z+1.007*r,.59*r)
    spot(x,y,z+1.08*r,9*r,10*r,c,.44)
    spot(x,y,z+1.09*r,3.1*r,4.2*r,0xffd684,.54)
  }

  function stoneLantern(x,z,k) {
    const y=.016
    const tiers=[
      [0,.31,slate],[.09,.31,stone],[.14,.23,slate],[.18,.21,stone],[.25,.11,slate],
      [.61,.105,stone],[.67,.18,slate],[.72,.19,stone],[.76,.255,slate],[.82,.245,stone],
      [.83,.17,0xff8135],[1.12,.17,cream],[1.13,.27,slate],[1.155,.335,ink],
      [1.21,.326,stone],[1.24,.26,slate],[1.37,.091,stone],[1.41,.072,slate],
      [1.455,.104,stone],[1.55,.021,stone],[1.56,0,gold],
    ]
    turn(x,y,z,tiers.map(([h,r,c])=>[h*k,r*k,c]),8)
    for(const s of [-1,1])for(const b of [-1,1]) {
      box(x+.13*s*k,y+.976*k,z+.13*b*k,.046*k,.35*k,.046*k,slate)
    }
    spot(x,y+.97*k,z+.19*k,1.55*k,1.4*k,0xff8749,.63)
    spot(x,y+.97*k,z+.195*k,.67*k,.66*k,0xffec93,.88)
    spot(x,.014,z,1.86*k,1.6*k,0xff974f,.31,true)
    spot(x,.016,z,k,.9*k,ink,1,true)
  }

  function tiles() {
    const centre=-7.23, depth=2.51, eave=3.51, rows=10, cols=32
    // Swept hips spread outwards at the corners. Each course overhangs
    // the previous one and has its own dark mechanical lip.
    for(const s of [-1,1]) {
      function p(u,v,h=0) {
        const curve=sweep*pow(abs(u),3.5)*(.25+.75*v)
        return [cx+width*u*(.69+.31*v),eave+rise*pow(1-v,1.65)+curve+h,centre+s*depth*v]
      }
      for(let j=0;j<rows;j++)for(let i=0;i<cols;i++) {
        const u=2*i/cols-1,b=u+2/cols,v=j/rows,a=(j+1)/rows
        const base=.42+.1*sin(4*i+9*j)+.12*(1-v)
        quad(p(u,v),p(b,v),p(b,a,.042),p(u,a,.042),tile,base,base*1.28)
        quad(p(u,a,.042),p(b,a,.042),p(b,a),p(u,a),roof,.91,.5)
      }
      for(let i=-16;i<=16;i++) {
        const edge=abs(i)===16
        tube(path(rows,v=>p(i/16,v,.035)),edge ? .073 : .023,edge?gold:tile,5,edge?1:1.28)
      }
      for(let i=0;i<cols;i++) {
        const u=2*i/cols-1,b=u+2/cols
        const fascia=(lo,hi,c)=>quad(p(u,1,lo),p(b,1,lo),p(b,1,hi),p(u,1,hi),c,.61,1)
        fascia(-.24,-.17,lacquer)
        fascia(-.17,-.123,gold)
        fascia(-.123,.02,roof)
        // Deep soffit above the illuminated brackets.
        const inner=t=>[cx+width*.86*t,3.13,centre+s*1.56]
        quad(p(u,1,-.24),p(b,1,-.24),inner(b),inner(u),oxblood,.91,.47)
        if(s>0) {
          const [x,y,z]=p(u,1)
          box(x,y-.095,z+.03,.076,.075,.064,brass)
          pole(p(u,1,-.232),inner(u),.028,hot,4)
        }
      }
      tube(path(24,t=>p(2*t-1,1,.021)),.049,tile,7,1.33)
      for(const side of [-1,1]) {
        const outer=[cx+side*width, eave+sweep,centre]
        for(let i=0;i<rows;i++) {
          quad(p(side,i/rows),p(side,(i+1)/rows),outer,outer,tile,.9,.36)
        }
        pole(p(side,1),outer,.062,roof,6)
      }
    }
    const ridge=eave+rise
    const crestline=path(24,f=>[cx+(f-.5)*1.47*width,ridge+.145*sweep*pow(abs(2*f-1),4),centre])
    tube(crestline,.174,roof,10)
    tube(crestline.map(([x,y,z])=>[x,y+.135,z]),.064,gold,8)
    const billets=[5,7,5,7,4,7][index]
    for(let i=0;i<billets;i++) {
      const x=cx+width*.98*(i/(billets-1)-.5)
      pole([x,ridge+.24,centre-.39],[x,ridge+.24,centre+.39],.089,brass,8)
      box(x,ridge+.24,centre+.39,.16,.16,.042,gold)
    }
    for(const s of [-1,1]) {
      const x=cx+width*.646*s
      const height=[.68,.44,.77,.55,.66,.64][index]
      for(const b of [-1,1]) {
        const p=t=>[x+b*t*height*.43,ridge+.15+t*height,centre+b*t*.57]
        pole(p(-.5),p(.78),.082,cedar,5)
        pole(p(.78),p(1),.092,gold,5)
      }
    }
  }

  function gable() {
    const z=-4.21, peak=1.02+.23*rise, base=3.19
    const rounded=index===0||index===3
    const p=(u,h=0,d=0)=>{
      const slope=rounded ? pow(1-u*u,3.4) : pow(1-abs(u),1.52)
      return [cx+porch*u,base+peak*slope+pow(abs(u),5)*.25+h,z-d]
    }
    for(let i=0;i<32;i++) {
      const u=i/16-1,v=u+.0625
      const band=(a,b,c)=>quad(p(u,a),p(v,a),p(v,b),p(u,b),c,.68,1.07)
      band(-.16,-.103,gold)
      band(-.103,.06,cream)
      band(.06,.195,roof)
      quad(p(u,.195),p(v,.195),p(v,.21,1.7),p(u,.21,1.7),tile,.88,.4)
      quad([cx+u*porch,3.046,z-.12],[cx+v*porch,3.046,z-.12],p(v,-.14,.12),p(u,-.14,.12),shade,.85,.49)
    }
    for(const [h,r,c] of [[.186,.065,tile],[.075,.024,gold],[-.16,.047,cedar]]) {
      tube(path(32,t=>p(t*2-1,h,-.018)),r,c)
    }
    for(const s of [-1,1]) {
      const inner=p(.095*s,-.27,.043), edge=p(s*.72,-.225,.043)
      pole(inner,edge,.06,hot,6)
      pole([cx+s*.14,3.16,z-.032],p(s*.23,-.27,.032),.069,lacquer,6)
      const [x,y]=p(s)
      box(x,y+.012,z-.07,.17,.25,.22,gold)
      const hook=[x,y-.1,z-.05]
      pole(hook,[x,y-.39,z-.05],.018,gold,5)
      lantern(x,y-.59,z-.05,.164)
    }
    box(cx,3.692,z-.004,.53,.61,.134,gold)
    box(cx,3.692,z+.068,.45,.52,.025,silk)
    crest(cx,3.69,z+.096,.201)
    bar(cx,3.067,z-.08,porch*1.91,.154,lacquer)
    bar(cx,3.159,z-.072,porch*1.88,.037,gold)
  }

  function shoji(x,y,z,w,h) {
    // Soft candlelight fades toward the arrises of each wooden frame.
    const first=solid.positions.length/3
    for(let row=0;row<=6;row++) {
      const start=solid.positions.length/3
      for(let col=0;col<5;col++) {
        const u=col/4, v=row/6
        const level=sin(u*PI)*sin(v*PI)
        const color=level>.62 ? 0xffef9f : level>.1 ? 0xffc563 : 0xff8240
        point([x+w*(u-.5),y+h*(v-.5),z],color,.72+.53*level)
      }
      if(start!==first)connect(start-5,start,5,false)
    }
    for(let j=-2;j<=2;j++) {
      box(x+j*w/4,y,z+.025,abs(j)===2 ? .074 : .021,h+.08,.064,oxblood)
    }
    for(let j=-3;j<=3;j++) {
      box(x,y+h*j/6,z+.038,w+.023,abs(j)===3 ? .075 : .022,.048,shade)
    }
    spot(x,y,z+.09,w*1.7,h*1.82,0xff932f,.25)
  }

  function post(x,z) {
    turn(x,0,z,[[.79,.16,ink],[.96,.16,brass],[1.01,.126,gold],[1.035,.118,lacquer],
      [2.54,.118,hot],[2.95,.12,lacquer],[2.99,.154,gold],[3.11,.154,shade]],12)
    for(let i=0;i<3;i++) {
      box(x,2.87+i*.117,z,.39+i*.19,.103,.41+i*.14,i===1?hot:lacquer)
      box(x,2.89+i*.117,z+.208+i*.07,.164,.071,.03,i===1?cream:gold)
    }
    bar(x,3.178,z,.81,.076,shade)
  }

  function house() {
    const half=width*.77, f=-5.16, deck=-4.56
    box(cx,.31,-7.01,half*2+.34,.65,4.69,0x392039)
    box(cx,.62,-6.98,half*2+.47,.16,4.76,oxblood)
    box(cx,.74,-6.97,half*2+.55,.12,4.82,cedar)
    box(cx,.715,deck+.007,half*2+.57,.034,.035,brass)
    box(cx,1.929,-7.29,half*2,2.28,3.14,shade)
    box(cx,1.934,-5.69,half*2,2.2,.12,0x4a1827)
    const ends=[1.127,(half+1.127)/2,half]
    for(const s of [-1,1]) {
      for(const x of ends)post(cx+s*x,f)
      for(let j=0;j<2;j++) {
        const x=cx+s*(ends[j]+ends[j+1])/2
        shoji(x,2.098,f-.407,ends[j+1]-ends[j]-.076,1.428)
        box(x,1.098,f-.391,.825,.355,.043,shade)
        for(let k=-2;k<=2;k++) {
          bar(x+k*.15,2.954,f-.382,.085,.081,gold)
        }
      }
      // Lit paper doors behind the noren.
      const door=cx+s*.512
      shoji(door,1.932,f-.313,.981,1.818)
      box(door,1.22,f-.24,.98,.48,.116,lacquer)
      bar(door,1.44,f-.158,.95,.031,gold)
      box(cx+s*.114,1.747,f-.172,.067,.383,.081,gold)
      const x=cx+s*(half+.11)
      for(let j=0;j<4;j++) {
        box(x,1.97,f-.38-.82*j,.185,2.34,.174,lacquer)
      }
      // Lacquered veranda railings and brass finials.
      const count=8
      for(let i=0;i<=count;i++) {
        const x=cx+s*lerp(1.21,half+.162,i/count)
        const end=i===0||i===count
        box(x,1.074,deck-.08,end ? .101 : .046,end ? .676 : .512,.083,lacquer)
        if(end)turn(x,1.404,deck-.08,[[0,.083,brass],[.057,.075,gold],[.113,0,cream]],8)
        if(i%2===0) {
          box(x,.351,deck-.085,.144,.57,.142,shade)
          box(x,.117,deck-.085,.219,.192,.194,slate)
          bar(x,.512,deck-.007,.057,.051,brass)
        }
      }
      for(const y of [.913,1.274]) {
        bar(cx+s*(half+1.36)/2,y,deck-.08,half-.932,.091,lacquer)
        if(y>1)bar(cx+s*(half+1.36)/2,y+.05,deck-.08,half-.932,.028,gold)
      }
      for(const dx of [.784,half-.442]) {
        const x=cx+s*dx, z=dx===.784?-4.429:-4.74
        pole([x,3.16,z],[x,2.708,z],.017,brass,5)
        lantern(x,2.473,z,.199,dx===.784?0xff6a31:lamp)
        spot(x,.809,z-.18,1.62,.86,0xff8b38,.29,true)
      }
      if(index===3)for(let i=0;i<6;i++) {
        const x=cx+s*(1.996+.134*i), length=.28+.32*sin(i*.73)**2
        for(let j=0;j<6;j++) {
          const h=3.13-j*length/6, w=.068-j*.0062
          quad([x,h-.128,-4.851],[x+w,h-.037,-4.86],[x,h+.019,-4.84],[x-w,h-.037,-4.86],
            j>3?0xdc9cff:0x9452d6,.78,1.13)
        }
      }
    }
    bar(cx,3.115,f,2*half+.59,.166,lacquer)
    box(cx,3.215,-7.02,2*half+.54,.121,4.21,oxblood)
    // Draped split curtains follow the porch cornice.
    for(let i=-2;i<=2;i++) {
      const x=cx+i*.459, z=-4.72
      for(let k=0;k<6;k++) {
        const hem=f=>[x+(f-.5)*.435,2.68-.077*sin(f*PI)+.025*abs(i),z+.031*sin(f*tau)]
        const a=hem(k/6), b=hem((k+1)/6)
        quad(a,b,[b[0],3.039,z],[a[0],3.039,z],silk,.95+.36*sin(k*.92),.51)
        quad(a,b,[b[0],b[1]+.033,b[2]],[a[0],a[1]+.033,a[2]],gold)
      }
      crest(x,2.825,z+.054,.123)
    }
    // A braided bell cord and slatted offering box at the top of the stairs.
    turn(cx,2.706,-4.403,[[-.14,.144,gold],[-.062,.101,brass],[.102,.076,cream],[.155,0,gold]],10)
    for(let i=0;i<2;i++) {
      tube(path(32,u=>[cx+.022*cos(10*PI*u+i*PI),2.584-1.187*u,-4.377+.022*sin(10*PI*u+i*PI)]),
        .025,i===0?cream:lacquer,5)
    }
    box(cx,1.041,-4.66,1.16,.497,.56,cedar)
    for(let j=-5;j<=5;j++)box(cx+.101*j,1.304,-4.66,.05,.046,.55,brass)
    for(const y of [.841,1.253])bar(cx,y,-4.36,1.243,.079,oxblood)
    for(const s of [-1,1])bar(cx+s*.536,1.047,-4.35,.094,.094,gold)
    crest(cx,1.046,-4.351,.143)
    for(let i=0;i<7;i++) {
      const z=-4.434+.194*i, y=.781-i*.112
      box(cx,y/2,z,2.03,y,.203,i%2===0?slate:0x736585)
      box(cx,y+.008,z,2.077,.028,.21,0xc59b8f)
      box(cx,y-.06,z+.105,1.93,.029,.016,0x47304a)
    }
    for(const s of [-1,1]) {
      const x=cx+s*1.013
      for(const i of [0,3,6]) {
        box(x,1.026-.112*i,-4.434+.194*i,.094,.561,.107,lacquer)
      }
      pole([x,1.382,-4.55],[x,.527,-3.084],.057,lacquer)
      pole([x,1.431,-4.55],[x,.577,-3.084],.018,gold,5)
    }
    spot(cx,.008,-4.32,9.5,3.52,ink,1,true)
    spot(cx,.018,-3.062,2.81,1.49,0xff8543,.21,true)
  }

  function shide(x,y,z,n) {
    // Each fold reverses the face of the paper. The root stays on the rope.
    const first=flags.positions.length/3
    const length=n%2===0 ? .316 : .381
    const edge=(j,side)=>{
      const flip=j%2===0 ? -1 : 1
      return [x+.047*flip+side*.052,y-length*j/4,z+flip*.019+side*.006]
    }
    for(let i=0;i<4;i++)flags.quad(edge(i,-1),edge(i,1),edge(i+1,1),edge(i+1,-1),
      i%2?0xffe0c7:0xfff8dc,1,.87)
    streamers.push({first,y,length})
  }

  function torii() {
    const z=-.61
    const profile=(u,h,d)=>[gx+u*1.949,gate+pow(abs(u),3.45)*.198+h,z+d]
    for(const [h,w,depth,c] of [[-.22,.173,.285,lacquer],[-.047,.044,.303,gold],
      [-.003,.169,.386,ink],[.166,.032,.407,tile]]) {
      const span=c===lacquer ? .932 : 1
      for(let i=0;i<24;i++) {
        const a=(i/12-1)*span,b=((i+1)/12-1)*span
        for(const s of [-1,1]) {
          const d=s*depth/2
          quad(profile(a,h,d),profile(b,h,d),profile(b,h+w,d),profile(a,h+w,d),c,.64,1.12)
          const k=s<0?h:h+w
          quad(profile(a,k,d),profile(b,k,d),profile(b,k,-d),profile(a,k,-d),c,s<0?.48:1.18)
        }
      }
      for(const s of [-1,1]) {
        const edge=(a,b)=>profile(s*span,h+w*a,depth*b/2)
        quad(edge(0,-1),edge(0,1),edge(1,1),edge(1,-1),c===ink?brass:c)
      }
    }
    const lintel=gate-.67
    bar(gx,lintel,z,3.044,.174,lacquer)
    bar(gx,lintel+.084,z,3.08,.023,hot)
    box(gx,gate-.443,z+.081,.394,.58,.138,gold)
    box(gx,gate-.443,z+.164,.342,.532,.039,oxblood)
    crest(gx,gate-.431,z+.19,.153)
    for(const s of [-1,1]) {
      const x=gx+s*1.133
      const rows=[[0,.241,slate],[.124,.244,stone],[.158,.207,ink],[.431,.193,ink],
        [.447,.196,brass],[.483,.182,gold],[.505,.169,shade],[.63,.17,lacquer],
        [1.218,.166,hot],[gate-.451,.149,lacquer],[gate-.38,.149,shade],[gate-.377,.211,ink],
        [gate-.328,.206,brass],[gate-.29,.237,gold],[gate-.21,.21,lacquer]]
      turn(x,0,z,rows.map(([y,r,c])=>[y,r,c,1,-s*y*.034]),16)
      box(gx+s*1.076,lintel,z+.15,.152,.098,.051,brass)
      box(gx+s*1.519,lintel,z,.072,.19,.202,ink)
      box(gx+s*1.525,lintel,z+.101,.039,.083,.018,gold)
      spot(x,.017,z,1.24,1.03,ink,1,true)
      const hook=gx+s*1.595
      pole([hook,gate-.083,z],[hook,gate-.46,z],.018,brass)
      lantern(hook,gate-.681,z,.163)
      spot(x,gate-.727,z+.206,.397,1.814,0xff923c,.23)
    }
    const ropeY=u=>lintel-.448+.217*u*u
    for(let j=0;j<3;j++) {
      tube(path(60,t=>{
        const u=2*t-1,a=tau*(10*t+j/3)
        return [gx+1.08*u,ropeY(u)+.025*cos(a),z+.171+.025*sin(a)]
      }),.026,[0xffdd8d,0xbd763e,0xe8b066][j],5)
    }
    for(let i=-2;i<=2;i++) {
      const u=i*.331
      shide(gx+u*1.08,ropeY(u)-.025,z+.192,i)
    }
    for(const s of [-1,1]) {
      for(const f of [.166,.5,.84]) {
        turn(gx+s*f*1.08,ropeY(f)-.025,z+.162,
          [[0,.037,brass],[-.047,.041,gold],[-.058,.032,brass],[-.164,.064,gold],[-.18,.052,brass]],7)
      }
    }
  }

  function approach() {
    // The stone paving approaches the steps at an angle. Wooden piles and
    // a slight crown lift the landing off the surface of the lake.
    const edge=(t,u,y)=>[gx+(cx-gx)*t+.986*u,y,-.797-2.369*t]
    for(let i=0;i<9;i++)for(let j=0;j<3;j++) {
      const l=j*2/3-1,r=l+.642,a=i/9,b=a+.104
      quad(edge(a,l,.027),edge(a,r,.027),edge(b,r,.027),edge(b,l,.027),
        (j+i)%3===1?0x8b8193:0x766c8b,.87,.68)
    }
    const deck=(u,h=0)=>.087+.111*sin(PI*u)+h
    const depth=u=>-.856+2.09*u
    for(let j=0;j<17;j++) {
      const u=(j+.5)/17
      box(gx,deck(u),depth(u),1.858,.125,.12,j%3===0?0x98494a:cedar)
    }
    for(const s of [-1,1]) {
      const x=gx+s*.857
      for(const [h,r,c] of [[-.08,.092,oxblood],[.237,.028,hot],[.467,.051,lacquer],[.501,.017,gold]]) {
        tube(path(12,t=>[x,deck(t,h),depth(t)]),r,c,6)
      }
      for(let j=0;j<=4;j++) {
        const t=j/4,z=depth(t),y=deck(t,.46)
        box(x,(y-.343)/2,z,.093,y+.343,.097,lacquer)
        if(j%2===0) {
          turn(x,y,z,[[0,.089,ink],[.063,.09,gold],[.097,.054,brass],[.153,.07,gold],[.21,0,cream]],8)
        }
      }
      stoneLantern(gx+s*1.759,-.662,1.02)
      stoneLantern(cx+s*1.318,-4.337,.837)
    }
  }

  tiles()
  house()
  gable()
  approach()
  torii()
  solid.finish()
  const papers=flags.finish()
  const shadows=dark.finish()
  const glows=light.finish()
  shadows.renderOrder=1
  glows.renderOrder=2
  const vertices=papers.geometry.attributes.position
  const rest=vertices.array.slice()
  let last=-1
  return (seconds,still,mode)=>{
    const quiet=still||mode==='eco'
    if(quiet ? last===null : last===seconds)return
    last=quiet?null:seconds
    glows.material.opacity=quiet ? .85 : .85+.052*sin(seconds*2.6)+.027*sin(seconds*5.8)
    for(const {first,y,length} of streamers) {
      for(let i=first;i<first+16;i++) {
        const t=(y-rest[i*3+1])/length
        const phase=seconds*3.1+rest[i*3]*1.73-t*1.4
        const wave=quiet?0:t*(.046*sin(phase)+.019*sin(2.23*phase))
        vertices.setX(i,rest[i*3]+wave)
        vertices.setZ(i,rest[i*3+2]+wave*.67)
      }
    }
    vertices.needsUpdate=true
  }
}
