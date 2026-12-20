import * as T from 'three'

const height=-.12
const noise=`
  float hash21(vec2 p){
    vec3 a=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
    a+=dot(a,a.yzx+33.33);
    return fract((a.x+a.y)*a.z);
  }
  float noise(vec2 p){
    vec2 i=floor(p),f=fract(p);
    f=f*f*(3.-2.*f);
    return mix(mix(hash21(i),hash21(i+vec2(1,0)),f.x),
               mix(hash21(i+vec2(0,1)),hash21(i+vec2(1,1)),f.x),f.y);
  }
`

// Angular sky: the moon stays at infinity as the observer moves around the quay.
export function sky(scene,palette,index) {
  const uniforms={time:{value:0},sun:{value:new T.Vector3()},tint:{value:new T.Color(palette.horizon)},
    night:{value:new T.Color(palette.sky)},halo:{value:new T.Color(palette.moon)}}
  const material=new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,uniforms,
    defines:{GARDEN:index},
    vertexShader:`
      varying vec3 ray;
      void main(){
        ray=position;
        gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
        gl_Position.z=gl_Position.w*.99999;
      }`,
    fragmentShader:noise+`
      varying vec3 ray;
      uniform float time;
      uniform vec3 tint, night, sun, halo;
      void main(){
        vec3 d=normalize(ray);
        vec2 uv=d.xy/max(.1,-d.z);
        float altitude=max(0.,d.y);
        vec3 col=mix(tint,night,smoothstep(-.055,.315,altitude));
        col=mix(col,night*.42,smoothstep(.38,.78,altitude));
        float veil=noise(uv*vec2(3.,26.)+vec2(.008*time,0.))*.62
                  +noise(uv*vec2(7.,47.)+vec2(.013*time,1.))*.38;
        col+=tint*.15*smoothstep(.44,.85,veil)*(1.-smoothstep(.14,.5,d.y));
        #if GARDEN == 4
          float x=uv.x+time*.035;
          float wave=.31+.075*sin(x*6.)+.03*sin(15.*x);
          float line=uv.y-wave+.026*noise(uv*18.);
          col+=mix(vec3(.004,.46,.29),vec3(.07,.06,.49),smoothstep(.02,.35,line))
            *smoothstep(-.07,.01,line)*exp(-max(line,0.)*7.)*(.42+.58*noise(vec2(x*68.,1.)));
        #endif
        vec2 s=uv*57.;
        vec2 cell=floor(s);
        float h=hash21(cell);
        float pt=length(fract(s)-.21-.58*vec2(hash21(cell+38.),hash21(9.-cell)));
        float peak=1.-smoothstep(0.,.052+.033*h,pt);
        col+=vec3(.9,.83,1.)*peak*step(.77,h)*(.62+.28*sin(time*(1.+h)+h*190.))*smoothstep(.02,.18,d.y);
        vec2 offset=(uv-sun.xy)/sun.z;
        float r=length(offset);
        col+=halo*(.44*exp(-r*r*.58)+.14*exp(-r*.54));
        vec3 moon=halo*(1.12-.16*r*r-.12*smoothstep(.52,.7,noise(offset*3.)*.7+noise(offset*12.)*.3));
        float alpha=1.-smoothstep(.975,1.02,r);
        #if GARDEN == 2 || GARDEN == 4
          alpha*=smoothstep(.84,.88,length(offset-vec2(.36,.16)));
        #endif
        col=mix(col,moon,alpha);
        // Layers of indigo mountain ridges on the farther bank.
        for(int i=0;i<3;i++){
          float k=float(i);
          float x=uv.x*4.+3.51*k;
          float y=.091-.033*k+.038*noise(vec2(x,2.))+.017*noise(vec2(6.*x,5.))+.004*noise(vec2(x*34.,3.));
          col=mix(col,mix(night,tint,.26-.098*k),1.-smoothstep(y-.002,y+.002,uv.y));
        }
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`
  })
  const dome=new T.Mesh(new T.SphereGeometry(48,32,16),material)
  dome.frustumCulled=false
  // Draw the sky after opaque buildings. Early depth rejection spares the
  // expensive procedural cloud shader on the roof, water and foliage.
  dome.renderOrder=50
  scene.add(dome)
  return (time,tall,offset)=>{
    uniforms.time.value=time
    const [x,y,r]=palette.orb
    uniforms.sun.value.set(x+offset,y+tall*.118,r+tall*.018)
  }
}

// Still water uses one cached mirror image. Scenery animation never invalidates it.
export function river(scene,palette) {
  const target=new T.WebGLRenderTarget(2,2,{colorSpace:T.SRGBColorSpace})
  const mirror=new T.PerspectiveCamera(),aim=new T.Vector3()
  const projection=new T.Matrix4(),lastView=new T.Matrix4(),lastLens=new T.Matrix4()
  const material=new T.ShaderMaterial({
    uniforms:{pool:{value:new T.Color(palette.river)},reflection:{value:target.texture},projected:{value:projection}},
    vertexShader:`
      varying float depthZ;
      varying vec4 reflected;
      uniform mat4 projected;
      void main(){
        vec4 w=modelMatrix*vec4(position,1.);
        depthZ=w.z;
        reflected=projected*w;
        gl_Position=projectionMatrix*viewMatrix*w;
      }`,
    fragmentShader:`
      uniform sampler2D reflection;
      uniform vec3 pool;
      varying float depthZ;
      varying vec4 reflected;
      void main(){
        vec2 st=reflected.xy/reflected.w*.5+.5;
        vec3 image=texture2D(reflection,st).rgb;
        float f=clamp(.72-.038*depthZ,.31,.75);
        gl_FragColor=vec4(mix(pool,image*vec3(.86,.93,1.),f),1.);
        #include <colorspace_fragment>
      }`
  })
  const surface=new T.Mesh(new T.PlaneGeometry(86,38),material)
  surface.rotation.x=-Math.PI/2
  surface.position.set(0,height,17)
  scene.add(surface)
  let lastQuality
  function reflect(renderer,camera,quality,tour) {
    const w=tour?(quality==='high'?960:quality==='eco'?352:640):384
    const h=Math.min(1180,Math.max(180,Math.round(w/camera.aspect)))
    if(lastQuality===quality && target.width===w && target.height===h &&
       lastView.equals(camera.matrixWorld) && lastLens.equals(camera.projectionMatrix))return
    target.setSize(w,h)
    mirror.copy(camera)
    mirror.position.y=2*height-camera.position.y
    camera.getWorldDirection(aim)
    aim.y*=-1
    mirror.up.set(0,-1,0)
    mirror.lookAt(aim.add(mirror.position))
    mirror.updateMatrixWorld()
    projection.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse)
    const saved=renderer.getRenderTarget()
    surface.visible=false
    try {
      renderer.setRenderTarget(target)
      renderer.render(scene,mirror)
      lastView.copy(camera.matrixWorld)
      lastLens.copy(camera.projectionMatrix)
      lastQuality=quality
    }finally{
      surface.visible=true
      renderer.setRenderTarget(saved)
    }
  }
  return {reflect,dispose:()=>target.dispose()}
}
