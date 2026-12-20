import { stage, enclosure, emitter, RoomTone } from './acoustics.js'
import { FestivalMusic } from './music.js'
import { ShopPA } from './announcements.js'
import { homeTime } from './hoist.js'

// [delay, Hz, duration, peak gain, optional end Hz]. Times in seconds.
const notes = {
  doors:   [[0,1320,.31,.033],[.14,988,.48,.029],[.15,1976,.24,.009]],
  coins:   [0,.152,.314].flatMap((d,i)=>[[d,1580+i*118,.186,.029],[d+.052,2370+i*77,.138,.014]]),
  insert:  [[.04,1792,.098,.024],[.064,2520,.077,.014],[.142,326,.095,.042,105],[.209,988,.14,.033],[.286,1480,.27,.028]],
  ratchet: [...Array.from({length:9},(_,i)=>[i*.088,356+27*i,.042,.034,123]),[.86,213,.136,.057,81],[1.016,290,.096,.025,112]],
  start:   [[0, 480, .064, .07, 152], [.012, 523, .105, .032]],
  lock:    [[0, 620, .055, .05, 265], [.013, 784, .135, .048]],
  drop:    [[0, 620, .055, .05, 265], [.013, 587, .2, .05, 294]],
  contact: [[0, 291, .124, .067, 114], [.008, 431, .091, .025, 315],
            [.037, 174, .132, .029]],
  press:   [[0, 161, .141, .039, 93], [.024, 247, .088, .014, 145]],
  crease:  [[0, 526, .066, .031, 318], [.018, 796, .045, .016, 539]],
  metal:   [[0, 338, .09, .049, 143], [.003, 986, .27, .035], [.008, 996, .196, .015],
            [.002, 1741, .13, .016], [.006, 2879, .065, .007]],
  skid:    [[0, 372, .071, .034, 636], [.021, 489, .053, .021, 335]],
  release: [[0, 158, .078, .048, 299], [.01, 611, .118, .009, 387]],
  brake:   [[.021, 312, .067, .026, 151], [.048, 544, .052, .009]],
  rail:    [[0, 223, .093, .052, 131], [.004, 728, .28, .021], [.006, 1192, .14, .009],
            [.013, 735, .23, .008]],
  slide:   [[0, 192, .11, .013, 123]],
  land:    [[0, 183, .18, .078, 86], [.004, 256, .24, .034],
            [.011, 393, .16, .021], [.078, 222, .096, .019, 143]],
  chute:   [[0, 167, .19, .018, 116]],
  unwrap:  [[0, 246, .103, .023, 132]],
  fold:    [[0, 292, .079, .025, 201], [.073, 273, .094, .018, 158]],
  seat:    [[0, 147, .115, .044, 96], [.072, 1318, .63, .019], [.17, 1568, .7, .013]],
  replay:  [[0, 207, .115, .026, 440], [.076, 294, .15, .029, 784]],
  prize:   [[0, 587, .29, .037], [.077, 784, .34, .038], [.162, 988, .39, .028],
            [.173, 392, .65, .042], [.177, 587, .57, .025], [.308, 784, .51, .021]],
  limit:   [[0, 355, .084, .075, 134], [.057, 303, .084, .043, 145]],
  close:   [[0, 315, .088, .05, 158], [.065, 458, .082, .053, 182]],
  clutch:  [[0, 204, .126, .059, 89], [.023, 533, .066, .023, 237]],
  ready:   [[0, 587, .15, .038], [.087, 784, .24, .044]],
  win:     [[0, 392, .31, .066], [.105, 523, .32, .062], [.21, 659, .35, .058],
            [.315, 784, .38, .055], [.51, 523, .72, .047], [.51, 880, .62, .035],
            [.54, 1047, .64, .042], [.68, 784, .54, .023]],
  reset:   [[0, 784, .12, .045], [.07, 659, .13, .046], [.14, 523, .2, .047]],
  view:    [[0, 494, .094, .037, 659]],
  select:  [[0, 659, .115, .041], [.06, 880, .16, .04]],
}

// Filtered noise [Hz, duration, peak gain, optional attack, optional end Hz].
const taps = {
  insert: [2930,.067,.09,.002,1420],
  start: [1650, .034, .155], lock: [2080, .027, .122], drop: [2080, .027, .122],
  contact: [1020, .136, .17, .003, 410], brake: [920, .092, .068, .021, 478],
  press: [530,.139,.089,.023,327], crease: [1870,.066,.104,.003,975],
  metal: [1480,.071,.12], skid: [1060,.11,.121,.018,1620], release: [790,.082,.079,.005,375],
  limit: [1090, .06, .175], close: [1480, .043, .125],
  clutch: [675, .076, .105, .002, 310],
  rail: [980, .075, .119], slide: [740, .33, .074, .055, 445],
  land: [565, .18, .2, .004], chute: [490, .48, .104, .138, 1040],
  replay: [380, .241, .061, .169, 1750],
  unwrap: [510,.38,.094,.064,1510], fold: [1430,.24,.072,.025,650], seat: [456,.164,.074,.005,381],
}
const cooldowns = { metal:.115, skid:.135, release:.14, contact: .17, press:.18, crease:.18, rail: .19, slide: .38, land: .21, chute: .47 }
const unit = n => Math.min(1, Math.max(0, n))

// Irregular ridges and loose fibres in a reusable strip of paper texture.
// Traversing it faster moves both the grain and the audible spectrum upward.
function paperSample(ctx, noise) {
  const buffer = ctx.createBuffer(1, 12000, 16000)
  const data = buffer.getChannelData(0), white = noise.getChannelData(0)
  let fine = 0, body = 0, ridges = 0
  for (let i = 0; i < data.length; i++) {
    const n = white[i % white.length]
    fine += .34 * (n - fine)
    body += .064 * (fine - body)
    ridges += .009 * (white[(i+577) % white.length] - ridges)
    data[i] = (fine - .67*body) * (.24 + unit(11*Math.abs(ridges)))
  }
  return buffer
}

// Use the impulse of an impact, or the speed of a slip, to excite the shell.
// The hard front stop sounds brighter and shorter than the sloping board.
function character(name, { impulse = 0, speed = 0, near, stop, outer }) {
  const reference = name === 'land' ? 7 : name === 'rail' ? .9 : name==='release' ? .057 : name==='skid' ? .11 : .43
  const impact = Math.sqrt(unit(impulse / reference))
  const slip = Math.sqrt(unit(speed / (name === 'chute' ? 4 : 1.6)))
  const energy = name === 'slide' || name === 'chute' ? slip : .83*impact + .17*slip
  const tube=name==='rail'||name==='metal'
  return {
    level: .43 + .81*energy,
    tone: stop ? 1.34 : tube ? (near ? .96 : 1.04)*(outer ? 1.13 : 1) : .94 + .12*energy,
    length: stop ? .68 : .78 + .32*energy,
    brightness: stop ? 1.7 : .68 + .72*energy,
  }
}
// Winding pitch, drive level, spin-up time constant, optional travel duration.
const drives = {
  x: [155, .073, .041], z: [143, .07, .047],
  down: [111, .064, .064], up: [143, .074, .075],
  close: [187, .055, .076, .52], home: [155, .067, .14, homeTime],
}

// The carriage can strain against a rod without lifting the carton. Closing
// is governed by horizontal resistance, raising by the hanging load.
export function motorLoad(g){
  const {squeeze,tension}=g.drive
  const pad=Math.max(...g.contactLoad,...g.railLoad)
  if(g.state==='close')return unit(.77*squeeze+.23*pad)
  if(g.state==='lift')return unit(.78*tension+.22*pad)
  return g.state==='down'?unit(pad):0
}

// Twelve shaft revolutions with eight commutator segments per revolution.
// The cyclic phase ripple and sidebands keep the gear mesh from sounding
// like a pure synth tone. All axes reuse this short, seamless mono sample.
function motorSample(ctx) {
  const buffer = ctx.createBuffer(1, 9600, 16000)
  const data = buffer.getChannelData(0)
  const { sin } = Math
  for (let i = 0; i < data.length; i++) {
    const t = 2 * Math.PI * i / data.length
    const shaft = 12*t + .017*sin(2*t) + .009*sin(5*t)
    const winding = 8*shaft + .069*sin(shaft)
    const teeth = 23*shaft + .13*sin(3*shaft)
    const mesh = .092*sin(teeth) + .045*sin(2*teeth) + .021*sin(3*teeth)
    data[i] = .1*sin(4*shaft) + .235*sin(winding) + .138*sin(2*winding) +
      .064*sin(3*winding) + (.85 + .3*sin(shaft) + .17*sin(2*shaft))*mesh
  }
  return buffer
}

function burst(ctx, output, time, length, peak, attack) {
  const amp = ctx.createGain()
  amp.gain.setValueAtTime(0, time)
  amp.gain.linearRampToValueAtTime(peak, time + attack)
  amp.gain.exponentialRampToValueAtTime(.0001, time + length)
  amp.connect(output)
  return amp
}

function friction(ctx, buffer, output, hz, endHz, length) {
  const source = ctx.createBufferSource()
  source.buffer = buffer
  const band = ctx.createBiquadFilter()
  band.type = 'bandpass'
  band.frequency.setValueAtTime(hz, ctx.currentTime)
  if (endHz) band.frequency.exponentialRampToValueAtTime(endHz, ctx.currentTime + length)
  band.Q.value = .85
  source.connect(band).connect(output)
  return source
}

export class ArcadeSound {
  enabled = true
  musicEnabled = true
  ambientEnabled = true
  location = 'hall'
  room = new RoomTone()
  pa = new ShopPA()
  yaw = 0
  x = 0
  z = 0
  hidden = false
  direction = null
  drive = null
  lastCue = {}

  // Call from a pointer or key gesture. Gameplay can continue without audio.
  unlock() {
    if (!this.enabled || this.hidden) return
    const Context = window.AudioContext || window.webkitAudioContext
    if (!Context) return
    if (!this.ctx || this.ctx.state === 'closed') {
      this.music?.stop()
      this.music = null
      this.room = new RoomTone()
      this.pa = new ShopPA()
      try {
        this.ctx = new Context({ latencyHint: 'interactive' })
      } catch {
        return
      }
      this.ctx.onstatechange = () => this.syncMusic()
      this.rub = this.drive = this.output = null
      this.lastCue = {}
      // Reuse fixed noise samples for the wheels and switches.
      this.noise = this.ctx.createBuffer(1, this.ctx.sampleRate, this.ctx.sampleRate)
      const samples = this.noise.getChannelData(0)
      let seed = 1
      for (let i = 0; i < samples.length; i++) {
        seed = (seed * 16807) % 2147483647
        samples[i] = seed / 1073741824 - 1
      }
    }
    if (!this.output) {
      this.output = this.ctx.createGain()
      this.output.connect(this.ctx.destination)
      this.mechanics = enclosure(this.ctx,this.output)
      this.environment(this.location)
    }
    if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {})
    this.syncMusic()
    if (this.direction && !this.drive) this.motor(this.direction,this.reviewRate)
  }

  environment(location, enabled=this.ambientEnabled) {
    this.ambientEnabled=enabled
    this.location=location
    if(this.ctx && this.output){
      const bus=enabled?this.output:null
      this.room.sync(this.ctx,bus,location)
      this.pa.sync(this.ctx,bus,location)
    }
  }

  listen(yaw,x,z) {
    this.yaw=yaw
    this.x=x
    this.z=z
    this.drive?.move(yaw,x,z)
  }

  syncMusic() {
    if (!this.output || !this.musicEnabled || this.ctx.state !== 'running') {
      this.music?.stop()
      return
    }
    this.music ??= new FestivalMusic(this.ctx)
    this.music.play(this.output)
  }

  setMusicEnabled(enabled) {
    this.musicEnabled = enabled
    this.syncMusic()
  }

  setEnabled(enabled) {
    if (this.enabled === enabled) return
    this.enabled = enabled
    this.syncOutput()
  }

  setHidden(hidden) {
    if (this.hidden === hidden) return
    this.hidden = hidden
    if (this.ctx) this.syncOutput()
  }

  syncOutput() {
    if (this.enabled && !this.hidden) {
      this.unlock()
    } else if (this.output) {
      this.room.sync(this.ctx,null,this.location)
      this.pa.sync(this.ctx,null,this.location)
      this.scrape(null)
      this.drive?.stop(true)
      this.drive = null
      this.music?.stop()
      // Leave scheduled notes muted even on an immediate unmute.
      this.output.gain.setTargetAtTime(0, this.ctx.currentTime, .005)
      this.output = null
    }
  }

  motor(direction,rate=0) {
    if (direction === this.direction && rate===this.reviewRate && this.drive) return
    this.direction = direction
    this.drive?.stop(!!this.reviewRate)
    this.reviewRate=rate
    this.drive = null
    const ctx = this.ctx
    if (!this.enabled || !this.output || !drives[direction]) return

    const [hz, level, rise, travel = 0] = drives[direction]
    const duration=travel/(rate||1), pitch=rate?Math.sqrt(rate):1
    const now = ctx.currentTime
    const volume = ctx.createGain()
    volume.gain.value = 0
    volume.gain.setTargetAtTime(rate?level*.59:level, now, rise * .62)
    const move=emitter(ctx,this.mechanics,volume,this.x,this.z)
    move(this.yaw)

    const rotor = ctx.createBufferSource()
    this.rotorBuffer ??= motorSample(ctx)
    rotor.buffer = this.rotorBuffer
    rotor.connect(volume)
    // A parallel, narrow band of the same winding sample resonates under
    // torque. Sharing its phase keeps the loaded sound tied to motor speed.
    const housing=ctx.createBiquadFilter(),strain=ctx.createGain()
    housing.type='bandpass'
    housing.frequency.value=hz*1.78*pitch
    housing.Q.value=2.1
    strain.gain.value=0
    rotor.connect(housing).connect(strain).connect(volume)
    const grit = ctx.createGain()
    grit.gain.value = .54
    grit.connect(volume)
    const wheels = friction(ctx, this.noise, grit, hz * 4.7)
    const sources = [rotor, wheels]
    // Jaw and homing servos decelerate before their end stops, even if the
    // machine then waits for the carton to settle. Manual axes coast on lift.
    const coast = now + duration * .69
    const end = now + duration
    if (duration) volume.gain.setTargetAtTime(0, end - .051, .023)
    for (const source of sources) {
      source.loop = true
      source.playbackRate.value = .38
      source.playbackRate.setTargetAtTime(hz*pitch / 160, now, rise)
      if (duration) source.playbackRate.setTargetAtTime(.37, coast, duration * .17)
      source.start(now)
      if (duration) source.stop(end + .082)
    }
    this.drive = {
      rotor, grit, strain, move, pressure: 0,
      stop: silent => {
        const t = ctx.currentTime
        if (duration && t >= end + .082) return
        const release = silent ? .006 : .029
        volume.gain.cancelScheduledValues(t)
        volume.gain.setTargetAtTime(0, t, release)
        for (const source of sources) {
          source.playbackRate.cancelScheduledValues(t)
          source.playbackRate.setTargetAtTime(.27, t, .048)
          source.stop(t + release * 6)
        }
        if (!silent && t - now > .065) this.cue('brake',{x:this.x,z:this.z,speed:1})
      },
    }
  }

  // Carton pressure bends the running motor pitch and raises brush noise.
  // Quantize before scheduling so tiny solver fluctuations cost no audio work.
  load(force) {
    const drive = this.drive
    if (!drive || !Number.isFinite(force)) return
    const pressure = Math.round(Math.max(0, Math.min(1, force)) * 16) / 16
    if (drive.pressure === pressure) return
    const t = this.ctx.currentTime
    const response = pressure > drive.pressure ? .023 : .069
    drive.pressure = pressure
    drive.rotor.detune?.setTargetAtTime(-285 * pressure, t, response)
    drive.grit.gain.setTargetAtTime(.54 + .83 * pressure, t, response)
    drive.strain.gain.setTargetAtTime(1.45 * pressure, t, response)
  }

  // One continuous voice follows slip and support load between discrete hits.
  // Each refresh extends a short fade and stop deadline, so no loop can run
  // indefinitely if a dialog or a suspended tab stops delivering frames.
  scrape(reading,position,rate=0) {
    if (!this.output) return
    const ctx = this.ctx, now = ctx.currentTime
    if (this.rub && now - this.rub.at > .26) this.rub = null
    if (this.rub && (!reading || this.rub.chute !== reading.chute)) {
      const { source, amp } = this.rub
      amp.gain.cancelScheduledValues(now)
      amp.gain.setTargetAtTime(0, now, .012)
      source.stop(now + .08)
      this.rub = null
    }
    if (!reading || (this.rub && now - this.rub.at < .034)) return
    const { force, speed, chute } = reading
    if (!(force > .08 && speed > .037)) return
    if (!this.rub) {
      const source = ctx.createBufferSource(), amp = ctx.createGain()
      this.paper ??= paperSample(ctx, this.noise)
      source.buffer = this.paper
      source.loop = true
      amp.gain.value = 0
      source.connect(amp)
      const move=emitter(ctx,this.mechanics,amp,0,0)
      source.start(now)
      this.rub = { source, amp, chute, move }
    }
    const { source, amp } = this.rub
    this.rub.move(this.yaw,position?.x,position?.z)
    this.rub.at = now
    const motion = Math.sqrt(unit(speed / (chute ? 5 : 1.7)))
    const load = Math.sqrt(unit(force / 15))
    const level = (.021 + .093*motion) * (.34 + .66*load)*(rate ? .65 : 1)
    const pitch=rate?Math.sqrt(rate):1
    source.playbackRate.setTargetAtTime(((chute ? .4 : .61) + .96*motion)*pitch, now, .038)
    amp.gain.cancelScheduledValues(now)
    amp.gain.setTargetAtTime(level, now, .023)
    amp.gain.setTargetAtTime(0, now + .094, .032)
    source.stop(now + .29)
  }

  cue(name, data, trim=1) {
    const ctx = this.ctx
    if (!this.enabled || !this.output || !notes[name]) return
    const now = ctx.currentTime
    if (cooldowns[name]) {
      if (now - (this.lastCue[name] ?? -1) < cooldowns[name]) return
      this.lastCue[name] = now
    }
    if (name === 'win' || name === 'prize') this.music?.duck()
    const { level:strength=1, tone=1, length:decay=1, brightness=1 } =
      data ? character(name,data) : {}
    const {pan,gain}=data?stage(this.yaw,data.x,data.z):{pan:0,gain:1}
    const level=strength*gain*trim
    let output=data?this.mechanics:this.output
    if (pan && ctx.createStereoPanner) {
      const stereo=ctx.createStereoPanner()
      stereo.pan.value=pan
      stereo.connect(output)
      output=stereo
    }
    if (taps[name]) {
      const [hz, duration, peak, attack = .001, endHz] = taps[name]
      const length = duration * decay
      const amp = burst(ctx, output, now, length, peak*level, attack)
      const tap = friction(ctx, this.noise, amp, hz*brightness, endHz && endHz*brightness, length)
      tap.start(now, 0, length)
    }
    for (const [delay, hz, duration, peak, slide] of notes[name]) {
      const t = now + delay
      const length = duration * decay
      const note = ctx.createOscillator()
      note.type = slide ? 'triangle' : 'sine'
      note.frequency.setValueAtTime(hz*tone, t)
      if (slide) note.frequency.exponentialRampToValueAtTime(slide*tone, t + length)
      // The two rewind sweeps swell toward their cut-off like reversed tape.
      const attack = name === 'replay' ? length * .79 : (slide ? .002 : .006)
      note.connect(burst(ctx, output, t, length, peak*level, attack))
      note.start(t)
      note.stop(t + length)
    }
  }
}
