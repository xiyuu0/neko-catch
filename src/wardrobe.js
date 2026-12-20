// Soft confectionery, café uniforms and matsuri outfits. All patterns are
// sewn in the same local coordinates as the original five seated cats.
import * as T from 'three'
const milk=0xfff8e8, cocoa=0x673738, rose=0xe84558, salmon=0xff8960, gold=0xffc556
const moss=0x6b9c57, nori=0x264c46, sky=0x90dce4, butter=0xffe285
const pi=Math.PI, sides=[-1,1]
const coats=[
  [0xfbb743,0xffde82,0xff8952],[milk,0xff9e79,nori,0x395851],
  [0xffb4c7,0xfef6dd,0xfe7692,0xbad282],[0x91b361,0xe0edac,0xcf6c5e,0x699566],
  [0xe99a4e,0xffcf88,0xf86e5d],[0xe6a05c,0xffc682,cocoa,0xc57739],
  [0xffefc8,0xe2a142,0xf27565],[0xc0d874,0xffe895,0xdc9962,0x99c883],
  [0xffe4c2,0x90564a,0xb33435,0x366553],[0xfff4de,0xf7899b,0xf4415b,0xff9eb6],
  [0xf2c191,0xffc1ca,0xffcb4d,0x525297],[milk,0xffc9ae,0xc91e3b,0xfffbec],
  [0x423c68,0x232644,0xffb741,0x342e57],[milk,0xff9576,0xffcb5a,0xfad9a3],
  [0xf0b988,0xffde99,0xe1563b,0x2b6367]
]
const tabbies=[
  [0xf3bb80,0xb56843],[0xa59cad,0x635671],[0xffad65,0xd7753d],
  [0xdfbb9a,0x9a6049],[0x777887,0x4b455b]
]
const friends=[[0xfbe0d5,0xf3afac],[0xad7658,0x7b4a39],[0xed9b56,0xb65138],[0xc68c58,0x986343],[0x415978,0x293953]]
export const wardrobe=[
  ...coats.map(([hood,trim,bow,outfit],i)=>{
    const [fur,stripe]=tabbies[[4,0,1,2,3,0,4,1,2,3,0,4,1,2,0][i]]
    return {hood,trim,bow,outfit,fur,stripe,tilt:[-.035,.018,.037,-.028,.033][i%5]}
  }),
  ...friends.map(([fur,stripe])=>({fur,stripe}))
]
const round=v=>Math.sign(v)*Math.abs(v)**.45
const puff=(u,v,w)=>[round(u),round(v),round(w)]
const taper=(u,v,w)=>[u*(1-.47*v),v,w*(1-.47*v)]
const petals=(n,draw)=>{for(let i=0;i<n;i++)draw(i*2*pi/n,i)}
function blossom({oval},x,y,z,r,c=0xff92b5){
  petals(5,t=>oval(c,x+r*.57*Math.sin(t),y+r*.57*Math.cos(t),z,r*.35,r*.52,r*.21,-t,null,10))
  oval(butter,x,y,z+.17*r,r*.28,r*.28,r*.2,0,null,10)
}
function twist({oval,cluster},r){
  // A continuous crescent under the overlapping flaky layers.
  oval(0xd78d39,0,.034*r,0,1.26*r,.44*r,.47*r,0,
    (a,b,c)=>[a,b+.52-1.71*a*a,c],32)
  for(let i=-3;i<=3;i++){
    const t=i*.39, k=1-Math.abs(i)*.18
    cluster(()=>{
      oval(i%2?0xe79a47:0xf7b555,0,0,0,r*(.432-.040*Math.abs(i)),.62*k*r,.66*k*r,0,
        (u,v,w)=>[u*(1-.18*v),v,w*(1-.21*v)],18)
      oval(0xffd778,0,.275*r*k,.471*r*k,.1*r*k,.155*r*k,.118*r*k,.2,null,10)
    },[1.17*r*Math.sin(t),1.17*r*(Math.cos(t)-.76),0],-t)
  }
}
function loaf({oval},r){
  for(const [a,c] of [[1,0xc9793b],[.82,0xffecb5]]){
    oval(c,0,0,(1-a)*r*1.6,r*a,r*a,.34*r*a,0,
      (x,y,z)=>[round(x)*(1+.2*Math.exp(-((round(y)-.52)**2)*10)),round(y),round(z)],24)
  }
  oval(0xffcd41,0,.06*r,.59*r,.39*r,.32*r,.074*r,.24,puff,14)
}
function berry({oval},x,y,z,r){
  oval(0xed3b50,x,y,z,r,1.12*r,r,0,(a,b,c)=>[a*(1+.32*b),b,c*(1+.32*b)],18)
  for(const [v,n] of [[-.42,6],[.04,7],[.5,8]])petals(n,t=>{
    const s=r*(1+.32*v)*Math.sqrt(1-v*v)
    oval(0xffecac,x+s*Math.sin(t),y+v*r*1.12,z+s*Math.cos(t),r*.061,r*.11,r*.06,0,null,8)
  })
  petals(5,t=>oval(moss,0,0,0,r*.25,r*.121,r*.52,0,(a,b,c)=>[a,b-.62*c,c],12)
    .rotateY(t).translate(x+.35*r*Math.sin(t),y+1.075*r,z+.35*r*Math.cos(t)))
}
function ear({oval,coat:{fur}},s,h=.912){
  const shape=(a,b,c)=>[a*(1-.53*b),b,c*(1-.47*b)]
  oval(fur,s*.202,h,0,.082,.118,.075,-s*.61,shape,22)
  oval(0xffa39b,s*.218,h+.011,.042,.046,.076,.033,-s*.61,shape,16)
}
// The woven tag projects out of the rear side seam, a tiny paw in relief.
export function garmentTag({oval,cluster},at=[.332,.165,-.089]){
  cluster(()=>{
    oval(milk,0,0,0,.055,.028,.005,0,puff,12)
    oval(rose,.011,-.005,.005,.01,.008,.002,0,null,10)
    for(const j of [-1,0,1])oval(rose,.011+.01*j,.008-.003*j*j,.005,.0036,.0044,.002,0,null,8)
  },at,-.24,.4)
}

export function tailoring(id,H) {
  const {oval,cord,cluster,section,coat:{trim,outfit,hood,bow}}=H
  section('Thread')
  garmentTag(H)
  // Rolled piping runs around the skirt, leaving the front open for the paws.
  const hem=[]
  for(let i=-10;i<=10;i++){
    const a=i*.194
    const r=.358+.006*Math.cos(a*9+.6)
    hem.push([r*Math.sin(a),.147+.008*Math.cos(5*a)+.002*Math.sin(7*a),
      -.008-.302*Math.cos(a)+.017*(i/10)**4])
  }
  cord(trim,.006,hem)
  section('Velour')
  if(id<5){
    // A double satin tail under the original bow and tiny fabric ornaments.
    for(const s of sides)oval(bow,.028*s,.39,.264,.015,.04,.014,.5*s,taper,14)
    if(id===0) for(const s of sides)oval(hood,s*.333,.23,-.041,.062,.043,.104,s*.53,
      (x,y,z)=>[x-.67*s*z,y+.44*z,z*(1-.27*s*x)],20)
    if(id===1)for(const s of sides)for(let j=0;j<3;j++)
      oval(0xffe271,s*(.298-.007*j),.297-j*.036,.103+j*.019,.055,.049,.071,.26*s,null,15)
    if(id===2)blossom(H,-.28,.238,.211,.036)
    if(id===3)for(const s of sides)blossom(H,.279*s,.237,.209,.032,0xffeff6)
    if(id===4)for(const s of sides)oval(0x588f78,s*.298,.245,.20,.028,.057,.014,.62*s,taper,16)
    return
  }
  // Kimono and happi jackets with overlapping collars, sash and long sleeves.
  if(id>=15||id===13){
    const cloth=outfit||hood, obi=[0xff96ad,0xd5253f,0xab3246,0xd62737,0xd46a36][id-15]??0x79432b
    oval(obi,0,.241,-.013,.35,.06,.332,0,(a,b,c)=>[a,round(b),c],32)
    for(const s of sides){
      const stitch=side=>[[s*.174,.441,.219],[s*.125,.385,.251],[s*.011,.315,.255],[-s*.096,.27,.235]]
        .map(([x,y,z])=>[x,y+side,z+.019*s])
      cord(milk,.029,stitch(.012))
      cord(obi,.017,stitch(-.007))
      cluster(()=>{
        oval(cloth,0,0,0,.101,.134,.088,.19*s,(u,v,w)=>[u*(1-.24*v),v,w],23)
        oval(trim,0,.069,.052,.091,.064,.057,.18*s,null,16)
        if(id===15||id===19) {
          blossom(H,0,-.039,.087,.035,id===15?0xfdaacc:0xffce83)
          blossom(H,s*.047,.009,.074,.019,milk)
        }
        if(id===16)for(const y of [-.079,-.056])cord(obi,.006,[[-.07,y+.02,.046],[0,y,.075],[.07,y+.02,.046]])
        if(id===17)for(const t of [-1,1])cord(0x807ba1,.008,[[-.079,t*.068,.064],[0,0,.089],[.079,-t*.068,.064]])
      },[s*.227,.282,.195],s*.045,s*.27)
      oval(obi,s*.069,.292,-.326,.091,.074,.055,s*.38,
        (a,b,c)=>[a,b*(1+.5*s*a),c],20)
    }
    oval(bow,0,.291,-.364,.046,.045,.033)
    if(id===17)cluster(()=>{
      cord(0x644733,.017,[[0,-.27,0],[0,0,0],[0,.26,0]])
      for(let j=0;j<5;j++)oval(j%2?rose:0x292339,0,.18+j*.023,0,.028,.017,.029)
      oval(gold,0,.158,0,.062,.01,.049)
    },[-.173,.339,-.3],1.02)
  }
}
// Crown details change both the front silhouette and the side view.
export function costumeHood(id,H){
  const {oval,cord,cluster,coat:{hood,trim,fur}}=H
  const pin=draw=>cluster(draw,[.237,.816,.21],-.48,.54,-.5)
  if(id===0){
    // Soft white teeth set into the upper part of the shark hood.
    for(let i=-2;i<=2;i++){
      const t=i*.186
      oval(milk,.249*Math.sin(t),.651+.198*Math.cos(t),.278,.015,.021,.01,-t,
        (x,y,z)=>[x*(1+.53*y),y,z],13)
    }
  }else if(id===1){
    pin(()=>blossom(H,0,0,.02,.048,milk))
  }else if(id===2){
    pin(()=>{
      for(const s of sides)oval(0xff9eb4,.031*s,0,.026,.036,.028,.02,.35*s,(a,b,c)=>[a,b*(1+.38*s*a),c])
      oval(0xffc9ce,0,0,.043,.017,.019,.017)
    })
  }else if(id===3){
    pin(()=>{blossom(H,0,0,.025,.054);blossom(H,-.061,-.012,.03,.029,milk)})
  }else if(id===4){
    pin(()=>{
      for(const s of sides)oval(0x61b499,s*.025,.012,.028,.023,.045,.01,-.87*s,taper)
      oval(0xffb2a9,0,-.014,.032,.014,.014,.013)
    })
  }else if(id===5){
    for(const s of sides){
      oval(0xf65f3b,s*.049,.991,-.045,.058,.105,.043,-s*.59,(x,y,z)=>[x*(1+.41*y),y,z-.48*y],24)
      cord(0xffab6b,.006,[[s*.015,.942,.011],[s*.047,.99,.004],[s*.102,1.048,-.015]])
    }
    for(let j=0;j<3;j++)for(let i=-5;i<=5;i++){
      const a=i*.24+j*.073
      const k=(.92+.17*Math.sin(i*32+j*17))*.032
      oval([0xffc65c,0xffdb78,0xf5ad37][(i+j+6)%3],(.30+j*.021)*Math.sin(a),.665+(.256+j*.011)*Math.cos(a),
        .184-j*.094,k,k*.91,k,0,null,10)
    }
  }else if(id===6){
    // Salmon nigiri cap with diagonal fat lines.
    oval(salmon,0,.928,-.017,.313,.085,.219,0,
      (x,y,z)=>[round(x),round(y)-.85*x*x-.24*z*z,round(z)],36)
    for(let j=-2;j<=2;j++){
      const x=j*.102
      cord(0xffdfb2,.012,[-1,-.81,-.45,0,.47,.84,.96].map(t=>{
        const u=x+.04*t
        return [u,1.01-.077*(u/.313)**2-.027*t*t,t*.217-.017]
      }))
      cord(0xffdfb2,.01,[[x+.041,.967,.187],[x+.051,.928,.205],[x+.032,.866,.189]])
    }
  }else if(id===7){
    for(let i=-1;i<=1;i++)
      oval([0x95c785,milk,0xf984a3][i+1],i*.113,.969+i*.016,0,.067,.069,.07,0,null,20)
    cord(0xb37842,.011,[[-.23,.936,0],[0,.967,0],[.208,.998,0]])
    pin(()=>blossom(H,0,0,.022,.042,rose))
  }else if(id===8){
    for(let j=0;j<4;j++)oval([0x759e46,0xa6c255,0xc8d782,0x9bb957][j],.012*Math.cos(j*4),.924+.048*j,0,
      .15-.035*j,.057,.13-.026*j,-.2+j*.14,(x,y,z)=>[x+.18*y,y,z],24)
    pin(()=>{for(const s of sides)oval(moss,s*.025,.01,.023,.025,.058,.018,-.88*s,taper)})
  }else if(id===9){
    for(const s of sides)oval(0xc37838,.246+s*.018,.879+s*.052,.006,.061,.116,.049,-1.34+.59*s,(a,b,c)=>[a*(1+.34*b),b,c],19)
    oval(0xffcf76,-.18,.875,.125,.046,.044,.033)
    oval(cocoa,-.18,.879,.153,.025,.026,.018)
    for(let i=-2;i<=2;i++)for(const s of sides){
      cord(0xcb793c,.005,[-1,-.5,0,.5,1].map(t=>{const x=i*.046+.043*t*s
        return [x,.68+.287*Math.sqrt(1-(x/.347)**2-t*t*.208),.15*t]}))
    }
  }else if(id===10)cluster(()=>twist(H,.224),[0,.903,-.02],.05)
  else if(id===11){
    cluster(()=>loaf(H,.144),[0,.923,0],-.23)
    pin(()=>berry(H,0,0,.015,.048))
  }else if(id===12){
    oval(0xc0da75,0,.876,.01,.254,.151,.219,0,null,32)
    for(const s of sides)for(let j=-3;j<=3;j++){
      const r=j*.24,l=Math.sqrt(1-r*r)
      cord(0xffe593,.008,Array.from({length:11},(_,i)=>{
        const t=(i-5)*.253
        return [.255*(r-.707*l*Math.sin(t))*.816,.876+.152*l*Math.cos(t),
          .01+.219*(.707*r+l*Math.sin(t))*.816*s]
      }))
    }
  }else if(id===13){
    for(const s of sides)ear(H,s)
    oval(0x814536,0,.934,0,.227,.089,.18,-.17,(a,b,c)=>[a*(1+.15*b),b,c],28)
    oval(0x6a3f36,.007,.893,.109,.21,.032,.139,-.157,null,24)
    oval(gold,-.108,.969,.148,.032,.03,.014)
  }else if(id===14){
    for(let i=-5;i<=5;i++){
      const t=.254*i
      oval(milk,.289*Math.sin(t),.67+.237*Math.cos(t),.233,.044,.038,.043,0,null,14)
    }
    for(let i=-1;i<=1;i++)berry(H,.123*i,.962-Math.abs(i)*.035,.038,.069)
    pin(()=>blossom(H,0,0,.026,.046,rose))
  }else {
    for(const s of sides)ear(H,s)
    if(id===15||id===16){
      pin(()=>{
        for(const s of sides){
          oval(rose,s*.036,.026,.034,.057,.047,.023,s*.56,puff)
          cord(gold,.004,[[s*.019,0,.04],[s*.031,-.069,.034],[s*.02,-.127,.03]])
          oval(gold,s*.02,-.129,.03,.013,.018,.013)
        }
        blossom(H,0,.006,.062,.044,id===16?milk:0xffb0c2)
      })
    }else if(id===17){
      oval(0x9cabc7,0,.889,.199,.106,.034,.029,0,puff,20)
      for(const s of sides)oval(0x343854,.08*s,.889,.225,.007,.007,.006)
      blossom(H,0,.89,.231,.028,0x372c54)
    }else if(id===19){
      pin(()=>{
        for(const s of sides)oval(milk,.055*s,.066,.041,.038,.064,.026,-.46*s,taper)
        oval(milk,0,0,.046,.107,.094,.044,0,(x,y,z)=>[x*(1+.21*y),y,z],25)
        for(const s of sides){
          cord(0xbf3329,.007,[[s*.022,.004,.087],[s*.049,.016,.084],[s*.078,.031,.074]])
          cord(cocoa,.004,[[s*.023,-.014,.087],[s*.043,-.008,.086],[s*.061,.001,.081]])
          oval(0xf36143,s*.055,-.026,.08,.015,.006,.007,.4*s)
        }
        oval(cocoa,0,-.05,.082,.011,.008,.009)
        oval(rose,0,.046,.083,.01,.022,.006,0,taper,12)
      })
    }
  }
}

function miniFish({oval,cord}) {
  const z=.345
  for(const s of sides)oval(0xd7863d,.103,.298+.024*s,z,.027,.043,.028,-s*.67,taper,12)
  oval(0xf4ad54,-.013,.295,z,.111,.077,.059,0,null,24)
  oval(cocoa,-.077,.301,z+.049,.01,.011,.004)
  for(let j=0;j<2;j++)for(const s of sides)cord(0xc97932,.0036,[-1,0,1].map(t=>[j*.029-.016+.024*s*t,.30+t*.034,z+.059-.006*t*t]))
}

export function accessories(id,H) {
  const {oval,cord,cluster,turned}=H
  const z=.338
  if(id===5) {
    // Tapered lemon segment, embroidered spokes on both sides.
    for(const [r,d,c] of [[.104,.045,0xffc410],[.09,.048,0xfff4be],[.078,.052,0xffd844]])
      oval(c,0,.292,z,r,r,d,0,(x,y,w)=>[x,y,round(w)],20)
    petals(7,t=>cord(milk,.003,[[0,.292,z+.052],[.064*Math.sin(t),.292+.064*Math.cos(t),z+.047]]))
  } else if(id===6){
    oval(milk,0,.259,z,.106,.055,.071,0,puff,20)
    oval(butter,0,.338,z,.121,.041,.088,0,puff,20)
    oval(nori,0,.298,z,.033,.089,.096,0,puff,18)
  } else if(id===7){
    cluster(()=>{
      cord(0xc78e55,.007,[[0,-.165,0],[0,.149,0]])
      for(let i=-1;i<=1;i++)oval([0x8dc174,0xfff5d6,0xf693a6][i+1],0,i*.088,0,.059,.052,.058,0,null,18)
    },[0,.284,z+.027],-.6)
  } else if(id===8||id===13){
    const bowl=id===8
    turned(bowl?0xf6e8c9:0xfff8ed,[[0,0],[.06,0],[.064,.017],[.075,.024],[.095,.061],[.107,.11],[.109,.125],[.104,.133],[.096,.132],[.093,.117],[0,.116]],0,.215,z)
    oval(bowl?0x8dab58:0xaf6440,0,.339,z,.099,.009,.099,0,null,22)
    if(bowl) {
      turned(nori,[[.079,0],[.083,.007]],0,.243,z)
      for(const s of sides)oval(moss,.017*s,.291,z+.095,.013,.027,.006,-.63*s,taper)
    }else{
      cord(milk,.012,[[.095,.337,z],[.143,.334,z+.023],[.143,.291,z+.027],[.084,.256,z]])
      for(const s of sides) {
        oval(milk,.013*s,.349,z,.021,.003,.044,0,(a,b,c)=>[a-.63*s*c,b,c])
        oval(cocoa,.013*s,.297,z+.097,.012,.025,.01,-.36,null,14)
      }
      cord(butter,.002,[[0,.315,z+.104],[.003,.297,z+.108],[0,.281,z+.099]])
    }
  } else if(id===9)miniFish(H)
  else if(id===10)cluster(()=>twist(H,.108),[0,.296,z],-.18)
  else if(id===11)cluster(()=>loaf(H,.09),[0,.3,z],.14)
  else if(id===12) {
    oval(0xaecd69,0,.29,z,.106,.092,.088,0,null,22)
    for(let j=-2;j<=2;j++) for(const s of sides){
      const u=j*.324,r=Math.sqrt(1-u*u)
      cord(0xffeda8,.0039,[-1.28,-.66,0,.66,1.28].map(t=>[
        .077*(u-r*Math.sin(t)),.29+.066*s*(u+r*Math.sin(t)),z+.09*r*Math.cos(t)
      ]))
    }
    cord(moss,.007,[[0,.377,z],[0,.404,z],[.041,.405,z]])
  } else if(id===14){
    for(let i=0;i<4;i++)oval(i%2?milk:0xffd890,0,.238+.034*i,z,.11,.023,.081,0,puff,18)
    berry(H,0,.382,z+.028,.044)
    for(const s of sides)oval(rose,s*.053,.288,z+.082,.024,.018,.007,0,taper)
  } else if(id===15){
    // Pleated uchiwa fan and bamboo ribs.
    cord(0xb87c4b,.009,[[0,.158,z],[0,.359,z]])
    oval(0xffb8cf,0,.321,z+.022,.107,.101,.021,0,(a,b,c)=>[a,b,c*(1-.4*b)],30)
    for(let i=-4;i<=4;i++) {
      const t=i*.38
      cord(0xffedb6,.0021,[[0,.223,z+.029],[.06*Math.sin(t),.295+.051*Math.cos(t),z+.043],
        [.099*Math.sin(t),.318+.093*Math.cos(t),z+.029]])
    }
    blossom(H,0,.344,.408,.042,milk)
  } else if(id===16){
    oval(rose,0,.283,z,.085,.11,.043,0,(a,b,c)=>[round(a)*(1-.25*Math.max(0,b)),round(b),round(c)],18)
    cord(gold,.005,[[-.035,.366,z+.044],[0,.424,z],[.035,.366,z+.044]])
    for(const s of sides)cord(gold,.003,[[.055*s,.346,z+.041],[.065*s,.288,z+.044],[.064*s,.221,z+.04]])
    blossom(H,0,.29,z+.045,.043,butter)
  } else if(id===17){
    for(let j=0;j<4;j++)cluster(()=>{
      oval(0xbecfe5,0,.054,0,.038,.074,.026,0,taper)
    },[0,.303,z],j*pi/2+.37)
    oval(0xffab4f,0,.301,z+.024,.035,.035,.016)
    oval(0x3a3c50,0,.301,z+.04,.015,.015,.007)
  } else if(id===18){
    oval(gold,0,.284,z,.098,.142,.044,0,null,24)
    for(let j=-3;j<=3;j++){
      const h=Math.abs(j)/4, r=.084*Math.sqrt(1-h*h)
      cord(0xe79521,.005,[-1,0,1].map(x=>[x*r,.284+j*.033,z+.044*Math.sqrt(1-h*h)*(1-.4*x*x)]))
    }
    oval(0xffdf82,0,.284,.382,.049,.09,.014)
    for(const y of [.265,.305,.331])cord(cocoa,.004,[[-.031,y,.397],[.031,y,.397]])
    cord(cocoa,.004,[[0,.353,.397],[0,.289,.399],[-.02,.239,.395]])
    cord(cocoa,.004,[[.029,.307,.396],[.029,.241,.395],[.012,.244,.395]])
  } else {
    cord(0xb46d37,.008,[[0,.167,z],[0,.328,z]])
    oval(0xe63643,0,.322,z,.099,.102,.099,0,null,23)
    oval(0xffafb1,-.046,.361,z+.078,.012,.024,.006,-.5,null,12)
    oval(0xff8290,-.069,.337,z+.071,.005,.008,.005)
    oval(moss,.006,.412,z,.045,.015,.021,.36,null,14)
  }
}
