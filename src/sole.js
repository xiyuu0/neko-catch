import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { toe, lipReach } from './game.js'
import { rubber, soleSection } from './pad.js'

// Round the same extruded polygon as the physics hull. Each corner follows
// the arc between its two edge normals, then sweeps a quarter turn into an
// end cap. Rings across the sole allow the local contact patch to deform.
export function soleGeometry(){
  const {halfX:x,radius:r}=rubber
  const outline=soleSection()
  const angles=outline.map(([z,y],i)=>{
    const [nz,ny]=outline[(i+1)%outline.length]
    return Math.atan2(z-nz,ny-y)
  })
  const section=[]
  for(const [i,[z,y]] of outline.entries()){
    const a=angles.at(i-1),b=angles[i]
    const arc=b<a?b-a+2*Math.PI:b-a
    const n=Math.ceil(arc/.27)
    for(let k=0;k<=n;k++){
      const theta=a+k/n*arc
      section.push([z,y,Math.cos(theta),Math.sin(theta)])
    }
    const [nz,ny]=outline[(i+1)%outline.length]
    const span=Math.ceil(Math.hypot(nz-z,ny-y)/.019)
    for(let k=1;k<span;k++)section.push([z+(nz-z)*k/span,y+(ny-y)*k/span,Math.cos(b),Math.sin(b)])
  }
  const vertices=[],normals=[],indices=[]
  function vertex(x,y,z,nx,ny,nz){
    vertices.push(x,y,z)
    normals.push(nx,ny,nz)
    return vertices.length/3-1
  }
  let previous
  function ring(cx,angle,cap=0){
    const sn=Math.sin(angle),cs=Math.cos(angle)
    let lastZ,lastY,index
    const next=section.map(([z,y,nz,ny])=>{
      if(cap && lastZ===z && lastY===y)return index
      lastZ=z
      lastY=y
      return index=vertex(cx+r*sn,y+r*cs*ny,z+r*cs*nz,sn,cs*ny,cs*nz)
    })
    const center=cap?vertex(cx+cap*r,0,0,cap,0,0):null
    for(let i=0;i<next.length;i++){
      const j=(i+1)%next.length,a=next[i],b=next[j]
      if(previous){
        if(a!==b)indices.push(previous[i],a,b)
        if(previous[i]!==previous[j])indices.push(previous[i],b,previous[j])
      }
      if(cap && a!==b)indices.push(center,cap<0?a:b,cap<0?b:a)
    }
    previous=next
  }
  for(let k=6;k>0;k--)ring(-x,-k*Math.PI/12,k===6?-1:0)
  for(let k=0;k<=12;k++)ring(-x+2*x*k/12,0)
  for(let k=1;k<=6;k++)ring(x,k*Math.PI/12,k===6?1:0)
  const g=new T.BufferGeometry()
  g.setIndex(indices)
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
  return g
}

// Squeeze into the measured reaction, holding the contact point still.
// A small lateral bulge follows the indentation. Start from the undeformed
// mesh every time, including a backwards seek in a paused replay.
export function deformRubber(geometry){
  const attr=geometry.getAttribute('position').setUsage(T.DynamicDrawUsage)
  const base=attr.array.slice(),axis=new T.Vector3(),last=new T.Vector3(),at=new T.Vector3()
  return ({spot,compression})=>{
    if(last.equals(compression)&&(last.lengthSq()===0||at.equals(spot)))return
    last.copy(compression)
    at.copy(spot)
    const load=axis.copy(compression).length()*100
    axis.normalize()
    attr.array.set(base)
    if(load>.001)for(let i=0;i<base.length;i+=3){
      const x=base[i]-spot.x,y=base[i+1]-spot.y,z=base[i+2]-spot.z
      const depth=x*axis.x+y*axis.y+z*axis.z
      const falloff=1-(x*x+y*y+z*z-.48*depth*depth)/.024
      if(falloff<=0)continue
      const spread=load*falloff*falloff
      attr.array[i]+=spread*(.14*x-.37*depth*axis.x)
      attr.array[i+1]+=spread*(.14*y-.37*depth*axis.y)
      attr.array[i+2]+=spread*(.14*z-.37*depth*axis.z)
    }
    attr.needsUpdate=true
  }
}

function grip(sign){
  const body=soleGeometry()
  const lip=new RoundedBoxGeometry(toe.w,toe.h,toe.d,3,toe.bevel)
  lip.rotateZ(-sign*toe.angle).translate(-sign*lipReach,toe.y,0)
  lip.deleteAttribute('uv')
  lip.setIndex(Array.from({length:lip.attributes.position.count},(_,i)=>i))
  const mesh=new T.Mesh(mergeGeometries([body,lip]),new T.MeshStandardMaterial({color:0xe23763,roughness:.63}))
  body.dispose()
  lip.dispose()
  mesh.receiveShadow=true
  // Moulded light ribs on both cheeks, a darker working surface and a
  // shallow tread. Fade the fine grooves before they alias in a wide shot.
  mesh.material.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 rubberPoint;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\n rubberPoint=position;')
    shader.fragmentShader='varying vec3 rubberPoint;\n'+shader.fragmentShader.replace(
      '#include <color_fragment>',`
        #include <color_fragment>
        vec3 p=rubberPoint;
        float tread=1.-smoothstep(-.033,-.026,p.y);
        float ridges=cos(p.z*430.);
        float cheek=smoothstep(.089,.096,abs(p.z));
        float bar=abs(mod(p.x+.021,.042)-.021);
        float printRib=(1.-smoothstep(.006,.009,bar))*(1.-smoothstep(.010,.015,abs(p.y-.018)));
        float detail=1.-smoothstep(.002,.009,fwidth(p.z));
        diffuseColor.rgb*=1.-tread*(.28+.11*detail*ridges);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.41,.50),cheek*printRib);
      `)
  }
  return mesh
}

// Keep the original GLB for previous versions, including its morph. The
// rigid axle cover shares the old rubber's draw call, so retain its triangles.
export function flexibleShoe(scene,foot,sign,original){
  const group=new T.Group(),sole=grip(sign)
  const reshape=deformRubber(sole.geometry)
  group.add(sole)
  for(const mesh of original){
    const g=mesh.geometry,color=g.getAttribute('color')
    if(!color)continue
    const mount=new T.BufferGeometry()
    const dark=[]
    for(let i=0;i<(g.index?.count??color.count);i+=3){
      const a=g.index?g.index.getX(i):i
      if(color.getX(a)<.22)dark.push(a,g.index?g.index.getX(i+1):a+1,g.index?g.index.getX(i+2):a+2)
    }
    if(!dark.length)continue
    mount.setIndex(dark)
    for(const key of ['position','normal','color'])mount.setAttribute(key,g.getAttribute(key))
    const cover=new T.Mesh(mount,mesh.material)
    group.add(cover)
  }
  scene.add(group)
  return cushion=>{
    group.visible=!!cushion
    for(const m of original)m.visible=!cushion
    if(!cushion)return
    group.position.copy(foot.position)
    group.quaternion.copy(foot.quaternion)
    reshape(cushion)
  }
}
