import * as T from 'three'

const tau = Math.PI * 2
const { smoothstep } = T.MathUtils

// Five cross-sections across each row form a cupped petal with a split tip.
export function petal() {
  const geometry = new T.PlaneGeometry(1, 1, 4, 6)
  const p = geometry.attributes.position
  const widths = [.125, .255, .28, .245, .194, .108, .008]
  const colors = []
  for (let i = 0; i < p.count; i++) {
    const row = Math.floor(i / 5), x = p.getX(i) * 2, y = p.getY(i)
    const tip = row === 0 ? (x === 0 ? .144 : .04 * x * x) : 0
    p.setXYZ(i, x * widths[row], y - tip, .11*x*x + .34*y*y + .15*x*y)
    colors.push(1, .77 - .085*row, .86 - .057*row)
  }
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geometry.computeVertexNormals()
  return geometry
}

function fallingPetals(scene) {
  const material = new T.MeshLambertMaterial({
    vertexColors:true, side:T.DoubleSide, emissive:0x722d48
  })
  const petals = new T.InstancedMesh(petal(), material, 19)
  petals.instanceMatrix.setUsage(T.DynamicDrawUsage)
  petals.frustumCulled = false
  scene.add(petals)
  const pose = new T.Object3D()
  return time => {
    const gust = .24 * Math.sin(.64*time) + .13 * Math.sin(1.23*time)
    for (let i = 0; i < petals.count; i++) {
      const phase = i * 2.39996
      const t = (time / (8.4 + i%6) + i*.618) % 1
      const drift = phase + time * (.94 + .073*(i%7))
      const depth = (i*7 % 19)/18
      const fade = smoothstep(t,0,.09) * (1-smoothstep(t,.87,1))
      pose.position.set(
        ((i*11 % 19)-9)*.292 + gust + .21*Math.sin(drift),
        5.86 - 3.62*t + .042*Math.sin(drift*2),
        -3.71 + .99*depth + .15*Math.cos(drift)
      )
      pose.rotation.set(.81*Math.sin(drift*1.09), .86*drift, phase + 1.2*Math.sin(drift))
      pose.scale.setScalar((.101+.079*depth)*fade)
      pose.updateMatrix()
      petals.setMatrixAt(i,pose.matrix)
    }
    petals.instanceMatrix.needsUpdate = true
  }
}

// Keep the rear sky in one draw. A win starts with one flower already opening,
// then stagger its companions so bright centres never all ignite at once.
export function festivalLights(scene,nearBursts=null) {
  const rays=nearBursts ? 40 : 36, duration=nearBursts ? 1.42 : 1.86
  const locations = [[-.82,3.17], [1.87,3.22], [-1.77,3.03]]
  // Start time, horizontal position, height and radius multiplier.
  const finale = nearBursts || [
    [-.36, 1.79,3.15,1.32], [.02,-.96,3.38,1.45], [.75, .20,2.89,.94],
    [1.43, 2.07,3.76,1.09], [2.09,-1.44,3.25,1.31], [2.72,.47,3.70,1.44],
    [3.34, 1.67,3.02,1.16], [3.92,-.81,3.32,1.47]
  ]
  const samplesPerBurst=nearBursts ? 10 : 14, count=rays*samplesPerBurst*Math.min(4,finale.length)
  const halo = new Uint8Array(16*16*4).fill(255)
  for (let i=0;i<256;i++) {
    const r = Math.hypot(i%16-7.5,Math.floor(i/16)-7.5)
    halo[4*i+3] = 255*(1-smoothstep(r,1,8))
  }
  const map = new T.DataTexture(halo,16,16)
  map.magFilter = map.minFilter = T.LinearFilter
  map.needsUpdate = true
  const geometry = new T.BufferGeometry()
  const positions = new T.BufferAttribute(new Float32Array(count*3),3)
  const colors = new T.BufferAttribute(new Float32Array(count*3),3)
  geometry.setAttribute('position',positions.setUsage(T.DynamicDrawUsage))
  geometry.setAttribute('color',colors.setUsage(T.DynamicDrawUsage))
  const sparks = new T.Points(geometry, new T.PointsMaterial({
    size:.346, map, vertexColors:true, transparent:true, depthWrite:false,
    blending:T.AdditiveBlending
  }))
  sparks.frustumCulled = false
  scene.add(sparks)
  let used=0
  function bloom(age,burst,x,y,scale=1,win=false,depth=win ? -3.77 : -3.79) {
    if(age<0 || age>=duration)return
    const samples=win ? samplesPerBurst : 8
    const spacing=win ? .023 : .038
    const peak=win ? .9 : .69
    const outer=nearBursts ? 30 : 24
    for(let i=0; i<rays; i++) {
      const inner = i>=outer
      const angle = (i+.2*burst) * tau / (inner?rays-outer:outer)
      const dx=Math.cos(angle), dy=Math.sin(angle), dz=.115*Math.sin(i*1.78)
      // Five lobes face the inclined delivery camera. Distant fireworks stay round.
      const petal=nearBursts && !inner ? .86+.18*Math.cos(5*angle+burst) : 1
      const reach=scale*petal*((inner ? .41 : .749)+.037*Math.sin(i*32))
      const rose = inner !== Boolean(burst%2)
      const green=rose ? (win ? .19 : .31) : .73
      const blue=rose ? .54 : (win ? .16 : .28)
      const fade = smoothstep(age,0,.27) * (1-smoothstep(age,nearBursts ? .55 : win ? .82 : .67,duration-.16+.14*Math.cos(i)))
      const up=nearBursts ? .85*dy+.52*dz : dy
      const back=nearBursts ? .85*dz-.52*dy : dz
      // Earlier points along the same curved trajectory keep tails independent
      // of render frame rate, including when the victory is replayed.
      for(let j=0;j<samples;j++) {
        const t = Math.max(0,age-j*spacing)
        const r = (1-Math.exp(-2.95*t))*reach
        const k = used++
        positions.setXYZ(k,x+dx*r+.04*t*t, y+up*r-.119*t*t, depth+back*r)
        const b = fade * smoothstep(t,0,.14) * (j===0 ? peak : .24*(1-j/samples))
        colors.setXYZ(k,b,b*green,b*blue)
      }
    }
  }
  return (time,celebrationElapsed) => {
    used=0
    const win=celebrationElapsed>=0
    if(win){
      for(let i=0;i<finale.length;i++) {
        const [start,x,y,scale,depth]=finale[i]
        bloom(celebrationElapsed-start,i,x,y,scale,true,depth)
      }
    } else {
      const elapsed = time+4.5, burst = Math.floor(elapsed/6.7)
      const [x,y]=locations[burst%locations.length]
      bloom(elapsed%6.7,burst,x,y)
    }
    sparks.visible = used>0
    if (!sparks.visible) return
    sparks.material.size=nearBursts ? .315 : win ? .404 : .346
    geometry.setDrawRange(0,used)
    positions.needsUpdate = colors.needsUpdate = true
  }
}

export function atmosphere(scene) {
  const layer = new T.Group()
  scene.add(layer)
  const bursts=new T.Group()
  layer.add(bursts)
  const drift = fallingPetals(layer), illuminate = festivalLights(bursts)
  return function update(seconds,reducedMotion,celebrationElapsed=-1) {
    layer.visible = !reducedMotion
    if (!layer.visible) return
    drift(seconds)
    // Distant fireworks are rendered behind the shrine. Only the winning
    // replay has a second bloom on the cabinet side of the glass.
    bursts.visible=celebrationElapsed>=0
    if(bursts.visible)illuminate(seconds,celebrationElapsed)
  }
}
