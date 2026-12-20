import * as T from 'three'
import { prizes, collections, companions } from './prizes.js'

// Keep the cabinet's own LEDs white. Dye only the incoming daylight, its
// bounce on the tiles, and the image of the shop reflected in the glass.
const lighting={
  day:  {sun:0xfff4ed,sky:0xfbfbff,floor:0xf0e6e1,power:1,fill:1,shop:0xffffff,glow:1},
  dusk: {sun:0xffc395,sky:0xffe4e7,floor:0xe3c6d2,power:1.06,fill:.94,shop:0xffc6ab,glow:1.2},
  night:{sun:0xc7deff,sky:0xb5c9ff,floor:0xcebbe9,power:.81,fill:.88,shop:0x9db3de,glow:1.5}
}
export function shopLights(scene,sun,sky){
  const strength=sun.intensity,bounce=sky.intensity,ambient=scene.environmentIntensity
  let current
  function apply(next){
    if(current===next)return
    current=next
    sun.color.set(next.sun)
    sky.color.set(next.sky)
    sky.groundColor.set(next.floor)
    sun.intensity=strength*next.power
    sky.intensity=bounce*next.fill
    scene.environmentIntensity=ambient*next.fill
  }
  function set(name){
    const key=Object.hasOwn(lighting,name)?name:'day'
    apply(lighting[key])
    document.documentElement.dataset.light=key
  }
  apply(lighting.day)
  return {apply,set,get current(){return current}}
}

// A soft silhouette in the opposite pane. Its size stays proportional to
// the pane height, even when the playfield is viewed on a narrow screen.
export const passingReflection=`
  uniform vec3 passer;
  float silhouette(vec2 uv){
    if(passer.z==0.)return 0.;
    vec2 p=vec2((uv.x-passer.x)*passer.z,uv.y-passer.y);
    if(abs(p.x)>.24||p.y>.12)return 0.;
    float hair=1.-smoothstep(.034,.091,length(p*vec2(1.26,1.)));
    float shoulders=1.-smoothstep(.089,.18,length(vec2(p.x,(p.y+.215)*1.11)));
    float back=(1.-smoothstep(.103,.173,abs(p.x+.014)))*(1.-smoothstep(-.24,-.137,p.y));
    return max(hair,max(shoulders,back))*smoothstep(-.6,-.32,p.y);
  }`
export function passerby(uniform,time,aspect){
  const phase=time%22
  if(phase<4||phase>10){uniform.value.z=0;return}
  const x=(phase-4)/6*1.8-.4
  const reverse=Math.floor(time/22)%2
  uniform.value.set(reverse?1-x:x,.76-.053*reverse+.009*Math.cos(time*12),Math.max(.64,aspect))
}

// In-camera reflections only need the arcade plate and a few light cards.
// No second scene or screen capture.
export function glazing(scene,map,row){
  const plane=new T.PlaneGeometry(2,2)
  const vertexShader=`
    varying vec2 st;
    void main(){
      st=uv;
      gl_Position=vec4(position.xy,1.,1.);
    }`
  const controls={value:new T.Vector4()}
  const passer={value:new T.Vector3()},tint={value:new T.Color()}
  function layer(source,foreground){
    const mesh=new T.Mesh(plane,new T.ShaderMaterial({
      uniforms:{store:{value:map},opposite:{value:row},view:controls,passer,indoor:tint},
      vertexShader,fragmentShader:`
        varying vec2 st;
        uniform sampler2D store,opposite;
        uniform vec4 view;
        uniform vec3 indoor;
        ${foreground?passingReflection:''}
        float strip(float x,float width,float softness){
          return 1.-smoothstep(width,width+softness,abs(x));
        }
        void main(){
          float angle=view.x;
          float shift=sin(angle);
          float turn=sin(angle*2.);
          float v=st.y;
          float u=st.x;
          ${source}
          #include <colorspace_fragment>
        }`,
      depthWrite:false,depthTest:false,transparent:foreground
    }))
    mesh.frustumCulled=false
    mesh.renderOrder=foreground?999:-999
    scene.add(mesh)
    return mesh
  }
  layer(`
    // The distant aisle pans more slowly than the nearby shelf and sign.
    float scale=view.z;
    float centre=.5+.207*shift+.112*turn;
    vec2 p=vec2(centre+(u-.5)*min(.92,.99*view.w)*scale,
      .51+(v-.723)*1.56*scale+view.y*.18);
    p.x=1.-abs(1.-abs(p.x));
    // Across the glass the row runs parallel to the side walls. Crossfade
    // in the corners only, instead of superimposing two vanishing points.
    float facing=smoothstep(.32,.86,abs(shift));
    vec3 hall=vec3(0.);
    if(facing<1.)hall=textureLod(store,p,2.86).rgb;
    if(facing>0.){
      vec2 wall=vec2(.5+.059*shift+.078*turn+(u-.5)*min(.78,.63*view.w)*scale,
        .468+(v-.5)*.964*scale+view.y*.21);
      vec3 across=textureLod(opposite,wall,2.36).rgb;
      hall=mix(hall,across*.69+.018,facing);
    }
    float skirt=smoothstep(.045,.48,v);
    gl_FragColor=vec4(mix(vec3(.074,.08,.107),hall*.75+.012,skirt)*indoor,1.);
  `,false)
  const reflection=layer(`
    float edge=max(0.,1.-min(u,1.-u)*6.7);
    float side=abs(u-.5)*2.;
    float top=smoothstep(.76,1.,v);
    float left=1.-smoothstep(.48,.64,u);
    float mask=smoothstep(.018,.19,v);
    vec2 uv=vec2(.965-.934*u+.084*turn,.21+.77*v-.075*side+view.y*.06);
    vec3 reflected=textureLod(opposite,uv,2.75).rgb*indoor;
    vec3 glass=mix(vec3(.54,.81,1.),vec3(1.,.65,.84),u);
    float norm=abs(u-.5);
    float line=(norm-.453+.009*sin(angle*3.)-.024*(v-.47));
    float leds=.4*strip(line,.0009,.0037)+.114*strip(line+.009,.0005,.006);
    float wet=strip(line,.006,.029)*.13;
    float beam=v-.742-u*.29-.045*shift-.049*view.y;
    float light=(strip(beam,.0034,.010)+.4*strip(beam-.034,.003,.009));
    light*=smoothstep(.06,.18,u)*left*.38;
    vec3 tint=mix(glass,vec3(.98,1.,1.),light*2.);
    // The opposing row of ceiling tubes comes into view in the side pane.
    float rim=smoothstep(.41,.96,abs(shift));
    float crossbar=v-.896+.088*u-.04*view.y+.042*turn;
    float tubes=strip(crossbar,.0022,.009)+.46*strip(crossbar+.019,.0018,.006);
    light+=rim*tubes*.19*smoothstep(.43,.92,u);
    // Grazing reflections pick up the pair of neon rails opposite the
    // observer. Keep the central portion clear while lining up the claw.
    float fresnel=pow(side,3.);
    float chrome=.20*edge+.12*top+fresnel*(.10+rim*.048);
    float visitor=silhouette(vec2(u+.051*turn,v-.035*view.y));
    float a=clamp(light+leds+wet+chrome+visitor*(.024+.083*side),0.,.73)*mask;
    if(a<.001)discard;
    vec3 col=mix(tint,reflected,clamp(chrome/max(a,.001),0.,.9));
    col=mix(col,vec3(.057,.064,.099),visitor*.88);
    gl_FragColor=vec4(col,a*view.z);
  `,true)
  return (angle,tilt,scale,aspect,delivery,mode,time=0,preset=lighting.day)=>{
    controls.value.set(angle,tilt,1/Math.max(1,Math.sqrt(scale)),aspect)
    tint.value.set(preset.shop)
    reflection.visible=!delivery && mode!=='eco'
    if(reflection.visible)passerby(passer,time,aspect)
  }
}

// Render the same prize photos on the actual in-world, clipped acrylic sign.
// The card sits behind the crane, so its ink never covers a moving prong.
export function printCard(i,pictures,scale=1){
  const c=document.createElement('canvas')
  c.width=480*scale;c.height=672*scale
  const g=c.getContext('2d'),p=prizes[i]
  g.scale(scale,scale)
  g.fillStyle='#fffaf0'
  g.fillRect(0,0,480,672)
  g.fillStyle=p.main+'40'
  for(let j=0;j<16;j++){
    g.fillRect(j*48,0,24,672)
    g.fillRect(0,j*48,480,24)
  }
  g.lineJoin='round'
  g.textAlign='center'
  g.lineWidth=7
  g.strokeStyle='#fff8ef'
  g.strokeRect(10,10,460,652)
  function word(text,y,size,color=p.dark){
    g.font='1000 '+size+'px "Yu Gothic","Hiragino Kaku Gothic ProN","Microsoft JhengHei",sans-serif'
    g.lineWidth=size*.18
    g.strokeStyle='#fff9e9'
    g.strokeText(text,240,y,435)
    g.fillStyle=color;g.fillText(text,240,y,435)
  }
  word('新入荷',118,99)
  word(collections[p.group][1],177,44)
  function portrait(n,x,y,w) {
    g.save()
    g.shadowColor='#42223b78'
    g.shadowOffsetY=9
    g.shadowBlur=9
    g.drawImage(pictures[n],x-w/2,y-w/2,w,w)
    g.restore()
  }
  const [a,,b]=companions(i)
  portrait(i,240,355,425)
  portrait(a,101,549,212)
  portrait(b,379,549,212)
  g.fillStyle=p.dark
  g.beginPath();g.ellipse(240,566,85,56,0,0,Math.PI*2)
  g.strokeStyle='#fff4d4';g.lineWidth=9;g.stroke();g.fill()
  g.font='900 43px "Yu Gothic","Microsoft JhengHei",sans-serif'
  g.fillStyle='#fff'
  g.fillText('全５種',240,582,132)
  const map=new T.CanvasTexture(c)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  return map
}
export function poster(parent,pictures,chrome){
  const rig=new T.Group()
  parent.add(rig)
  const panel=new T.MeshBasicMaterial()
  const window=new T.MeshStandardMaterial({color:0xe5fcff,transparent:true,opacity:.15,roughness:.1,depthWrite:false})
  const line=new T.MeshBasicMaterial({color:0xecfcff,transparent:true,opacity:.83,depthWrite:false})
  function part(mat,x,y,z,w,h,d){
    const shape=d?new T.BoxGeometry(w,h,d):new T.PlaneGeometry(w,h)
    const o=new T.Mesh(shape,mat)
    o.position.set(x,y,z)
    rig.add(o)
    return o
  }
  part(panel,0,0,0,1,1.4)
  part(window,0,0,.01,1.07,1.47,.042)
  for(const sign of [-1,1]){
    const x=sign*.318
    part(line,.516*sign,0,.034,.009,1.439)
    part(line,0,.718*sign,.034,1.03,.009)
    part(chrome,x,1.742,0,.008,1.91,.012)
    part(window,x,.736,.05,.094,.182,.034)
    part(line,x,.722,.073,.093,.017)
    part(chrome,x,.758,.05,.072,.03,.052)
    part(chrome,.474*sign,-.665,.033,.019,.019,.009)
  }
  let current=-1
  return {
    select(i){
      if(i===current)return
      panel.map?.dispose()
      panel.map=printCard(i,pictures)
      panel.needsUpdate=true
      current=i
    },
    pose(stretch){
      const scale=1.04+.531*stretch
      rig.scale.setScalar(scale)
      rig.position.set(2.017,2.492+.765*scale,-3.096)
      rig.rotation.y=-.087
    }
  }
}
