import { Euler, Quaternion, Vector3 } from 'three'
import { pressLabel } from './pad.js'

// Read an already finished tape in the coordinate system of the actual rack.
// The same resting carton on a sloped table must not be labelled as tilted.
function resting(frame,inverse,bridge,box){
  const p=frame.position.clone().applyQuaternion(inverse)
  const q=frame.orientation.clone().premultiply(inverse).normalize()
  const long=new Vector3(0,0,1).applyQuaternion(q)
  const top=new Vector3(0,1,0).applyQuaternion(q)
  // A rolled carton can hang diagonally in the gap with both ends at
  // almost exactly the same height. Pitch alone misses that support.
  const crosswise=bridge.generation>=15&&Math.abs(long.x)>.94&&Math.abs(top.y)<.94&&p.y<box.h*.35
  const wedged=(frame.rods&3)===3 && (Math.abs(long.y)>.23||crosswise) && p.y<box.h/2+.06
  const outside=!!(frame.rods&3) && Math.abs(p.z)>bridge.offset
  // On a level bottom face, the length supported at the far corner is
  // the overhang divided by the product of the two horizontal direction cosines.
  const along=Math.abs(long.z),across=Math.abs(long.x)
  const overhang=(along*box.d+across*box.w)/2-Math.abs(p.z)-bridge.offset
  const limit=.3*box.w*along*across
  const corner=(frame.rods&3)===3 && Math.abs(top.y)>.999 && overhang>=0 && overhang<limit
  const support=overhang+2*Math.abs(p.z)<limit?'兩條主桿':p.z>0?'後主桿':'前主桿'
  const single=!!frame.cushions&&[1,2].includes(frame.rods&3)
  // A carton can twist around its long axis without pitching its ends
  // very far. Read the printed lid's true angle against the tilted rack.
  const sideways=!!frame.cushions&&Math.abs(new Vector3(1,0,0).applyQuaternion(q).y)>.6
  const tilt=Math.round(Math.acos(Math.min(1,Math.max(-1,top.y)))*180/Math.PI)
  return {p,long,top,wedged,corner,support,outside,single,sideways,tilt,both:(frame.rods&3)===3,outer:frame.rods&12}
}

function outcome(first,last,box){
  if(last.outer)return last.outer&4?'後副桿托住盒身':'前副桿托住盒身'
  if(first.outer && !last.both && last.outside)return first.outer&4?'移離後副桿':'移離前副桿'
  if(last.outside)return last.p.z>0?'掛住前桿外側':'掛住後桿外側'
  if(last.sideways){
    const change=first.tilt===last.tilt?'':first.tilt+'°→'
    const action=last.wedged?'卡橋':first.top.dot(last.top)<.4?'翻盒':'側傾'
    return action+' · '+change+last.tilt+'°'
  }
  if(last.wedged)return '卡橋 · 盒身斜咗'
  if(last.corner)return '掛角 · '+last.support+'只剩盒角支撐'
  if(last.both && (first.wedged||first.outside||first.outer||first.single||!first.both&&Math.abs(first.long.y)>.035)){
    return '救盒 · 搭返兩條主桿'
  }
  if(first.top.dot(last.top)<.4)return '翻盒 · 轉咗一面'
  const a=first.long,b=last.long
  const yaw=Math.abs(Math.atan2(a.z*b.x-a.x*b.z,a.z*b.z+a.x*b.x))
  if(Math.abs(b.y)<.15 && yaw>.075){
    if(Math.abs(b.x)>.68 && Math.abs(b.x)>Math.abs(a.x))return '橫轉 · 盒身打橫咗'
    const shift=last.p.clone().sub(first.p)
    const swing=b.clone().sub(a).multiplyScalar(box.d/2)
    const near=shift.clone().add(swing).length(),far=shift.sub(swing).length()
    if(Math.max(near,far)>1.75*Math.min(near,far))return '甩尾 · 一端轉得較多'
    return '盒身轉咗 '+Math.round(yaw*180/Math.PI)+'°'
  }
  // With one end on a support the centre may hardly translate while the
  // far end moves visibly. Compare angles in the frame of the sloping rack.
  const pitch=v=>Math.asin(Math.min(1,Math.abs(v.y)))
  const recovery=pitch(a)-pitch(b)
  if(recovery>.025 && first.top.y>.5 && last.top.y>.5)return '盒身回平咗 '+Math.round(recovery*180/Math.PI)+'°'
  if(first.p.distanceTo(last.p)<.02)return '盒位變化好細'
  return '盒身停定'
}

// Compare the resting poses in the rack frame. The two axes use their
// respective carton dimensions, so tiny lateral slip cannot mask a large
// forward shift. A long pivot is measured at the ends, not the centre.
export function practiceResult(frames,signals,bridge,box){
  if(!frames.length)return ''
  if(frames.at(-1).state==='won')return '成功出獎！'
  if(!signals.some(e=>e.name==='contact'))return '夾空 · 冇碰到盒'
  const inverse=new Quaternion().setFromEuler(new Euler(bridge.rx,0,bridge.rz)).invert()
  const first=resting(frames[0],inverse,bridge,box)
  const last=resting(frames.at(-1),inverse,bridge,box)
  const normal=outcome(first,last,box)
  if(last.outer||last.wedged||last.outside||last.sideways||last.corner||first.outer||
     normal.startsWith('救盒')||normal.startsWith('翻盒'))return normal
  const a=first.long,b=last.long,dx=last.p.x-first.p.x,dz=last.p.z-first.p.z
  const across=Math.abs(dx)/box.w,along=Math.abs(dz)/box.d
  const travel=Math.max(across,along)
  const yaw=Math.abs(Math.atan2(a.z*b.x-a.x*b.z,a.z*b.z+a.x*b.x))
  const swingX=(b.x-a.x)*box.d/2,swingZ=(b.z-a.z)*box.d/2
  const swing=Math.hypot(swingX/box.w,swingZ/box.d)
  if(Math.abs(a.y)<.5&&Math.abs(b.y)<.5&&yaw>.06&&swing*1.75>=travel){
    const front=dx+swingX*Math.sign(a.z),rear=dx-swingX*Math.sign(a.z)
    const near=Math.abs(front)>Math.abs(rear)
    const deg=Math.round(yaw*180/Math.PI)+'°'
    if(Math.abs(a.z)<.25||Math.abs(swingX)<.03)return '盒身轉咗 '+deg
    const one=Math.hypot(dx+swingX,dz+swingZ),other=Math.hypot(dx-swingX,dz-swingZ)
    if(Math.max(one,other)>1.75*Math.min(one,other)){
      return '甩尾 · '+(near?'前端':'後端')+((near?front:rear)<0?'向左':'向右')+'轉咗 '+deg
    }
    return (near?'前端':'後端')+((near?front:rear)<0?'向左':'向右')+' · 轉咗 '+deg
  }
  if(travel>.015){
    const direction=along>across?(dz>0?'前移':'後移'):(dx<0?'左移':'右移')
    return direction+'約 '+Math.round(travel*100)+(along>across?'% 盒長':'% 盒闊')
  }
  return normal
}

const side=i=>i===0?'左爪':'右爪'
const both=mask=>mask===3?'雙爪':side(mask-1)

// A corner can stay under a shoe, or roll on to its face halfway through a
// single close. Use a sustained, loaded part of each motion for inspection.
function presses(frames,step){
  const best=new Map()
  for(let hand=0;hand<2;hand++){
    let start=0,kind='',weight=0
    for(let i=0;i<=frames.length;i++){
      const f=frames[i],c=f?.cushions?.[hand]
      const next=c && (f.state==='down'||f.state==='close') && c.pressure>.12?c.mode:''
      if(next!==kind){
        if(kind && kind!=='hook' && (i-start)*step>=.08){
          const at=start+Math.floor((i-start)*.63)
          if(!best.has(kind)||weight>best.get(kind).weight)best.set(kind,{at,hand,kind,weight})
        }
        start=i
        kind=next
        weight=0
      }
      if(kind)weight+=c.pressure
    }
  }
  // Prefer a loaded corner or face to a brief brush along the side.
  if(best.has('edge')||best.has('face'))best.delete('side')
  return [...best.values()].sort((a,b)=>b.weight-a.weight)
}

function rollingPoint(frames,step){
  const span=Math.round(.1/step)
  let best=-1,angle=.11
  for(let i=span;i<frames.length-span;i++){
    const f=frames[i]
    if(!f.rolling || !(f.rolling&frames[i-1].rolling))continue
    const turn=frames[i-span].orientation.angleTo(frames[i+span].orientation)
    if(turn>angle){angle=turn;best=i}
  }
  return best
}

// Select the last downward crossing, including on a sloping rack. A
// successful grab can dip, catch and rise again before finally slipping.
export function passageFrame(frames,bridge){
  const up=new Vector3(0,1,0).applyEuler(new Euler(bridge.rx,0,bridge.rz))
  let i=frames.length-1
  while(i>0&&frames[i].position.dot(up)<0)i--
  if(i===0&&frames[i].position.dot(up)<0){
    // A deeply wedged carton may have started below the centre line.
    const supported=frames.findLastIndex(f=>f.rods)
    return supported>0?supported:frames.length-1
  }
  return i
}

// Keep only separated, inspectable instants. No prediction or targeting
// information is computed during a live grab.
export function moments(frames,signals,bridge,box,step){
  if(!frames.length)return []
  const entry=frames[0],end=frames.at(-1)
  const inverse=new Quaternion().setFromEuler(new Euler(bridge.rx,0,bridge.rz)).invert()
  const first=resting(entry,inverse,bridge,box)
  const last=resting(end,inverse,bridge,box)
  const points=[]
  const add=(tick,label,hand,kind,rod)=>{
    if(tick<0||points.some(p=>Math.abs(p.time-tick*step)<.11))return
    const point={time:tick*step,label}
    if(hand!==undefined && entry.cushions)Object.assign(point,{hand,kind})
    const pivot=frames[tick]?.pivots?.[rod]
    if(pivot)Object.assign(point,{kind:'pivot',pivot:pivot.clone(),rod})
    points.push(point)
  }
  const contact=signals.find(s=>s.name==='contact')
  if(contact){
    add(Math.round(contact.time/step),side(contact.data.side)+'碰盒',contact.data.side,'contact')
  }else{
    const metal=signals.find(s=>s.name==='metal')
    if(metal)add(Math.round(metal.time/step),side(metal.data.side)+'碰桿')
    add(frames.findIndex(f=>f.state==='lift'),'夾空 · 冇碰到盒')
  }
  let lift=-1,peak=-1,skid=-1,stop=-1
  for(const [i,f] of frames.entries()){
    if(f.state!=='lift' && f.state!=='close')continue
    if(f.seat && !f.skid && f.state==='lift' && (lift<0 || f.drive[2]>frames[lift].drive[2]))lift=i
    if(f.skid && f.state==='lift' && (skid<0 || f.drive[2]>frames[skid].drive[2]))skid=i
    if(f.position.y>entry.position.y+.04 && (peak<0||f.position.y>frames[peak].position.y))peak=i
    if(f.drive[3]>.3 && Math.max(...f.contactLoad)>.25 &&
       (stop<0||f.drive[3]>frames[stop].drive[3]))stop=i
  }
  const handAt=(f,mask)=>mask===3?Number(f.contactLoad[1]>f.contactLoad[0]):mask-1
  const pressing=entry.cushions?presses(frames,step):[]
  if(lift>=0 && frames[lift].drive[2]>.14){
    const f=frames[lift]
    add(lift,both(f.seat)+'托住盒身',handAt(f,f.seat),'hook')
  }else if(stop>=0&&!pressing.length)add(stop,'收爪受阻')
  for(const {at,kind,hand} of pressing)add(at,side(hand)+pressLabel[kind],hand,kind)
  if(skid>=0){
    // Prefer a distinct skid frame even if the highest shear and peak
    // support happen only a tick apart.
    if(lift>=0 && Math.abs(skid-lift)*step<.11){
      const later=frames.findIndex((f,i)=>i>lift+.11/step && f.state==='lift' && f.skid)
      if(later>=0)skid=later
    }
    add(skid,both(frames[skid].skid)+'打滑',handAt(frames[skid],frames[skid].skid),'skid')
  }
  // Protect the outcome and the first catch when the box pivots over a
  // lower bar close to its apex. The peak is a less informative stop there.
  if(end.state==='won'){
    const i=passageFrame(frames,bridge)
    const local=frames[i].position.clone().applyQuaternion(inverse)
    const middle=Math.abs(local.z)<bridge.offset
    const label=first.wedged||first.outer||first.outside?'救盒出獎':Math.abs(last.long.x)>.85?'橫轉出獎':'穿過雙桿'
    add(i,middle?label:'跌入取物槽')
  }else if(contact){
    add(frames.length-1,outcome(first,last,box))
  }
  const catchIndex=frames.findIndex((f,i)=>i>0&&(f.rods&12)&&!(frames[i-1].rods&12))
  if(catchIndex>=0){
    const rear=frames[catchIndex].rods&4
    add(catchIndex,rear?'碰到後副桿':'碰到前副桿',undefined,'pivot',rear?2:3)
  }
  const clutch=signals.find(s=>s.name==='clutch')
  if(clutch)add(Math.round(clutch.time/step),side(clutch.data.side)+'受阻卸力')
  if(entry.cushions){
    const i=rollingPoint(frames,step)
    if(i>=0){
      const mask=frames[i].rolling
      const rod=mask&4?2:mask&8?3:mask&1?0:1
      const rail=['後主桿','前主桿','後副桿','前副桿'][rod]
      add(i,'盒角沿'+rail+'轉動',undefined,'pivot',rod)
    }
  }
  if(peak>=0)add(peak,'盒身升到最高')
  // Mark the first unloaded frame of a sustained press, not a bounce
  // within it. Keep the press, release and final result independently seekable.
  const hand=frames.find(f=>f.lidSide!=null)?.lidSide
  if(hand!=null&&pressing.some(p=>p.hand===hand)){
    const last=frames.findLastIndex(f=>f.touching&(1<<hand))
    if(last>0&&last+1<frames.length)add(last+1,side(hand)+'鬆開',hand,'release')
  }
  return points.sort((a,b)=>a.time-b.time)
}
