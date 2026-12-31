import test from 'node:test';
import assert from 'node:assert/strict';
import { createTrack, createBike, step, pose, WHEEL, BASE } from '../js/games/bike-physics.js';

const seeded = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

/** простой автопилот: газ на земле; в воздухе отпускает или держит, пока не сделает оборот */
function autopilot(seed, seconds, allowFlips) {
  const track = createTrack(seeded(seed)), bike = createBike();
  let jumps = 0, big = false;
  for (let t = 0; t < seconds * 60 && !bike.dead; t++) {
    const wasAir = bike.air;
    step(bike, track, bike.air ? allowFlips && big && bike.spun < 4.6 : !bike.tilt, 1 / 60);
    if (bike.air && !wasAir) {
      jumps++;
      big = bike.vy > 380; // сальто только с высоких прыжков
    }
  }
  return { bike, jumps };
}

test('трасса проходима и на ней есть прыжки', () => {
  for (const seed of [1, 2, 3, 4, 5]) {
    const { bike, jumps } = autopilot(seed, 60, false);
    assert.equal(bike.dead, false, `seed ${seed}: упал на x=${Math.round(bike.x)}`);
    assert.ok(bike.far > 15000 && jumps > 3, `seed ${seed}: x=${bike.far} jumps=${jumps}`);
  }
});

test('газ разгоняет, без газа байк стоит', () => {
  const track = createTrack(seeded(1)), bike = createBike();
  step(bike, track, false, 0.1);
  assert.equal(bike.x, 40);
  step(bike, track, true, 0.5);
  assert.ok(bike.speed > 100);
});

test('приземление вверх ногами — падение', () => {
  const track = createTrack(seeded(1)), bike = createBike();
  Object.assign(bike, { air: true, y: 1, vy: -200, angle: Math.PI });
  step(bike, track, false, 0.05);
  assert.equal(bike.dead, true);
});

test('сальто получается удержанием пальца', () => {
  const flips = [1, 2, 3, 4, 5].reduce((s, seed) => s + autopilot(seed, 60, true).bike.flips, 0);
  assert.ok(flips >= 5, `всего сальто: ${flips}`);
});

test('вовремя отпустил — не падаешь; держишь бесконечно — рискуешь', () => {
  let held = 0;
  for (const seed of [1, 2, 3, 4, 5]) {
    assert.equal(autopilot(seed, 60, true).bike.dead, false, `seed ${seed}`);
    const track = createTrack(seeded(seed)), bike = createBike();
    for (let t = 0; t < 3600; t++) step(bike, track, true, 1 / 60);
    if (bike.dead) held++;
  }
  assert.ok(held > 0);
});

test('колёса не уходят под дорогу', () => {
  for (const seed of [1, 2, 3]) {
    const track = createTrack(seeded(seed)), bike = createBike();
    for (let t = 0; t < 1800 && !bike.dead; t++) {
      step(bike, track, bike.air ? bike.spun < 4.6 : !bike.tilt, 1 / 60);
      const { y, angle } = pose(bike, track);
      for (const side of [-BASE / 2, BASE / 2]) {
        const x = bike.x + side * Math.cos(angle) - WHEEL * Math.sin(angle);
        const cy = y + side * Math.sin(angle) + WHEEL * Math.cos(angle);
        if (bike.loop || !track.solid(x)) continue;
        assert.ok(cy - WHEEL >= track.height(x) - 0.5, `seed ${seed}, кадр ${t}: ${cy - WHEEL - track.height(x)}`);
      }
    }
  }
});

test('на трассе есть обрывы и петли', () => {
  const track = createTrack(seeded(1));
  track.extend(30000);
  assert.ok(track.gaps.length > 3 && track.loops.length > 2, `${track.gaps.length} / ${track.loops.length}`);
});

/** прыжок на ровной дороге с зажатым пальцем до касания земли */
function hop(vy) {
  const track = createTrack(seeded(1)), bike = createBike();
  Object.assign(bike, { air: true, y: 0.1, vy, vx: 300 });
  let nose = 0;
  for (let t = 0; t < 120 && bike.air && !bike.dead; t++) {
    step(bike, track, true, 1 / 60);
    nose = Math.max(nose, bike.angle);
  }
  return { track, bike, nose };
}

test('мелкая кочка поднимает нос, а если держать в прыжке — переворот на спину', () => {
  const small = hop(60);
  assert.ok(!small.bike.dead && small.nose > 0.15, `${small.nose}`);
  for (let t = 0; t < 120; t++) step(small.bike, small.track, true, 1 / 60); // не отпустил после кочки
  assert.equal(small.bike.dead, true);
  assert.equal(hop(220).bike.dead, true);
});

test('на заднем колесе: держишь — падаешь на спину, отпустил — опускаешься', () => {
  for (const hold of [true, false]) {
    const track = createTrack(seeded(1)), bike = Object.assign(createBike(), { speed: 100, tilt: 0.8, angle: 0.8 });
    for (let t = 0; t < 60; t++) step(bike, track, hold, 1 / 60);
    assert.equal(bike.dead, hold);
    if (!hold) assert.equal(bike.angle, 0);
  }
});

test('петля: на скорости проезжается, без скорости байк срывается', () => {
  const track = createTrack(seeded(1));
  track.extend(30000);
  const loop = track.loops[0];
  const enter = speed => Object.assign(createBike(), { loop, x: loop.x, y: loop.y, speed });
  const fast = enter(600);
  let highest = 0;
  for (let t = 0; t < 200 && fast.loop; t++) {
    step(fast, track, true, 1 / 60);
    highest = Math.max(highest, fast.y - loop.y);
  }
  assert.ok(!fast.air && !fast.loop && highest > 135, `${highest}`);
  const slow = enter(350);
  for (let t = 0; t < 200 && slow.loop; t++) step(slow, track, false, 1 / 60);
  assert.equal(slow.air, true);
});

test('в обрыв без скорости — падение', () => {
  const track = createTrack(seeded(1));
  track.extend(30000);
  const [from] = track.gaps[0];
  const bike = Object.assign(createBike(), { x: from - 1, y: track.height(from - 1), speed: 40 });
  for (let t = 0; t < 200 && !bike.dead; t++) step(bike, track, false, 1 / 60);
  assert.equal(bike.dead, true);
});

test('в полёте повторное нажатие сразу крутит назад', () => {
  const track = createTrack(seeded(1)), bike = createBike();
  Object.assign(bike, { air: true, y: 400, vy: 200, angle: 1, omega: -6 }); // игра доворачивала вперёд
  step(bike, track, true, 1 / 60);
  assert.ok(bike.angle > 1, `${bike.angle}`);
});
