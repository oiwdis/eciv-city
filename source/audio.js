// ECIV CITY • all waveforms and arrangements are synthesized locally.
export const stations = Object.freeze(['Off', 'Goldwake FM', 'Violet Kiln', 'Dusk Relay'])

const turn = 2 * Math.PI
const { sin, exp, abs, min, max, pow, random } = Math
const clamp = v => min(1, max(0, +v || 0))
const ratio = semitones => pow(2, semitones / 12)
const tempo = [0, 104, 118, 84]

// First note of each voicing is the bass. The other notes are passed to the
// rhythm player and to the arpeggiator. An empty lead step sustains the groove.
const voicings = [
  [],
  [
    [45, 60, 64, 67, 71], [38, 60, 64, 66, 69],
    [43, 59, 62, 66, 69], [40, 59, 62, 64, 67],
    [45, 60, 64, 67, 71], [38, 60, 64, 66, 69],
    [43, 59, 62, 66, 69], [40, 59, 62, 65, 68]
  ],
  [
    [42, 57, 61, 64, 68], [42, 57, 61, 64, 69],
    [38, 57, 61, 64, 66], [38, 57, 61, 64, 69],
    [45, 57, 61, 64, 71], [40, 56, 59, 64, 68],
    [47, 57, 61, 62, 66], [37, 56, 59, 65, 68]
  ],
  [
    [36, 58, 62, 63, 67], [41, 60, 63, 67, 68],
    [46, 58, 62, 65, 68], [39, 58, 62, 65, 67],
    [44, 60, 63, 67, 70], [41, 60, 63, 67, 68],
    [38, 60, 62, 65, 68], [43, 59, 62, 65, 68]
  ]
]
const leads = [
  [],
  [
    {2:76,5:74,7:71,10:72,14:67}, {1:69,4:76,7:74,13:69,15:71},
    {0:74,3:78,6:81,11:78}, {2:76,5:74,10:71},
    {2:76,5:74,7:71,10:72,14:76}, {1:78,4:81,7:78,11:76},
    {0:74,4:71,7:69,10:67}, {1:68,6:71,11:77,14:76}
  ],
  [
    {0:73,6:69,10:68}, {0:64,8:68,12:69},
    {0:73,6:69,10:66}, {4:64,8:61},
    {0:76,4:73,10:71}, {0:68,6:66,12:64},
    {0:69,6:68,10:66}, {0:65,8:68,12:73}
  ],
  [
    {3:79,6:75,9:74,14:70}, {2:72,8:67},
    {1:68,6:70,12:74}, {0:75,7:74,11:70},
    {3:79,6:75,9:72,14:70}, {2:68,8:67,13:65},
    {1:68,6:72,12:74}, {0:71,7:68,11:67}
  ]
]
const intervals = {
  step:.13, punch:.08, bat:.1, smg:.047, pistol:.065, rifle:.054,
  shotgun:.16, hit:.09, skid:.16, horn:.45, crash:.17, alarm:1.1,
  splash:.16, glass:.14, crack:.055, hydrant:.48, doorbell:.22, thunder:2, explosion:.12, reload:.18, wanted:.35
}
const ui = new Set(['hover','back','notice','click','pay','success','phone','fail','pickup','wanted'])

export class Sound {
  constructor() {
    this.level = .75
    this.last = Object.create(null)
    this.station = 0
    this.tick = 0
    this.prevSpeed = 0
  }

  start() {
    if (!this.c) {
      const Context = globalThis.AudioContext || globalThis.webkitAudioContext
      if (!Context) return
      this.c = new Context()
      this._build()
    }
    if (this.c.state !== 'running') this.c.resume().catch(() => {})
  }

  volume(n) {
    this.level = clamp(n)
    if (this.master) this._target(this.master.gain, document.hidden ? 0 : this.level, .018)
  }

  _target(param, to, lag = .045) {
    param.setTargetAtTime(to, this.c.currentTime, lag)
  }

  _gain(out, level) {
    const n = this.c.createGain()
    n.gain.value = level
    n.connect(out)
    return n
  }

  _filter(out, type, freq, q) {
    const f = this.c.createBiquadFilter()
    f.type = type
    f.frequency.value = freq
    f.Q.value = q
    f.connect(out)
    return f
  }

  _osc(out, type, freq) {
    const o = this.c.createOscillator()
    if (typeof type === 'string') o.type = type
    else o.setPeriodicWave(type)
    o.frequency.value = freq
    o.connect(out)
    return o
  }

  // A compact mono sample bank. One-shot sources reference the same PCM.
  _bank() {
    const rate = 24000
    const buffers = {}
    let seed = 63199
    const noise = () => {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
      return seed / 2147483648 - 1
    }
    const make = (name, seconds, pitch, fn) => {
      const n = Math.floor(rate * seconds)
      const clip = this.c.createBuffer(1, n, rate)
      const data = clip.getChannelData(0)
      const radians = turn * 440 * ratio(pitch - 69)
      for (let i = 0; i < n; i++) {
        const t = i / rate
        data[i] = fn(t, t * radians) * min(1, (n - i) / 128)
      }
      buffers[name] = { clip, pitch }
    }
    make('air', 5.13, 0, noise)
    make('gull', .76, 72, t => {
      const a = turn*(1310*t - 336*t*t - 3.2*(1-exp(-83*t))) + .39*sin(64*t)
      return min(1,t*23) * (1-t/.76)**1.2 * (.69*sin(a+.35*sin(a)) + .12*sin(3.02*a) + .056*noise())
    })
    make('rotor', 2, 0, t => {
      const beat = .5+.5*sin(turn*16*t+.21*sin(Math.PI*t))
      const throb = .42*sin(turn*69*t)+.29*sin(turn*145.5*t)
      return (.23+.77*beat*beat) * (throb+.37*noise())
    })
    make('kick', .5, 0, t => {
      const thump = sin(turn * (49 * t + 2.4 * (1 - exp(-44*t))))
      return .9 * exp(-9*t) * thump + .13 * noise() * exp(-340*t)
    })
    let prev = 0
    const hiss = () => {
      const a = noise()
      const h = (a - prev) * .5
      prev = a
      return h
    }
    make('snare', .37, 0, t =>
      .54 * exp(-25*t) * sin(turn * (175*t + .45*(1 - exp(-95*t)))) +
      .7 * noise() * exp(-17*t) * (t > .018 || (t * 270) % 1 < .6 ? 1 : .4))
    make('hat', .31, 0, t => hiss() * exp(-19*t))
    make('rim', .13, 0, t => exp(-60*t) * (.54*sin(turn*471*t) + .32*sin(turn*782*t) + .2*noise()))
    make('bass', 1.15, 40, (t, x) =>
      (.64*sin(x) + .23*sin(x*2) + .16*exp(-8*t)*sin(x*3)) * exp(-1.9*t))
    make('keys', 2.1, 64, (t, x) =>
      .65 * exp(-1.8*t) * sin(x + (1.5*exp(-9*t) + .22)*sin(2.004*x)) +
      .18 * exp(-5*t) * sin(x*3.002))
    make('pluck', 1.4, 72, (t, x) =>
      exp(-4.9*t) * (.5*sin(x) + .28*sin(2.002*x) + exp(-6*t)*(.16*sin(3*x) + .13*sin(5*x))))
    make('pad', 3.6, 60, (t, x) =>
      min(1,t*9) * exp(-.42*t) * (.35*sin(x) + .34*sin(1.003*x+.25*sin(26*t)) +
        .2*sin(2.002*x) + .095*sin(2.995*x)))
    make('lead', 1.5, 72, (t, x) => {
      const a = x + .08 * sin(30*t)
      return min(1,t*48) * exp(-1.9*t) * (.54*sin(a) + .25*sin(1.996*a) + .15*sin(3*a))
    })
    // An individual shard has non-harmonic resonances. Playing this short
    // shared sample at several rates gives the shower its changing timbre.
    make('tinkle',.326,0,t=>.29*noise()*exp(-210*t)+
      .41*sin(turn*2071*t)*exp(-18*t)+.23*sin(turn*3549*t)*exp(-22*t)+
      .16*sin(turn*5249*t)*exp(-28*t)+.09*sin(turn*6811*t)*exp(-46*t))
    return buffers
  }

  _build() {
    const c = this.c
    const limiter = c.createDynamicsCompressor()
    limiter.threshold.value = -11
    limiter.knee.value = 9
    limiter.ratio.value = 5
    limiter.attack.value = .004
    limiter.release.value = .16
    limiter.connect(c.destination)
    this.master = this._gain(limiter, this.level)
    this.world = this._gain(this.master, 1)
    this.bank = this._bank()
    // Only spatial effects feed the room. Keep UI, radio and exterior beds dry.
    this.effects = this._gain(this.world,1)
    const send = this._gain(this.world,0),reverb=c.createConvolver()
    const ir=c.createBuffer(2,Math.ceil(c.sampleRate*.78),c.sampleRate)
    let seed=7143
    for(let ch=0;ch<2;ch++){
      const a=ir.getChannelData(ch)
      for(let i=0;i<a.length;i++){
        const t=i/c.sampleRate
        seed=(Math.imul(seed,1664525)+1013904223)>>>0
        a[i]=t>.026?.035*(seed/2147483648-1)*exp(-8*t):0
      }
      for(const [delay,energy] of [[.012,.68],[.021,-.45],[.037,.32],[.052,.27]])
        a[Math.floor(c.sampleRate*(delay+ch*.0013))]+=energy
    }
    reverb.buffer=ir
    this.effects.connect(this._filter(reverb,'lowpass',4750,.4));reverb.connect(send)
    this.roomSend=send.gain
    document.addEventListener('visibilitychange', () => this.volume(this.level))

    // Reflections without feedback. Each radio has a separate volume envelope.
    this.radios = [null]
    for (let i = 1; i < 4; i++) {
      const out = this._gain(this.world, 0)
      const melody = this._gain(out, 1)
      const echo = c.createDelay(1)
      echo.delayTime.value = 45 / tempo[i]
      melody.connect(echo)
      echo.connect(this._filter(this._gain(out, .21), 'lowpass', 3300, .42))
      this.radios.push({out, melody})
    }
    const wind = (freq, q, rate, type='bandpass') => {
      const gain = this._gain(this.world, 0)
      const source = c.createBufferSource()
      source.buffer = this.bank.air.clip
      source.loop = true
      source.playbackRate.value = rate
      source.connect(this._filter(gain, type, freq, q))
      source.start(0, random()*4)
      return gain.gain
    }
    this.breeze = wind(525,.45,.91)
    this.surf = wind(1560,.55,.78)
    this.rain = wind(4200,.74,1.06)
    this.rumble = wind(215,.83,.53,'lowpass')
    this.road = wind(1020,.63,.71)
    this.traffic = wind(173,.58,.84)
    this.tires = wind(1350,.46,1.23)
    this.engineGain = this._gain(this.world, 0)
    const motor = c.createPeriodicWave(new Float32Array(11),
      new Float32Array([0,.73,.3,.09,.26,.065,.13,.045,.068,.021,.032]))
    this.motor = this._osc(this.engineGain, motor, 49)
    this.motor2 = this._osc(this._gain(this.engineGain,.38), 'triangle', 100)
    this.motor.start()
    this.motor2.start()
    this.alert = this._gain(this.world,0)
    this.wail = this._osc(this.alert, 'sine', 710)
    this.wail2 = this._osc(this._gain(this.alert,.14), 'sine', 1420)
    this.wail.start()
    this.wail2.start()
    this.nextControl = -1
    this.nextBird = 3.2
  }

  // Fade both ends of a voice and retire its source on the audio clock.
  _play(src, out, at, gain, length, attack=.002, tail=.012, impulse=false, offset=0) {
    const env = this._gain(out, 0)
    const v = env.gain
    attack = min(attack, length * .48)
    const end = at + length
    v.setValueAtTime(0, at)
    v.linearRampToValueAtTime(gain, at + attack)
    if (impulse) v.exponentialRampToValueAtTime(.00001, end)
    else {
      v.setValueAtTime(gain, max(at + attack, end - tail))
      v.linearRampToValueAtTime(0, end)
    }
    src.connect(env)
    if (offset > 0) src.start(at, offset)
    else src.start(at)
    src.stop(end + .002)
  }

  _note(out, name, pitch, time, gain, length, rate=1, pan=0) {
    const sample = this.bank[name]
    const src = this.c.createBufferSource()
    src.buffer = sample.clip
    const speed = ratio(pitch - sample.pitch) * rate
    src.playbackRate.value = speed
    let dest = out
    if (pan && this.c.createStereoPanner) {
      dest = this.c.createStereoPanner()
      dest.pan.value = pan
      dest.connect(out)
    }
    this._play(src, dest, time, gain, min(length, src.buffer.duration / speed),
      name === 'kick' ? .0004 : .002, min(length * .35, .12))
  }

  // Dispatch a sixteenth ahead of the playhead. All swing and offsets use
  // audio time so long frames do not change the tempo or squeeze beats.
  _pattern(channel, tick, t, step) {
    const {out, melody} = this.radios[channel]
    const beat = tick % 16
    const bar = Math.floor(tick / 16) % 16
    const line = bar % 8
    const chord = voicings[channel][line]
    const lead = leads[channel][line][beat]
    const lift = bar >= 8
    const fill = line === 7 && beat >= 12
    const swing = (beat % 2) * ([0,.105,.01,.21][channel]) * step
    t += swing
    const drum = (name, gain, len=.4, speed=1, pan=0) => this._note(out,name,0,t,gain,len,speed,pan)
    const bass = (shift, len, gain=.17) => this._note(out,'bass',chord[0]+shift,t,gain,step*len)
    const stack = (name, gain, len, delay=.004) => {
      for (let k=1; k<chord.length; k++) {
        this._note(out,name,chord[k],t+delay*k,gain,len*step,1,(k-2.5)*.32)
      }
    }
    if (channel === 1) {
      if ([0,6,10].includes(beat) || (bar%2 && beat===13)) drum('kick', .22)
      if (beat%8 === 4) drum('snare', .116, .32, 1.12)
      if (beat%2 === 0 || fill || beat===7) drum('hat',beat%4===2?.086:.044,beat===14?.19:.057,1.19,.27)
      if (beat===3 || beat===11) drum('rim',.058,.11,1.2,-.3)
      if (beat===0 || beat===10) bass(0,2.55)
      if (beat===3 || beat===13) bass(12,1.1,.115)
      if (beat===6) bass(7,1.65)
      if (beat===15 && bar%2) bass(-1, .79, .1)
      if ([2,5,9,14].includes(beat)) stack('keys', beat===5?.042:.052, beat===9?2:.94)
      if (lift && beat===0) stack('pad', .024, 13)
      if (lead) this._note(melody, 'pluck', lead,t,.124,step*3,1,-.12)
    } else if (channel === 2) {
      if (beat%4===0 && !(fill && lift)) drum('kick',.238,.45,.94)
      if (beat%8===4 || (fill && beat%2===1)) drum('snare',fill?.07:.137,.37,.89)
      if (beat%2===0 || lift) drum('hat',beat%4===2?.088:.039,beat%4===2?.19:.045,.97,-.21)
      if (beat%2===0) bass(beat===6 || beat===14 ? 12 : 0,1.69,beat%4?.178:.131)
      if (beat===0) stack('pad',.057,15.9)
      if (lift || beat%2===1) {
        const k = [1,3,2,4,3,2,1,3][beat%8]
        this._note(melody,'pluck',chord[k]+12,t,lift?.048:.036,step*1.3,1,beat%2?.38:-.38)
      }
      if (lead) this._note(melody,'lead',lead,t,.112,step*4.7)
    } else {
      if ([0,7,10].includes(beat) || (beat===3 && bar%2)) drum('kick',.26,.43,.88)
      if (beat%8===4) {
        drum('snare',.106,.33,.81)
        drum('rim',.083,.2,.89,-.23)
      }
      if (beat===9 || fill) drum('rim',.045,.08,1.34,.34)
      if (beat%2===0 || beat===5 || beat===15) drum('hat',beat%4===2?.065:.038,beat===6?.24:.058,.86,.32)
      if (beat===0) bass(0,5.4,.19)
      if (beat===7) bass(7,1.7,.14)
      if (beat===10) bass(0,3.6,.174)
      if (beat===14 && lift) bass(12,1.7,.11)
      if (beat===0 || beat===6 || beat===11) stack('keys',beat===0?.061:.045,beat===0?5:3,.011)
      if (lead && (lift || ![1,3].includes(line))) this._note(melody,'keys',lead,t,.112,step*3.6,.998,-.24)
      if (lift && beat===2) stack('pad',.036,12)
    }
  }

  _radio(n, now) {
    if (n !== this.station) {
      if (this.station) this._target(this.radios[this.station].out.gain,0,.024)
      this.station = n
      if (n) {
        this._target(this.radios[n].out.gain,.89,.042)
        this.next = now + .026
        this.tick = 0
      }
    }
    if (!n) return
    const step = 15 / tempo[n]
    if (this.next < now) {
      const missed = Math.ceil((now - this.next) / step)
      this.tick += missed
      this.next += missed * step
    }
    while (this.next < now + .2) {
      this._pattern(n, this.tick++, this.next, step)
      this.next += step
    }
  }

  _district(id,t,night) {
    if(this.districtId!==id){this.districtId=id;this.cue=t+.74}
    if(t<this.cue)return
    const pan=random()*1.24-.62
    const tone=(hz,end,level,len,delay=0,type='sine')=>{
      const n=this.c.createOscillator(),time=t+delay+.02
      n.type=type;n.frequency.setValueAtTime(hz,time);n.frequency.exponentialRampToValueAtTime(end,time+len)
      const bus=this.c.createStereoPanner()
      bus.pan.value=pan;bus.connect(this.world)
      this._play(n,bus,time,level,len,min(.15,len*.23),min(.22,len*.25))
    }
    this.cue=t+5+random()*8
    if(id==='swamp'||id==='country'){
      const f=(id==='swamp'?3170:2160)+random()*168
      for(let i=0;i<5;i++)tone(f,f*1.045,.005,.058,i*.093)
      if(id==='swamp')tone(223,142,.012,.25,.67,'triangle')
      this.cue=t+1.5+random()*2.5
    }else if(id==='port'){
      for(const h of [1,1.037,2,2.43,3])tone(86*h,83*h,.049/h,1.81,0,'triangle')
      this.cue+=8
    }else if(id==='airport'){
      for(const h of [1,2,3])tone(212*h,71*h,.022/h,3,.03*h,'triangle')
    }else if(id==='keys'||id==='suburbs'){
      for(let i=0;i<3;i++)tone(1230+220*i,2310-140*i,.016,.145,.172*i)
    }else if(id==='rough'){
      for(let i=0;i<5;i++)tone(i===3?105:82,61,.049,.19,i*.4,'triangle')
    }else{
      for(let i=0;i<(night>.5?10:6);i++){
        const k=151+random()*214
        tone(k,k*(.9+random()*.46),.01,.24,.15*i,'triangle')
        tone(k*2,k*2.14,.007,.204,.15*i)
      }
      if(id==='downtown')for(const f of [376,441])tone(f,f*.99,.013,.38,1.45,'triangle')
    }
  }

  update(dt, {district='beach',cyclone=false,speed=0, vehicle, siren=0, storm=0, station=0, paused=false, beach=0, night=0, helicopter=0, room=null, street=0, passing=0, wet=0}={}) {
    if (!this.c || this.c.state !== 'running') return
    const t = this.c.currentTime
    if (paused !== this.paused) {
      this.paused = paused
      this._target(this.world.gain, paused ? 0 : 1, .035)
      this.nextControl = -1
    }
    if (paused) return
    const channel = vehicle && stations[station|0] ? station|0 : 0
    this._radio(channel,t)
    if (t < this.nextControl) return
    this.nextControl = t+.026
    const enclosed=room!==null,open=enclosed?.22:1
    this._target(this.roomSend, !enclosed?0:room==='garage'||room==='warehouse'?.46:room==='apartment'||room==='villa'?.14:.27,.115)
    if(!enclosed&&storm<.72)this._district(district,t,night)
    if(district==='keys')beach=.84
    else if(district==='swamp')beach=.11
    if(vehicle==='heli'||vehicle==='airboat'||vehicle==='plane')helicopter=max(helicopter,vehicle==='heli'?.93:.44)
    const hum=open*(.77+.23*sin(t*.47))*(1-.48*night)
    this._target(this.traffic,hum*(street*.054+passing*.16),.21)
    this._target(this.tires,open*passing*(.023+.09*wet),.088)
    const v = min(85,abs(+speed || 0))
    const fast = clamp(v/37)
    const bike = vehicle==='bike', boat = vehicle==='boat'||vehicle==='airboat'||vehicle==='plane'||vehicle==='heli'
    const gear = boat ? 0 : min(4, Math.floor(v/11))
    const rpm = (bike ? 70 : boat ? 37 : vehicle==='van'||vehicle==='pickup'?31:vehicle==='sport'?49:40) + (bike ? 9.4 : boat ? 2.65 : 5.4) * (v - gear*7.3)
    const rev = clamp((v - this.prevSpeed)*2.5)
    this.prevSpeed = v
    this._target(this.motor.frequency, rpm + .9*sin(t*12),.082)
    this._target(this.motor2.frequency, 1.993*rpm,.091)
    this._target(this.engineGain.gain, vehicle ? .055 + .062*fast + .045*rev : 0,.108)
    this._target(this.road, vehicle ? (boat?.167:.081)*fast : 0,.123)
    const pitch = 835 + 225*sin(4.74*t + .45*sin(t*2))
    this._target(this.wail.frequency,pitch,.028)
    this._target(this.wail2.frequency,pitch*2.008,.031)
    this._target(this.alert.gain,.062*clamp(siren),.14)
    if (helicopter && !this.rotor) {
      this.rotor = this._gain(this.world,0)
      this.rotorLoop = this.c.createBufferSource()
      this.rotorLoop.buffer = this.bank.rotor.clip
      this.rotorLoop.loop = true
      this.rotorLoop.connect(this._filter(this.rotor,'lowpass',1390,.76))
      this.rotorLoop.start()
    }
    if (this.rotor) {
      this._target(this.rotor.gain,.24*clamp(helicopter),.21)
      this._target(this.rotorLoop.playbackRate,(vehicle==='plane'?1.65:vehicle==='airboat'?1.32:1)+.027*sin(t*.75),.08)
    }
    const gust = .78 + .17*sin(1.03*t)+.05*sin(3.45*t)
    const surf = .54+.38*sin(.73*t+.8*sin(.54*t))
    this._target(this.breeze, (open*(.023+(cyclone?.173:.037)*clamp(storm)))*gust*(1-.28*clamp(night)),.37)
    this._target(this.surf, open*.098*surf*clamp(beach),.24)
    this._target(this.rain, open*.061*gust*clamp(storm),.29)
    this._target(this.rumble, .162*clamp(storm),.45)
    if (!enclosed && t>this.nextBird && beach>.4 && !vehicle && night<.48 && storm<.5) {
      const pan = random()*1.25-.625, gain = .028*clamp(beach), pitch = 70+random()*4
      this._note(this.world,'gull',pitch,t+.01,gain,.76,1,pan)
      this._note(this.world,'gull',pitch+.64,t+.68,gain*.71,.46,1,pan*.86)
      this.nextBird = t+14+random()*21
    }
  }

  // Short, pitched syllables, each with two moving resonances. Route them to
  // the master so they remain intelligible during a paused conversation.
  voice(seed=1, mood='friendly'){
    const c=this.c
    if(!c||c.state!=='running'||!this.master)return
    const t=c.currentTime+.004
    if(t-this.last.speech<.11)return
    this.last.speech=t
    const k=(seed>>>0)%17
    const low=mood==='angry',high=mood==='scared'
    const notes=low?[1.22,.98,.74]:high?[1.13,1.45,1.38,1.1]:[.96,1.14,1.03,.91]
    let when=t
    for(const [i,ratio] of notes.entries()){
      const len=low?.109:high?.073:.09+(i===notes.length-1?.058:0)
      const f=(119+5.7*k)*ratio*(high?1.39:low?.88:1)
      const src=c.createOscillator()
      src.type='sawtooth'
      src.frequency.setValueAtTime(f,when)
      src.frequency.exponentialRampToValueAtTime(f*(i%2?.88:1.17),when+len)
      const f1=410+(i*177+k*51)%404
      const formant=this._filter(this.master,'bandpass',f1,2.1)
      formant.frequency.setValueAtTime(f1,when)
      formant.frequency.exponentialRampToValueAtTime(f1*.87,when+len)
      const presence=this._filter(this._gain(this.master,.46),'bandpass',1250+(k*199+i*372)%1190,2.65)
      // Split the common envelope rather than starting two oscillators.
      const mouth=this._gain(formant,1);mouth.connect(presence)
      this._play(src,mouth,when,high?.21:.18,len,.013,.034)
      when+=len+.014+(i===1?.028:0)
    }
  }

  fx(name, amount=1, surface='stone') {
    if (!this.c || this.c.state !== 'running') return
    const c = this.c, t = c.currentTime + .004
    const power = min(1.3, max(0, +amount || 0))
    if (!power || t - this.last[name] < (intervals[name] || .036)) return
    this.last[name] = t
    const out = ui.has(name) ? this.master : this.effects
    const bend = .955 + random()*.09
    const tone = (a,b,g,len,delay=0,type='sine',sustain=false) => {
      const when = t + delay
      const o = c.createOscillator()
      o.type = type
      o.frequency.setValueAtTime(a,when)
      if (a !== b) o.frequency.exponentialRampToValueAtTime(b,when + len * .71)
      this._play(o,out,when,power*g,len,.004,.026,!sustain)
    }
    const burst = (a,b,g,len,delay=0,q=.68,attack=.002) => {
      const src = c.createBufferSource()
      src.buffer = this.bank.air.clip
      const when = t + delay
      const filter = c.createBiquadFilter()
      filter.type = 'bandpass'
      filter.frequency.setValueAtTime(a*bend,when)
      filter.frequency.exponentialRampToValueAtTime(b*bend,when+len*.74)
      filter.Q.value = q
      filter.connect(out)
      this._play(src,filter,when,g*power,len,attack,.005,true,random()*(4.9-len))
    }
    const chime = (notes, delay=.072, level=.17, len=.53) => {
      notes.forEach((n,i) => this._note(out,'pluck',n,t+delay*i,power*level,len))
    }
    switch (name) {
      case 'step': {
        const toe=.043+.021*random()
        if(surface==='sand'||surface==='grass'){
          burst(372,812,.18,.17,0,.68,.021)
          burst(2460,1310,surface==='grass'?.105:.063,.18,toe,.47,.024)
          tone(78,43,.042,.094)
        }else if(surface==='boards'){
          tone(171*bend,108,.106,.191)
          tone(323*bend,259,.044,.115,toe)
          burst(987,441,.12,.116)
          burst(2510,1020,.042,.09,toe)
        }else if(surface==='tile'){
          burst(1350,811,.19,.108,0,1.52)
          tone(219*bend,153,.079,.107)
          burst(3960,1320,.069,.079,toe)
        }else{
          burst(810,270,.16,.18,0,1.1)
          burst(1850,1200,.044,.12,toe)
          tone(114*bend,58,.089,.14)
          if(surface==='wet'){
            burst(3660,830,.153,.14,.016,.49)
            burst(1680,3760,.126,.115,toe,.44,.023)
          }
        }
        break
      }
      case 'jump':
        burst(310,930,.21,.32,0,.77,.05)
        tone(138,81,.1,.16)
        break
      case 'punch': case 'bat': case 'hit':
        burst(1200,330,.32,.28)
        tone(name==='bat'?255:155,45,.32,.29)
        if (name==='bat') tone(582,381,.15,.24,.01,'triangle')
        if (name==='hit') burst(230,92,.38,.46,.04)
        break
      case 'pistol': case 'smg': case 'shotgun': case 'rifle': {
        // Each action has a different spectral envelope and tail.
        const [air,body,bass,length,level] = {
          pistol:[5880,1460,267,.32,.52], smg:[3760,1800,308,.19,.381],
          rifle:[4780,960,188,.417,.587], shotgun:[2910,708,122,.681,.642]
        }[name]
        burst(air,1160,level,.105)
        burst(body,170,level*1.33,length,0,.4)
        tone(bass*bend,40,level*.69,length*.76)
        burst(1650,490,.12,length,.078)
        if (name!=='smg') burst(1200,320,.09,length,.167)
        if (name==='rifle') burst(3340,600,.162,.113,.037)
        if (name==='shotgun') tone(154,51,.151,.256,.069)
        this._note(out,'tinkle',0,t+.438,power*.059,.138,bend)
        break
      }
      case 'reload':
        for (const [d,f] of [[.134,1840],[.331,880],[.784,2640],[1.041,1640]]) {
          burst(f,f*.7,.23,.108,d,1.3)
          tone(f*.42,f*.3,.093,.092,d,'triangle')
        }
        break
      case 'crack':
        burst(7400,2300,.43,.103)
        tone(1060*bend,849,.156,.137)
        this._note(out,'tinkle',0,t+.014,power*.144,.21,bend)
        break
      case 'glass':
        burst(5900,1760,.44,.6)
        burst(1600,460,.29,.26,0,.74)
        burst(7400,4300,.23,.57,.095,.67,.052)
        tone(540*bend,267,.17,.19)
        for(let k=0;k<24;k++){
          const delay=.004+1.32*((k+random())/24)**2
          const strength=.065+.085*(1-delay/1.4)
          this._note(out,'tinkle',0,t+delay,power*strength,.39,.68+random()*.78,random()*.96-.48)
        }
        break
      case 'doorbell':
        tone(658,658,.122,.86)
        tone(1974,1974,.049,.33)
        tone(494,494,.142,1.39,.25)
        tone(1482,1482,.056,.55,.25)
        break
      case 'hydrant':
        burst(2860,1900,.25,1.87,0,.49,.08)
        burst(580,456,.16,1.72,0,.79,.14)
        break
      case 'metal':
        burst(3780,1700,.18,.18)
        tone(1620*bend,1440,.089,.39)
        tone(921*bend,892,.077,.46)
        break
      case 'splinter':
        burst(1880,850,.22,.22)
        tone(309*bend,146,.097,.17)
        break
      case 'crash':
        burst(1700,210,.74,.58)
        burst(3500,1100,.37,.3,.061)
        tone(142,33,.46,.47)
        tone(485,149,.17,.43,.04,'triangle')
        break
      case 'explosion':
        burst(3930,211,.71,.85)
        burst(466,86,1.48,2.1,.02,.48)
        tone(137,29,.72,1.45)
        burst(736,115,.68,1.4,.255,.6,.04)
        break
      case 'thunder':
        burst(1170,130,.31,.79)
        burst(170,49,1.38,3.58,.09,.58,.184)
        burst(265,71,1.09,2.76,.79,.84,.21)
        tone(68,34,.25,2.48,.15)
        break
      case 'horn':
        tone(362*bend,362*bend,.084,.32,0,'sawtooth',true)
        tone(446*bend,446*bend,.078,.305,.012,'triangle',true)
        break
      case 'alarm':
        for (let i=0;i<6;i++) tone(856,1034,.092,.187,.32*i,'triangle',true)
        break
      case 'pickup': chime([76,81,85],.059); break
      case 'pay': chime([76,88],.078); break
      case 'phone': chime([81,78],.082,.15); break
      case 'hover': tone(672,765,.047,.046); break
      case 'back': tone(588,372,.086,.12); tone(392,330,.047,.11,.04); break
      case 'notice': tone(660,660,.082,.13); tone(990,990,.073,.18,.08); break
      case 'click': tone(881,745,.093,.074); tone(1320,1320,.044,.08,.034); break
      case 'success':
        chime([64,69,73,76,83,85],.084,.235,.96)
        this._note(out,'pad',57,t,.24,1.49)
        this._note(out,'pad',64,t+.25,.19,1.2)
        break
      case 'fail':
        chime([67,63,62,60,55],.136,.22,.73)
        tone(98,49,.21,1.74,0,'triangle')
        break
      case 'wanted':
        tone(485,965,.114,.179,0,'triangle',true)
        tone(773,472,.123,.221,.165,'triangle',true)
        break
      case 'enter': case 'exit':
        burst(1530,630,.21,.16)
        tone(143,63,.25,.269,name==='enter'?.152:.034)
        burst(447,175,.36,.33,name==='enter'?.139:.023)
        break
      case 'splash':
        burst(2540,760,.39,.75,0,.48,.034)
        burst(628,112,.43,.48)
        break
      case 'skid':
        burst(1220,720,.43,.67,0,2.4,.035)
        tone(894*bend,447,.083,.45,0,'triangle')
        break
    }
  }
}
