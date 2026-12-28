// After Rain • Meridian Causeway
// Fixed time-step, track-space simulation. s is centre-line distance, x positive
// right. Angles use THREE's convention (positive yaw turns left). Units are SI.
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const follow = (v, to, rate, dt) => v + (to - v) * -Math.expm1(-rate * dt);
const EDGE = 6.34, WIDTH = 2.12, LENGTH = 4.68;
const pilots = ['YOU', 'YARA', 'SOL', 'KAITO', 'NIMA', 'REI'];

// Garage choices. All the indices below map directly to the saved build.
// The options are sidegrades rather than a sequence of upgrades.
export const tuning = {
  engine: ['Factory', 'Twin turbo', 'High torque'],
  trans: ['Sport', 'Close ratio', 'Long ratio'],
  tyres: ['All weather', 'Full wet', 'Semi-slick'],
  suspension: ['Adaptive', 'Compliant', 'Track'],
  brakes: ['Standard', 'Race pads', 'Progressive'],
  differential: ['Balanced', 'Traction', 'Drift'],
  bottle: ['Standard', 'Burst', 'Endurance']
};

export const hints = {
  engine: 'Twin turbos pull hardest at speed. High torque favours launches.',
  trans: 'Short gears punch out of corners. Longer gears raise top speed.',
  tyres: 'Wet tyres cut through water. Semi-slicks reward the dry inside line.',
  suspension: 'Soft damping settles slides. Track springs sharpen turn-in.',
  brakes: 'Race pads bite late and hard. Progressive pads help turn under braking.',
  differential: 'Traction keeps the rear planted. Drift adds rotation and boost recovery.',
  bottle: 'Burst spends charge in a short kick. Endurance gives a longer push.'
};

// Add percentage-point changes before converting to multipliers. Corner grip,
// low-speed torque and high-speed drag remain independent. A build is copied
// into a race, so changing the garage cannot affect a lap already underway.
const parts = {
  model: [
    {},
    { torque: -4, top: 6, turn: -7, stop: -4, wake: 20, hit: 7, grip: -1 },
    { torque: 6, top: -5, turn: 8, stop: 5, grip: 1, hit: -7 }
  ],
  kit: [{}, { torque: 4, turn: 4, grip: -1 }, { grip: 2, torque: -3, top: -2 }],
  wing: [{}, { grip: 1, top: -1, slide: -5 }, { grip: 3, top: -3, slide: -14, turn: -4 }],
  ride: [{}, { top: 1, turn: 3, water: 15 }, { top: 2, turn: 5, water: 35, stop: -3 }],
  engine: [{}, { torque: -7, top: 6, hit: 5 }, { torque: 12, top: -4, hit: -4 }],
  trans: [{}, { torque: 9, top: -5, turn: 3 }, { torque: -8, top: 5, turn: -2 }],
  tyres: [{}, { water: -48, grip: 1, apex: -38, top: -2 }, { water: 42, grip: -1, apex: 65, turn: 4 }],
  suspension: [{}, { turn: -9, settle: 11, water: -21, stop: 4 }, { turn: 10, settle: -7, water: 17, stop: -3 }],
  brakes: [{}, { stop: 11, biteTurn: -26, turn: -3 }, { stop: -7, biteTurn: 24, turn: 4 }],
  differential: [{}, { slide: -27, grip: 2, harvest: -28, turn: -5 }, { slide: 19, grip: -2, harvest: 35, turn: 7 }],
  bottle: [{}, { hit: 32, burn: 43 }, { hit: -23, burn: -29 }]
};

function setup(build) {
  const t = { torque: 0, top: 0, grip: 0, turn: 0, stop: 0, biteTurn: 0,
    slide: 0, settle: 0, hit: 0, burn: 0, wake: 0, water: 0, apex: 0, harvest: 0 };
  for (const key of Object.keys(parts)) {
    const i = +build?.[key];
    if (i !== 1 && i !== 2) continue;
    const spec = parts[key][i];
    for (const stat of Object.keys(spec)) t[stat] += spec[stat];
  }
  for (const k of Object.keys(t)) t[k] = 1 + t[k] / 100;
  return t;
}

// Garage indices are dimensionless. Power weights launch and terminal speed,
// Boost weights instantaneous thrust more than duration and recharge.
export function ratings(build = {}) {
  const t = setup(build);
  const rate = n => clamp(Math.round(n), 1, 100);
  return {
    Power: rate(77 + 48 * (t.torque - 1) + 108 * (t.top - 1)),
    Grip: rate(78 + 167 * (t.grip - 1) - 10 * (t.water - 1) + 8 * (t.apex - 1)),
    Agility: rate(74 + 69 * (t.turn - 1) + 10 * (t.slide - 1) + 8 * (t.biteTurn - 1)),
    Boost: rate(79 + 47 * (t.hit - 1) - 13 * (t.burn - 1) + 12 * (t.harvest - 1) + 9 * (t.wake - 1)),
    Braking: rate(79 + 85 * (t.stop - 1))
  };
}

// Build a forward-looking velocity envelope from lateral grip. Work backwards
// twice around the loop to propagate braking distances across the finish line.
function anticipate(route, t) {
  const n = Math.ceil(route.lengthM), limit = new Float32Array(n);
  for (let i = 0; i < n; ++i) {
    const c = Math.abs(route(i).curve);
    limit[i] = Math.min(80 * t.top, Math.sqrt(24 * t.grip / Math.max(.0001, c)));
  }
  for (let i = 2 * n - 1; i >= 0; --i) {
    const j = i % n;
    limit[j] = Math.min(limit[j], Math.sqrt(limit[(j + 1) % n] ** 2 + 2 * 15 * t.stop));
  }
  return s => limit[Math.floor((s + n) % n)];
}

function spawn(id, route, build) {
  const model = id ? id % 3 : (+build?.model === 1 || +build?.model === 2 ? +build.model : 0);
  const tune = setup(id ? { model } : build);
  return {
    id, model, tune, limit: anticipate(route, tune), name: pilots[id], s: id * 6.4, x: id % 2 ? 2.35 : -2.35,
    yaw: 0, speed: 0, lateral: 0, steer: 0, slip: 0, braking: false,
    boost: false, drift: false, nitro: id ? .53 : .82, place: 6 - id,
    finish: null, draft: 0, near: 0, impact: 0, chain: 0, line: 0, charge: '',
    target: 0, decision: 0, flank: id % 2 ? 1 : -1,
    burst: 0, cooldown: 1.8 + id * .5, rubbing: 0, angleOfAttack: 0, previous: id * 6.4, lastPass: -10,
    pace: [1, .933, .955, .971, .982, .997][id]
  };
}

export class Race {
  constructor(route, assist = 'sport', build = {}) {
    this.route = route;
    this.assist = assist;
    this.cars = pilots.map((_, i) => spawn(i, route, build));
    this.limit = this.cars[0].limit;
    this.time = 0;
  }

  // Each rival chooses a racing line, commits to a side to pass, and yields
  // space to overlapping drivers. Decisions are staggered at about 8 Hz.
  plan(a, limit, turn) {
    const line = a.line * .82 + Math.sin(a.s / 93 + a.id * 1.8) * 1.1;
    let target = line, leader, nearest = Infinity;
    for (const b of this.cars) {
      const ds = b.s - a.s;
      if (ds >= 3 && ds < nearest && ds < 11 + Math.max(0, a.speed - b.speed) * 1.25 &&
          Math.abs(b.x - a.x) < 3.3) {
        leader = b;
        nearest = ds;
      }
    }
    if (leader) {
      if (Math.abs(a.x - leader.x) > .65) a.flank = Math.sign(a.x - leader.x);
      if (Math.abs(leader.x + a.flank * 3.2) > 5.4) a.flank *= -1;
      target = leader.x + a.flank * 3.2;
    }
    for (const b of this.cars) {
      if (b === a || Math.abs(b.s - a.s) > 6.5) continue;
      const dx = b.x - a.x;
      if (dx > 0) target = Math.min(target, b.x - 2.7);
      else target = Math.max(target, b.x + 2.7);
    }
    // Don't cut across the grid immediately after launch.
    a.target = clamp(this.time < 1.15 ? a.x : target, -5.45, 5.45);
    if (a.nitro > .29 && a.cooldown <= 0 && limit > a.speed + 2 &&
        Math.abs(turn) < .0048 && (!leader || nearest > 8)) {
      a.burst = .85 + .17 * a.id;
      a.cooldown = 6.1 + .4 * a.id;
    }
    a.decision += .118 + .003 * a.id;
  }

  move(a, dt, input) {
    const bot = a.id !== 0, pro = !bot && this.assist === 'pro';
    const road = this.route(a.s), v = a.speed, t = a.tune;
    const turn = this.route(a.s + Math.max(9, v * .49)).curve;
    const k = road.curve, cap = a.limit(a.s + v * .15);
    a.line = clamp(-turn * 440, -4, 4);
    a.near = Math.max(0, a.near - dt);
    a.impact = Math.max(0, a.impact - dt * 3.4);
    a.rubbing = Math.max(0, a.rubbing - dt);
    a.decision -= dt;
    a.cooldown -= dt;
    a.burst -= dt;
    if (bot && a.decision <= 0) this.plan(a, cap, turn);

    let wake = 0, obstruction = Infinity;
    for (const b of this.cars) {
      const gap = b.s - a.s, offset = Math.abs(b.x - a.x);
      if (gap <= 0 || gap > 36) continue;
      wake = Math.max(wake, clamp((36 - gap) / 24) * clamp((2.6 - offset) / 1.7));
      if (bot && offset < 2.15 && gap < 9)
        obstruction = Math.min(obstruction, b.speed + (gap - 6.2) * 2.4);
    }
    a.draft = follow(a.draft, v > 17 ? wake : 0, 5, dt);
    const steer = bot ? clamp((a.target - a.x) * .53 - a.lateral * .115 - k * 128, -1, 1)
                      : clamp(input.steer || 0, -1, 1);
    a.steer = follow(a.steer, steer, (bot ? 9 : 14) * t.turn, dt);

    const brake = !bot && !!input.brake;
    a.drift = !brake && v > 17 && (bot ? Math.abs(k) > .009 && Math.abs(a.steer) > .34 :
      !!input.drift && (Math.abs(a.steer) > .13 || Math.abs(k) > .002));
    a.boost = !brake && !a.drift && (bot ? a.burst > 0 : !!input.boost) &&
      a.nitro > (a.boost ? 0 : .055);
    const driftSide = a.drift ? (Math.abs(a.steer) > .13 ? Math.sign(a.steer) : -Math.sign(k)) : 0;
    a.slip = follow(a.slip, -driftSide * t.slide * (.19 + .14 * Math.abs(a.steer)), a.drift ? 5 : 7 * t.settle, dt);

    // The swept inside line carries more grip. Sport trims speed in advance;
    // Pro leaves most of the braking and counter-steering to the driver.
    const apex = clamp(-a.x * k * 38, -1, 1);
    // A narrow flooded shoulder bleeds speed. Rail riding never saves time.
    const water = clamp((Math.abs(a.x) - 5.25) / .98);
    const grip = clamp(1 + .046 * t.apex * apex - .024 * t.water * clamp((Math.abs(a.x) - 4) / 2), .87, 1.08);
    const target = Math.min(obstruction, cap * grip * a.pace * (pro ? 1.107 : 1) +
      (a.boost ? 9 * t.hit : 0));
    const power = 12.4 * t.torque * a.pace * (1 - (v / (81 * t.top)) ** 2) +
      a.draft * 2.6 * t.wake + (a.boost ? 11.5 * t.hit : 0);
    const acc = (brake ? -22 * t.stop : Math.min(power, Math.max(-19 * t.stop, (target - v) * 6))) -
      water * water * v * .177 * t.water;
    a.braking = acc < -4;
    a.speed = clamp(v + dt * (acc - (road.pitch || 0) * 9.81 - (a.drift ? 1.5 : 0)), 0, 93);

    // Tyres return the velocity vector to the road tangent. Residual lateral
    // acceleration pushes a fast car wide. Release steering to settle in lane.
    const traction = clamp(a.speed / 15);
    const wide = k * v * v * (pro ? .41 : .195) + Math.sign(k) * Math.max(0, Math.abs(k) * v * v - 27 * grip * t.grip) * .65;
    const shoulder = Math.max(0, Math.abs(a.x) - 4.6);
    const centering = (pro ? .28 : .73) * a.x + Math.sign(a.x) * shoulder ** 2 * (pro ? 1 : 3.6);
    const steeringForce = (a.drift ? 22 : 26) * a.steer * t.turn *
      (a.braking ? t.biteTurn : 1) + driftSide * 4.8 * t.slide;
    const lateralAcc = (steeringForce * traction + wide - centering * traction) -
      a.lateral * (a.drift ? 2.35 : 4.1) * t.settle;
    a.lateral = clamp(a.lateral + lateralAcc * dt, -10 * traction, 10 * traction);
    a.x += a.lateral * dt;
    a.angleOfAttack = -Math.atan2(a.lateral, Math.max(a.speed, 15));
    a.yaw = a.angleOfAttack + a.slip - a.steer * .023 * traction;
    // A car on the outside travels farther for the same centre-line advance.
    const advance = a.speed * Math.cos(a.angleOfAttack) * (1 - .14 * Math.abs(a.slip)) /
      clamp(1 + k * a.x, .82, 1.18);
    a.s += advance * dt;
    a.nitro = clamp(a.nitro + dt * (a.boost ? -.269 * t.burn : .005 + .086 * a.draft * t.wake + (a.drift ? .152 * t.harvest : 0)));
    a.charge = a.near > 0 ? 'NEAR MISS' : a.drift ? 'DRIFT' : a.draft > .35 && !a.boost ? 'DRAFT' : '';
  }

  rail(a) {
    if (Math.abs(a.x) <= EDGE) return;
    const side = Math.sign(a.x);
    a.x = side * EDGE;
    if (a.lateral * side <= 0) return;
    if (!a.rubbing) {
      a.impact = clamp(.24 + Math.abs(a.lateral) * .10);
      a.speed *= 1 - .16 * a.impact;
      a.chain = 0;
    }
    a.rubbing = .3;
    a.lateral = -side * Math.abs(a.lateral) * .26;
  }

  step(dt, input = {}) {
    this.time += dt;
    const field = this.cars;
    for (const a of field) {
      a.previous = a.s;
      this.move(a, dt, input);
    }
    // Solve pair contacts along the axis of least penetration. Presence in
    // the slipstream does not forbid passing, even at a rail.
    for (let i = 0; i < field.length; i++) {
      const a = field[i];
      for (let j = i + 1; j < field.length; j++) {
        const b = field[j], ds = b.s - a.s, dx = b.x - a.x;
        const side = WIDTH - Math.abs(dx), nose = LENGTH - Math.abs(ds);
        if (a.id === 0 && ds <= 0 && b.previous > a.previous && this.time - b.lastPass > 3 &&
            a.speed > 25 && side < -.035 && side > -.93 && !b.rubbing && !a.rubbing) {
          a.chain++;
          a.near = 1.2;
          a.nitro = Math.min(1, a.nitro + .16);
          b.lastPass = this.time;
        }
        if (nose <= 0 || side <= 0) continue;
        if (nose <= side) {
          const front = ds >= 0 ? b : a, rear = front === b ? a : b;
          const delta = Math.max(0, rear.speed - front.speed);
          rear.s -= nose;
          rear.speed -= delta * .79;
          front.speed += delta * .26;
          if (delta > 2) rear.impact = front.impact = clamp(delta * .052);
        } else {
          const sign = Math.sign(dx) || 1;
          const impulse = Math.max(0, sign * (a.lateral - b.lateral)) * .62;
          a.x -= sign * side / 2;
          b.x += sign * side / 2;
          a.lateral -= sign * impulse;
          b.lateral += sign * impulse;
          if (impulse > .9) a.impact = b.impact = clamp(impulse * .17);
        }
        a.rubbing = b.rubbing = .45;
      }
      this.rail(a);
      if (a.finish === null && a.s >= this.route.lengthM)
        a.finish = this.time - dt * (a.s - this.route.lengthM) / (a.s - a.previous);
    }
    for (const a of field) {
      let rank = 1;
      for (const b of field) {
        if (a.finish !== null ? b.finish !== null && (b.finish < a.finish || (b.finish === a.finish && b.id < a.id))
          : b.finish !== null || b.s > a.s || (b.s === a.s && b.id < a.id))
          rank++;
      }
      a.place = rank;
    }
  }
}
