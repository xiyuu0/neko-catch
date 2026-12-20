import {garmentTag} from './wardrobe.js'
const milk=0xfff5dc,inner=0xffb1ad,ink=0x37252b,rose=0xe87374
const sides=[-1,1],pi=Math.PI

// Painted cheek patches wrap the actual head. The reverse of the head
// samples only the coat colour in the corner of its UV map.
export function faceMarks(i,col,base,fur,brown,x,y,smooth){
  if(i===20)col.copy(base).lerp(fur,smooth(x*x+y*y,.2,.99)*.81)
  if(i===21)col.copy(fur).lerp(base,1-smooth(y+.36*x*x,-.28,-.04))
  if(i===22)col.copy(fur).lerp(base,1-smooth(y+.02+.3*Math.sin(3.6*x),-.24,.12))
  if(i===23)col.copy(fur).lerp(brown,.13*smooth(x*x+y*y,.68,1.01))
  if(i===24){
    const patch=((x-.282)/.486)**2+((y+.115)/.727)**2
    col.copy(fur).lerp(base,1-smooth(patch,.925,1.07))
  }
}

export function friend(id,H){
  const {section,oval,cord,cluster,coat:{fur,stripe}}=H
  const lop=id===20,otter=id===21,shiba=id===22,capy=id===23,bird=id===24
  const [rx,ry,rz,cy]=[[.319,.274,.271,.65],[.334,.25,.294,.658],
    [.34,.28,.286,.654],[.324,.28,.305,.642],[.319,.293,.286,.664]][id-20]
  section('Velour')
  const front=(x,y)=>.024+rz*Math.sqrt(Math.max(0,1-(x/rx)**2-((y-cy)/ry)**2))
  const taper=(x,y,z)=>[x*(1-.43*y),y,z*(1-.38*y)]
  const coat=lop?milk:fur
  oval(coat,0,.291,-.023,bird ? .311:.256,.298,bird ? .268:.226,0,
    (x,y,z)=>[x*(1-.12*y),y,z*(1-.12*y)],32)
  oval(capy?0xe7b47c:milk,0,.271,.089,bird ? .263:.208,.252,bird ? .204:.16,0,null,26)
  garmentTag(H,[bird ? .29:.24,.172,-.071])
  if(lop)oval(0xffecd5,0,.182,-.237,.096,.092,.097)
  else if(otter)oval(fur,.081,.127,-.249,.1,.082,.214,0,
    (x,y,z)=>[x-.76*z+.66*z*z,y-.25*z,z],20)
  else if(shiba) {
    for(let k=0;k<10;k++){
      const a=k*.54, r=.145-.007*k
      oval(k>6?milk:fur,r*Math.cos(a)-.092,.238+r*Math.sin(a),-.224-k*.006,.076,.085,.065,a,null,15)
    }
  }
  for(const s of sides){
    if(bird){
      for(let j=-1;j<=1;j++)oval(0xffaa40,.138*s+.044*j,.066,.208,.044,.054,.117,.16*s,
        (a,b,c)=>[a*(1+.17*c),b,c],16).rotateY(-j*.108)
      oval(fur,.278*s,.313,.057,.095,.191,.09,.36*s,(a,b,c)=>[a*(1+.28*b),b,c-.42*b],22)
    }else{
      const paw=capy?0x815035:otter?0x774937:milk
      oval(coat,s*.171,.146,.073,.126,.126,.146,s*.18,null,21)
      cluster(()=>{
        oval(paw,0,0,0,.098,lop ? .11:.094,.094,0,null,24)
        if(lop||shiba){
          for(let j=-1;j<=1;j++)oval(inner,j*.033,.027-.009*j*j,.088-.007*j*j,.012,.015,.009,-j*.21,null,10)
          oval(inner,0,-.022,.09,.034,.024,.008)
        }else for(let j=-1;j<=1;j++){
          cord(0x58363a,.0033,[[j*.029,.074,.051],[j*.032,.055,.073],[j*.033,.02,.092]])
        }
      },[.162*s,.111,.207],s*-.34,.18*s)
      oval(coat,s*.194,.318,.139,.084,.099,.119,s*.29,
        (x,y,z)=>[x-.34*s*z,y-.08*z,z],22)
      oval(paw,s*.112,.302,.276,.069,.076,.083,-s*.45,null,18)
    }
  }
  if(shiba||bird||lop){
    const cloth=lop?0xe9a2bc:shiba?0x368776:0xd63f4f
    oval(cloth,0,.431,0,bird ? .304:.27,.064,bird ? .283:.252,0,null,32)
    if(bird)cluster(()=>{
      oval(cloth,0,0,0,.055,.13,.038,0,(x,y,z)=>[x,y,z+.59*y-.44*y*y],22)
      for(const y of [-.09,-.055])cord(milk,.009,[[-.041,y,-.011],[0,y-.005,.007],[.041,y,-.011]])
      for(let j=-2;j<=2;j++)oval(rose,j*.017,-.123,-.038,.008,.026,.009,.057*j)
    },[.18,.313,.236],.43)
    else{
      for(const s of sides)oval(cloth,s*.046,.425,.262,.052,.037,.026,s*.43,
        (a,b,c)=>[a,b*(1+.45*s*a),c])
      oval(0xffcb69,0,.423,.285,.027,.029,.021)
    }
  }
  // The face is a single continuous rounded surface, not a cat in a hood.
  section('Face')
  const head=oval(0xffffff,0,cy,.024,rx,ry,rz,0,null,48)
  const {position:p,uv}=head.attributes
  for(let i=0;i<p.count;i++){
    const x=p.getX(i)/rx,y=(p.getY(i)-cy)/ry
    uv.setXY(i,p.getZ(i)<.02 ? .02:.5+.47*x,p.getZ(i)<.02 ? .02:.5+.47*y)
    if(shiba||otter)p.setX(i,x*rx*(1-.127*y))
  }
  head.computeVertexNormals()
  section('Velour')
  for(const s of sides) {
    if(lop)cluster(()=>{
      const droop=(a,b,c)=>[a*(1-.14*b)-.64*s*b*b,b,c-.54*b]
      oval(0xffeadb,0,0,0,.099,.245,.089,0,droop,26)
      oval(0xffbcb8,0,-.02,.049,.067,.196,.051,0,droop,24)
    },[s*.324,.606,.041],s*.25,.25*s)
    if(shiba){
      oval(fur,s*.207,.878,0,.107,.145,.094,-s*.48,taper,24)
      oval(0xffc0a0,s*.216,.896,.062,.066,.09,.049,-s*.49,taper,20)
    }
    if(capy||otter){
      const x=capy ? .208:.304,y=capy ? .862:.733
      oval(capy?0x996341:fur,s*x,y,0,.073,.078,.065,s*-.37,null,21)
      oval(capy?0x704233:0xe19880,s*x,y+.009,.035,.046,.05,.036,-s*.34,null,18)
    }
  }
  if(lop){
    for(const s of sides)oval(0xde789f,-.251+.038*s,.827,.133,.052,.037,.027,.32*s)
    oval(0xffcd66,-.25,.827,.161,.022,.024,.018)
  }
  if(capy||bird){
    if(capy){
      oval(0xffa22a,.042,.964,0,.087,.078,.089,0,null,23)
      oval(0x648b34,.081,1.045,.01,.052,.018,.023,.22,taper)
      cord(0x87502f,.007,[[.035,1.025,0],[.039,1.057,0]])
    }else{
      oval(fur,-.026,.948,-.029,.024,.065,.027,.54,taper)
      oval(fur,.023,.94,-.027,.023,.056,.026,-.86,taper)
    }
  }
  const eye=capy ? .156:bird ? .105:.122
  section('Thread')
  for(const s of sides){
    const x=eye*s,y=cy-(capy ? .012:.047),z=front(x,y)
    if(capy)cord(ink,.007,[[x-.038,y+.008,z+.022*s],[x,y,z+.006],[x+.038,y+.008,z-.022*s]])
    else {
      cluster(()=>{
        oval(ink,0,0,0,.03,.036,.011,0,null,24)
        oval(0x553c46,0,-.012,.007,.025,.019,.006,0,null,15)
        oval(0xfff9e6,-.01,.014,.009,.008,.009,.004,0,null,12)
      },[x,y,z+.002],s*.087,.37*s,.15)
    }
    if(shiba)oval(milk,x*.87,y+.079,front(x*.87,y+.079),.031,.016,.009,-.21*s,null,18)
    if(otter)for(let i=0;i<2;i++){
      cord(0x804c47,.0029,[[.14*s,.54-i*.015,.246],[.196*s,.548-i*.024,.204],[.253*s,.553-i*.027,.16]])
    }
  }
  if(bird){
    oval(0xffb02a,0,.552,.302,.069,.039,.057,0,taper,22)
    cord(0xb56230,.003,[[-.058,.542,.328],[0,.54,.359],[.058,.542,.328]])
  }else{
    const y=capy ? .562:lop ? .56:.545,d=front(0,y)
    let z=d+.003
    if(!lop){
      for(const s of sides)oval(capy?0x885032:milk,s*.043,y-.012,d-.006,.077,.067,.059,s*.17,null,21)
      z+=.041
    }
    oval(lop?0xd86978:ink,0,y+.026,z+.005,lop ? .015:.042,lop ? .011:.026,.015,0,
      (a,b,c)=>[a*(1+.27*b),b,c],19)
    if(!lop)oval(0xad8388,-.015,y+.034,z+.018,.009,.004,.004)
    cord(ink,.0035,[[0,y+.019,z+.005],[0,y-.004,z+.008]])
    for(const s of sides)cord(ink,.0033,[[0,y-.003,z+.007],[s*.016,y-.018,z+(lop?-.005:.009)],[s*.031,y-.012,z+(lop?-.005:.011)]])
  }
  section('Accessory')
  if(lop)cluster(()=>{
    oval(0xff9344,0,0,0,.068,.116,.062,0,(a,b,c)=>[a*(1+.51*b),b,c*(1+.54*b)],22)
    for(const s of [-1,0,1])oval(0x90b552,s*.026,.116,0,.02,.053,.02,-s*.65,null,14)
    for(let i=-1;i<=1;i++)cord(0xd66737,.003,[[.009,.036*i,.061+i*.012],[.04,.038*i,.042+i*.013]])
  },[0,.28,.304],-.47)
  if(otter){
    for(let i=-3;i<=3;i++)cluster(()=>{
      oval(i%2?0xf79194:0xffb6a2,0,.069,0,.026,.092,.046,0,(x,y,z)=>[x*(1+.47*y),y,z])
    },[0,.23,.311],.29*i)
    oval(0xfff4df,0,.234,.347,.035,.034,.034)
  }
  if(shiba){
    oval(0xd99345,0,.28,.306,.109,.038,.036)
    for(const s of sides)for(const t of sides)
      oval(0xffbd6d,s*.095,.28+t*.032,.31,.034,.038,.034,.23*s*t)
  }
  if(capy){
    oval(0xffda4f,0,.267,.313,.101,.069,.068)
    oval(0xffe673,-.035,.339,.337,.057,.057,.05)
    oval(0xff7936,-.076,.331,.377,.039,.014,.024)
    oval(ink,-.056,.349,.38,.007,.008,.006)
  }
  if(bird){
    for(const s of sides)oval(0xffda73,.024*s,.293,.296,.037,.069,.023,-s*.65,
      (a,b,c)=>[a*(1+.3*b),b,c])
  }
}
