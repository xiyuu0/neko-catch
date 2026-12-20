import * as T from 'three'
import { carton } from './game.js'

// The lower bars share the carton, pad positions and reflection maps with
// the main pair. Only the tint of the anodised surface differs.
export const outerTint=0x95e5ea
export function lowerSteel({vertexShader,fragmentShader,uniforms}){
  return new T.ShaderMaterial({
    vertexShader,fragmentShader,
    uniforms:{...uniforms,tint:{value:new T.Color(outerTint)}}
  })
}

// Only shade the support cylinders. Instead of rendering six more views
// per frame, intersect their reflected rays with the actual moving carton.
export function polishedSteel(studio) {
  const {w,h,d}=carton
  return new T.ShaderMaterial({
    uniforms:{
      tint:{value:new T.Color(0xffffff)},
      studio:{value:studio},
      festival:{value:null},
      halfSize:{value:new T.Vector3(w/2,h/2,d/2)},
      pads:{value:[new T.Vector3(),new T.Vector3()]},
      boxInverse:{value:new T.Matrix4()},
      sidePrint:{value:null}, coverPrint:{value:null}, backPrint:{value:null}, endPrint:{value:null}
    },
    vertexShader:`
      varying vec3 pointW;
      varying vec3 eyeNormal;
      void main() {
        pointW = (modelMatrix * vec4(position,1.)).xyz;
        eyeNormal = normalMatrix * normal;
        gl_Position = projectionMatrix * viewMatrix * vec4(pointW,1.);
      }
    `,
    fragmentShader:`
      uniform sampler2D studio, sidePrint, coverPrint, backPrint, endPrint, festival;
      uniform mat4 boxInverse;
      uniform vec3 tint;
      uniform vec3 halfSize;
      uniform vec3 pads[2];
      varying vec3 pointW;
      varying vec3 eyeNormal;

      vec3 cartonColour(vec3 p) {
        vec3 q = abs(p);
        vec3 colour=vec3(0.);
        // Explicit mip levels avoid undefined derivatives across box edges.
        if(q.y > max(q.x,q.z)){
          vec2 sheet=vec2(p.x,-sign(p.y)*p.z)*.5+.5;
          colour=p.y>0.?textureLod(coverPrint,sheet,3.5).rgb:textureLod(backPrint,sheet,3.5).rgb;
        }else if(q.x > q.z){
          colour=textureLod(sidePrint,vec2(-sign(p.x)*p.z,p.y)*.5+.5,3.5).rgb;
        }else{
          colour=textureLod(endPrint,vec2(sign(p.z)*p.x,p.y)*.5+.5,3.5).rgb;
        }
        return colour;
      }

      void main() {
        vec3 N=normalize(eyeNormal);
        vec3 V=normalize(mat3(viewMatrix)*(cameraPosition-pointW));
        vec3 U=normalize(vec3(V.z,0.,-V.x));
        vec2 uv=vec2(dot(U,N),dot(cross(V,U),N))*.495+.5;
        vec3 light=texture2D(studio,uv).rgb;

        vec3 direction=reflect(-V,N)*mat3(viewMatrix);
        vec2 muralUV=.5+vec2(direction.x*.53,direction.y*.68);
        vec3 festivalLight=textureLod(festival,clamp(muralUV,.01,.99),3.2).rgb;
        float falloff=smoothstep(-.1,.9,-direction.z);
        light=mix(light,festivalLight*1.1,.22*falloff);
        vec3 origin=(boxInverse*vec4(pointW,1.)).xyz;
        vec3 ray=mat3(boxInverse)*direction;
        vec3 inv=1./mix(vec3(.00001),ray,step(vec3(.00001),abs(ray)));
        vec3 nearV=-origin*inv-halfSize*abs(inv);
        vec3 farV=-origin*inv+halfSize*abs(inv);
        float start=max(nearV.x,max(nearV.y,nearV.z));
        float end=min(farV.x,min(farV.y,farV.z));
        if (start>=0. && start<end && start<2.6) {
          vec3 reflected=cartonColour((origin+ray*start)/halfSize);
          light=mix(light,reflected,.72*(1.-smoothstep(.02,2.6,start)));
        }
        float gap=length(max(abs(origin)-halfSize,vec3(0.)));
        light*=.38+.62*smoothstep(0.,.22,gap);
        // Only the short-range contact patch reflects a rubber pad. At the
        // carriage's aiming height this branch is entirely inactive.
        for(int i=0;i<2;i++){
          vec3 p=pads[i]-pointW;
          if(dot(p,p)<.2){
            float t=max(0.,dot(p,direction));
            float r=length((p-t*direction)*vec3(1.,1.55,.62));
            float weight=1.-smoothstep(.082,.158,r);
            light=mix(light,vec3(.55,.039,.108),weight*.71*(1.-smoothstep(.08,.4,t)));
            light*=.51+.49*smoothstep(.09,.245,length(p));
          }
        }
        gl_FragColor=vec4(light*tint,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  })
}
