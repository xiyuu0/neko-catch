// 燈下小路 · original 32-bar festival theme. A dash holds the last eighth note,
// a dot leaves space. Lowercase letters sing in the next octave.
const phrases = [
  'G-ABd-B.', 'e-d-B-AG', 'A-G-E.GA', 'd-B.A--.',
  'G-ABd-B.', 'e-dBedB.', 'G-A-B.A.', 'G---..D.',
  'B-ABd-e.', 'd--.ABd.', 'e-d-B-AG', 'A--.E.GA',
  'B-ABd-e.', 'd-B.AG-.', 'E-G-A.BA', 'G---....',
  'D.E.G-ED', 'B.A.G-E.', 'G-A-.GAB', 'd--...B.',
  'E-G.A-G.', 'B-A.G-E.', 'G.B.d-e.', 'd-BA....',
  'G-ABd-B.', 'e-d-B-AG', 'A-G-E.GA', 'd--.BAB.',
  'G-ABd-Bd', 'e--.d-B.', 'G.A.B.A.', 'G---....',
]
const pitches = { D: 62, E: 64, G: 67, A: 69, B: 71, d: 74, e: 76 }
const chords = ['GECDGECG', 'GDECGECD', 'EGCDCECD', 'GECDGEDG'].join('')
const strings = { G: [43, 50, 59], E: [40, 47, 55], C: [48, 55, 64], D: [50, 57, 64] }
const step = 30 / 100
const duration = phrases.length * 8 * step

function arrange() {
  const events = []
  phrases.forEach((melody, bar) => {
    const add = (tick, voice, midi, level, beats = 2.8) => {
      const time = (8 * bar + tick) * step + (tick % 2 === 1 ? .014 : 0)
      events.push({ time, voice, midi, level, length: beats * step })
    }
    const bridge = bar >= 16 && bar < 24
    const winds = ![2, 3, 6, 7, 10, 14, 16, 17, 20, 21, 26, 30].includes(bar)
    const [bass, fifth, high] = strings[chords[bar]]
    // Alternating sides of the street answer each other.
    for (let i = 0; i < melody.length; i++) {
      const pitch = pitches[melody[i]]
      if (!pitch) continue
      let hold = 1
      while (melody[i + hold] === '-') hold++
      if (winds) {
        add(i, 'flute', pitch, i % 2 ? .019 : .023, hold - .09)
        if (i === 0 && bar % 4 === 0) add(i, 'koto', pitch - 12, .019)
      } else {
        add(i, 'koto', pitch, i % 2 ? .027 : .033, hold + .67)
      }
    }
    add(0, 'low', bass, .036, 3.9)
    add(4, 'low', fifth, .027, 3.7)
    if (!bridge || bar % 2) {
      add(1.06, 'koto', high, .014)
      add(3, 'koto', fifth + 12, .011)
      add(5.05, 'koto', high, .015)
      if (bar % 4 === 3) add(6.5, 'koto', fifth + 12, .013)
    }
    add(0, 'taiko', 43, bridge ? .026 : .039)
    if (!bridge) {
      add(2, 'wood', 69, .019)
      add(4.03, 'taiko', 45, .028)
      add(6, 'wood', 72, .016)
      if (bar % 2 === 0) add(3.5, 'wood', 65, .009)
    }
    if (bar % 8 === 7) {
      add(5, 'taiko', 47, .022)
      add(6, 'taiko', 45, .028)
      add(7.5, 'wood', 67, .016)
    }
  })
  return events.sort((a, b) => a.time - b.time)
}

const score = arrange()

// Synthesize a small bank once. AudioBuffer playback handles transposition,
// so playing the melody needs no JS work per audio frame.
function makeBank(ctx) {
  const rate = 22050
  const tau = 2 * Math.PI
  const { sin, exp } = Math
  let seed = 18
  function sample(seconds, wave) {
    const buffer = ctx.createBuffer(1, Math.ceil(seconds * rate), rate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < data.length; i++) {
      seed = seed * 16807 % 2147483647
      data[i] = wave(i / rate, seed / 1073741824 - 1)
    }
    return buffer
  }

  const string = sample(1.7, (t, n) => {
    const p = tau * 261.626 * (t + .00037 * (1 - exp(-45*t)))
    return (1 - exp(-650*t)) * (
      .6 * sin(p) * exp(-4.3*t) + .23 * sin(2.003*p) * exp(-6*t) +
      .14 * sin(3.01*p) * exp(-8*t) + .12 * sin(5.047*p) * exp(-16*t) +
      .16 * n * exp(-93*t))
  })
  let phase = 0
  let air = 0
  const flute = sample(2.05, (t, n) => {
    const swell = 1 - exp(-7*t)
    const vibrato = sin(tau * 5.1 * t) * swell
    phase += tau * 440 / rate * (1 - .026 * exp(-51*t) + .0035 * vibrato)
    air += .42 * (n - air)
    return (1 - exp(-95*t)) * (.96 + .04*vibrato) * (
      .68 * sin(phase) + .13 * sin(2*phase) + .05 * sin(3*phase) +
      air * (.055 + .21 * exp(-33*t)))
  })
  const drum = sample(.62, (t, n) => {
    const p = tau * (85*t + 1.55 * (1 - exp(-46*t)))
    return (.7 * sin(p) * exp(-11*t) + .32 * sin(1.62*p) * exp(-20*t) +
      .18 * sin(3.3*p) * exp(-38*t) + .32 * n * exp(-120*t))
  })
  const wood = sample(.17, (t, n) =>
    .57 * sin(tau*736*t) * exp(-49*t) + .34 * sin(tau*1250*t) * exp(-77*t) + .24*n*exp(-170*t))
  return {
    // Sample, root MIDI pitch, stereo position.
    low: [string, 60, -.18], koto: [string, 60, .28], flute: [flute, 69, -.14],
    taiko: [drum, 43, 0], wood: [wood, 69, -.36],
  }
}

export class FestivalMusic {
  offset = 0
  voices = new Set()

  constructor(ctx) {
    this.ctx = ctx
    this.bank = makeBank(ctx)
  }

  play(output) {
    if (this.bus) return
    const ctx = this.ctx
    this.bus = ctx.createGain()
    this.bus.gain.value = 0
    this.bus.gain.setTargetAtTime(1, ctx.currentTime, .065)
    this.bus.connect(output)
    this.mix = ctx.createGain()
    this.mix.connect(this.bus)
    // Two short reflections give the flute space without a convolution reverb.
    for (const [seconds, level] of [[.079, .115], [.45, .086]]) {
      const delay = ctx.createDelay()
      delay.delayTime.value = seconds
      const echo = ctx.createGain()
      echo.gain.value = level
      this.mix.connect(delay).connect(echo).connect(this.bus)
    }
    this.channels = {}
    for (const [name, [, , position]] of Object.entries(this.bank)) {
      const channel = ctx.createStereoPanner?.()
      if (channel) {
        channel.pan.value = position
        channel.connect(this.mix)
      }
      this.channels[name] = channel || this.mix
    }
    this.origin = ctx.currentTime + .055 - this.offset
    this.index = score.findIndex(event => event.time >= this.offset)
    if (this.index < 0) {
      this.index = 0
      this.origin += duration
    }
    this.schedule()
    this.timer = setInterval(() => this.schedule(), 120)
  }

  schedule() {
    const ctx = this.ctx
    const now = ctx.currentTime
    if (!this.bus) return
    // The audio clock owns the beat. Skip stale notes after a long render stall.
    if (now - this.origin > duration) {
      this.origin += Math.floor((now - this.origin) / duration) * duration
      this.index = 0
    }
    while (this.origin + score[this.index].time < now + .48) {
      const event = score[this.index++]
      const t = this.origin + event.time
      if (this.index === score.length) {
        this.index = 0
        this.origin += duration
      }
      if (t < now) continue
      const [buffer, root] = this.bank[event.voice]
      const source = ctx.createBufferSource()
      source.buffer = buffer
      source.playbackRate.value = 2 ** ((event.midi - root) / 12)
      const volume = ctx.createGain()
      volume.gain.setValueAtTime(event.level, t)
      volume.gain.setValueAtTime(event.level, t + event.length - .085)
      volume.gain.linearRampToValueAtTime(0, t + event.length)
      source.connect(volume).connect(this.channels[event.voice])
      this.voices.add(source)
      source.onended = () => this.voices.delete(source)
      source.start(t)
      source.stop(t + event.length)
    }
  }

  duck() {
    if (!this.bus) return
    const now = this.ctx.currentTime
    this.bus.gain.cancelScheduledValues(now)
    this.bus.gain.setTargetAtTime(.26, now, .035)
    this.bus.gain.setTargetAtTime(1, now + 1, .24)
  }

  stop() {
    if (!this.bus) return
    clearInterval(this.timer)
    const now = this.ctx.currentTime
    this.offset = (now - this.origin + duration) % duration
    this.bus.gain.cancelScheduledValues(now)
    this.bus.gain.setTargetAtTime(0, now, .007)
    for (const source of this.voices) source.stop(now + .045)
    this.voices.clear()
    this.bus = this.mix = this.channels = null
  }
}
