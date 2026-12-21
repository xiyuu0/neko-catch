import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { rail } from './game.js'
import { outerRail } from './bridges.js'

// Every node is a mechanical assembly with its own pivot. The file contains
// no animation clips. The simulation drives the links, slide and carriage.
export async function hardware(matcap) {
  try {
    const {scene}=await new GLTFLoader().loadAsync('./models/carriage.glb')
    const kit={reflection:{value:null}}
    for(const name of ['Pod','UpperL','UpperR','BladeL','BladeR','ShoeL','ShoeR',
      'KnuckleL','KnuckleR','Trolley','CrossSlide','Guides','FrameL','FrameR','Saddles','RearMount','FrontMount']) {
      const item=scene.getObjectByName(name)
      if(!item)throw new Error('Missing assembly '+name)
      kit[name]=item
    }
    const steel=new T.MeshMatcapMaterial({matcap,vertexColors:true})
    // Wear stays in the bearing's local space when the elbow turns. Keep the
    // extra fragment work off the guides and large sections of steel trim.
    const race=steel.clone()
    race.onBeforeCompile=shader=>{
      shader.vertexShader='varying vec3 pin;\n'+shader.vertexShader.replace(
        '#include <begin_vertex>','#include <begin_vertex>\n pin=position;')
      shader.fragmentShader='varying vec3 pin;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
        float radius=length(pin.xy);
        float polished=smoothstep(.105,.12,radius)*smoothstep(.115,.132,abs(pin.z));
        float milling=sin(radius*1320.)*(1.-smoothstep(.001,.004,fwidth(radius)));
        float mark=abs(radius-.123+pin.x*.035);
        float nick=(1.-smoothstep(.0007,.0018+fwidth(mark),mark))*smoothstep(.03,.074,pin.y);
        outgoingLight*=1.+polished*(.11*milling-.54*nick);
        #include <opaque_fragment>`)
    }
    const bulbs=new T.MeshBasicMaterial({vertexColors:true})
    const visited=new Set()
    scene.traverse(o=>{
      if(!o.isMesh)return
      const m=o.material
      if(m.name==='Spring')o.userData.compressionSpring=true
      if(m.name==='Steel' || m.name==='Spring')o.material=steel
      if(m.name==='Lumen')o.material=bulbs
      if(visited.has(m))return
      visited.add(m)
      if(m.name==='Crystal'){
        // Four faces overlap along the sightline through the two cheeks.
        // Low face opacity leaves the spring visible behind the front plate.
        m.transparent=true
        m.opacity=.212
        m.depthWrite=false
        m.side=T.DoubleSide
        m.forceSinglePass=true
        m.envMapIntensity=1.12
        m.onBeforeCompile=shader=>{
          shader.uniforms.festivalReflection=kit.reflection
          shader.fragmentShader='uniform sampler2D festivalReflection;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
            vec3 eye=normalize(vViewPosition);
            float rim=pow(clamp(1.-abs(dot(eye,normal)),0.,1.),2.6);
            vec3 r=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
            vec2 uvScene=vec2(acos(clamp(r.x,-1.,1.)),asin(clamp(r.y,-1.,1.))+1.571)*.31831;
            vec3 night=textureLod(festivalReflection,uvScene,2.0).rgb;
            // Approximate the two acrylic sheets with a refracted mural ray.
            // No screen copy or separate transmission pass on mobile.
            vec3 through=inverseTransformDirection(refract(-eye,normal,1./1.49),viewMatrix);
            vec2 sheet=.5+through.xy*vec2(.55,.68);
            vec3 room=textureLod(festivalReflection,clamp(sheet,.01,.99),1.6).rgb;
            float path=1./max(.23,abs(dot(eye,normal)));
            outgoingLight=mix(outgoingLight,room,.25)*exp(-vec3(.235,.105,.052)*path);
            float strip=1.-smoothstep(.016,.069,abs(r.y-.57));
            strip+=.57*(1.-smoothstep(.013,.048,abs(abs(r.x)-.72)));
            outgoingLight+=night*(.245+rim*.56)+vec3(.85,.95,1.)*strip;
            diffuseColor.a+=.51*rim+.11*strip+.044*(path-1.);
            outgoingLight+=vec3(.2,.53,.79)*rim;
            #include <opaque_fragment>`)
        }
      }
      if(m.name==='Enamel'){
        m.envMapIntensity=.99
        m.roughness=.18
      }
    })
    for(const pivot of [kit.KnuckleL,kit.KnuckleR])pivot.traverse(o=>{
      if(o.material===steel)o.material=race
    })
    for(const shoe of [kit.ShoeL,kit.ShoeR])shoe.traverse(o=>{
      if(o.material?.name!=='Grip')return
      // The dark axle cover shares this mesh. Only deform urethane and
      // its pink ribs, leaving the seat and all metal parts rigid.
      const {position,color,normal}=o.geometry.attributes
      const shift=new T.BufferAttribute(new Float32Array(position.count*3),3)
      const tilt=new T.BufferAttribute(new Float32Array(position.count*3),3)
      for(let i=0;i<position.count;i++){
        if(color.getX(i)<.22)continue
        const y=position.getY(i),z=position.getZ(i)
        const swell=.056*Math.max(0,1-y*y/(.062*.062))
        shift.setXYZ(i,0,-.15*y,z*swell)
        tilt.setXYZ(i,0,.176*normal.getY(i),-swell*normal.getZ(i))
      }
      o.geometry.morphTargetsRelative=true
      o.geometry.morphAttributes.position=[shift]
      o.geometry.morphAttributes.normal=[tilt]
      o.updateMorphTargets()
      o.userData.cushion=true
    })
    kit.Pod.traverse(o=>{if(o.isMesh)o.castShadow=true})
    return kit
  } catch (error) {
    console.warn('Using the geometry fallback for the carriage',error)
    return null
  }
}

// Short-range occlusion only at the rubber shoes and the cylindrical supports.
// No projected silhouette travels across the carton during either aiming step.
export function contactShading(materials) {
  const tips=[new T.Vector3(),new T.Vector3()]
  const patches=[new T.Vector4(),new T.Vector4()]
  const axes=[new T.Vector3(),new T.Vector3()]
  const spot=new T.Vector3(),origin={value:new T.Vector3()}
  const inverse={value:new T.Matrix3()}, offset={value:rail.offset}
  const outer={value:false}
  for(const m of materials)m.onBeforeCompile=shader=>{
    shader.uniforms.railAxes=inverse
    shader.uniforms.railGap=offset
    shader.uniforms.railOrigin=origin
    shader.uniforms.outerRods=outer
    shader.uniforms.shoes={value:tips}
    shader.uniforms.patches={value:patches}
    shader.uniforms.shoeAxes={value:axes}
    shader.vertexShader='varying vec3 cartonPoint;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\n cartonPoint=(modelMatrix*vec4(position,1.)).xyz;')
    shader.fragmentShader=`
      varying vec3 cartonPoint;
      uniform vec3 shoes[2],shoeAxes[2],railOrigin;
      uniform vec4 patches[2];
      uniform mat3 railAxes;
      uniform float railGap;
      uniform bool outerRods;
      float contactPatch(vec4 patchData,vec3 axis){
        vec3 delta=cartonPoint-patchData.xyz;
        float stroke=dot(delta,axis);
        float distance2=max(0.,dot(delta,delta)-.63*stroke*stroke);
        float radius=.052+.044*patchData.w;
        return patchData.w*(1.-smoothstep(.00015,radius*radius,distance2));
      }
    `+shader.fragmentShader.replace(
      '#include <opaque_fragment>',`
        float rubberDistance=min(
          length((cartonPoint-shoes[0])*vec3(.71,1.,.87)),
          length((cartonPoint-shoes[1])*vec3(.71,1.,.87)));
        float pressure=max(contactPatch(patches[0],shoeAxes[0]),contactPatch(patches[1],shoeAxes[1]));
        vec3 localRail=railAxes*(cartonPoint-railOrigin);
        float railDistance=length(vec2(localRail.y,abs(localRail.z)-railGap));
        if(outerRods)railDistance=min(railDistance,length(vec2(
          localRail.y-(${outerRail.y}),abs(localRail.z)-${outerRail.offset})));
        float attenuation=.30*(1.-smoothstep(.052,.211,rubberDistance))
                         +.36*(1.-smoothstep(${rail.radius},.24,railDistance));
        attenuation=1.-(1.-attenuation)*(1.-.46*pressure);
        outgoingLight*=1.-attenuation;
        #include <opaque_fragment>`)
  }
  return (g,bridge,hideClaw=false)=>{
    origin.value.copy(bridge.position)
    inverse.value.setFromMatrix4(bridge.matrix).transpose()
    offset.value=bridge.userData.offset
    outer.value=bridge.userData.outer
    for(let i=0;i<2;i++){
      if(hideClaw){
        tips[i].set(0,20,0)
        patches[i].set(0,0,0,0)
        continue
      }
      const pad=g.pads[i],rubber=g.cushions?.[i]
      tips[i].copy(pad.translation())
      const rot=pad.rotation()
      axes[i].set(1,0,0).applyQuaternion(rot)
      if(rubber?.pressure){
        spot.copy(rubber.spot).applyQuaternion(rot).add(tips[i])
        patches[i].set(spot.x,spot.y,spot.z,Math.min(1,rubber.pressure))
      }else patches[i].set(0,0,0,0)
    }
  }
}
