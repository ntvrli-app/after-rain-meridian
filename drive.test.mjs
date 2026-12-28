/* Run with node --test drive.test.mjs. No rendering context or network needed. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Race, ratings, tuning, hints } from './drive.js';
import { route } from './route.js';

const dt = 1 / 120;

function lap(mode = 'sport', style = 'idle', build = {}) {
  let input = {}, width = 0, drafts = 0, drifts = 0, passes = 0;
  const race = new Race(route, mode, build), p = race.cars[0];
  for (let frame = 0; frame < 120 * 110 && !p.finish; frame++) {
    // Approximate a digital player changing input no more often than 5 Hz.
    if (frame % 24 === 0) {
      const gap = p.line - p.x - .25 * p.lateral;
      const steer = Math.abs(gap) > 1.4 ? Math.sign(gap) : 0;
      if (style === 'tap') input = { steer, boost: true };
      if (style === 'drift') input = { steer, drift: Math.abs(p.line) > 2.5, boost: true };
      if (style === 'boost') input = { boost: true };
      if (style === 'rail') input = { steer: -1, boost: true };
    }
    race.step(dt, input);
    width = Math.max(width, Math.abs(p.x));
    drafts += p.draft > .35;
    drifts += p.drift;
    passes = Math.max(passes, p.chain);
    assert.equal(new Set(race.cars.map(a => a.place)).size, 6);
    for (const a of race.cars) {
      assert.ok(Math.abs(a.x) < 6.35 && Number.isFinite(a.s) && Number.isFinite(a.yaw));
      assert.ok(a.speed >= 0 && a.speed < 100 && a.nitro >= 0 && a.nitro <= 1);
    }
  }
  assert.ok(p.finish > 0 && p.finish <= race.time && race.time - p.finish <= dt);
  const { place, finish } = p;
  return { place, finish, width, drafts, drifts, passes };
}

test('Sport maintains a safe line unaided, but racing demands more than holding boost', () => {
  const idle = lap(), boost = lap('sport', 'boost'), tap = lap('sport', 'tap'), drift = lap('sport', 'drift');
  assert.ok(idle.width < 6 && idle.place > 1 && boost.place > 1);
  assert.ok(tap.finish < boost.finish && tap.place === 1 && tap.width < 6);
  assert.ok(drift.finish < idle.finish && drift.drafts > 0 && drift.drifts > 0 && drift.passes > 0);
  assert.ok(lap('sport', 'rail').finish > idle.finish);
  assert.deepEqual(lap('sport', 'drift'), drift);
  console.table({ idle, boost, tap, drift });
});

test('Pro demands counter-steering and rewards a controlled lap', () => {
  const idle = lap('pro'), skilled = lap('pro', 'drift');
  assert.ok(idle.place > 1 && skilled.place === 1 && skilled.finish < idle.finish);
});

test('Boost, drift recovery, braking and steering use real time', () => {
  const race = new Race(route), p = race.cars[0];
  race.cars.length = 1;
  const advance = (n, input) => { for (let i = 0; i < n; i++) race.step(dt, input); };
  advance(240, { boost: true });
  assert.ok(p.speed > 35 && p.nitro < .4);
  const start = p.nitro, x = p.x;
  advance(60, { steer: 1, drift: true });
  assert.ok(p.x > x + 1 && p.yaw < -.15 && p.nitro > start && p.drift);
  advance(360, { brake: true, boost: true });
  assert.ok(p.speed === 0 && p.braking && !p.boost && !p.drift);
});

test('A close clean pass recharges once. Contact cannot produce that award', () => {
  for (const offset of [0, 2.52, 4]) {
    const race = new Race(route), [p, other] = race.cars;
    race.cars.length = 2;
    Object.assign(p, { x: 0, speed: 50, s: 100, nitro: .5 });
    Object.assign(other, { x: offset, speed: 30, s: offset ? 100.1 : 104.75 });
    race.step(dt);
    assert.equal(p.chain, +(offset === 2.52));
    if (offset === 2.52) assert.ok(p.nitro >= .66 && p.near > 0 && p.place === 1);
    if (!offset) assert.ok(p.impact > 0 && other.s - p.s >= 4.679);
  }
});

test('Finish order stays fixed after crossing the line', () => {
  const race = new Race(route);
  for (const a of race.cars) { a.s += route.lengthM - 45; a.speed = 30; }
  for (let i = 0; i < 400; i++) race.step(dt);
  const result = () => race.cars.map(a => [a.finish, a.place]);
  const first = result();
  assert.ok(first.every(([time]) => time > 0));
  for (let i = 0; i < 240; i++) race.step(dt, { brake: true });
  assert.deepEqual(result(), first);
});

test('Every garage category has three distinct ratings and track responses', () => {
  const baseline = ratings(), keys = ['model', 'kit', 'wing', 'ride', ...Object.keys(tuning)];
  assert.deepEqual(Object.keys(baseline), ['Power', 'Grip', 'Agility', 'Boost', 'Braking']);
  assert.equal(keys.length, 11);
  const sample = build => {
    const race = new Race(route, 'sport', build), p = race.cars[0];
    race.cars.length = 1;
    const trace = [];
    for (let i = 0; i < 1200; ++i) {
      race.step(dt, { steer: Math.sin(i / 95), boost: i < 210, drift: i > 420 && i < 560, brake: i > 900 });
      if (i % 120 === 119) trace.push([p.s, p.x, p.nitro, p.speed]);
    }
    return JSON.stringify(trace);
  };
  const stock = sample({});
  for (const key of keys) {
    if (key in tuning) {
      assert.equal(new Set(tuning[key]).size, 3);
      assert.ok(hints[key].length > 20);
    }
    const one = { [key]: 1 }, two = { [key]: 2 };
    assert.equal(new Set([stock, sample(one), sample(two)]).size, 3, key);
    assert.equal(new Set([baseline, ratings(one), ratings(two)].map(v => JSON.stringify(v))).size, 3, key);
  }
  assert.deepEqual(ratings({ model: -1, bottle: 999, tyres: 'bad' }), baseline);
});

test('All three cars can win on skill, but none wins by itself', () => {
  for (let model = 0; model < 3; model++) {
    const idle = lap('sport', 'idle', { model });
    const driven = lap('sport', 'drift', { model });
    assert.ok(idle.place > 1 && driven.place === 1 && driven.finish < idle.finish);
  }
});

test('All 177147 combinations produce bounded integer ratings', () => {
  const keys = ['model', 'kit', 'wing', 'ride', ...Object.keys(tuning)], build = {};
  for (let i = 0; i < 3 ** keys.length; ++i) {
    let code = i;
    for (const k of keys) { build[k] = code % 3; code = Math.floor(code / 3); }
    assert.ok(Object.values(ratings(build)).every(v => Number.isInteger(v) && v >= 1 && v <= 100));
  }
});

test('Parts trade peak force against endurance, stability or launch', () => {
  const run = build => {
    const race = new Race(route, 'sport', build), p = race.cars[0];
    race.cars.length = 1;
    for (let i = 0; i < 120; i++) race.step(dt, { boost: true });
    const launch = p.speed, charge = p.nitro;
    p.speed = 55;
    for (let i = 0; i < 90; i++) race.step(dt, { brake: true });
    return { launch, charge, brakingSpeed: p.speed };
  };
  const burst = run({ bottle: 1 }), sustained = run({ bottle: 2 });
  assert.ok(burst.launch > sustained.launch && burst.charge < sustained.charge);
  assert.ok(run({ trans: 1 }).launch > run({ trans: 2 }).launch);
  assert.ok(run({ engine: 2 }).launch > run({ engine: 1 }).launch);
  assert.ok(run({ brakes: 1 }).brakingSpeed < run({ brakes: 2 }).brakingSpeed);
});
