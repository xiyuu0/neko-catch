import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { makeKitten } from './kittens.js'

import { prizes } from './prizes.js'
const kinds=prizes.map(p=>p.id)
const loader=new GLTFLoader()
const sources=new Map()

// glTF carries the fur pattern, stitches and vertex colours. Add the fine
// nap only to close-ups, in local coordinates so it rotates with the toy.
function velvet(shader) {
  shader.vertexShader='varying vec3 seamPosition;\n'+shader.vertexShader.replace(
    '#include <begin_vertex>','#include <begin_vertex>\n seamPosition=position;')
  shader.fragmentShader='varying vec3 seamPosition;\n'+shader.fragmentShader.replace(
    '#include <opaque_fragment>',`
      vec3 grainPos=seamPosition*vec3(635.,284.,635.);
      grainPos.xz+=sin(grainPos.y*.31+grainPos.zx*.04)*1.25;
      vec3 fibers=fract(floor(grainPos)*vec3(.1031,.11369,.13787));
      fibers+=dot(fibers,fibers.yzx+19.19);
      float grain=fract((fibers.x+fibers.y)*fibers.z)-.5;
      float edge=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.);
      float fade=1.-smoothstep(1.8,5.4,length(fwidth(grainPos)));
      // Centre-back join. Keep the recessed line when the individual
      // whipstitches get smaller than a pixel.
      float dx=abs(seamPosition.x);
      float joinLine=(1.-smoothstep(.001,.006+fwidth(dx),dx))*
                     (1.-smoothstep(-.13,-.06,seamPosition.z));
      float floss=seamPosition.y*355.+seamPosition.x*147.;
      float stitches=smoothstep(.05,.63,cos(floss))*(1.-smoothstep(1.4,3.,fwidth(floss)));
      outgoingLight*=1.+grain*.35*fade-.24*joinLine;
      outgoingLight+=joinLine*stitches*(.06+.29*diffuseColor.rgb);
      // Side light catches the brushed nap, especially on dark fabric.
      float rim=clamp(.67+.38*normal.y-.32*normal.x,0.,1.);
      outgoingLight+=edge*rim*(.032+.14*diffuseColor.rgb)*(1.+grain*.62*fade);
      #include <opaque_fragment>`)
}

// Ribs on knitted hoods and finer diagonal threads on festival garments.
const weaves=[
  [480,225,.042,.91], [340,690,.056,.96], [220,415,.069,.93],
  [570,630,.084,.74], [460,310,.03,.96]
]
function garment(source,group) {
  const material=source.clone()
  const [warp,weft,depth,roughness]=weaves[group]
  material.roughness=roughness
  material.onBeforeCompile=shader=>{
    velvet(shader)
    shader.uniforms.yarn={value:new T.Vector4(warp,weft,depth,group===3 ? .65 : 0)}
    shader.fragmentShader='uniform vec4 yarn;\n'+shader.fragmentShader.replace(
      '#include <opaque_fragment>',`
        vec2 cloth=vec2(seamPosition.x+.74*seamPosition.z,seamPosition.y);
        vec2 braid=(cloth+vec2(cloth.y,-cloth.x)*yarn.w)*yarn.xy;
        vec2 threadFade=1.-smoothstep(vec2(1.25),vec2(3.1),fwidth(braid));
        outgoingLight*=1.+yarn.z*dot(threadFade*cos(braid),vec2(.67,.33));
        #include <opaque_fragment>`)
  }
  return material
}

// Fine satin stitches on the face follow the toy in object space. Fade them
// before they can alias in a small viewport. No time or extra render pass.
function embroidery(shader){
  shader.vertexShader='varying vec3 threadPos;\n'+shader.vertexShader.replace(
    '#include <begin_vertex>','#include <begin_vertex>\n threadPos=position;')
  shader.fragmentShader='varying vec3 threadPos;\n'+shader.fragmentShader.replace(
    '#include <opaque_fragment>',`
      // Mirror the direction of the satin fill on the two embroidered eyes.
      float stitch=threadPos.y*1010.+abs(threadPos.x)*158.+sin(threadPos.x*144.)*.55;
      float strand=1.-smoothstep(1.5,3.2,fwidth(stitch));
      float thread=.5+.5*sin(stitch);
      float glint=pow(max(0.,dot(normal,vec3(-.31,.32,.89))),14.);
      outgoingLight*=vec3(.87,.94,.95)*(.94+.44*strand*(thread-.5));
      outgoingLight+=(.008+.033*strand*thread*thread)*glint;
      #include <opaque_fragment>`)
}

// The GLB stores one tapered ribbon per tuft. At higher settings, grow
// more strands on the tangent plane, sharing the same GLB and GPU buffers.
function pile(shader) {
  shader.vertexShader='attribute float tuft;\nvarying float tint;\n'+shader.vertexShader.replace(
    '#include <begin_vertex>',`
      #include <begin_vertex>
      float tip=fract(tuft)*4.;
      vec3 seed=fract(floor(tuft)*vec3(.1138,.0893,.1781)+float(gl_InstanceID)*.337);
      seed+=dot(seed,seed.zxy+19.19);
      vec3 jitter=fract((seed.xyz+seed.zxy)*seed.yzx)-.5;
      if(gl_InstanceID>0)transformed+=(jitter-normal*dot(normal,jitter))*.012;
      transformed+=normal*tip*jitter.x*.002;
      tint=.90+tip*.34+jitter.z*.29;`)
  // The groomed normal points out of the plush on both sides of a ribbon.
  shader.fragmentShader='varying float tint;\n'+shader.fragmentShader
    .replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal*=faceDirection;')
    .replace('#include <opaque_fragment>',`
      outgoingLight=outgoingLight*tint+.043*pow(max(0.,1.-abs(dot(normal,normalize(vViewPosition)))),2.);
      #include <opaque_fragment>`)
}

function grow(mesh) {
  const geometry=new T.InstancedBufferGeometry().setIndex(mesh.geometry.index)
  geometry.attributes={...mesh.geometry.attributes}
  // Every corner of a strand must move together, even where the normal
  // was rounded slightly differently at export.
  const ids=geometry.index.array
  const tuft=new Float32Array(geometry.attributes.position.count)
  // The exporter writes the two roots first, then the tip of each ribbon.
  // Pack that tip flag into the tuft ID to avoid a second GPU attribute.
  for(let i=0;i<ids.length;i++)tuft[ids[i]]=Math.floor(i/3)+(i%3===2?.25:0)
  geometry.setAttribute('tuft',new T.BufferAttribute(tuft,1))
  geometry.instanceCount=2
  mesh.geometry=geometry
  mesh.material=mesh.material.clone()
  mesh.material.side=T.DoubleSide
  mesh.material.onBeforeCompile=pile
}

async function load(index,tier) {
  const {scene}=await loader.loadAsync('./models/'+kinds[index]+'-'+tier+'.glb')
  const bounds=new T.Box3().setFromObject(scene)
  const scale=1/(bounds.max.y-bounds.min.y)
  scene.position.y=-bounds.min.y*scale
  scene.scale.setScalar(scale)
  const root=new T.Group()
  root.name=kinds[index]+'-'+tier
  root.add(scene)
  const materials=new Set()
  scene.traverse(o=>{if(o.isMesh)materials.add(o.material)})
  for (const mat of materials) {
    if(tier!=='detail')continue
    if(/velour|painted coat/i.test(mat.name))mat.onBeforeCompile=velvet
    if(/satin stitches/i.test(mat.name))mat.onBeforeCompile=embroidery
  }
  if(tier==='detail'){
    let cloth
    scene.traverse(o=>{
      if(!o.isMesh||!/(Cape|Hood)$/.test(o.name))return
      cloth??=garment(o.material,prizes[index].group)
      o.material=cloth
    })
  }
  return root
}

function sourceFor(index,tier) {
  const key=kinds[index]+'-'+tier
  if(!sources.has(key)){
    const request=load(index,tier).catch(error=>{
      console.warn(key+' model unavailable',error)
      if(sources.get(key)===request)sources.delete(key)
      return tier==='shelf'?makeKitten(index):null
    })
    sources.set(key,request)
  }
  return sources.get(key)
}
async function model(index,tier,current) {
  const source=await sourceFor(index,tier)
  if(!source||(current&&!current()))return null
  const toy=source.clone()
  toy.traverse(node=>{
    if(!node.isMesh)return
    if(node.name.endsWith('fibres'))grow(node)
  })
  return toy
}

export const shelf=index=>model(index,'shelf')
// The close-up has a much denser pile than the in-game toys. Retain only
// the two most recently requested originals on the phone.
const recent=[]
export function preloadDetail(index){
  if(recent.includes(index))recent.splice(recent.indexOf(index),1)
  recent.push(index)
  if(recent.length>2){
    const key=kinds[recent.shift()]+'-detail'
    const expired=sources.get(key)
    sources.delete(key)
    expired?.then(root=>root?.traverse(o=>{
      o.geometry?.dispose()
      o.material?.map?.dispose()
      o.material?.dispose()
    }))
  }
  // The prize is still in the chute. Defer all fibre instances and clones
  // until the turntable is actually shown.
  return sourceFor(index,'detail')
}
export function detail(index,current){
  preloadDetail(index)
  return model(index,'detail',current)
}
