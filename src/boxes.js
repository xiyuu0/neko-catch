// Paper cartons sit lengthwise across the rails. Origin is the geometric
// centre. For a weighted insert the centre of mass is offset in LOCAL space.
const body={w:1.43,h:1.06,d:2.54,radius:.027,mass:1.25,grip:.36}
export const previousCartons=[
  {...body, name:'標準盒',note:'重量平均，適合練習推角'},
  {...body, name:'長條盒',note:'兩端伸出較多，留意另一端碰桿',w:1.36,d:2.86,mass:1.31},
  {...body, name:'方身盒',note:'正方形盒面，轉身要留空間',w:1.36,h:1.36,d:2.46,mass:1.28},
  {...body, name:'扁平盒',note:'重心低，留意爪尖有冇入到底',w:1.53,h:.78,mass:1.21},
  {...body, name:'重型盒',note:'重量較高，借桿做支點',mass:1.63,com:[0,-.058,0]},
  {...body, name:'偏重盒',note:'重心偏向盒面右下角',mass:1.34,com:[.158,-.04,.224]},
  {...body, name:'光面盒',note:'包裝較滑，夾側面容易滑脫',grip:.184,mass:1.2}
]
// The packing and insert are heavier. Keep the centre of mass in box space.
export const v5Cartons=previousCartons.map(b=>({...b,mass:b.mass*1.16}))
export const v10Cartons=v5Cartons.map(b=>({...b,mass:b.mass*1.18}))
// A denser insert changes both translation and angular inertia, without
// changing the carton dimensions or moving its centre of mass.
export const cartons=v10Cartons.map(b=>({...b,mass:b.mass*1.03}))
export const classicCarton={...body,name:'原版盒',mass:1}
export function cartonCollider(shape,box) {
  const {w,h,d,radius:r,grip,mass:m,com}=box
  const collider=shape.roundCuboid(w/2-r,h/2-r,d/2-r,r).setFriction(grip).setRestitution(.025)
  if(!com)return collider.setMass(m)
  const [x,y,z]=com
  // Rectangular inertia about the packed contents' principal axes.
  return collider.setMassProperties(m,{x,y,z},{
    x:m*(h*h+d*d)/12,y:m*(w*w+d*d)/12,z:m*(w*w+h*h)/12
  },{x:0,y:0,z:0,w:1})
}
