import * as T from 'three'

// Orthographic projection of an oriented carton is a convex polygon with
// at most three pairs of parallel sides. Each projected edge gives a
// separating axis. This works for a flat carton and for one standing on end.
export function footprint(matrix,half,out) {
  const e=matrix.elements
  for(let i=0;i<3;i++){
    const x=-e[i*4+2], z=e[i*4], len=Math.hypot(x,z)
    if(len<1e-6)out[i].set(0,0,10)
    else{
      const radius=j=>Math.abs(x*e[j]+z*e[j+2])
      const h=half.x*radius(0)+half.y*radius(4)+half.z*radius(8)
      out[i].set(x/len,z/len,h/len)
    }
  }
  return out
}

export function floorShadow(scene) {
  const axis=[new T.Vector3(),new T.Vector3(),new T.Vector3()]
  const center=new T.Vector2()
  const orientation=new T.Matrix3()
  const uniforms={edges:{value:axis},center:{value:center},axes:{value:orientation},
    height:{value:0},halfBox:{value:new T.Vector3()}}
  const material=new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,
    vertexShader:`
      varying vec3 world;
      void main(){
        vec4 p=modelMatrix*vec4(position,1.);
        world=p.xyz;
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader:`
      uniform vec3 edges[3],halfBox;
      uniform mat3 axes;
      uniform vec2 center;
      uniform float height;
      varying vec3 world;
      float support(vec2 p,vec3 edge){
        return abs(dot(edge.xy,p))-edge.z;
      }
      void main(){
        vec2 p=world.xz-center;
        float gap=max(0.,height-world.y);
        float d=max(max(support(p,edges[0]),support(p,edges[1])),support(p,edges[2]));
        float penumbra=.24+.29*gap;
        float soft=(1.-smoothstep(-.7*penumbra,penumbra,d))*.36/(1.+.42*gap);
        // Short-range occlusion is strongest at the corner actually touching
        // the ramp. Both surfaces evaluate the same field across their seam.
        vec3 e=abs(vec3(p.x,-gap,p.y)*axes)-halfBox;
        float distanceToPaper=length(max(e,0.));
        float ink=soft+.43*(1.-smoothstep(.018,.225,distanceToPaper));
        gl_FragColor=vec4(.003,.004,.013,ink);
        #include <colorspace_fragment>
      }`
  })
  function patch(y,z,slope,w,d){
    const plane=new T.Mesh(new T.PlaneGeometry(w,d),material)
    plane.position.set(0,y+.012,z)
    plane.rotation.x=-Math.PI/2+slope
    plane.renderOrder=-5
    scene.add(plane)
    return plane
  }
  const base=patch(-2.35,0,0,6.35,4.57)
  const slope=patch(-4.675,.03,Math.atan(.5),6.42,Math.hypot(2.31,4.62))
  const tray=patch(-5.83,3.945,0,6.42,3.21)
  return (box,half,delivery)=>{
    base.visible=!delivery
    tray.visible=slope.visible=!!delivery
    center.set(box.position.x,box.position.z)
    uniforms.height.value=box.position.y
    uniforms.halfBox.value.copy(half)
    orientation.setFromMatrix4(box.matrixWorld)
    footprint(box.matrixWorld,half,axis)
  }
}
