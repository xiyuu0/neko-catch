import * as T from 'three'

// Keep the cabinet's base and canopy in the opening between the two rows
// of controls. Zoom around the point touched, while keeping the floor level.
export function showroomLens(camera,pose,aspect){
  const {angle,zoom,lift}=pose
  const sn=Math.sin(angle),cs=Math.cos(angle)
  const height=pose.height||.68
  const center=pose.center||.43
  // The protruding control deck is wider in three-quarter view. Leave
  // room for it even at maximum pitch, especially beside phone controls.
  const span=Math.max((6.78+.1*Math.abs(sn))/height,(4.73+.64*Math.abs(sn))/aspect)
  const distance=12.4
  const eye=1.38+pose.tilt
  const target=2.71-pose.tilt*.107+lift+(center-.5)*span/zoom
  const dx=pose.pan*cs,dz=-pose.pan*sn
  camera.position.set(sn*distance+dx,Math.max(.55,target+eye),cs*distance+dz)
  camera.lookAt(dx,target,dz)
  camera.fov=T.MathUtils.radToDeg(2*Math.atan(span/(2*distance*zoom)))
  pose.span=span
}

// Ray-project a photograph of the opposite row onto a distant curved wall.
// The same image continues under the floor with a rougher reflection.
// This is one opaque draw and shares the cached cabinet reflection.
export function showroom(scene,row,floor,tint){
  const material=new T.ShaderMaterial({
    uniforms:{row:{value:row},apron:{value:floor.map},indoor:tint,mirror:{value:true}},
    depthWrite:false,depthTest:false,
    vertexShader:`
      varying vec2 st;
      varying vec3 ray;
      void main(){
        st=uv;
        ray=vec3(position.xy/vec2(projectionMatrix[0][0],projectionMatrix[1][1]),-1.)*mat3(viewMatrix);
        gl_Position=vec4(position.xy,.999,1.);
      }`,
    fragmentShader:`
      varying vec2 st;
      varying vec3 ray;
      uniform vec3 indoor;
      uniform sampler2D row,apron;
      uniform bool mirror;
      void main(){
        vec3 eye=cameraPosition;
        float a=dot(ray.xz,ray.xz);
        float k=dot(ray.xz,eye.xz);
        float t=(-k+sqrt(max(0.,k*k+a*(210.-dot(eye.xz,eye.xz)))))/max(.0001,a);
        vec3 wall=eye+t*ray;
        float u=.5+.94*atan(wall.x,-wall.z);
        u=1.-abs(mod(u,2.)-1.);
        float v=.204+abs(wall.y)*.097;
        // Continue the black ceiling beyond the photograph when the
        // player looks up at the marquee. Narrow diffusers sit in pairs.
        vec2 roof=eye.xz+ray.xz*(7.93-eye.y)/max(.0001,ray.y);
        vec2 bay=abs(fract(roof/vec2(4.9,3.55)+.5)-.5);
        float rafters=smoothstep(.44,.48,max(bay.x,bay.y));
        vec3 overhead=mix(vec3(.033,.029,.034),vec3(.011,.012,.016),rafters);
        float tube=abs(bay.y-.028);
        float lamp=(1.-smoothstep(.33,.386,bay.x))*(1.-smoothstep(.004,.023,tube));
        overhead+=vec3(.86,.91,1.)*(lamp+.055*(1.-smoothstep(.01,.16,bay.y)));
        vec2 uv=vec2(u,min(.998,v));
        float blur=clamp(log2(1300.*max(fwidth(uv).x,fwidth(uv).y)),.5,3.)+.85;
        vec3 room=textureLod(row,uv,blur).rgb;
        room=mix(room,overhead,smoothstep(.946,1.03,v));
        vec3 rgb=room*indoor*.87;
        vec2 floorPoint=eye.xz-eye.y*ray.xz/min(-.0001,ray.y);
        vec2 tile=(floorPoint+vec2(.17,.38))/1.37;
        vec2 width=max(fwidth(tile),vec2(.0002));
        if(wall.y<0.){
          vec2 joint=abs(fract(tile-.5)-.5);
          vec2 seam=1.-smoothstep(width*.05,width*1.1,joint);
          seam*=min(vec2(.83),.008/width);
          float stone=fract(sin(dot(floor(tile),vec2(77.2,29.45)))*42.1);
          vec3 glaze=vec3(.74,.705,.717)+.028*stone-.188*max(seam.x,seam.y);
          float ribbon=abs(fract(floorPoint.x/4.9+.5)-.5);
          glaze+=vec3(.062,.071,.085)*(1.-smoothstep(.02,.23,ribbon));
          vec3 reflected=textureLod(row,uv,4.8).rgb;
          float fresnel=smoothstep(0.,.43,-ray.y);
          rgb=mix(glaze,reflected,mix(.47,.19,fresnel))*indoor;
          // Keep the horizon at the foot of the photographed cabinet row.
          rgb=mix(rgb,room*indoor*.87,1.-smoothstep(0.,.45,-wall.y));
          if(mirror && st.y<.4){
            vec2 p=vec2(st.x,st.y/.4);
            vec4 r=texture2D(apron,p)*.4;
            r+=.3*texture2D(apron,p+vec2(.002,.018));
            r+=.3*texture2D(apron,p-vec2(.002,.018));
            float alpha=.32*smoothstep(.1,.75,p.y);
            rgb=rgb*(1.-alpha*r.a)+alpha*r.rgb*indoor;
          }
        }
        vec2 d=st-.5;
        rgb*=1.-.51*dot(d,d);
        gl_FragColor=vec4(rgb,1.);
        #include <colorspace_fragment>
      }`
  })
  const wall=new T.Mesh(new T.PlaneGeometry(2,2),material)
  wall.frustumCulled=false
  wall.renderOrder=-100
  scene.add(wall)
  return (visible,quality)=>{
    wall.visible=visible
    material.uniforms.mirror.value=quality!=='eco'
  }
}
