import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {print} from './season.js'
import {prizes} from './prizes.js'
const pi=Math.PI
const red=0xd61939,berry=0x991231,navy=0x252443,cream=0xffefd8,brass=0xffb966,white=0xfffbfa,cyan=0x6ffff3
const font='"Yu Gothic","Microsoft JhengHei",sans-serif'
const geo=new T.PlaneGeometry()
function type(c,str,x,y,size,fill,weight=900){
  c.fillStyle=fill;c.font=weight+' '+size+'px '+font;c.textAlign='center';c.textBaseline='middle';c.fillText(str,x,y)
}
function paw(c,x,y,r,ink){
  c.fillStyle=ink
  for(const [u,v,k] of [[0,.32,.52],[-.62,-.16,.24],[-.25,-.62,.24],[.25,-.62,.24],[.62,-.16,.24]]){
    c.beginPath();c.arc(x+r*u,y+r*v,k*r,0,pi*2);c.fill()
  }
}
const halo=print(128,128,c=>{
  const s=c.createRadialGradient(64,64,1,64,64,64)
  s.addColorStop(0,'#fff');s.addColorStop(.28,'#ffffff66');s.addColorStop(1,'#ffffff00')
  c.fillStyle=s;c.fillRect(0,0,128,128)
})
function surface(parent,map,x,y,z,w,h,turn=0){
  const m=new T.Mesh(geo,new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}))
  parent.add(m);m.position.set(x,y,z);m.scale.set(w,h,1);m.rotation.y=turn
  return m
}
function glow(parent,x,y,z,w,h,color,power=.45){
  const m=new T.Sprite(new T.SpriteMaterial({map:halo,color,opacity:power,depthWrite:false,blending:T.AdditiveBlending}))
  parent.add(m);m.position.set(x,y,z);m.scale.set(w,h,1)
  return m
}
function sign(title,bg,ink,sub='',w=768,h=180){
  return print(w,h,c=>{
    c.fillStyle=bg;c.fillRect(0,0,w,h)
    c.strokeStyle=ink;c.lineWidth=3;c.strokeRect(9,9,w-18,h-18)
    type(c,title,w/2,h*(sub ? .41:.53),Math.min(h*(sub ? .51:.65),w/(title.length+.7)),ink)
    if(sub)type(c,sub,w/2,h*.785,h*.155,ink,700)
  })
}
function banner(title,bg,ink){
  return print(160,768,c=>{
    c.fillStyle=bg;c.fillRect(0,0,160,768)
    c.fillStyle=ink;c.fillRect(9,0,3,768);c.fillRect(148,0,3,768)
    ;[...title].forEach((s,i)=>type(c,s,80,84+480*(i+.2)/title.length,95,ink))
    paw(c,80,671,54,ink)
  })
}
function poster(assets,k){
  return print(384,576,(c,w,h)=>{
    const p=prizes[k]
    c.fillStyle=p.light;c.fillRect(0,0,w,h)
    c.fillStyle='#ffffff6a'
    for(let j=0;j<18;j++)for(let i=0;i<12;i++)if((i+j)%2)c.fillRect(i*32,j*32,32,32)
    c.fillStyle=p.dark;c.fillRect(0,0,w,92);c.fillRect(0,467,w,109)
    type(c,'新 景 品 入 荷',w/2,48,47,'white')
    c.drawImage(assets.toys.portraits[k],4,87,376,376)
    type(c,p.jp,w/2,510,44,'white')
    type(c,'N E K O   C A T C H   ★   P R I Z E',w/2,551,15,p.light)
  })
}
// Static solids share geometry batches. The glossy cabinets are separate.
function fixture(parent){
  const bins=[[],[]]
  function solid(g,x,y,z,col,lit=false,rot=0){
    g.deleteAttribute('uv')
    if(g.index)g=g.toNonIndexed()
    g.rotateY(rot);g.translate(x,y,z)
    const c=new T.Color(col),a=new Float32Array(g.attributes.position.count*3)
    for(let i=0;i<a.length;i+=3)c.toArray(a,i)
    g.setAttribute('color',new T.BufferAttribute(a,3))
    bins[+lit].push(g)
  }
  function box(x,y,z,w,h,d,col,lit=false,r=0,rot=0){
    solid(r?new RoundedBoxGeometry(w,h,d,2,r):new T.BoxGeometry(w,h,d),x,y,z,col,lit,rot)
  }
  function tube(x,y,z,r,h,col,lit=false){solid(new T.CylinderGeometry(r,r,h,24),x,y,z,col,lit)}
  function done(){
    bins.forEach((geos,i)=>{
      if(!geos.length)return
      const mesh=new T.Mesh(mergeGeometries(geos),i?new T.MeshBasicMaterial({vertexColors:true}):
        new T.MeshStandardMaterial({vertexColors:true,roughness:.46,metalness:.09}))
      parent.add(mesh)
      geos.forEach(g=>g.dispose())
    })
  }
  return {box,tube,solid,done}
}

export {fixture,type,paw,halo,surface,glow,sign,banner,poster,print,red,berry,navy,cream,brass,white,cyan,pi}
