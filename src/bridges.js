// Dimensions, slopes and actuators are fixed for the whole game. No
// adjustment based on the number of attempts, prior wins or user identity.
const degree=Math.PI/180
function machine(name,offset,rx,rz,box,close,lift,grip,hold,friction,angle=-.23,tread=1.61,preload=.032) {
  return {name,offset,rx:rx*degree,rz:rz*degree,box,close,lift,grip,hold,friction,angle,tread,preload}
}
export const previousBridges=[
  machine('標準橋渡機',.947,0,0,0, 11.4,17.4,1.12,.36,.418,-.296),
  machine('闊距雙桿機',1.012,0,0,6, 11.6,18,1.18,.36,.4,-.285),
  machine('高低雙桿機',.935,8,0,3, 10.85,17,1.09,.355,.43,-.37),
  machine('窄距雙桿機',.915,0,0,1, 10.5,16.8,1.08,.35,.437,-.25),
  machine('斜橋機',.898,0,-4,2, 9.6,16.6,1.07,.35,.445,-.25,1.43,.043),
  machine('極限橋渡機',.881,6,-4,4, 9.35,16.3,1.055,.345,.45,-.26,1.31,.04)
].map(b=>({...b,generation:4}))

// Gear limits, independent of the carton and how many attempts have elapsed.
// The wide cabinet remains the widest. Its narrower rail gap asks for
// a more deliberate hook. Grip time counts from the start of the lift.
const holdSeconds=[.215,.225,.21,.245,.235,.23]
export const v5Bridges=previousBridges.map((b,i)=>({
  ...b,generation:5,close:b.close*.84,lift:b.lift*.72,
  hold:holdSeconds[i],offset:i===1 ? .958 : b.offset
}))

// Releases 5 and 6 shared a solver profile. Keep those exact limits for
// recorded inputs. On the two level, wide bridges start easing the jaws
// apart earlier during lift. They still take .48 s to open fully.
export const v9Bridges=v5Bridges.map((b,i)=>({
  ...b,generation:7,close:b.close*.91,lift:b.lift*.93,
  hold:[.172,.068][i]??b.hold
}))

// Half the centre spacing, measured along the tilted rack's local Z axis.
// This changes the two physical supports, the cabinet and the lobby together.
// The weak motor from v9 runs on both the old and the new rails.
const narrowOffsets=[.870,.888,.854,.840,.828,.815]
export const v10Bridges=v9Bridges.map((b,i)=>({
  ...b,generation:10,offset:narrowOffsets[i]
}))

// Put a lower rod in each gap between the main pair and the glass.
// Coordinates are local to the tilted rack. Keep the prize opening clear.
export const outerRail={offset:1.54,y:-.51}

// The tubes keep the same radius, position and slope. The sleeve resists
// breakaway more than a sustained slide. Store both values independently.
export const v11Bridges=v10Bridges.map(b=>({
  ...b,generation:11,friction:b.friction*1.17,glide:b.friction*.74
}))
// Keep every rack dimension, carton and motor from the four-rod release.
// Only the contact model changes, so its inputs need a separate journal.
export const bridges=v11Bridges.map(b=>({...b,generation:12}))
// The 03 comparison room and the full hall share the same V15 hardware.
// Only the opening and shoe preload change at the crosshead. The motors,
// cartons and rod spacing are shared with the original version.
export const pullTrial={
  ...bridges[2],generation:15,spread:1.09,preload:.044,
  // Keep the original rack and its previous contact laws for replays.
  contactModel:20,previousContacts:[15,16,17,18],
  sleeve:{grip:.155,glide:.095,across:.16,traction:.033,rolling:.012,viscous:.26},
  // Compression travel of a single shoe on a supported lid, and the
  // axial breakaway and running friction of the loaded sleeves.
  lid:{compression:.028,relief:.036,breakaway:.115,glide:.06,drag:.05,
    // Left and right shoe seating travel measured from the undeformed sole.
    bedding:[.00885,.0124]}
}
// The release keeps all six sets of motors, jaw limits, rack angles and
// carton masses. The two downhill sleeves need enough grip to arrest a
// slide even when the shoe no longer carries any weight.
const surfaces=[
  [.158,.097,.055,.125],
  [.150,.092,.050,.115],
  null,
  [.165,.102,.060,.130],
  [.183,.123,.111,.145],
  [.190,.128,.118,.150]
]
export const arcadeBridges=bridges.map((bridge,i)=>{
  if(i===2)return pullTrial
  const [grip,glide,rolling,drag]=surfaces[i]
  const ribs=i===4?{breakaway:.1,glide:.032,downhill:.027}:
    i===5?{breakaway:.083,glide:.015,downhill:.041}:null
  const bedding=i===4?[0,0]:i===5?[.0045,0]:[.0134,.0131]
  return {...bridge,generation:15,contactModel:20,previousContacts:[19],spread:1.09,preload:.044,
    sleeve:{...pullTrial.sleeve,grip,glide,rolling,drag},
    lid:{...pullTrial.lid,...ribs,bedding}}
})
export function profileName(version){
  if(version===12)return 'V14 原版'
  if(version===15)return 'V15.1'
  return version>=11?'第 '+version+' 版':version===10?'窄桿版':version===7?'舊桿距':'舊輕盒'
}

// The same rail and carton can have moves made with different motor limits.
// Keep opening torque separate so a weak grip can still back out of a gap.
export function motorFor(bridge,motion){
  if(motion<9)return bridge
  return {
    classic:bridge.classic,
    close:bridge.close*.65,open:bridge.close*.95,
    lift:bridge.lift*.89,hold:bridge.hold*.65
  }
}

// A game already in progress can be finished on its old hardware. Resetting
// the machine retires this profile. Never simulate old inputs on new rails.
export function classicBridge(i) {
  if(i<0||i>=5)throw Error('Invalid original machine')
  return {...machine(bridges[i].name,[.99,1.135,.99,.91,.99][i],i===2?10:0,i===4?-5:0,
    0,13,23,1.4,.37,.39),classic:true}
}
