// Физика и трасса «Неон Байк» без DOM, чтобы проверять в node. Координаты: x вперёд, y вверх, угол + = нос вверх.
export const STEP = 10;                 // шаг точек трассы
const GRAVITY = 620, ACCEL = 480, FRICTION = 200, MAX_SPEED = 620;
const LIFT = 1.25;                      // толчок вверх при отрыве: больше — выше летит
const SPIN = 7;                         // сальто назад, пока держишь палец (рад/с)
const WHEELIE = 0.15;                   // сел с носом выше этого — нос не выравнивается сам (рад)
const WHEELIE_UP = 1.2, WHEELIE_DOWN = 3; // на заднем колесе: держишь — заваливаешься, отпустил — опускаешься (рад/с)
const BACK = 1.35;                      // завалился дальше этого — упал на спину (рад)
const LANDING = 0.3;                    // за столько секунд до земли байк помогает встать на колёса
const LANDING_MAX = 6;                  // с какой скоростью может довернуться (рад/с)
const SPIN_SMOOTH = 7;                  // как быстро раскручивается и останавливается (1/с)
const LEVEL = 2.5, LEVEL_MAX = 2.6;     // без сальто байк сам плавно выравнивается под приземление
export const CRASH_ANGLE = 1.15;        // приземление с большим перекосом = падение
export const LOOP_R = 70;               // радиус мёртвой петли
const COIN_KEEP = 0.5;                  // доля монеток, которые остаются на трассе байка: меньше — реже
const DANGER_FROM = 1800;               // обрывы и петли начинаются не сразу

export function createTrack(random = Math.random) {
  const h = [0], coins = [], gaps = [], loops = [];
  const between = (a, b) => a + random() * (b - a);
  const end = () => (h.length - 1) * STEP;
  const top = () => h[h.length - 1];

  const add = (length, shape) => {
    const n = Math.round(length / STEP), y0 = top();
    for (let i = 1; i <= n; i++) h.push(y0 + shape(i / n));
  };
  const flat = length => add(length, () => 0);
  const slope = (length, rise) => add(length, t => rise * (1 - Math.cos(Math.PI * t)) / 2);
  const coin = (x, y) => random() < COIN_KEEP && coins.push({ x, y });

  const parts = {
    ramp(pull) {
      const up = between(65, 115);
      add(between(170, 230), t => up * t * t);
      if (random() < 0.4) coin(end() + 70, top() + 45);
      slope(190, pull - up);
      flat(between(40, 140));
    },
    rollers(pull) { // частые мелкие горки
      const n = 3 + Math.floor(random() * 4), bump = between(30, 48);
      add(n * 160, t => bump * Math.sin(Math.PI * n * t) ** 2 + pull * t);
    },
    mountain(pull) { // большой подъём и длинный спуск
      const up = between(160, 240);
      slope(between(480, 600), up);
      if (random() < 0.5) coin(end() + 40, top() + 40);
      flat(40);
      slope(between(650, 850), pull - up - between(40, 100));
      flat(150);
    },
    gap() { // разгон, трамплин, обрыв, посадка ниже
      flat(850); // чтобы дальний прыжок до обрыва успел приземлиться и разогнаться
      add(180, t => 60 * t * t);
      const start = end(), width = Math.round(between(130, 210) / STEP) * STEP;
      add(width, t => -100 * t);
      gaps.push([start, start + width]);
      if (random() < 0.5) coin(start + width / 2, top() + 160);
      flat(550);
    },
    loop() { // мёртвая петля на ровном участке
      flat(500);
      loops.push({ x: end(), y: top() });
      coin(end(), top() + LOOP_R * 2);
      flat(350);
    },
  };
  flat(500); // разгон

  const track = {
    coins, gaps, loops,
    extend(x) {
      while (end() < x) {
        const pull = -top() * 0.5; // не даём трассе уползти вверх или вниз
        const r = random();
        const danger = end() > DANGER_FROM;
        if (r < 0.2 && danger) parts.gap();
        else if (r < 0.35 && danger) parts.loop();
        else if (r < 0.55) parts.mountain(pull);
        else if (r < 0.8) parts.rollers(pull);
        else parts.ramp(pull);
      }
    },
    solid: x => !gaps.some(([a, b]) => x > a && x < b),
    /** куски дороги между обрывами внутри [from, to] — для отрисовки */
    runs(from, to) {
      const out = [];
      for (const [a, b] of gaps) {
        if (b <= from || a >= to) continue;
        if (a > from) out.push([from, a]);
        from = b;
      }
      if (from < to) out.push([from, to]);
      return out;
    },
    height(x) {
      const i = Math.max(0, Math.min(h.length - 2, Math.floor(x / STEP)));
      return h[i] + (h[i + 1] - h[i]) * (x / STEP - i);
    },
    angle(x) {
      const a = track.solid(x + STEP / 2) ? x - STEP / 2 : x - STEP; // на краю обрыва не заглядываем вниз
      return Math.atan2(track.height(a + STEP) - track.height(a), STEP);
    },
  };
  return track;
}

export const createBike = () => ({ x: 40, y: 0, far: 40, vx: 0, vy: 0, speed: 0, angle: 0, air: false, tilt: 0, loop: null, theta: 0, time: 0, omega: 0, spun: 0, flips: 0, dead: false });

const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const clamp = (v, max) => Math.max(-max, Math.min(max, v));

/** сколько ещё лететь, секунд */
function timeToLand(bike, track) {
  for (let t = 0.05; t < 1.5; t += 0.05) {
    const x = bike.x + bike.vx * t;
    if (track.solid(x) && bike.y + bike.vy * t - GRAVITY * t * t / 2 <= track.height(x)) return t;
  }
  return 1.5;
}

function takeOff(bike) {
  Object.assign(bike, { air: true, tilt: 0, spun: 0, time: 0, omega: 0 });
}

function fly(bike, track, hold, dt) {
  bike.time += dt;
  const left = timeToLand(bike, track);
  const slope = track.angle(bike.x + bike.vx * left);
  if (hold) bike.omega = Math.max(0, bike.omega); // новое нажатие сразу гасит доворот вперёд
  let target = SPIN; // держишь — крутит всегда, даже на кочке: можно и на спину
  if (!hold) {
    const fast = left < LANDING;
    target = clamp(wrap(slope - bike.angle) * (fast ? LEVEL * 3 : LEVEL), fast ? LANDING_MAX : LEVEL_MAX);
  }
  bike.omega += (target - bike.omega) * Math.min(1, SPIN_SMOOTH * dt);
  bike.angle += bike.omega * dt;
  bike.spun += bike.omega * dt;
  bike.vy -= GRAVITY * dt;
  const wasSolid = track.solid(bike.x);
  bike.x += bike.vx * dt;
  bike.y += bike.vy * dt;
  const ground = track.height(bike.x);
  if (!track.solid(bike.x)) {
    if (bike.y < ground - 250) bike.dead = true; // улетел в обрыв
    return;
  }
  if (bike.y > ground) return;
  const angle = track.angle(bike.x);
  if ((!wasSolid && bike.y < ground - 20) || Math.abs(wrap(bike.angle - angle)) > CRASH_ANGLE) {
    bike.dead = true; // врезался в стенку обрыва или приземлился не на колёса
    return;
  }
  bike.y = ground;
  bike.flips += Math.max(0, Math.floor((bike.spun + 1.5) / (Math.PI * 2)));
  bike.speed = Math.max(0, bike.vx * Math.cos(angle) + bike.vy * Math.sin(angle));
  const tilt = wrap(bike.angle - angle);
  bike.tilt = tilt > WHEELIE ? tilt : 0;
  bike.angle = angle + bike.tilt;
  bike.air = false;
}

function ride(bike, track, hold, dt) {
  const { loop } = bike;
  const sin = Math.sin(bike.theta), cos = Math.cos(bike.theta);
  bike.speed = Math.max(0, Math.min(MAX_SPEED, bike.speed + ((hold ? ACCEL : -FRICTION) - GRAVITY * sin) * dt));
  // не хватило скорости удержаться на стенке — падаем
  if (bike.speed < 40 || bike.speed ** 2 < -GRAVITY * LOOP_R * cos) {
    bike.loop = null;
    bike.vx = bike.speed * cos;
    bike.vy = bike.speed * sin;
    takeOff(bike);
    return;
  }
  bike.theta += bike.speed / LOOP_R * dt;
  const done = bike.theta >= Math.PI * 2;
  const theta = done ? 0 : bike.theta;
  bike.x = loop.x + LOOP_R * Math.sin(theta);
  bike.y = loop.y + LOOP_R * (1 - Math.cos(theta));
  bike.angle = theta;
  if (done) bike.loop = null;
}

function drive(bike, track, hold, dt) {
  const slope = track.angle(bike.x);
  const force = (hold ? ACCEL : -FRICTION) - GRAVITY * 0.35 * Math.sin(slope);
  bike.speed = Math.max(0, Math.min(MAX_SPEED, bike.speed + force * dt));
  bike.vx = bike.speed * Math.cos(slope);
  bike.vy = bike.speed * Math.sin(slope);
  const x = bike.x + bike.vx * dt;
  const loop = track.loops.find(l => bike.x < l.x && x >= l.x);
  if (loop) {
    Object.assign(bike, { loop, tilt: 0, theta: 0, x: loop.x, y: loop.y, angle: 0 });
    return;
  }
  const flight = bike.y + bike.vy * dt - GRAVITY * dt * dt / 2; // где был бы байк, если бы летел
  const ground = track.height(x);
  bike.x = x;
  if (!track.solid(x) || flight > ground + 0.02) { // край обрыва или земля уходит быстрее, чем падал бы байк
    takeOff(bike);
    if (bike.vy > 0) bike.vy *= LIFT;
    bike.y = flight;
    bike.vy -= GRAVITY * dt;
  } else {
    bike.y = ground;
    if (bike.tilt) bike.tilt = Math.max(0, bike.tilt + (hold ? WHEELIE_UP : -WHEELIE_DOWN) * dt);
    bike.angle = track.angle(x) + bike.tilt;
    if (bike.tilt > BACK) bike.dead = true;
  }
}

export function step(bike, track, hold, dt) {
  if (bike.dead) return;
  track.extend(bike.x + 1500);
  (bike.loop ? ride : bike.air ? fly : drive)(bike, track, hold, dt);
  bike.far = Math.max(bike.far, bike.x);
}

export const WHEEL = 10, BASE = 38;     // радиус колеса и расстояние между осями
// точки мотоцикла [вперёд, вверх, радиус], которые не должны уходить под дорогу
const SOLID = [[-BASE / 2, WHEEL, WHEEL], [BASE / 2, WHEEL, WHEEL], [-16, 25, 2], [12, 30, 2]];

/** как рисовать байк: на земле оба колеса на дороге, и ни одна часть не проваливается */
export function pose(bike, track) {
  if (bike.loop) return { angle: bike.angle, y: bike.y };
  const angle = bike.air || bike.dead ? bike.angle
    : Math.atan2(track.height(bike.x + BASE / 2) - track.height(bike.x - BASE / 2), BASE) + bike.tilt;
  const cos = Math.cos(angle), sin = Math.sin(angle);
  let lift = -Infinity;
  for (const [px, py, r] of SOLID) {
    const x = bike.x + px * cos - py * sin, y = bike.y + px * sin + py * cos;
    for (let dx = -r; dx <= r; dx += r / 5) {
      if (track.solid(x + dx)) lift = Math.max(lift, track.height(x + dx) - (y - Math.sqrt(Math.max(0, r * r - dx * dx))));
    }
  }
  // в полёте только выталкиваем из дороги, на земле ещё и прижимаем к ней
  return { angle, y: bike.y + (bike.air || lift === -Infinity ? Math.max(0, lift) : lift) };
}
