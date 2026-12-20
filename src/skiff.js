import * as T from 'three'
import { batch } from './yatai.js'
import { print, mon, waves } from './season.js'
import { themes } from './themes.js'
import { shadowArt } from './art.js'

const tau=2*Math.PI
// The skiff uses the same 1024-unit atlas convention as the festival stalls.
// Print only the flexible parts. Timber and metal sample a white swatch.
function silks(theme) {
  return print(512,512,c=>{
    c.scale(.5,.5)
    c.fillStyle='white'
    c.fillRect(0,0,1024,1024)
    const wash=c.createLinearGradient(0,0,0,512)
    for(const [p,col] of [[0,'#532733'],[.07,theme.dark],[.32,theme.color],[.54,theme.dark],[.81,theme.color],[1,theme.dark]])wash.addColorStop(p,col)
    c.fillStyle=wash;c.fillRect(0,0,1024,512)
    for(const [y,h,color] of [[47,17,'#fcdf99'],[148,5,'#fff0da'],[319,8,'#fff8ed'],[333,3,'#fff8cd'],[444,21,'#fff4c1'],[475,4,'#4b2437'],[497,15,'#451c2a']]){
      c.fillStyle=color;c.fillRect(0,y,1024,h)
    }
    for(let j=0;j<24;j++){
      c.fillStyle='#3313258c';c.fillRect(j*1024/24,0,3,512)
      if(j%2===0)mon(c,theme,(j+1)*1024/24,392,31,'#fff8d5')
    }
    const glow=c.createLinearGradient(0,530,0,1004)
    for(const [p,col] of [[0,'#822c2b'],[.16,'#ff894d'],[.54,'#fff7ca'],[.81,'#ffb354'],[1,'#af3b22']])glow.addColorStop(p,col)
    c.fillStyle=glow;c.fillRect(0,530,540,474)
    for(let y=540;y<1004;y+=21){
      c.fillStyle='#b044324f';c.fillRect(0,y,540,5)
    }
    mon(c,theme,270,768,86,theme.dark,'#fff8ca')
    c.save()
    c.translate(559,532)
    c.beginPath();c.rect(0,0,462,219);c.clip()
    c.fillStyle=theme.dark;c.fillRect(0,0,462,219)
    waves(c,462,219,50,'#fff5d62f')
    c.fillStyle='#ffe4a3';c.fillRect(0,11,462,6);c.fillRect(0,199,462,5)
    mon(c,theme,231,109,80)
    c.restore()
  })
}

// One static mesh and one shared lamp glow. Each boat stays moored. Neither
// the surface nor the reflected scene needs a new frame for this decoration.
export function festivalBoat(scene,index) {
  const theme=themes[index]
  const hull=batch(),{site,box,grid,oval}=hull
  const [cx,cz,yaw,sign]=[
    [-2.45,5.54,.26,-1],[2.83,5.48,-.34,1],[-2.28,4.74,.23,-1],
    [2.57,5.06,-.16,1],[-2.37,5.69,.42,-1],[2.82,4.83,-.28,1]
  ][index]
  site([cx,cz,yaw])
  const wood=0x9a4e34,rail=0x402338,brass=0xf5bc62,cedar=0xd38854
  const curve=t=>Math.pow(Math.abs(t),3)
  const width=t=>.47-.385*curve(t)
  const rise=t=>.186+.206*curve(t)
  // The prow curves above the waterline. Lapped strakes taper towards both
  // ends. Each plank has a darker foot and a narrow moonlit upper edge.
  for(const s of [-1,1]){
    for(const [a,b,tint] of [[0,.21,rail],[.21,.47,wood],[.47,.52,rail],[.52,.74,cedar],[.74,.79,rail],[.79,1,wood],[1,1.055,brass],[1.055,1.18,rail]]){
      grid(28,1,(u,v)=>{
        const t=u*2-1,f=a+(b-a)*v
        return [t*(1.38+.191*f),-.122+(rise(t)+.122)*f,s*width(t)*(.69+.29*f),(.42+.44*f+.1*v)*(s>0?1:.57)]
      },tint)
    }
    grid(28,1,(u,v)=>{
      const t=2*u-1
      return [t*1.607,rise(t)*1.18+.023,s*(width(t)*1.035-v*.064),1-.53*v]
    },cedar)
    for(const t of [-.79,-.47,0,.47,.79])oval(t*1.55,rise(t)-.034,s*width(t),.02,.019,.016,brass)
    box(1.572*s,.39,0,.087,.161,.183,rail)
    box(1.572*s,.46,0,.09,.04,.185,brass)
  }
  grid(28,1,(u,v)=>[(u*2-1)*1.41,.067,width(2*u-1)*(v-.5)*1.65,.55],wood)
  for(const x of [-.91,.04,.91])box(x,.194,0,.19,.053,.79-.12*Math.abs(x),cedar)
  for(const x of [-1.23,1.23])box(x,.282,0,.13,.043,.53,rail)

  const lights=[]
  function lantern(x,y,z,r){
    grid(24,18,(u,v)=>{
      const a=tau*(u-.5), f=.48+.52*Math.pow(Math.sin(Math.PI*v),.66)
      return [x+r*f*Math.sin(a),y+(1-2*v)*1.29*r,z+r*f*Math.cos(a),1.21-.31*Math.sin(a)]
    },0xffffff,[4,534,532,463])
    for(const s of [-1,1]){
      box(x,y+s*1.31*r,z,1.08*r,.196*r,1.08*r,rail)
      box(x,y+s*1.22*r,z,1.12*r,.047*r,1.12*r,brass)
    }
    lights.push([x,y,z,r])
  }
  const x0=sign*.234
  if([0,2,5].includes(index)){
    // Washi parasol on an inclined bamboo handle, with 24 radial folds.
    const tilt=index===2 ? .56 : .406,cs=Math.cos(tilt),sn=Math.sin(tilt)
    const roll=-sign*(index===5 ? .38 : .27),cr=Math.cos(roll),sr=Math.sin(roll)
    const centre=1.013
    const frame=(x,h,z,shade)=>{
      const y=h*cs-z*sn
      return [x0+cr*x-sr*y,centre+sr*x+cr*y,h*sn+z*cs,shade]
    }
    const dome=(u,v)=>{
      const a=tau*u+.13, fold=Math.cos(24*a-24*.13)
      const r=v*(.774+.012*fold), z=r*Math.sin(a)
      const h=.324*(1-v**1.31)+v*.014*fold
      return frame(r*Math.cos(a),h,z,.87-.25*Math.sin(a)-.18*fold)
    }
    grid(96,9,dome,0xffffff,[2,2,1020,503])
    grid(10,1,(u,v)=>frame(.023*Math.cos(u*tau),.31-v*(.33+(centre-.18)/(cr*cs)),.024*Math.sin(u*tau),.87+.3*Math.sin(u*tau)),cedar)
    for(let j=0;j<12;j++){
      grid(1,1,(u,v)=>{
        const p=dome(j/12,.756),hub=frame(0,-.155,0,1)
        return [p[0]*u+hub[0]*(1-u),p[1]*u+hub[1]*(1-u)-v*.011,p[2]*u+hub[2]*(1-u)]
      },brass)
    }
    const hub=dome(0,0)
    oval(...hub.slice(0,3),.074,.071,.076,brass)
    lantern(-sign*.893,.484,.018,.179)
  }else{
    // Low roofed pleasure boat. Bamboo green, indigo and wisteria fabrics
    // distinguish the three night markets from the open wagasa boats.
    for(const x of [-.812,.812])for(const z of [-.325,.325]){
      box(x,.633,z,.042,.94,.046,cedar)
      box(x,.314,z,.054,.092,.057,rail)
      box(x,1.063,z,.059,.076,.058,brass)
    }
    for(let j=-5;j<=5;j++) {
      const z=j*.093, h=1.235-z*z*.67
      box(0,h,z,1.89,.061,.098,j%2?rail:0x5a3953)
      box(0,h+.033,z,1.89,.012,.011,j%2?cedar:brass)
    }
    box(0,1.062,.473,1.927,.043,.063,brass)
    box(0,1.014,.473,1.96,.053,.057,rail)
    for(let j=-2;j<=2;j++){
      box(j*.355,.916,.416,.349,.197,.021,theme.dark,[564,536,452,211])
      lantern(j*.344,.632,.305,.119)
    }
    box(0,.43,-.283,1.589,.417,.049,theme.dark)
    for(let i=-3;i<=3;i++)box(.199*i,.41,-.243,.043,.41,.043,wood)
  }
  hull.mesh(scene,silks(theme),'Moored festival boat')
  const halo=new T.InstancedMesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({
    map:shadowArt('#ffa04d'),transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.38
  }),lights.length)
  const temp=new T.Object3D()
  lights.forEach(([x,y,z,r],i)=>{
    temp.position.set(cx+x*Math.cos(yaw)+z*Math.sin(yaw),y,cz-x*Math.sin(yaw)+z*Math.cos(yaw)+r)
    temp.scale.setScalar(r*5.13)
    temp.updateMatrix()
    halo.setMatrixAt(i,temp.matrix)
  })
  scene.add(halo)
  return (x,z)=>Math.abs(x-cx)<1.98 && Math.abs(z-cz)<1.27
}
