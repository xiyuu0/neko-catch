import * as T from 'three'
import { slotAt } from './arcade-layout.js'
import { themes } from './themes.js'
import { shopLights } from './shop.js'
import { fixture, print, type, paw, surface, glow, sign, banner, poster, red, berry, navy, cream, brass, white, cyan, pi } from './promenade-kit.js'
import { prizeCorner } from './prize-corner.js'
import { staffAndVisitors } from './arcade-cast.js'
import { nightMarket } from './night-market.js'

function floorSurface(world,renderer,room,reflector){
  reflector.background=new T.Color(0x332643)
  reflector.scale.y=-1
  // Reuse the room buffers and omit glowing sprites and translucent glass.
  const shadows=room.clone()
  shadows.traverse(o=>{if(o.isSprite||o.material?.transparent)o.visible=false})
  reflector.add(shadows)
  reflector.add(new T.HemisphereLight(0xffeeda,0xcac8ff,1.8))

  const target=new T.WebGLRenderTarget(512,350)
  const mat=new T.ShaderMaterial({
    uniforms:{image:{value:target.texture},dims:{value:new T.Vector2()},enabled:{value:1}},
    vertexShader:`varying vec3 p;
      void main(){p=(modelMatrix*vec4(position,1.)).xyz;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 p; uniform sampler2D image; uniform vec2 dims;uniform float enabled;
    float hash(vec2 v){return fract(sin(dot(v,vec2(15.33,53.3)))*4311.3);}
    void main(){
      vec2 st=gl_FragCoord.xy/dims,coord=p.xz;
      float outside=step(9.21,p.z);
      vec2 cell=mix(vec2(1.18),vec2(1.75,.91),outside);
      vec2 a=coord/cell;
      a.x+=.5*mod(floor(a.y),2.)*outside;
      vec2 t=abs(fract(a)-.5),grad=fwidth(a);
      float seam=1.-max(smoothstep(.49-grad.x,.5,t.x),smoothstep(.49-grad.y,.5,t.y));
      float v=mod(floor(a.x)+floor(a.y),2.);
      vec3 tile=mix(vec3(.72,.63,.68),vec3(.92,.84,.84),v);
      tile=mix(tile,vec3(.075,.064,.118)*(.7+.35*hash(floor(a))),outside);
      float band=abs(abs(p.x)-1.86);
      if(outside<.5 && band<.13)tile=band<.07?vec3(.82,.076,.135):vec3(1.,.63,.21);
      float shade=1.-.53*smoothstep(1.9,3.32,abs(p.x))*(1.-outside);
      float n=hash(floor(st*dims*.6));
      vec2 off=vec2(0.,.005+.004*n);
      vec2 q=st+vec2(.0018*(n-.5),.007*(n-.5));
      vec3 reflected=vec3(0.);
      if (enabled>.5){
      reflected=texture2D(image,q).rgb*.4;
      for(int i=1;i<4;i++)reflected+=.1*(texture2D(image,q+off*float(i)).rgb+texture2D(image,q-off*float(i)).rgb);
      }
      vec3 col=mix(tile*shade,reflected,enabled*mix(.22,.32,outside))*(.69+.31*seam);
      gl_FragColor=vec4(col+vec3(.009*n),1.);
      #include <colorspace_fragment>
    }`
  })
  const floor=new T.Mesh(new T.PlaneGeometry(130,130),mat)
  floor.rotation.x=-pi/2;floor.position.y=-.012
  world.add(floor)
  const last=new T.Matrix4(),vp=new T.Matrix4()
  return (cam,eco)=>{
    mat.uniforms.enabled.value=eco?0:1
    if(eco){mat.uniforms.dims.value.set(1,1);return}
    renderer.getDrawingBufferSize(mat.uniforms.dims.value)
    cam.updateMatrixWorld()
    vp.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
    if(vp.equals(last))return
    last.copy(vp)
    target.setSize(Math.min(700,Math.round(440*cam.aspect)),440)
    const prev=renderer.getRenderTarget()
    try{
      renderer.setRenderTarget(target)
      renderer.render(reflector,cam)
    }finally{renderer.setRenderTarget(prev)}
  }
}
export function arcade(assets,show,slots){
  const {units,art}=show
  const world=new T.Scene(),mirrors=new T.Scene()
  world.environment=assets.environment
  world.environmentIntensity=.32
  function directional(x,y,z,color,power){
    const lamp=new T.DirectionalLight(color,power)
    world.add(lamp);lamp.position.set(x,y,z);return lamp
  }
  const sky=new T.HemisphereLight(0xfdfcff,0xfbe7ed,1.37)
  world.add(sky)
  const lights=shopLights(world,directional(-3,5,4,0xfff0de,1.69),sky)
  directional(4,3,-4,0xffd6e1,.96)
  directional(0,6,4,0xfff7de,1.22)
  const room=new T.Group()
  world.add(room)
  const {box,tube,solid,done}=fixture(room)
  const ivory=0xffede4,metal=0x918eaa
  world.background=new T.Color(0x363458)
  world.fog=new T.FogExp2(0x96779b,.012)
  const prints=[0,2,5,12,17,18,19,23].map(i=>poster(assets,i))
  const shops=nightMarket(room)
  const welcome=print(1536,280,(c,w,h)=>{
    c.fillStyle='#c60d2b';c.fillRect(0,0,w,h)
    c.fillStyle='#a40927'
    for(let i=0;i<42;i++){c.beginPath();c.arc(i*40,h,23,0,pi*2);c.fill()}
    c.shadowColor='#5e001c';c.shadowBlur=9;c.shadowOffsetY=9
    type(c,'NEKO CATCH',w/2+126,126,166,'#fff9ed')
    type(c,'ク レ ー ン ゲ ー ム    ・    猫 の ゲ ー ム セ ン タ ー',w/2+105,237,28,'#ffdf9f')
    c.shadowOffsetY=0;c.shadowBlur=0
    c.fillStyle='#fff5db'
    c.beginPath();c.arc(182,134,107,0,pi*2);c.fill()
    paw(c,182,134,93,'#d71932')
  })
  const neon=print(900,182,(c,w,h)=>{
    c.fillStyle='#212141';c.fillRect(0,0,w,h)
    c.shadowColor='#fa245d';c.shadowBlur=24
    type(c,'★   P R I Z E   ★',450,89,94,'#ffe6da')
    c.strokeStyle='#ff497e';c.lineWidth=6;c.strokeRect(12,12,w-24,h-24)
  })
  // Street façade, lintel, canopy and automatic pocket doors.
  box(0,8.15,8.91,13.4,2.9,.87,berry)
  box(0,8.12,9.4,13.08,2.59,.19,red,false,.085)
  surface(room,welcome,0,8.13,9.506,12.92,2.38)
  for(const h of [6.84,9.4]){
    box(0,h,9.48,13.5,.095,.22,brass)
    box(0,h+.05,9.59,13.4,.032,.02,cream,true)
  }
  box(0,6.6,9.17,13.62,.34,2.04,red,false,.08)
  box(0,6.47,9.38,13.35,.18,1.58,navy)
  for(let i=-6;i<=6;i++){
    tube(i,6.35,9.76,.137,.075,cream,true)
    glow(room,i,6.31,9.76,.75,.42,0xffbb72,.58)
  }
  for(const side of [-1,1]){
    box(side*5.82,3.24,8.95,1.61,6.53,1.11,red,false,.12)
    for(const h of [.22,6.1])box(side*5.82,h,8.96,1.68,.4,1.19,brass,false,.085)
    box(side*5.82,3.27,9.57,1.19,5.18,.22,berry,false,.045)
    surface(room,side<0?banner('クレーン','#ffeacf','#bd1235'):banner('営業中','#ae0026','#fff4d5'),side*5.82,3.27,9.7,1.04,5.08)
    box(side*4.99,3.17,9,.115,6.34,.3,metal)
    box(side*4.93,3.17,9,.05,6.26,.045,cream,true)
    box(side*7.28,6.57,8.4,1.33,13.14,1.23,0x322638)
    box(side*11.6,7.1,7.8,7.36,14.2,1.62,0x262846)
    for(let j=0;j<7;j++){
      for(let k=0;k<4;k++)box(side*(8.62+k*1.84),2+j*2,8.68,1.5,1.25,.14,[0x452f50,0xffaa77,0x556080,0x47446e,0xce8060][(k+j*3)%5],true)
    }
    const col=side<0?0x09778a:0xbc3450
    box(side*7.36,7.11,9.48,1.39,6.7,.5,col,false,.1)
    surface(room,side<0?banner('喫茶店','#166680','#fff8c5'):banner('らーめん','#fb984c','#48244e'),side*7.36,7.11,9.75,1.26,6.52)
    box(side*5.7,3.86,-4.89,.28,7.72,27.58,ivory)
    box(side*5.53,6.66,-4.8,.1,1.76,27.9,berry)
    box(side*5.45,6.12,-4.8,.1,.064,27.9,cream,true)
    box(side*5.53,.56,-4.88,.12,1.12,27.58,navy)
    for(let k=-3;k<=3;k++){
      const z=k*3.3-1.6
      box(side*5.46,3.55,z,.18,4.8,2.91,berry)
      surface(room,prints[(k+4+(side>0?3:0))%8],side*5.34,3.55,z,2.75,4.55,-side*pi/2)
    }
  }
  for(let level=0;level<4;level++){
    box(0,10.68+level*2.46,8.27,13.6,2.48,1.08,0x5c506d)
    for(let j=-3;j<=3;j++){
      box(j*1.83,10.74+level*2.46,8.84,1.61,1.87,.14,navy)
      for(let k of [-1,1])box(j*1.83+.387*k,10.73+level*2.46,8.93,.71,1.68,.07,[0x894458,0xffc684,0x83688c,0x38446a][(j+4+level*3)%4],true)
    }
  }
  // The shop mascot peeks over the sign on taller screens.
  const rooftop=print(768,500,c=>{
    c.shadowBlur=14;c.shadowColor='#ffb98a'
    c.drawImage(assets.toys.portraits[18],16,0,736,736)
  })
  surface(room,rooftop,0,11.58,9.39,6.4,4.17)
  for(const side of [-1,1]){
    for(let j=0;j<3;j++){
      const x=side*(2.94+j*.96),y=11.44+j*.97
      glow(room,x,y,9.49,2.1,2.1,0xff698c,.52)
      const shape=print(128,128,c=>type(c,j===1?'★':'✦',64,69,105,j===1?'#ffb1bf':'#fff3bf'))
      surface(room,shape,x,y,9.44,1.17,1.17)
    }
    for(let j=0;j<2;j++){
      const x=side*(4.1+j*1.46)
      box(x,10.1,9.19,1.23,.96,.31,red,false,.06)
      surface(room,sign((side<0?'新品':'入荷')[side<0?1-j:j],'#b90c33','#ffefb2','',192,152),x,10.1,9.36,1.19,.93)
    }
  }
  // Looking back through the doors, the crosswalk leads to a café.
  box(0,8.5,24.5,40,17,.8,0x382844)
  for(let k=-8;k<=8;k++){
    for(let j=0;j<5;j++){
      box(k*2.28,2.8+3.21*j,24,2.09,2.67,.24,[0x7775a0,0xfda474,0xf8bb7e,0x836492,0x6c4765][(k+10+j*2)%5],true)
      box(k*2.28,2.8+3.21*j,23.85,.082,2.7,.12,navy)
    }
  }
  box(0,5.56,23.72,40,1.86,1.08,0x057b85)
  surface(room,sign('喫 茶  こ ね こ','#11606a','#fff6cc','K O N E K O    C O F F E E',1024,224),0,5.52,23.16,8.9,1.79,pi)
  for(let j=-23;j<=23;j++)box(j*.8,4.36,23.33,.8,.5,1.93,j%2?red:cream)
  for(const side of [-1,1]){
    box(side*4.79,2.17,22.41,.27,4.34,.27,navy)
    for(let j=0;j<3;j++)surface(room,prints[j+2],side*(6+j*2.2),2.44,23.64,1.75,2.62,pi)
    box(side*4.26,3.14,7.09,2.57,6.28,.15,berry)
    surface(room,prints[side===1?3:4],side*4.26,3.29,6.998,2.32,3.55,pi)
  }
  surface(room,sign('またね！','#ad1438','#fff9df','T H A N K   Y O U'),0,6.94,8.39,4.14,.95,pi)
  box(0,7.71,-4.9,11.7,.34,28.1,0x363452)
  for(let z=-17.3;z<9;z+=2.1)box(0,7.53,z,11.48,.12,.115,0x524364)
  for(const x of [-4.7,-2.2,2.2,4.7]){
    box(x,7.41,-4.9,.38,.15,27.9,0x6a5573)
    box(x,7.31,-4.9,.18,.068,27.9,Math.abs(x)>3?0xff93b0:0xfff0c5,true)
  }
  // Lanterns and banners sit above the sightline to the prizes.
  for(let k=0;k<8;k++){
    const z=6.8-k*3.22
    for(const side of [-1,1]){
      const x=side*2.17
      tube(x,7.04,z,.022,.86,navy)
      solid(new T.SphereGeometry(.29,22,18).scale(1,1.33,1),x,6.49,z,k%2?0xff4876:0xffb978,true)
      for(let j=-3;j<=3;j++)tube(x,6.49+j*.096,z,Math.sqrt(1-(j*.096/.39)**2)*.291,.016,0xc23b50)
      for(let h of [6.11,6.86])tube(x,h,z,.136,.09,navy)
      glow(room,x,6.49,z,1.57,1.6,0xff7556,.36)
    }
  }
  // Raised signs read from the doorway as well as from across the aisle.
  units.forEach((_,i)=>{
    const {side,x,z}=slotAt(i)
    const t=themes[i]
    const plate=print(512,224,(c,w,h)=>{
      c.fillStyle=t.dark;c.fillRect(0,0,w,h)
      c.strokeStyle=t.light;c.lineWidth=5;c.strokeRect(8,8,w-16,h-16)
      type(c,'0'+(i+1),124,117,149,'white')
      type(c,t.title,367,80,70,t.light)
      type(c,'★'.repeat(t.difficulty),367,159,30,'#ffdf87')
    })
    const angle=-side*.68
    box(side*3.33,6.13,z,2.14,.95,.16,navy,false,.047,angle)
    tube(side*3.33,7.08,z,.028,1.17,brass)
    surface(room,plate,side*3.33+.095*Math.sin(angle),6.13,z+.095*Math.cos(angle),2.11,.926,angle)
    box(x,5.55,z,2.52,.069,3.88,new T.Color(t.color),true)
  })
  const corner=prizeCorner(room,world,assets,slots,neon)
  const visitors=staffAndVisitors(world)
  const feet=print(128,128,c=>paw(c,64,64,58,'#ec4768'))
  for(let i=0;i<15;i++){
    const m=surface(room,feet,i%2 ? .24:-.24,.007,8.65-i*1.58,.49,.49)
    m.rotation.x=-pi/2
    m.rotation.z=i%2?-.23:.23
  }
  // A lit drinks machine and prize board flank the shop.
  box(-7.75,2.36,10.13,3.24,4.72,1.77,0xad102d,false,.14)
  box(-7.75,3.03,11.03,2.96,2.82,.088,0xfffbf0,true,.055)
  for(let row=0;row<3;row++){
    for(let i=0;i<7;i++){
      const x=-8.94+i*.395,y=2.18+row*.9
      tube(x,y,11.093,.123,.51,[0xff9070,0x1483c1,0xffd669,0x50c2ad,0xe85879,0x335689][(i+row*2)%6])
      tube(x,y+.28,11.093,.084,.042,cream)
      tube(x,y+.036,11.093,.124,.095,white,true)
      box(x,y-.35,11.12,.262,.062,.085,cyan,true)
    }
    box(-7.75,1.735+row*.9,11.084,2.89,.047,.24,navy)
  }
  box(-7.75,.49,11.035,2.6,.46,.11,navy)
  surface(room,sign('DRINKS','#931630','#fff1d1'),-8.11,1.14,11.11,1.84,.5)
  box(-6.81,1.14,11.075,.55,.59,.092,navy)
  box(-6.81,1.2,11.125,.4,.11,.03,cyan,true)
  for(const side of [-1,1]){
    box(side*3.97,3,7.32,2.08,5.98,.32,red,false,.06)
    surface(room,prints[side===1?7:1],side*3.97,3.35,7.51,1.92,3.05)
    surface(room,sign('新登場','#fcce72','#aa163b'),side*3.97,5.3,7.52,1.89,.63)
    box(side*3.97,.85,7.56,2.05,1.7,.43,berry)
    surface(room,sign(side===1?'02   04   06':'01   03   05','#a70936','#ffecb4'),side*3.97,1.14,7.8,1.86,.59)
    box(side*4.08,.22,10.3,1.84,.43,1.27,0x45344c,false,.08)
    for(let i=0;i<15;i++){
      const x=side*4.08+Math.sin(i*3.461)*.68,z=10.36+Math.cos(i*2.31)*.37
      solid(new T.SphereGeometry(.31,12,8).scale(1,1.42,1),x,.64+.13*Math.sin(i),z,i%2?0x36856c:0x226357)
      solid(new T.IcosahedronGeometry(.13,1),x,1.02+.16*Math.sin(i),z,[0xffafc4,0xff7168,0xffd691][i%3],true)
    }
  }
  const street=print(768,192,(c,w,h)=>{
    c.fillStyle='#24203c';c.fillRect(0,0,w,h)
    c.strokeStyle='#f65b79';c.lineWidth=8;c.strokeRect(6,6,w-12,h-12)
    type(c,'いらっしゃいませ',384,90,69,'#fff0df')
    type(c,'W E L C O M E',384,151,25,'#fc92b3')
  })
  const mat=surface(room,street,0,.005,10.24,4.86,1.61)
  mat.rotation.x=-pi/2
  box(0,.025,9,10,.051,.26,metal)
  for(let i=-4;i<=4;i++){
    box(i*2.1,.003,16.8,1.11,.021,2.65,0x6e6981)
  }
  for(const side of [-1,1]){
    const x=side*5.5
    for(let j=0;j<3;j++)box(x,2.8,1.5-j*4.15,.037,5.63,3.96,red)
  }
  done()
  const panels=[-1,1].map(side=>{
    const d=new T.Group();world.add(d)
    const s=fixture(d)
    for(const x of [-1.33,1.33]){
      s.box(x,3.18,0,.083,6.33,.087,metal)
      s.box(x,3.18,.049,.017,6.32,.006,white,true)
    }
    for(const y of [.121,6.23])s.box(0,y,0,2.68,.23,.094,metal)
    for(const y of [2.16,2.72])s.box(0,y,0,2.68,.031,.057,cream,true)
    s.done()
    const glass=print(384,896,(c,w,h)=>{
      const g=c.createLinearGradient(0,0,w,h*.31)
      for(const [t,a] of [[0,.09],[.19,.15],[.2,.35],[.28,.35],[.29,.14],[.52,.08],[.53,.17],[.55,.17],[.56,.08],[1,.21]])g.addColorStop(t,'rgba(175,228,255,'+a+')')
      c.fillStyle=g;c.fillRect(0,0,w,h)
    })
    surface(d,glass,0,3.15,0,2.67,6.14)
    surface(d,sign(side<0?'◀  自動':'自動  ▶','#d61939','#fff7df'),0,2.45,.034,2.65,.47)
    if(side>0)surface(d,sign('OPEN','#32233e','#fff3b7','10:00 – 23:00',400,200),.57,3.53,.038,1.22,.61)
    return d
  })
  const reflect=floorSurface(world,assets.renderer,room,mirrors)
  // Soft grounding under the counter, display plinth and shop props.
  for(const [x,z,w,d] of [[0,-15.92,8.12,2.68],[3.72,-11.78,4.83,8.18],[-4.44,-11.78,3.82,8.29],[-7.75,10.29,4.66,3.88],[8.21,10.94,2.69,1.94],[-4.08,10.3,2.98,2.31],[4.08,10.3,2.98,2.31]]){
    const m=surface(world,art.shadow,x,.001,z,w,d)
    m.rotation.x=-pi/2
  }
  function sync(){
    show.dock(world,mirrors)
    const visit=Symbol('promenade')
    units.forEach(({shell,mirror,sync},i)=>{
      const {side,x,z}=slotAt(i)
      shell.position.set(x,0,z);shell.rotation.y=-side*pi/2
      mirror.position.copy(shell.position);mirror.quaternion.copy(shell.quaternion)
      sync(visit)
    })
    corner.sync()
  }
  const frustum=new T.Frustum(),vp=new T.Matrix4()
  const bounds=units.map((_,i)=>{
    const {x,z}=slotAt(i)
    return new T.Box3(new T.Vector3(x-1.94,-.1,z-2.15),new T.Vector3(x+1.94,5.69,z+2.15))
  })
  function draw(cam,time,eco,focus,privacy,welcome,animation){
    const open=1-T.MathUtils.smoothstep(Math.abs(cam.position.z-9)-1.9,0,3.2)
    shops.visible=cam.position.z>8.94
    panels.forEach((d,i)=>d.position.set((i?1:-1)*(1.37+open*2.51),0,9.04))
    const preset=assets.lighting.current
    lights.apply(preset);art.tint.value.set(preset.shop)
    frustum.setFromProjectionMatrix(vp.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
    units.forEach((u,i)=>{
      u.shell.visible=frustum.intersectsBox(bounds[i])
      if(!u.shell.visible)return
      const close=focus===i
      u.demo(time,close?0:1)
      const far=!close&&cam.position.distanceToSquared(u.shell.position)>(eco?50:94)
      u.distant(far)
      u.pane.visible=u.windows.visible=u.lamps.visible=!eco
      u.pane.material.opacity=.68
      u.glow.material.opacity=.43*preset.glow
      u.lamps.material.opacity=.29+.041*Math.sin(time*1.37+i)
      u.halo.material.opacity=.41
      u.passer.value.set(-1,0,0)
      u.toy.rotation.y=close?0:.103*Math.sin(time*1.18+i)
    })
    visitors(time,cam,privacy,welcome)
    corner.draw(cam,time,animation)
    reflect(cam,eco)
    assets.renderer.render(world,cam)
  }
  return {sync,draw}
}
