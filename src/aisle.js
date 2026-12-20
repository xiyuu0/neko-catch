import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { makeClaw } from './models.js'
import { Linkage } from './linkage.js'
import { outerRail } from './bridges.js'
import { outerTint } from './steel.js'
import { carton,rail } from './game.js'
import { themes } from './themes.js'
import { metalArt, shadowArt } from './art.js'
import { packageArt } from './carton-art.js'
import { shopLights, passerby, passingReflection, printCard } from './shop.js'
import { print as texture, mon, pennant, hatchSign } from './season.js'
import { fittedTrim } from './cabinet-trim.js'
import { showroom, showroomLens } from './showroom.js'
const floorY=-.012,reflectedHeight=.4

const cream=0xfffdf9,ink=0x333641,gold=0xb6b8c3
const unit=new T.BoxGeometry(),disk=new T.CylinderGeometry(1,1,1,32)
const ball=new T.SphereGeometry(1,10,7),plane=new T.PlaneGeometry()
const polish=new T.MeshStandardMaterial({vertexColors:true,roughness:.215,metalness:.052})
const chrome=new T.MeshMatcapMaterial({vertexColors:true,matcap:metalArt()})
const bulb=new T.MeshBasicMaterial({vertexColors:true})

function mount(parent,child,x,y,z) {
  child.position.set(x,y,z)
  parent.add(child)
  return child
}
function label(parent,map,x,y,z,w,h) {
  const sign=new T.Mesh(plane,new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}))
  sign.scale.set(w,h,1)
  return mount(parent,sign,x,y,z)
}
function graphics(theme,i,logo) {
  return texture(1024,192,(c,w,h)=>{
    const foil=c.createLinearGradient(0,0,0,h)
    for(const [t,color] of [[0,theme.color],[.055,theme.wall],[.38,'#fffdf5'],[.9,theme.wall],[1,theme.color]])foil.addColorStop(t,color)
    c.fillStyle=foil
    c.fillRect(0,0,w,h)
    for(let j=15;j<w;j+=21){
      c.fillStyle='#fffeee'
      c.fillRect(j,4,10,4);c.fillRect(j,h-8,10,4)
    }
    c.drawImage(logo,178,4,668,160)
    c.fillStyle=theme.dark
    c.font='900 31px "Yu Gothic",sans-serif'
    c.textAlign='center'
    c.fillText('ク レ ー ン ゲ ー ム',512,180)
    for(const x of [99,925]) {
      c.beginPath()
      c.arc(x,96,75,0,2*Math.PI)
      c.fillStyle=theme.dark;c.fill()
      c.strokeStyle=theme.color;c.lineWidth=10;c.stroke()
      c.fillStyle='#fff4dd';c.font='900 80px system-ui,sans-serif'
      c.textAlign='center'
      if(x<512)c.fillText('0'+(i+1),x,124)
      else mon(c,theme,x,96,56)
    }
  })
}
// One soft, additive decal shared by the guide lights, marquee bulbs and trim.
// All coordinates are measured from the machine base, not the screen.
function backlight() {
  return texture(256,384,(c,w,h)=>{
    c.setTransform(w/4,0,0,-h/6,w/2,h)
    function wash(x,y,rx,ry,color) {
      c.save()
      c.translate(x,y)
      c.scale(rx,ry)
      const light=c.createRadialGradient(0,0,0,0,0,1)
      light.addColorStop(0,color+'b0')
      light.addColorStop(.23,color+'57')
      light.addColorStop(.58,color+'1a')
      light.addColorStop(1,color+'00')
      c.fillStyle=light
      c.fillRect(-1,-1,2,2)
      c.restore()
    }
    for(const s of [-1,1]){
      wash(s*1.54,3.2,.18,2.8,'#fff1cb')
      for(let i=0;i<10;i++)wash(s*1.54,1.93+i*.305,.16,.16,'#ffe29c')
    }
    for(let i=-6;i<=6;i++)wash(i*.22,5.405,.205,.21,'#ffcb75')
    wash(0,4.67,1.94,.18,'#fff0bf')
    wash(0,.28,1.98,.28,'#ffe3ae')
  })
}

function spill() {
  return texture(256,192,(c,w,h)=>{
    // The recessed lamp along the toe board leaves a bright line that
    // diffuses over the white tile, with a soft edge on either side.
    const g=c.createLinearGradient(0,0,0,h)
    for(const [t,a] of [[0,'00'],[.095,'00'],[.15,'e5'],[.21,'8a'],[.46,'34'],[1,'00']])g.addColorStop(t,'#ffffff'+a)
    c.fillStyle=g
    c.fillRect(0,0,w,h)
    c.globalCompositeOperation='destination-in'
    const ends=c.createLinearGradient(0,0,w,0)
    for(const [t,a] of [[0,'00'],[.16,'ff'],[.84,'ff'],[1,'00']])ends.addColorStop(t,'#ffffff'+a)
    c.fillStyle=ends
    c.fillRect(0,0,w,h)
  })
}

function footprint(){
  // Contact at the feet, a tight rectangle under the metal base and
  // a wider penumbra. All three are baked into one floor decal.
  return texture(384,320,(c,w,h)=>{
    for(const [width,height,blur,alpha] of [[306,207,25,.3],[275,194,8,.42],[264,182,3,.51]]){
      c.fillStyle='rgba(27,21,32,'+alpha+')'
      c.filter='blur('+blur+'px)'
      c.beginPath()
      c.roundRect((w-width)/2,(h-height)/2,width,height,10)
      c.fill()
    }
  })
}

function backGlass(){
  // Keep the actual shop visible through every cabinet. A frosted lower
  // panel separates the product silhouette from the rows behind it.
  return texture(256,256,(c,w,h)=>{
    const g=c.createLinearGradient(0,0,0,h)
    for(const [t,color] of [[0,'#eafffff2'],[.12,'#d3e6f658'],[.46,'#fff8f6a0'],[.73,'#fffdfbdf'],[1,'#e2e2edfa']])g.addColorStop(t,color)
    c.fillStyle=g
    c.fillRect(0,0,w,h)
  })
}

// Merge the enamel, lamp and chrome meshes into three opaque batches.
function workshop(parent) {
  const bins=[[],[],[]]
  const matrix=new T.Matrix4()
  function piece(geometry,x,y,z,w,h,d,color,lit=false,axis=0){
    const g=geometry.index?geometry.toNonIndexed():geometry.clone()
    matrix.makeRotationZ(axis).scale(new T.Vector3(w,h,d)).setPosition(x,y,z)
    g.applyMatrix4(matrix)
    const c=new T.Color(color===gold?0xf9fbff:color),n=g.attributes.position.count
    const rgb=new T.BufferAttribute(new Float32Array(n*3),3)
    // Bake the deck overhang and the shadow above the kick plate into the
    // service doors. No shadow-map updates while browsing cabinets.
    const apron=!lit&&y>.1&&y<1.4
    for(let i=0;i<n;i++){
      const level=g.attributes.position.getY(i)
      const shade=apron?1-.31*T.MathUtils.smoothstep(level,1.01,1.38)-.24*(1-T.MathUtils.smoothstep(level,.17,.47)):1
      rgb.setXYZ(i,c.r*shade,c.g*shade,c.b*shade)
    }
    g.setAttribute('color',rgb)
    g.userData.base=y<2
    bins[color===gold&&!lit?2:+lit].push(g)
  }
  function panel(x,y,z,w,h,d,color,r=0,lit=false) {
    if(!r)return piece(unit,x,y,z,w,h,d,color,lit)
    const geo=new RoundedBoxGeometry(w,h,d,r<.047?1:2,r)
    piece(geo,x,y,z,1,1,1,color,lit)
    geo.dispose()
  }
  function finish(){
    const mirror=new T.Group()
    bins.forEach((bin,i)=>{
      if(!bin.length)return
      const base=bin.filter(g=>g.userData.base)
      const geometry=mergeGeometries(base.concat(bin.filter(g=>!g.userData.base)))
      parent.add(new T.Mesh(geometry,[polish,bulb,chrome][i]))
      // The reflected apron, slots, buttons, and mouldings share GPU buffers
      // with the body. Omit unseen geometry and expensive surface lighting.
      const partial=new T.BufferGeometry()
      partial.setAttribute('position',geometry.attributes.position)
      partial.setAttribute('color',geometry.attributes.color)
      partial.setDrawRange(0,base.reduce((n,g)=>n+g.attributes.position.count,0))
      const proxy=new T.Mesh(partial,bulb)
      proxy.frustumCulled=false
      mirror.add(proxy)
      bin.forEach(g=>g.dispose())
    })
    return mirror
  }
  return {panel,piece,finish}
}

// The ferrules follow the bridge tilt and spacing. Each pair shares the
// same geometry and has a different collar colour.
function couplers(collar=0xde5680){
  const assembly=new T.Group()
  const {piece,panel,finish}=workshop(assembly)
  for(const s of [-1,1]){
    panel(s*1.439,0,0,.126,.171,.189,cream,.02)
    for(const [x,r,w,c] of [[1.366,.073,.055,gold],[1.325,.057,.038,ink],[1.292,.053,.025,collar],[1.261,.045,.039,gold]]){
      piece(disk,s*x,0,0,r,w,r,c,false,Math.PI/2)
    }
    piece(disk,s*1.426,.093,0,.032,.017,.032,gold)
  }
  finish()
  return assembly
}

// Across the aisle the cabinet is a small fraction of the screen. Keep
// the printed panels, game carton, rails and movement, but batch simplified
// enamel and omit fittings which project to a few pixels or less.
function distantHousing(parent,{color,dark,light},enamel){
  const housing=mount(parent,new T.Group(),0,0,0)
  const {panel,piece,finish}=workshop(housing)
  panel(0,.17,0,3.14,.312,2.15,ink)
  panel(0,.844,0,3.31,1.42,2.3,enamel,.05)
  panel(0,.253,1.153,3.024,.079,.04,light,0,true)
  panel(0,2.019,-1.08,3.25,1.03,.22,enamel)
  panel(0,2.411,-.63,3.09,.136,.769,cream)
  panel(0,4.582,0,3.18,.062,2.18,0xfffcf0,0,true)
  for(const s of [-1,1]){
    panel(s*1.54,3.22,-.91,.22,3.7,.24,enamel)
    panel(s*1.54,3.19,1.036,.23,3.65,.245,cream)
    panel(s*1.54,3.19,1.161,.125,3.32,.04,dark)
    panel(s*1.54,3.21,1.19,.051,3.26,.024,light,0,true)
    panel(s*1.54,2.36,0,.197,.172,2.06,cream)
    panel(s*1.54,2.385,.03,.216,.039,2.09,light,0,true)
    piece(disk,s*.721,1.777,1.183,.272,.116,.272,ink)
    piece(disk,s*.721,1.855,1.183,.234,.092,.234,s>0?0x22baba:0xe4235f)
    panel(s*1.214,.83,1.161,.448,.859,.069,cream)
  }
  panel(0,5.029,0,3.43,.791,2.39,enamel,.081)
  panel(0,4.664,0,3.35,.109,2.36,dark)
  panel(0,5.034,1.203,3.245,.636,.086,cream,0,true)
  panel(0,1.57,.09,3.5,.272,2.79,cream,.042)
  panel(0,1.414,.116,3.39,.141,2.699,dark)
  panel(0,1.797,.055,2.998,.278,1.71,ink)
  panel(0,1.807,.914,2.91,.102,.02,color,0,true)
  panel(0,.837,1.164,1.826,.931,.088,cream)
  panel(0,.799,1.214,1.63,.631,.062,ink)
  panel(0,.899,1.254,1.52,.359,.035,dark)
  piece(disk,.427,2.524,-.518,.687,.033,.388,light,true)
  finish()
  return housing
}

function distantClaw(parent,slot){
  const group=mount(parent,new T.Group(),0,0,0)
  const rig=new Linkage()
  const {head,fingers}=rig.pose(slot.game,0,{x:0,z:0},0)
  const {panel,piece,finish}=workshop(group)
  piece(ball,head.x,head.y,head.z,.619,.428,.547,cream)
  panel(head.x,head.y,head.z+.421,.81,.21,.139,0xff4771)
  piece(disk,head.x,(6.04+head.y)/2,head.z,.14,6.04-head.y,.14,ink)
  for(const {elbow,shoulder,wrist,shoe} of fingers){
    for(const [a,b] of [[shoulder,elbow],[elbow,wrist]]){
      piece(unit,(a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2,.129,a.distanceTo(b),.128,gold,false,Math.atan2(a.x-b.x,b.y-a.y))
    }
    piece(ball,elbow.x,elbow.y,elbow.z,.149,.149,.149,ink)
    piece(ball,shoe.x,shoe.y,shoe.z,.13,.078,.186,0x4a2e40)
  }
  finish()
  return group
}

function cabinet(slot,index,assets,art) {
  const {kit,toys}=assets
  const {color,dark,light}=themes[index]
  const shell=new T.Group()
  const detailed=mount(shell,new T.Group(),0,0,0)
  const {panel,piece,finish}=workshop(detailed)
  const setRound=fittedTrim(shell,themes[index],index,art.logo)
  const enamel=new T.Color(color).lerp(new T.Color(0xfffcff),.90)
  // Recessed skirt, levelling feet, steel reveal and lit kick plate.
  panel(0,.177,0,3.14,.329,2.15,ink,.065)
  panel(0,.85,0,3.31,1.46,2.3,enamel,.16)
  panel(0,.172,0,3.212,.04,2.225,gold,.016)
  panel(0,.274,1.145,3.068,.117,.041,ink,.019)
  panel(0,.28,1.154,3.02,.075,.04,light,.02,true)
  panel(0,2.011,-1.08,3.25,1.02,.22,enamel,.06)
  panel(0,2.409,-.63,3.09,.136,.769,cream,.028)
  panel(0,2.372,-.242,3.098,.045,.022,gold)
  panel(0,2.449,-.237,3.079,.029,.024,light,0,true)
  // The clipped stock card is the same print as the one in the playfield.
  const card=label(shell,null,-.835,3.131,-.728,.804,1.126)
  panel(-.835,3.131,-.755,.853,1.177,.039,gold,.015)
  for(const x of [-1.09,-.58]){
    panel(x,4.086,-.749,.013,.739,.012,gold)
    panel(x,3.714,-.727,.08,.106,.067,ink,.014)
    panel(x,3.73,-.683,.066,.034,.033,gold)
  }
  panel(0,4.574,-.04,3.09,.064,1.97,ink)
  for(const z of [-.41,.46]){
    panel(0,4.53,z,2.775,.042,.42,cream,.02,true)
    for(const edge of [-.219,.219])panel(0,4.535,z+edge,2.85,.053,.021,gold)
  }
  const banner=label(shell,art.flaps[index],1.023,3.976,-.55,.485,1.037)
  banner.rotation.set(-.071,-.085,-.032)
  banner.renderOrder=-10
  panel(1.023,4.483,-.535,.555,.032,.039,ink)
  for(const x of [.844,1.18])panel(x,4.44,-.506,.054,.071,.028,gold)
  for(const z of [-.63,.784]){
    panel(0,4.558,z,3.113,.068,.103,ink)
    panel(0,4.493,z,2.976,.071,.083,gold)
    panel(0,4.454,z,2.823,.024,.042,0xfcfffe,0,true)
  }
  const wall=label(shell,art.frost,0,3.514,-.94,3.14,2.33)
  wall.renderOrder=-20
  // The featured toy sits in front of a lit diffuser.
  const halo=label(shell,art.halo,.43,3.32,-.91,2.61,2.61)
  halo.material.blending=T.AdditiveBlending
  halo.material.color.set(light)
  for(const side of [-1,1]) {
    for(const z of [-.96,.96])piece(disk,side*1.39,.031,z,.091,.064,.091,ink)
    panel(side*1.651,.827,0,.015,.913,1.997,gold)
    panel(side*1.715,5.025,0,.013,.495,1.994,dark)
    for(const z of [-.989,.989]){
      for(const y of [.39,1.26,4.789,5.25]){
        piece(ball,side*(y>4?1.725:1.663),y,z,.012,.024,.024,gold)
      }
    }
    const u=side*1.54
    panel(u,3.22,-.91,.22,3.7,.24,enamel,.069)
    panel(u,3.19,1.036,.23,3.65,.245,cream,.06)
    panel(u,3.19,1.16,.125,3.32,.04,dark,.018)
    panel(u,3.21,1.19,.051,3.26,.024,light,.009,true)
    panel(u-side*.097,3.19,1.083,.05,3.38,.11,color,.018)
    panel(u+side*.087,3.19,1.143,.019,2.918,.044,gold)
    panel(u+side*.01,3.19,-.77,.092,2.747,.064,color)
    panel(u+side*.01,3.19,-.726,.045,2.749,.027,light,0,true)
    panel(u,2.36,0,.197,.172,2.06,cream,.033)
    panel(u+side*.101,2.385,.03,.016,.034,2.09,light,0,true)
    panel(u-side*.088,2.373,.383,.069,.283,1.226,gold,.026)
    panel(u-side*.128,2.371,.383,.024,.206,1.172,ink)
    for(const z of [-.65,.9]){
      panel(side*1.479,2.1,z,.064,.426,.104,gold)
      panel(side*1.474,1.924,z,.156,.079,.225,ink,.011)
    }
    for(let i=0;i<10;i++)piece(ball,u,1.93+.305*i,1.19,.036,.035,.023,0xffffff,true)
    for(const k of [-1,1])panel(u,3.18+k*1.29,1.111,.265,.121,.194,gold,.04)
  }
  // Hinges, a lower seal and an inset lock on the service side of the door.
  panel(0,1.983,1.122,2.889,.037,.044,gold)
  panel(0,2.01,1.114,2.841,.013,.026,0x83c6c1)
  for(const y of [2.166,4.308]){
    panel(-1.409,y,1.128,.171,.154,.074,gold,.017)
    piece(disk,-1.473,y,1.186,.033,.211,.033,gold)
    piece(disk,-1.473,y,1.186,.034,.022,.034,ink)
    piece(ball,-1.373,y,1.164,.021,.021,.011,ink)
  }
  panel(1.374,2.16,1.135,.197,.182,.064,gold,.025)
  piece(ball,1.352,2.16,1.17,.071,.071,.031,ink)
  piece(ball,1.352,2.16,1.188,.059,.059,.029,gold)
  panel(1.352,2.16,1.218,.013,.063,.008,ink)
  const pane=label(shell,art.reflection.clone(),0,3.307,1.119,2.85,2.605)
  const passer={value:new T.Vector3()}
  pane.material.blending=T.AdditiveBlending
  pane.material.onBeforeCompile=shader=>{
    shader.uniforms.shop={value:assets.row}
    shader.uniforms.passer=passer
    shader.uniforms.indoor=art.tint
    // The reflected cabinets glide the other way when the viewer circles
    // the door. Use the glass normal, independent of the printed streaks.
    shader.vertexShader='varying vec3 bounced; varying vec2 paneUV;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>',`
        #include <begin_vertex>
        vec3 look=normalize((modelMatrix*vec4(position,1.)).xyz-cameraPosition);
        bounced=reflect(look,normalize(mat3(modelMatrix)*vec3(0.,0.,1.)));
        paneUV=uv;
      `)
    shader.fragmentShader=passingReflection+'\nvarying vec3 bounced; varying vec2 paneUV; uniform sampler2D shop; uniform vec3 indoor;\n'+shader.fragmentShader.replace(
      '#include <map_fragment>',`
        #include <map_fragment>
        vec2 p=paneUV;
        float edge=smoothstep(.19,.48,abs(p.x-.5));
        float strip=smoothstep(.73,.95,p.y);
        vec2 wall=vec2(.5-.315*bounced.x+.32*(.5-p.x),.52+.28*bounced.y+.55*(p.y-.48));
        vec3 photo=textureLod(shop,wall,2.14).rgb;
        float skim=smoothstep(.12,.91,abs(bounced.x));
        float a=.017+.079*edge+.068*strip+.125*skim;
        float beam=abs(p.y-.935+.125*p.x+.116*bounced.y);
        vec3 tubes=vec3(.92,.97,1.)*(1.-smoothstep(.002,.012,beam))*.155;
        float visitor=silhouette(p);
        diffuseColor.rgb=(diffuseColor.rgb*diffuseColor.a+indoor*photo*a+tubes)/max(.0001,diffuseColor.a+a);
        diffuseColor.a+=a*opacity;
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.26,.31,.41),visitor*.77);
        diffuseColor.a+=visitor*.072*opacity;
      `)
  }
  // The pale green edge is fixed to the side glass. Reuse the same
  // reflection program and room texture, with a different world normal.
  const windows=new T.Group()
  const sideglass=pane.material.clone()
  sideglass.onBeforeCompile=pane.material.onBeforeCompile
  sideglass.color.set(0xc6f1ff)
  sideglass.side=T.DoubleSide
  sideglass.forceSinglePass=true
  sideglass.opacity=.56
  for(const s of [-1,1]){
    panel(s*1.542,2.30,.04,.018,.029,1.938,0x80bbb8)
    const glass=mount(windows,new T.Mesh(plane,sideglass),s*1.54,3.231,.028)
    glass.rotation.y=s*Math.PI/2
    glass.scale.set(1.95,2.767,1)
  }
  shell.add(windows)
  const lamps=label(shell,art.lamps,0,3,1.255,4,6)
  lamps.material.blending=T.AdditiveBlending
  lamps.material.color.set(light)
  // Illuminated acrylic canopy with a printed insert.
  panel(0,5.029,0,3.43,.791,2.39,enamel,.166)
  panel(0,4.664,0,3.35,.109,2.36,dark,.042)
  panel(0,5.034,1.179,3.304,.699,.122,gold,.057)
  panel(0,5.034,1.206,3.241,.636,.086,cream,.041,true)
  panel(0,4.665,1.176,3.08,.045,.046,light,.015,true)
  for(const s of [-1,1]){
    panel(s*1.44,4.581,1.066,.21,.067,.185,ink,.025)
    piece(disk,s*1.44,4.544,1.066,.069,.013,.069,light,true)
    panel(s*1.582,4.612,-.01,.074,.058,2.07,gold,.02)
  }
  label(shell,art.signs[index],0,5.033,1.254,3.17,.595)
  panel(0,5.396,1.175,3.16,.047,.04,light,.02,true)
  panel(0,1.57,.09,3.5,.272,2.79,cream,.102)
  panel(0,1.415,.093,3.447,.068,2.774,gold,.03)
  panel(0,1.414,.116,3.39,.141,2.699,dark,.07)
  panel(0,1.45,1.477,3.174,.038,.02,light,0,true)
  panel(0,1.797,.055,2.998,.278,1.71,ink,.063)
  panel(0,1.908,.055,2.87,.067,1.64,0x3f4150,.022)
  const mat=label(shell,art.mat,0,1.943,.046,2.757,1.572)
  mat.rotation.x=-Math.PI/2
  panel(0,1.914,.902,2.961,.025,.043,gold,.012)
  panel(0,1.807,.914,2.91,.102,.02,color,.01,true)
  for(const s of [-1,1]) {
    for(const [h,r,t,c] of [[1.719,.296,.039,ink],[1.749,.275,.041,gold],[1.773,.253,.014,ink],[1.803,.234,.057,s===1?0x20ada9:0xd22958],[1.84,.223,.034,s===1?0x52dedc:0xff5c88]]){
      piece(disk,s*.721,h,1.183,r,t,r,c)
    }
    mount(detailed,new T.Mesh(art.dome,art.keycaps[+(s>0)]),s*.721,1.837,1.183)
    panel(s*1.214,.83,1.161,.448,.859,.069,cream,.034)
    if(s<0)for(let i=0;i<5;i++)panel(s*1.214,.596+i*.11,1.202,.268,.044,.026,dark,.011)
  }
  // Mechanical acceptor and return flap on the service door. This is
  // decorative hardware only, with no currency or paid play.
  panel(1.214,.962,1.205,.306,.156,.068,gold,.029)
  panel(1.214,.962,1.24,.244,.061,.018,ink,.009)
  panel(1.214,.961,1.25,.192,.014,.003,0x0f0e12)
  panel(1.214,.617,1.22,.261,.184,.106,ink,.046)
  panel(1.214,.656,1.272,.234,.085,.021,gold,.01)
  panel(1.214,.549,1.282,.285,.044,.075,gold,.014)
  panel(0,.837,1.164,1.826,.931,.088,cream,.043)
  panel(0,.799,1.207,1.709,.694,.031,gold,.015)
  panel(0,.799,1.214,1.63,.631,.062,ink,.031)
  panel(0,.899,1.254,1.52,.359,.035,dark,.017)
  const chute=label(shell,art.ticket,0,.899,1.276,1.516,.343)
  panel(0,.499,1.287,1.532,.072,.14,gold,.035)
  piece(disk,.427,2.486,-.518,.722,.051,.407,gold)
  piece(disk,.427,2.524,-.518,.687,.033,.388,light,true)
  for(const s of [-1,1]){
    panel(s*1.528,3.2,1.186,.014,3.25,.01,0xffffff,0,true)
    panel(s*1.237,.279,1.159,.32,.062,.024,color,.012)
    panel(s*1.214,1.21,1.179,.3,.07,.023,ink,.009)
    panel(s*1.214,1.21,1.201,.207,.016,.02,light,0,true)
  }
  // Metal service doors, screws, lock barrels and moulded hatch seals.
  for(const s of [-1,1]){
    const x=s*1.214
    panel(x,.832,1.145,.47,.897,.047,gold)
    if(s<0)for(let k=0;k<5;k++){
      panel(x,.607+k*.11,1.218,.242,.025,.007,ink)
      panel(x,.571+k*.11,1.214,.24,.012,.009,gold)
    }
    for(const u of [-1,1])for(const y of [.462,1.156]){
      piece(ball,x+.169*u,y,1.202,.016,.016,.011,ink)
    }
    piece(ball,s*.862,.811,1.224,.039,.039,.023,gold)
    panel(s*.862,.811,1.247,.009,.034,.005,ink)
    panel(s*.57,1.095,1.257,.243,.045,.060,gold,.013)
    panel(s*1.413,3.172,1.12,.015,2.84,.04,gold)
    for(const h of [1.88,4.47]){
      piece(ball,s*1.54,h,1.209,.034,.035,.02,ink)
      piece(ball,s*1.54,h,1.22,.022,.023,.012,0xc4c9d2)
      panel(s*1.54,h,1.231,.025,.007,.005,ink)
    }
    panel(s*1.196,1.471,1.493,.218,.041,.02,ink)
    for(let n=0;n<3;n++)panel(s*1.196+(n-1)*.054,1.47,1.506,.023,.017,.012,light,0,true)
  }
  panel(0,1.304,1.205,3.1,.022,.024,gold)
  panel(0,.547,1.269,1.412,.017,.032,0xf7f5fe,0,true)
  for(const s of [-1,1]){
    panel(s*1.295,1.575,1.481,.447,.051,.017,gold)
    panel(s*1.295,1.579,1.492,.417,.021,.011,color,0,true)
    piece(ball,s*1.562,1.56,1.481,.023,.024,.012,gold)
  }
  panel(0,1.79,1.136,.255,.093,.43,0x424657,.034)
  for(let i=-2;i<=2;i++)panel(i*.04,1.836,1.137,.019,.006,.242,gold)
  const mirror=finish()
  mirror.add(chute.clone())

  const rack=mount(shell,new T.Group(),0,2.39,.373)
  const rods=[]
  for(const outer of [false,true])for(const sign of [-1,1]) {
    const railGroup=mount(rack,new T.Group(),0,outer ? .415*outerRail.y : 0,0)
    rods.push({railGroup,outer,sign})
    const bar=mount(railGroup,new T.Mesh(disk,outer?art.lowerSteel:art.steel),0,0,0)
    bar.rotation.z=Math.PI/2
    bar.scale.set(.415*rail.radius,2.98,.415*rail.radius)
    railGroup.add((outer?art.outerCouplers:art.couplers).clone())
  }
  const shade=label(shell,art.shadow,0,.002,.03,4.65,3.976)
  shade.rotation.x=-Math.PI/2
  const glow=label(shell,art.spill,0,.011,2.49,4.19,3.82)
  glow.rotation.x=-Math.PI/2
  glow.material.color.set(color)
  glow.material.blending=T.AdditiveBlending
  const inset=label(shell,art.printShadow,.427,2.543,-.517,1.31,.845)
  inset.rotation.x=-Math.PI/2
  const toy=mount(shell,new T.Group(),.427,2.541,-.518)
  toy.scale.setScalar(1.224)
  const grip=mount(shell,new T.Group(),0,2.39,.373)
  grip.scale.setScalar(.415)
  // Share the GPU buffers with the real playfield, with separate transforms.
  const copy=kit && Object.fromEntries(Object.entries(kit).filter(([k])=>/^(Pod|Upper|Knuckle|Blade|Shoe|CrossSlide|Guides|Trolley)/.test(k)).map(([key,obj])=>[key,obj.clone()]))
  const carriage=mount(grip,new T.Group(),0,0,0)
  const place=makeClaw(carriage,copy)
  // Recess the overhead guides behind the nameplate in the shallow housing.
  if(copy)copy.Guides.visible=copy.CrossSlide.visible=false
  const box=mount(grip,new T.Mesh(art.carton),0,0,0)
  let last=-1,lastVisit=-1
  let simple,pod,photo,posedVisit,photoIndex
  function distant(far){
    if(far){
      simple??=distantHousing(shell,themes[index],enamel)
      if(posedVisit!==lastVisit){
        if(pod){
          grip.remove(pod)
          for(const mesh of pod.children)mesh.geometry.dispose()
        }
        pod=distantClaw(grip,slot)
        posedVisit=lastVisit
      }
      pod.position.copy(carriage.position)
      if(photoIndex!==slot.choice){
        if(photo)shell.remove(photo)
        photo=toys.photo(slot.choice).clone()
        photo.position.copy(toy.position);photo.position.y+=.61
        photo.scale.setScalar(1.37)
        shell.add(photo)
        photoIndex=slot.choice
      }
    }
    if(simple)simple.visible=pod.visible=photo.visible=far
    detailed.visible=toy.visible=carriage.visible=!far
    for(const {railGroup} of rods)railGroup.children[1].visible=!far
  }
  function sync(visit){
    // While standing in the aisle, every physics world is paused. Repose
    // the linkage once per visit, not once per frame of the LED pulse.
    if(!shell.visible || lastVisit===visit)return
    lastVisit=visit
    if(slot.choice!==last) {
      last=slot.choice
      toys.mount(toy,last)
      card.material.map?.dispose()
      card.material.map=printCard(last,toys.portraits,.5)
      card.material.needsUpdate=true
      const [side,top,end]=art.boxes(last)
      box.material=[side,side,top,top,end,end]
    }
    const g=slot.game
    setRound(g.round)
    rack.rotation.set(g.bridge.rx,0,g.bridge.rz)
    for(const {railGroup,outer,sign} of rods){
      railGroup.visible=!outer||g.bridge.generation>=11
      railGroup.position.z=sign*.415*(outer?outerRail.offset:g.bridge.offset)
    }
    const spec=g.carton
    box.visible=g.state!=='won'
    box.scale.set(spec.w/carton.w,spec.h/carton.h,spec.d/carton.d)
    place(g,0,{x:0,z:0},0)
    box.position.copy(g.box.translation())
    box.quaternion.copy(g.box.rotation())
  }
  // A neighbour's demonstration moves only the overhead slide. Fade it out
  // as the cabinet comes forward. Never move a player's locked or saved grab.
  function demo(time,dist){
    const g=slot.game
    if(!time||dist<=.6||g.round!==1||g.state!=='ready'){
      carriage.position.set(0,0,0)
      return
    }
    const t=(time+index*4.8)%15
    const step=T.MathUtils.smoothstep
    const factor=step(dist,.6,1)*(1-step(t,6.3,8.7))
    carriage.position.set(factor*step(t,.4,2.4)*(2.06+.31*(index%3)),0,-factor*step(t,2.9,4.35)*1.53)
  }
  shell.visible=false
  return {shell,toy,glow,mirror,lamps,pane,windows,halo,passer,sync,demo,distant}
}

// Reflect only the lowest 40% of the viewport. This auxiliary pass contains
// no cats, claws, glass, environment, or lights. At rest it is entirely cached.
function floorPass(renderer) {
  const reflection=new T.Scene()
  reflection.scale.y=-1
  reflection.position.y=2*floorY
  const target=new T.WebGLRenderTarget(1,1)
  const lens=new T.PerspectiveCamera()
  const clear=new T.Color()
  const previousLens=new T.Matrix4(),previousView=new T.Matrix4()
  let previousPosition,previousPush
  function capture(camera,size,position,push,quality) {
    if(quality==='eco')return
    const ratio=quality==='high' ? 1.08 : .56
    const w=Math.min(Math.ceil(size.x*ratio),quality==='high'?1024:640)
    const h=Math.min(Math.ceil(size.y*reflectedHeight*ratio),quality==='high'?384:224)
    const aspect=camera.aspect
    camera.updateMatrixWorld()
    if(position===previousPosition && push===previousPush && previousView.equals(camera.matrixWorld) &&
      previousLens.equals(camera.projectionMatrix) &&
      target.width===w && target.height===h)return
    previousPosition=position
    previousPush=push
    previousView.copy(camera.matrixWorld)
    previousLens.copy(camera.projectionMatrix)
    target.setSize(w,h)
    lens.copy(camera)
    lens.setViewOffset(aspect,1,0,1-reflectedHeight,aspect,reflectedHeight)
    const previous=renderer.getRenderTarget(), alpha=renderer.getClearAlpha()
    renderer.getClearColor(clear)
    try {
      renderer.setClearColor(0,0)
      renderer.setRenderTarget(target)
      renderer.render(reflection,lens)
    } finally {
      renderer.setRenderTarget(previous)
      renderer.setClearColor(clear,alpha)
    }
  }
  return {reflection,map:target.texture,capture}
}

// A single renderer serves the aisle and the detailed machine. Adjacent
// machines reuse the meshes but each reads its own paused Rapier state.
export function aisle(assets,slots,logo) {
  const {renderer,environment}=assets
  const scene=new T.Scene()
  scene.environment=environment
  scene.environmentIntensity=.32
  const sky=new T.HemisphereLight(0xfdfcff,0xfbe7ed,1.37)
  scene.add(sky)
  const sun=mount(scene,new T.DirectionalLight(0xfff0de,1.69),-3,5,4)
  const lights=shopLights(scene,sun,sky)
  mount(scene,new T.DirectionalLight(0xffd6e1,.96),4,3,-4)
  const camera=new T.PerspectiveCamera(50,1,.1,65)
  const floor=floorPass(renderer)
  const reflection=new T.Mesh(plane,new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{image:{value:floor.map}},
    vertexShader:`varying vec2 st;void main(){st=uv;gl_Position=vec4(2.*position.x,position.y*.8-.6,.999,1.);}`,
    fragmentShader:`varying vec2 st;uniform sampler2D image;
      void main(){
        vec4 p=texture2D(image,st);
        p+=texture2D(image,st+vec2(.002,.011));
        p+=texture2D(image,st-vec2(.002,.011));
        gl_FragColor=vec4(p.rgb/3.,p.a*.098*smoothstep(.32,.58,st.y));
        #include <colorspace_fragment>
      }`
  }))
  reflection.frustumCulled=false
  reflection.renderOrder=-50
  scene.add(reflection)
  const cartons=new Map(),steelMap=metalArt()
  const art={
    logo,passer:{value:new T.Vector3()},tint:{value:new T.Color()},
    couplers:couplers(),outerCouplers:couplers(0x6dcee3),
    dome:new T.LatheGeometry([[.222,0],[.221,.021],[.213,.041],[.191,.054],[.147,.063],[0,.066]].map(([x,y])=>new T.Vector2(x,y)),40),
    keycaps:[0xff406b,0x19d4d0].map(color=>new T.MeshStandardMaterial({
      color,emissive:color,emissiveIntensity:.28,roughness:.12,metalness:.06
    })),
    mat:texture(384,224,(c,w,h)=>{
      c.fillStyle='#343541';c.fillRect(0,0,w,h)
      for(let y=6;y<h;y+=9)for(let x=6;x<w;x+=9){
        c.fillStyle='#5d6070';c.fillRect(x,y,3,4)
        c.fillStyle='#242331';c.fillRect(x,y,3,3)
      }
      c.strokeStyle='#f0ebd7';c.lineWidth=2;c.strokeRect(3,3,w-6,h-6)
    }),
    printShadow:shadowArt(),halo:shadowArt('#fff5c9'),shadow:footprint(),frost:backGlass(),ticket:hatchSign(),flaps:themes.map(pennant),
    spill:spill(),lamps:backlight(),
    reflection:texture(256,256,(c,w,h)=>{
      const shine=c.createLinearGradient(0,0,w,h*.45)
      for(const [k,v] of [[0,'00'],[.15,'03'],[.16,'33'],[.29,'0a'],[.3,'01'],[.33,'09'],[.34,'00'],[.93,'09'],[.95,'1a'],[1,'00']])shine.addColorStop(k,'#ffd8e3'+v)
      c.fillStyle=shine;c.fillRect(0,0,w,h)
      c.globalCompositeOperation='destination-in'
      const edge=c.createLinearGradient(0,0,w,0)
      for(const [k,v] of [[0,'00'],[.08,'ff'],[.92,'ff'],[1,'00']])edge.addColorStop(k,'#ffffff'+v)
      c.fillStyle=edge;c.fillRect(0,0,w,h)
    }),
    signs:themes.map((theme,i)=>graphics(theme,i,logo)),
    steel:new T.MeshMatcapMaterial({matcap:steelMap}),
    lowerSteel:new T.MeshMatcapMaterial({matcap:steelMap,color:outerTint}),
    carton:new RoundedBoxGeometry(carton.w,carton.h,carton.d,2,carton.radius),
    boxes(index){
      if(!cartons.has(index)){
        // Print the real carton at aisle resolution, including its end caps.
        const mats=packageArt(index,assets.toys.portraits[index],.25).map(map=>
          new T.MeshStandardMaterial({map,roughness:.38}))
        cartons.set(index,mats)
      }
      return cartons.get(index)
    }
  }
  const room=showroom(scene,assets.row,floor,art.tint)
  const units=slots.map((slot,i)=>cabinet(slot,i,assets,art))
  // Both entrances use the same six physical cabinets and GPU buffers.
  // Only one room owns their transforms and reflection proxies at a time.
  function dock(destination=scene,reflection=floor.reflection){
    for(const {shell,mirror,windows,pane,lamps,toy,distant} of units){
      distant(false)
      destination.add(shell)
      reflection.add(mirror)
      shell.visible=mirror.visible=windows.visible=pane.visible=lamps.visible=true
      shell.scale.setScalar(1)
      mirror.scale.setScalar(1)
      toy.rotation.y=0
      pane.material.map.offset.x=0
    }
  }
  dock()
  const size=new T.Vector2()
  let visit=0
  function draw(time,position,push,reduced,quality='balanced',inspection=null) {
    const preset=assets.lighting.current
    lights.apply(preset)
    art.tint.value.set(preset.shop)
    const motion=reduced||quality==='eco'?0:time
    passerby(art.passer,motion,1)
    renderer.getSize(size)
    const aspect=size.x/size.y
    camera.aspect=aspect
    // A short tracking shot as the player enters the glass cabinet.
    const span=Math.max(10.48,5.16/aspect)
    const x=0
    if(inspection){
      showroomLens(camera,inspection,aspect)
    }else{
      camera.fov=T.MathUtils.radToDeg(2*Math.atan(span/20.7))
      const travel=position-Math.round(position)
      const parallax=reduced?0:Math.sin(travel*2*Math.PI)*.102
      camera.position.set(x+parallax,3.6-push*.21,11.5-push*6.98)
      camera.lookAt(x,2.78+.413*push,0)
    }
    camera.updateProjectionMatrix()
    room(!!inspection,quality)
    reflection.visible=quality!=='eco'&&!inspection
    const single=aspect<=1
    const pitch=single ? .56*span*aspect+2.29 : T.MathUtils.lerp(3.89,4.45,T.MathUtils.smoothstep(aspect,1.2,1.8))
    units.forEach(({shell,toy,glow,mirror,lamps,pane,windows,halo,passer,sync,demo},i)=>{
      const d=T.MathUtils.euclideanModulo(i-position+units.length/2,units.length)-units.length/2
      shell.visible=mirror.visible=Math.abs(d)<(inspection ? (single ? .999 : 1.9) : single ? 1 : 1.85)
      if(!shell.visible)return
      const dist=Math.min(1,Math.abs(d))
      sync(visit)
      demo(motion,dist)
      shell.position.set(inspection?d*5.28:x+d*pitch,0,inspection?-dist*1.16:-dist*dist*.71)
      shell.rotation.y=inspection?0:-Math.sign(d)*dist*.145
      shell.scale.setScalar(inspection?1:1-dist*.045)
      mirror.position.copy(shell.position)
      mirror.quaternion.copy(shell.quaternion)
      mirror.scale.copy(shell.scale)
      toy.rotation.y=reduced || quality==='eco'?0:.155*Math.sin(time*1.23+i)-.06
      const pulse=reduced || quality==='eco'?0:Math.sin(time*2.04+i*.88)
      const light=preset.glow*(1-.31*T.MathUtils.smoothstep(dist,0,1))
      glow.material.opacity=light*(.345+.04*pulse)
      halo.material.opacity=light*(.38+.05*pulse)
      lamps.visible=quality!=='eco'
      lamps.material.opacity=light*(.31+.048*pulse)
      pane.material.map.offset.x=.13*d-.18*push+(inspection?.angle||0)*.35
      passer.value.copy(art.passer.value)
      passer.value.x=.5+(passer.value.x-.5)*(single?1:2.6)-1.18*d
      windows.visible=pane.visible=quality!=='eco'
      pane.material.opacity=.62+.12*dist+.26*Math.abs(inspection?.angle||0)
    })
    floor.capture(camera,size,position,push,quality)
    renderer.render(scene,camera)
  }
  function sync() {visit++}
  function hit(event){
    const rect=renderer.domElement.getBoundingClientRect()
    const pointer=new T.Vector2(2*(event.clientX-rect.left)/rect.width-1,1-2*(event.clientY-rect.top)/rect.height)
    const ray=new T.Raycaster()
    ray.setFromCamera(pointer,camera)
    for(const [i,{shell}] of units.entries()) {
      if(!shell.visible)continue
      const p=shell.position
      if(ray.ray.intersectsBox(new T.Box3(new T.Vector3(p.x-1.69,0,p.z-1.14),new T.Vector3(p.x+1.69,5.49,p.z+1.46))))return i
    }
    return -1
  }
  return {draw,sync,hit,units,art,dock}
}
