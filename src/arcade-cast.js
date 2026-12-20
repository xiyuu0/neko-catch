import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { fixture,print,halo,pi } from './promenade-kit.js'

const {clamp,smoothstep:smooth,lerp}=T.MathUtils
const porcelain=0xfff5e9, ink=0x301e36, coral=0xff516c, honey=0xffb851
const looks=[
  {hair:0x512638,shine:0x713645,skin:0xffc298,coat:0xe31d49,shade:0x9b1443,trim:0xffde8a,pants:0x372449},
  {hair:0x512a35,shine:0x783e40,skin:0xf9b889,coat:0xffaf44,shade:0xcf5c2e,trim:0x2aabb7,pants:0x6a304d},
  {hair:0x272440,shine:0x39365a,skin:0xd28a62,coat:0x32b7bc,shade:0x14568b,trim:0xffe380,pants:0x263865}
]
function group(parent,x=0,y=0,z=0){
  const obj=new T.Group()
  obj.position.set(x,y,z);parent.add(obj)
  return obj
}
// Batch each articulated part independently. The hair, outfit and shoes
// need one material each per moving joint, including all their piping.
function sculpt(parent){
  const {solid,done}=fixture(parent)
  function oval(x,y,z,rx,ry,rz,col,roll=0,tilt=0){
    solid(new T.SphereGeometry(1,16,12).scale(rx,ry,rz).rotateX(tilt).rotateZ(roll),x,y,z,col)
  }
  function pad(x,y,z,w,h,d,r,col,roll=0){
    solid(new RoundedBoxGeometry(w,h,d,2,r).rotateZ(roll),x,y,z,col)
  }
  function ring(x,y,z,rad,thick,col,scale=1){
    solid(new T.TorusGeometry(rad,thick,8,32).rotateX(pi/2).scale(1,1,scale),x,y,z,col)
  }
  function ear(x,y,z,side){
    for(const inside of [false,true]){
      const size=inside?.58:1
      const shape=new T.ConeGeometry(.202,.39,5,1).scale(size,size,.76*size).rotateZ(-side*.32)
      solid(shape,x,y-(inside?.04:0),z+(inside?.071:0),inside?0xff97a4:porcelain)
    }
  }
  function badge(x,y,z,k,mark,base){
    oval(x,y,z,.17*k,.17*k,.042*k,base)
    oval(x,y-.036*k,z+.04*k,.073*k,.058*k,.017*k,mark)
    for(const s of [-1,1]){
      oval(x+s*.042*k,y+.07*k,z+.037*k,.033*k,.038*k,.016*k,mark)
      oval(x+s*.099*k,y+.017*k,z+.034*k,.026*k,.034*k,.016*k,mark)
    }
  }
  return {oval,pad,ring,ear,badge,done,solid}
}
function faceMap(style,closed){
  // Planar projection on the actual head, with the back tucked under the hair.
  return print(512,512,c=>{
    const circle=(x,y,w,h,fill,r=0)=>{
      c.fillStyle=fill;c.beginPath();c.ellipse(x,y,w,h,r,0,2*pi);c.fill()
    }
    const arc=(x,y,u,v,a,b,width,color)=>{
      c.lineWidth=width;c.strokeStyle=color;c.lineCap='round'
      c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(u,v,a,b);c.stroke()
    }
    c.fillStyle='#fff';c.fillRect(0,0,512,512)
    for(const s of [-1,1]){
      const x=256+s*96
      const blush=c.createRadialGradient(x+24*s,326,2,x+24*s,326,53)
      blush.addColorStop(0,'#fa647da6');blush.addColorStop(1,'#ff647500')
      circle(x+24*s,326,51,31,blush)
      for(const line of [-1,0,1])arc(x+s*24+line*12,317,x+s*24+line*12-2,323,x+s*24+line*12-5,328,3,'#f9877a')
      arc(x-25,218+4*s,x,201,x+24,215-4*s,8,'#89473e')
      if(closed){
        arc(x-24,285,x,260,x+24,285,10,'#452034')
      }else{
        circle(x,274,27,38,'#301926')
        circle(x,287,22,21,style===2?'#345478':'#874130')
        circle(x,269,21,26,'#281a2e')
        circle(x-9,257,9.8,11,'#fff')
        circle(x+9,287,5.4,5.6,'#fff7e2')
        arc(x-s*20,248,x+s*4,232,x+s*33,245,6,'#33162c')
        if(style!==2)arc(x+s*18,244,x+s*33,244,x+s*37,231,6,'#33162c')
      }
    }
    circle(256,307,7,5,'#e48372')
    if(style===0){
      c.fillStyle='#7f2638';c.beginPath();c.moveTo(231,334);c.lineTo(281,334)
      c.bezierCurveTo(276,378,236,378,231,334);c.fill()
      circle(256,354,12,7,'#ff8180')
    }else arc(237,337,256,356,275,337,6,'#672837')
  })
}
function buildHead(parent,k,look){
  const {hair,shine,skin,coat,trim,shade}=look
  const joint=group(parent,0,1.04,.01)
  const skull=group(joint,0,.53,0)
  const {oval,ear,badge,done,ring}=sculpt(skull)
  const geo=new T.SphereGeometry(1,40,28)
  const p=geo.attributes.position,uv=geo.attributes.uv
  for(let i=0;i<p.count;i++)uv.setXY(i,.5+p.getX(i)*.5,.5+p.getY(i)*.5)
  geo.scale(.669,.656,.629)
  const faces=[false,true].map(blink=>faceMap(k,blink))
  const skinMat=new T.MeshStandardMaterial({map:faces[0],color:skin,roughness:.85})
  const face=new T.Mesh(geo,skinMat)
  skull.add(face)
  oval(0,.105,-.103,.747,.745,.69,hair)
  for(const s of [-1,1]){
    oval(s*.652,-.046,-.015,.117,.152,.104,skin)
    oval(s*.682,-.082,.064,.048,.068,.029,k===0?honey:0xff9674)
    oval(.576*s,.17,.212,.126,.364,.172,hair,s*.24)
    if(k!==2){
      oval(.612*s,-.114,-.16,.156,.54,.367,hair,-s*.11)
      oval(.655*s,-.097,.113,.073,.404,.104,shine,-s*.10)
    }
  }
  // Asymmetric fringe in front of the rounded forehead.
  for(const [x,y,z,w,h,d,a] of [[-.37,.405,.39,.224,.29,.139,-.68],[-.144,.432,.495,.161,.243,.136,-.42],[.093,.43,.49,.191,.224,.154,.25],[.349,.389,.386,.232,.283,.182,.64]]){
    oval(x,y,z,w,h,d,hair,a)
    oval(x-.04,y+.039,z+d-.01,w*.48,.023,.013,shine,a*.35)
  }
  if(k===0){
    oval(0,.619,-.057,.748,.289,.716,coat)
    ring(0,.567,-.028,.685,.052,shade,.938)
    oval(0,.533,.443,.692,.062,.438,coat,0,.049)
    badge(0,.714,.637,.9,coat,porcelain)
    for(const s of [-1,1])ear(.45*s,.927,-.042,s)
    oval(.585,-.297,-.45,.237,.415,.244,hair,-.49)
    oval(.53,-.173,-.502,.186,.112,.185,coral)
  }else if(k===1){
    oval(0,.684,-.254,.366,.326,.347,hair)
    ring(0,.621,-.248,.29,.056,trim)
    for(const s of [-1,1])oval(.47+s*.103,.399,.45,.135,.089,.056,trim,s*.43)
    oval(.468,.406,.51,.066,.069,.06,honey)
  }else{
    oval(0,.581,-.095,.764,.436,.723,shade)
    ring(0,.435,-.034,.7,.101,coat,.92)
    oval(.142,.989,-.111,.157,.151,.16,trim)
    badge(0,.53,.671,.87,shade,trim)
    oval(0,.026,-.669,.71,.606,.23,hair)
  }
  done()
  return (time,turn,bow,blink)=>{
    joint.rotation.set(.018*Math.sin(time*2.3)+bow,turn,.034*Math.cos(time*1.55),'YXZ')
    skinMat.map=faces[+blink]
  }
}
function dress(parent,k,look){
  const {coat,trim,shade,skin,pants}=look
  const {oval,solid,ring,badge,pad,done}=sculpt(parent)
  // Soft jacket, pockets, collar, apron and a stitched bag on the back.
  oval(0,.459,0,.5,.633,.367,coat)
  pad(0,.33,0,.973,.711,.697,.277,coat)
  ring(0,.089,0,.424,.07,shade,.72)
  oval(0,1.01,0,.242,.324,.205,skin)
  oval(0,.96,-.007,.434,.16,.384,k===0?porcelain:trim)
  if(k===0){
    pad(0,.625,.313,.53,.591,.173,.084,porcelain)
    oval(0,.314,.17,.48,.334,.24,shade)
    pad(0,.271,.302,.674,.386,.197,.096,shade)
    ring(0,.442,0,.461,.039,honey,.772)
    for(const s of [-1,1])oval(.099*s,.855,.394,.12,.072,.063,shade,s*.42)
    badge(0,.614,.412,.72,coat,porcelain)
    pad(0,.206,.401,.423,.197,.035,.017,coat)
    pad(0,.293,.431,.416,.027,.019,.009,honey)
  }else{
    oval(0,.755,-.279,.528,.356,.278,trim)
    pad(0,.475,.351,.039,.803,.033,.016,porcelain)
    for(const s of [-1,1]){
      pad(s*.288,.25,.287,.2,.055,.067,.023,shade,s*.61)
      pad(s*.292,.569,0,.129,.873,.656,.056,shade,.056*s)
      oval(.105*s,.722,.364,.021,.159,.019,porcelain)
    }
    badge(-.271,.632,.35,.54,shade,porcelain)
    pad(0,.468,-.382,.853,.868,.485,.187,shade)
    pad(0,.543,-.515,.755,.68,.33,.146,trim)
    pad(0,.238,-.612,.648,.341,.234,.085,coat)
    badge(0,.611,-.7,.89,porcelain,shade)
    for(const s of [-1,1])oval(.251*s,.861,-.575,.082,.12,.079,trim,-s*.35)
  }
  if(k===1)solid(new T.CylinderGeometry(.419,.565,.374,22).scale(1,1,.804),0,.005,0,pants)
  else oval(0,.013,0,.452,.263,.312,pants)
  done()
}
function makeArm(torso,s,{coat,shade,trim,skin}){
  const shoulder=group(torso,.455*s,.804,0)
  const upper=sculpt(shoulder)
  upper.oval(.051*s,-.156,0,.187,.349,.201,coat,.19*s)
  upper.oval(.09*s,-.298,0,.179,.16,.184,shade)
  upper.done()
  const elbow=group(shoulder,.084*s,-.358,0)
  const lower=sculpt(elbow)
  lower.oval(0,-.127,0,.165,.269,.181,coat)
  lower.oval(0,-.291,0,.155,.071,.163,trim)
  lower.oval(0,-.41,0,.144,.178,.143,skin)
  lower.oval(-.117*s,-.384,.074,.069,.105,.071,skin,-s*.529)
  lower.done()
  return (swing,wave,reach,phase)=>{
    const lift=s<0?wave:0
    shoulder.rotation.z=s*(.153+1.68*lift+.08*reach)
    shoulder.rotation.x=swing*s*(1-lift-reach)-.061-.63*reach
    elbow.rotation.x=-.237-.08*Math.cos(phase)-1.34*reach-.2*lift
    elbow.rotation.z=s*lift*(.99+.36*Math.sin(phase*2))
  }
}
function makeLeg(hip,s,{pants,shade,trim},k){
  const thigh=group(hip,.226*s,0,0),upper=sculpt(thigh)
  upper.oval(0,-.235,0,.213,.395,.232,pants)
  upper.done()
  const shin=group(thigh,0,-.511,0),lower=sculpt(shin)
  lower.oval(0,-.148,0,.195,.325,.209,k===1?porcelain:pants)
  lower.ring(0,-.313,0,.169,.027,trim)
  lower.done()
  const shoe=group(shin,0,-.511,0),boot=sculpt(shoe)
  boot.pad(0,-.089,.066,.418,.155,.642,.074,porcelain)
  boot.oval(0,.004,.07,.203,.163,.297,shade)
  boot.oval(0,-.039,.178,.206,.098,.213,porcelain)
  boot.pad(0,.108,.112,.236,.055,.138,.021,trim)
  boot.done()
  return (cycle,stride,lowering)=>{
    const q=(cycle+(s>0?.5:0))%1
    // Constant speed on the planted half of a stride. The unlocked shoe
    // clears the floor and rolls gently onto its heel before the next step.
    const lift=Math.max(0,-Math.sin(2*pi*q))*stride
    const z=(q<.5?.315-q*1.26:-.315*Math.cos(2*pi*(q-.5)))*stride+.044*s*(1-stride)
    const y=.96-lowering-.174*lift
    const knee=Math.acos(clamp(Math.hypot(y,z)/1.022,0,1))
    thigh.rotation.x=-Math.atan2(z,y)-knee
    shin.rotation.x=knee*2
    shoe.rotation.x=-thigh.rotation.x-shin.rotation.x+.33*lift
    shoe.rotation.y=s*.116
  }
}
function person(world,k){
  const look=looks[k],body=group(world)
  const shadow=new T.Mesh(new T.PlaneGeometry(2.4,1.54),new T.MeshBasicMaterial({
    map:halo,transparent:true,opacity:.76,depthWrite:false,color:0x271020
  }))
  shadow.rotation.x=-pi/2;shadow.position.y=.022
  body.add(shadow)
  const rig=group(body),hip=group(rig),torso=group(hip)
  dress(torso,k,look)
  const head=buildHead(torso,k,look)
  const arms=[-1,1].map(s=>makeArm(torso,s,look))
  const legs=[-1,1].map(s=>makeLeg(hip,s,look,k))
  const materials=new Set()
  rig.traverse(o=>{if(o.isMesh)materials.add(o.material)})
  // Fragment coverage avoids seeing the hair through the face during a pass.
  const opacity={value:1}
  for(const m of materials)m.onBeforeCompile=shader=>{
    shader.uniforms.visibility=opacity
    shader.fragmentShader='uniform float visibility;\n'+shader.fragmentShader.replace('#include <alphatest_fragment>',`
      #include <alphatest_fragment>
      if (visibility<.999 && fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))>visibility)discard;
    `)
  }
  const seed=k*2.43
  function pose(t,{x,z,angle,turn=0,wave=0,bow=0,cycle=0,stride=0,reach=0},visibility=1){
    body.visible=visibility>.01
    if(!body.visible)return
    opacity.value=visibility
    shadow.material.opacity=.76*visibility
    body.position.set(x,0,z)
    body.rotation.y=angle
    const a=cycle*2*pi,breath=Math.sin(2.28*t+seed)
    const lower=.024*breath*(1-stride)+.036*stride*Math.cos(2*a)
    hip.position.set(.042*Math.sin(a)*stride,1.129-lower,0)
    torso.rotation.set(.055*stride+bow+.09*reach,.135*Math.cos(a)*stride,-.036*Math.sin(a)*stride)
    const blink=(t+seed)%(3.75+.68*k)<.109
    head(t+seed,turn-.109*Math.cos(a)*stride,.39*bow-.061*reach,blink)
    for(let j=0;j<2;j++){
      legs[j](cycle,stride,lower)
      arms[j](-.38*Math.cos(a)*stride,wave,reach,t*4.5+seed)
    }
  }
  return {body,pose}
}
// Each route stays on one side of the footprints. Turns are made at rest,
// so nobody walks sideways into a cabinet, the player or the service desk.
function browse(t,side,start,end){
  const distance=Math.abs(end-start)
  const cycles=Math.round(distance/1.26)
  const travel=cycles*.82+.6,wait=5.65,half=travel+wait
  const part=t%(2*half),back=part>=half,u=part%half
  const a=back?end:start,b=back?start:end
  const moving=u<travel
  const heading=side*(a>b?pi:0),face=side*pi/2
  const accelerate=q=>q<.6?q*q/1.2:q-.3
  const run=travel-.6
  const progress=moving?(u<travel*.5?accelerate(u):run-accelerate(travel-u))/run:1
  const enter=smooth(u,0,.83),leave=smooth(u,travel-.83,travel)
  const approach=1-enter+leave
  const angle=lerp(heading,face,approach)
  const reach=smooth(u,travel+.69,travel+1.12)*(1-smooth(u,half-1.39,half-.85))
  return {
    x:side*(1.17+.55*approach),z:lerp(a,b,progress),
    angle,cycle:cycles*progress,stride:1-smooth(approach,.16,1),
    turn:.111*Math.sin(t*1.7)+.25*side*Math.sin(t*.91)*approach,
    reach, bow:reach*(.092+.058*Math.sin(t*1.04))
  }
}
export const clerkAt={x:-1.19,z:-16.96}
export function staffAndVisitors(world){
  const clerk=person(world,0),guests=[person(world,1),person(world,2)]
  clerk.body.scale.setScalar(1.09)
  guests[0].body.scale.setScalar(.965)
  guests[1].body.scale.setScalar(1.036)
  return (t,camera,privacy,welcome)=>{
    const phase=t%8.4
    const wave=smooth(phase,.24,.89)*(1-smooth(phase,3.16,3.83))
    const bow=.28*smooth(phase,4.86,5.57)*(1-smooth(phase,5.57,6.34))
    clerk.pose(t+.2,{...clerkAt,angle:.136,turn:clamp(camera.position.x*.09,-.38,.38),wave:Math.max(welcome,t?wave:.98),bow})
    const paths=[browse(t+4.72,-1,1.5,-6.8),browse(t+9.3,1,-6.8,1.5)]
    for(let i=0;i<2;i++){
      const p=paths[i]
      const near=Math.hypot(camera.position.x-p.x,camera.position.z-p.z)
      const fade=smooth(near,4.05,4.52)
      guests[i].pose(t+.5,p,fade*(1-privacy))
    }
  }
}
