const clamp = (x, low, high) => Math.max(low, Math.min(high, x))
const zoom = scale => clamp(scale, 1, 1.85)
const front = () => ({ yaw: 0, tilt: 0, scale: 1 })

// The game owns rendering. This controller only changes the observation pose.
export function observe(canvas, { change, enabled, invalidate }) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const points = new Map()
  let pose = front(), motion = null
  let dragging = false, anchor, velocity = 0, movedAt = 0, wheelAt = -Infinity

  function changed(first) {
    if (first || !invalidate) change()
    invalidate?.()
  }

  function cancelPointers() {
    const ids = [...points.keys()]
    points.clear()
    for (const id of ids) {
      if (canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id)
    }
    dragging = false
    velocity = 0
    wheelAt = -Infinity
  }

  function sample(now) {
    if (points.size && !enabled()) cancelPointers()
    if (motion) {
      const { from, to, start, duration, coast } = motion
      const u = clamp((now - start) / duration, 0, 1)
      if (u >= 1 || reduced.matches) {
        if (!coast || !reduced.matches) pose = to
        motion = null
      } else {
        const k = coast ? 1 - (1-u)**3 : u*u*(3-2*u)
        const blend = (a, b) => a + (b-a)*k
        pose = {
          yaw: blend(from.yaw, to.yaw + motion.turns),
          tilt: blend(from.tilt, to.tilt),
          scale: blend(from.scale, to.scale),
        }
      }
    }
    return { ...pose, moving: !!motion }
  }

  function snap(side, magnify) {
    const now = performance.now()
    sample(now)
    cancelPointers()
    const to = { yaw: side===null?pose.yaw:side ? Math.PI/2 : 0, tilt:side===null?pose.tilt:0, scale: magnify ? 1.58 : 1 }
    // Cross the seam by the shorter arc, then finish on the exact preset.
    const tau = 2*Math.PI
    const turns = Math.round((pose.yaw - to.yaw) / tau) * tau
    const arc = Math.abs(to.yaw + turns - pose.yaw)
    if (reduced.matches || arc + Math.abs(to.scale - pose.scale) + Math.abs(pose.tilt) < .001) {
      pose = to
      motion = null
    } else {
      motion = { from: pose, to, start: now, duration: 245 + 62*arc, turns }
    }
    invalidate?.()
  }

  function reset(view = front()) {
    cancelPointers()
    pose = { yaw:view.yaw, tilt:view.tilt, scale:view.scale }
    motion = null
    invalidate?.()
  }

  // A finger joining or leaving a pinch starts a fresh baseline, never a jump.
  function baseline() {
    const [a, b] = points.values()
    anchor = b ? { span: Math.hypot(a.x-b.x, a.y-b.y) } : { ...a }
    velocity = 0
    movedAt = performance.now()
  }

  canvas.addEventListener('pointerdown', e => {
    if (!enabled() || e.button !== 0 || points.size >= 2 || points.has(e.pointerId)) return
    try { canvas.setPointerCapture(e.pointerId) } catch { return }
    if (motion?.coast) {
      sample(performance.now())
      motion = null
      invalidate?.()
    }
    wheelAt = -Infinity
    points.set(e.pointerId, { x: e.clientX, y: e.clientY })
    baseline()
  })

  function move(e) {
    const point = points.get(e.pointerId)
    if (!point) return
    if (!enabled()) return cancelPointers()
    point.x = e.clientX
    point.y = e.clientY
    const now = performance.now()
    const [a, b] = points.values()
    const span = b && Math.hypot(a.x-b.x, a.y-b.y)
    if (b && Math.min(span, anchor.span) < 8) return baseline()
    const distance = b ? Math.abs(span-anchor.span) : Math.hypot(a.x-anchor.x, a.y-anchor.y)
    if (distance < (dragging ? .01 : 2.5)) return
    const first = !dragging
    if (first) {
      sample(now)
      motion = null
      dragging = true
    }
    if (b) {
      pose.scale = zoom(pose.scale * span / anchor.span)
      anchor.span = span
    } else {
      const radians = Math.PI / (Math.max(260, canvas.clientWidth) * Math.sqrt(pose.scale))
      const delta = (anchor.x - a.x) * radians
      pose.yaw += delta
      pose.tilt = clamp(pose.tilt + (a.y-anchor.y)*radians*.42, -.13, .34)
      const dt = clamp(now - movedAt, 5, 80)
      velocity += (delta/dt - velocity) * (1 - Math.exp(-dt/31))
      movedAt = now
      anchor.x = a.x
      anchor.y = a.y
    }
    changed(first)
  }
  canvas.addEventListener('pointermove', move)

  function finish(e) {
    if (!points.has(e.pointerId)) return
    if (!enabled()) return cancelPointers()
    if (e.type === 'pointerup' && Number.isFinite(e.clientX) && Number.isFinite(e.clientY)) move(e)
    points.delete(e.pointerId)
    if (points.size) return baseline()
    const now = performance.now()
    const speed = clamp(velocity, -.0048, .0048) * Math.exp(-(now-movedAt)/57)
    if (dragging && e.type === 'pointerup' && !reduced.matches && Math.abs(speed) > .00024) {
      const duration = 320
      const to = { ...pose, yaw: pose.yaw + speed * duration/3 }
      motion = { from: pose, to, start: now, duration, turns: 0, coast: true }
      changed(false)
    }
    dragging = false
  }
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    canvas.addEventListener(type, finish)
  }

  canvas.addEventListener('wheel', e => {
    if (!enabled() || points.size || !e.deltaY) return
    e.preventDefault()
    const now = performance.now()
    sample(now)
    const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? canvas.clientHeight : 1
    const gain = e.ctrlKey ? .009 : .0019
    const scale = zoom(pose.scale * Math.exp(-e.deltaY * unit * gain))
    if (scale === pose.scale) return
    motion = null
    pose.scale = scale
    changed(now - wheelAt > 170)
    wheelAt = now
  }, { passive: false })

  return { snap, sample, reset }
}
