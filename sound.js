// After Rain • Stereo combustion, transmission, tyres and passing traffic.
// Web Audio synthesis only. No fetched recordings, samples or music.
const clamp = (v, min = 0, max = 1) => Math.max(min, Math.min(max, v));
const ease = (param, value, now, time = .045) => param.setTargetAtTime(value, now, time);
const engines = [
  // Revolutions per minute, cylinder count, bank irregularity and induction tone.
  { idle: 1260, red: 8950, cylinders: 10, uneven: .035, intake: 1.08 }, // Nivalis
  { idle: 940,  red: 7330, cylinders: 8,  uneven: .22,  intake: .78 },  // Vesper
  { idle: 1450, red: 9600, cylinders: 6,  uneven: .015, intake: 1.26 }  // Rook
];
const shifts = [0, 19, 31, 43, 55, 67, 80, 100];

// A cycle comprises two crank revolutions. Sum individual exhaust pulses in
// the frequency domain. Alternating banks and unequal pipe lengths leave a
// lower, irregular growl beneath the main firing frequency.
function combustion(c, model) {
  const { cylinders: n, uneven } = model;
  const real = new Float32Array(65), imag = new Float32Array(65);
  for (let h = 1; h < real.length; h++) {
    const body = .8 / (1 + (h / 10) ** 1.5) + 2.2 * Math.exp(-((h - 2) ** 2) / 4);
    for (let j = 0; j < n; j++) {
      const phase = 2 * Math.PI * h * (j + uneven * Math.sin(2.32 * j)) / n;
      const amp = (.74 + .29 * (j % 2) + .28 * Math.sin(1.62 * j + 1)) * body;
      real[h] += amp * Math.cos(phase);
      imag[h] -= amp * Math.sin(phase);
    }
    if (h === 2 || h === 3) imag[h] += n * .34;
  }
  return c.createPeriodicWave(real, imag);
}

export class Motor {
  constructor() {
    this.muted = false;
    this.active = false;
    this.context = null;
  }

  // Construct only inside a user gesture. A muted launch is valid even on
  // devices which disallow Web Audio or interrupt output during phone calls.
  unlock() {
    if (this.muted) return;
    try {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return;
      if (!this.context) this.init(new Audio({ latencyHint: 'interactive' }));
      this.wake();
      if (!this.active) this.sleep(2200);
    } catch {
      this.context?.close().catch(() => {});
      this.context = null;
    }
  }

  wake() {
    const c = this.context;
    clearTimeout(this.idle);
    if (c && (c.state === 'suspended' || c.state === 'interrupted') && !this.resuming) {
      this.resuming = Promise.resolve(c.resume()).catch(() => {}).finally(() => { this.resuming = null; });
    }
  }

  sleep(delay) {
    clearTimeout(this.idle);
    this.idle = setTimeout(() => {
      const c = this.context;
      if (c && !this.active && c.state === 'running') c.suspend().catch(() => {});
    }, delay);
  }

  init(c) {
    this.context = c;
    const master = c.createDynamicsCompressor();
    master.threshold.value = -14;
    master.knee.value = 9;
    master.ratio.value = 8;
    master.attack.value = .004;
    master.release.value = .18;
    master.connect(c.destination);
    const gain = (to, value = 0) => {
      const node = c.createGain();
      node.gain.value = value;
      node.connect(to);
      return node;
    };
    const output = this.output = gain(master, 1);
    const bus = this.bus = gain(output);
    const buffer = this.noise = c.createBuffer(2, Math.ceil(c.sampleRate * 2.8), c.sampleRate);
    let state = 99837;
    for (let side = 0; side < 2; side++) {
      const data = buffer.getChannelData(side);
      for (let i = 0; i < data.length; i++) {
        state = Math.imul(1664525, state) + 1013904223 | 0;
        data[i] = state / 2147483648;
      }
    }
    const shapes = engines.map(m => combustion(c, m));
    const voice = (shape, type, hz, q, offset = 0) => {
      const amp = gain(bus);
      const filter = c.createBiquadFilter();
      filter.type = type;
      filter.frequency.value = hz;
      filter.Q.value = q;
      filter.connect(amp);
      let src;
      if (shape === null) {
        src = c.createBufferSource();
        src.buffer = buffer;
        src.loop = true;
        src.start(0, offset);
      } else {
        src = c.createOscillator();
        src.frequency.value = 40;
        if (typeof shape === 'string') src.type = shape;
        else src.setPeriodicWave(shape);
        src.start();
      }
      src.connect(filter);
      return { src, gain: amp.gain, tone: filter.frequency, amp, filter };
    };
    this.shapes = shapes;
    this.exhaust = voice(shapes[0], 'lowpass', 940, .1);
    this.intake = voice('triangle', 'lowpass', 850, 0);
    this.induction = voice(null, 'bandpass', 460, 1.4, .16);
    this.air = voice(null, 'lowpass', 620, -.5, .71);
    this.spray = voice(null, 'bandpass', 3400, 1.1, 1.3);
    this.slip = voice(null, 'bandpass', 1580, 8, 1.8);
    this.jet = voice(null, 'bandpass', 1680, 1, 2.1);
    this.rivals = Array.from({ length: 5 }, (_, i) => {
      const v = voice(shapes[(i+1)%3], 'lowpass', 1200, .3);
      if (c.createStereoPanner) {
        const pan = c.createStereoPanner();
        v.amp.disconnect();
        v.amp.connect(pan);
        pan.connect(bus);
        v.pan = pan.pan;
      }
      return v;
    });
    this.model = -1;
    // A hidden tab can stop requesting animation frames immediately. Silence
    // the mix here without waiting for the next render or physics update.
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && this.active) this.quiet();
    });
  }

  mute(on) {
    this.muted = !!on;
    const c = this.context;
    if (!c) return;
    const now = c.currentTime;
    this.output.gain.cancelScheduledValues(now);
    ease(this.output.gain, on ? 0 : 1, now, .009);
    if (on) this.quiet();
    else { this.wake(); if (!this.active) this.sleep(2200); }
  }

  quiet() {
    this.active = false;
    const now = this.context.currentTime;
    this.bus.gain.cancelScheduledValues(now);
    ease(this.bus.gain, 0, now, .022);
    this.sleep(850);
  }

  // Very short bursts of filtered air, using a fresh offset for each transient.
  pulse(hz, end, duration, level, q = 1.2, to = this.bus) {
    const c = this.context, now = c.currentTime;
    const src = c.createBufferSource(), filter = c.createBiquadFilter(), amp = c.createGain();
    src.buffer = this.noise;
    filter.type = 'bandpass';
    filter.Q.value = q;
    filter.frequency.setValueAtTime(hz, now);
    filter.frequency.exponentialRampToValueAtTime(end, now + duration);
    amp.gain.setValueAtTime(0, now);
    amp.gain.linearRampToValueAtTime(level, now + .005);
    amp.gain.exponentialRampToValueAtTime(.0001, now + duration);
    src.connect(filter);
    filter.connect(amp);
    amp.connect(to);
    src.start(now, now % 1.9);
    src.stop(now + duration);
  }

  cue(name) {
    if (this.muted || !this.context) return;
    this.wake();
    const hit = (...p) => this.pulse(...p, this.output);
    if (name === 'tick') hit(3000, 760, .12, .48, 5);
    if (name === 'go') {
      hit(620, 75, .36, .97, 2);
      hit(3900, 880, .23, .29, 1.2);
    }
    if (name === 'finish') {
      hit(200, 4100, .58, .50, .62);
      hit(1550, 120, .7, .57, 1.45);
    }
    if (name === 'ui') hit(5100, 1230, .067, .23, 2);
    if (!this.active) this.sleep(1150);
  }

  update(cars, build, dt, active) {
    const c = this.context;
    if (!c || this.muted) return;
    if (!active || !cars?.[0] || document.hidden) {
      if (this.active) this.quiet();
      return;
    }
    const p = cars[0], v = p.speed, now = c.currentTime;
    const model = +build?.model || 0, spec = engines[model] || engines[0];
    if (!this.active || model !== this.model) {
      this.wake();
      this.active = true;
      this.model = model;
      this.exhaust.src.setPeriodicWave(this.shapes[model] || this.shapes[0]);
      this.gear = 1;
      this.speed = v;
      this.gas = .8;
      this.impact = 0;
      this.shift = 0;
      this.boost = false;
      ease(this.bus.gain, 1, now, .078);
    }
    dt = clamp(dt || .016, .001, .15);
    const gearSpeed = v * ([1, 1.105, .917][build?.trans] || 1);
    let gear = this.gear;
    while (gear < 7 && gearSpeed > shifts[gear]) gear++;
    while (gear > 1 && gearSpeed < shifts[gear-1] - 4) gear--;
    if (gear !== this.gear) {
      this.shift = .13;
      if (gear > this.gear) {
        this.pulse(310, 74, .13, .48);
        if (+build?.engine === 1) this.pulse(5200, 1300, .22, .14);
      } else this.pulse(650, 190, .09, .21);
      this.gear = gear;
    }
    this.shift = Math.max(0, this.shift - dt);
    const cut = clamp(this.shift * 10);
    const accel = (v - this.speed) / dt;
    this.speed = v;
    this.gas += ((p.braking ? .06 : clamp(.54 + accel * .056, .15)) - this.gas) * (1 - Math.exp(-dt*12));
    const load = this.gas * (1 - cut * .74);
    const rpm = spec.idle + (spec.red - spec.idle) *
      clamp(.15 * load + .842 * gearSpeed / shifts[gear] + (p.drift ? .16 : 0), 0, 1.035);
    const rev = rpm / 120 * (1 + .0039 * Math.sin(now * 43) + .0021 * Math.sin(now * 93));
    const motion = clamp(v / 79), wet = clamp((Math.abs(p.x) - 4.6) * .45);
    const wastegate = +build?.engine === 1 ? 1.5 : .92;
    ease(this.exhaust.src.frequency, rev, now, .048);
    ease(this.exhaust.tone, 510 + load * 1180 + rev * 6, now);
    ease(this.exhaust.gain, (.114 + load * .119) * (+build?.engine === 2 ? 1.11 : 1), now, .019);
    ease(this.intake.src.frequency, rev * 2 * spec.intake, now, .041);
    ease(this.intake.gain, .028 + load * .032, now);
    ease(this.induction.tone, 310 + rev * 7, now);
    ease(this.induction.gain, .029 + load * .09 * wastegate, now);
    ease(this.air.tone, 265 + motion * 480, now);
    ease(this.air.gain, .24 * motion ** 1.7, now, .14);
    ease(this.spray.tone, 1900 + motion * 2300, now);
    ease(this.spray.gain, (.060 + wet * .062 + (p.drift ? .04 : 0)) * motion, now);
    ease(this.slip.tone, 950 + Math.abs(p.slip || 0) * 1520 + 60 * Math.sin(64 * now), now);
    ease(this.slip.gain, clamp(v / 30) * (p.drift ? .235 : p.braking ? .062 : 0), now, .06);
    ease(this.jet.tone, 750 + motion * 1850, now);
    ease(this.jet.gain, p.boost ? .168 : 0, now, .074);
    if (p.boost && !this.boost) this.pulse(460, 3900, .32, .46, 1);
    if (!p.boost && this.boost) this.pulse(2800, 640, .24, .19);
    this.boost = p.boost;
    if (p.impact > this.impact + .17) {
      this.pulse(280, 61, .27, 1.2 * p.impact, 1);
      this.pulse(3200, 450, .16, .38 * p.impact, 1);
    }
    this.impact = p.impact || 0;
    for (let i = 0; i < this.rivals.length; i++) {
      const a = cars[i+1], sound = this.rivals[i];
      const ds = a ? a.s - p.s : 100;
      if (!a || Math.abs(ds) > 58) {
        if (!sound.far) ease(sound.gain, 0, now, .14);
        sound.far = true;
        continue;
      }
      sound.far = false;
      const dx = a.x - p.x, distance = Math.hypot(ds, dx, 1.2);
      // Radial velocity changes sign at closest approach. Smooth panning
      // through this point rather than swapping channels as positions cross.
      const away = ((a.speed - v) * ds + ((a.lateral || 0) - (p.lateral || 0)) * dx) / distance;
      const doppler = clamp(343 / (343 + away), .76, 1.33);
      const unit = engines[(i+1)%3];
      const g = shifts.findIndex(s => s > a.speed);
      const pitch = unit.idle + (unit.red - unit.idle) * (.08 + .9 * a.speed / (shifts[g] || 100));
      ease(sound.src.frequency, pitch * doppler / 120, now, .065);
      ease(sound.gain, (a.boost ? .121 : .089) / (1 + (distance / 8.8) ** 2), now, .072);
      ease(sound.tone, 530 + 1400 / (1 + distance * .16), now, .10);
      if (sound.pan) ease(sound.pan, clamp(dx / distance, -.89, .89), now, .053);
    }
  }
}
