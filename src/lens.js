import * as T from 'three'

// A back-focus pass only. Nothing in front of the carton, including the
// moving claw, acquires a halo that might act as a guide during aiming.
export function lens(renderer) {
  const viewport=new T.Vector2()
  const subject=new T.Vector3()
  // The canvas's MSAA does not antialias an off-screen render. Keep
  // the thin prong edges smooth in high quality, with a bounded buffer.
  const color=new T.WebGLRenderTarget(1,1,{depthTexture:new T.DepthTexture(1,1)})
  const uniform={
    source:{value:color.texture}, depth:{value:color.depthTexture},
    size:{value:viewport}, range:{value:new T.Vector2()}, focus:{value:0},
    aperture:{value:1}, pan:{value:0}, mural:{value:null}
  }
  const material=new T.ShaderMaterial({
    uniforms:uniform, depthWrite:false,depthTest:false,
    vertexShader:`
      varying vec2 st;
      void main(){
        st=uv;
        gl_Position=vec4(position.xy,0.,1.);
      }
    `,
    fragmentShader:`
      varying vec2 st;
      uniform sampler2D source,depth,mural;
      uniform vec2 size,range;
      uniform float focus,aperture,pan;
      float distanceAt(vec2 p){
        float z=texture2D(depth,p).x;
        return range.x*range.y/(range.y-z*(range.y-range.x));
      }
      void main(){
        vec3 rgb=texture2D(source,st).rgb;
        float coc=smoothstep(1.42,3.9,distanceAt(st)-focus);
        if(coc>.035){
          vec2 radius=aperture*coc/size;
          vec3 sum=rgb;
          float weight=1.;
          // Two offset rings. Reject foreground samples at silhouettes.
          vec2 ray=vec2(.36,.93);
          for(int i=0;i<12;i++){
            vec2 p=st+radius*ray*(i<5?.46:.94);
            float w=smoothstep(1.1,1.46,distanceAt(p)-focus);
            sum+=texture2D(source,p).rgb*w;
            weight+=w;
            ray=mat2(-.73737,.67549,-.67549,-.73737)*ray;
          }
          rgb=mix(rgb,sum/weight,smoothstep(0.,.44,coc));
        }
        // Secondary image in the outer edges of the cabinet glass. This
        // comes from the station's scenery and shifts with the observer.
        vec2 edge=abs(st-.5)*2.;
        float amount=.073*smoothstep(.6,1.,edge.x)+.041*smoothstep(.84,1.,st.y);
        vec2 pane=vec2(.91-.82*st.x+pan,.11+.78*st.y+.05*edge.x);
        vec3 lights=textureLod(mural,pane,3.4).rgb;
        rgb+=amount*lights*(1.-rgb);
        rgb*=1.-.062*pow(dot(edge,edge)*.5,2.);
        gl_FragColor=vec4(rgb,1.);
        #include <colorspace_fragment>
      }
    `
  })
  const screen=new T.Scene(), lensCamera=new T.Camera()
  const quad=new T.Mesh(new T.PlaneGeometry(2,2),material)
  quad.frustumCulled=false
  screen.add(quad)
  function render(scene,camera,box,zoom,yaw,mural){
    renderer.getDrawingBufferSize(viewport)
    if(color.width!==viewport.x||color.height!==viewport.y){
      color.samples=viewport.x*viewport.y<=1250000 ? Math.min(4,renderer.capabilities.maxSamples) : 0
    }
    color.setSize(viewport.x,viewport.y)
    uniform.mural.value=mural
    uniform.pan.value=.084*Math.sin(yaw)
    uniform.aperture.value=Math.min(8,Math.max(1.8,viewport.y*(.0026+.0028*zoom)))
    uniform.range.value.set(camera.near,camera.far)
    camera.updateMatrixWorld()
    uniform.focus.value=-subject.copy(box.position).applyMatrix4(camera.matrixWorldInverse).z
    renderer.setRenderTarget(color)
    renderer.render(scene,camera)
    renderer.setRenderTarget(null)
    renderer.render(screen,lensCamera)
  }
  function dispose(){
    color.dispose()
    quad.geometry.dispose()
    material.dispose()
  }
  return {render,dispose}
}
