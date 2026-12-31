import { SCORING } from '../config/scoring.js';
import { doodlePoints, bikePoints } from '../score.js';
import { saveBikeRecord, addCoin } from '../actions.js';
import { safe, topRecord } from '../ui.js';
import { play, unlockAudio, engine } from '../audio.js';
import { createTrack, createBike, step, pose, STEP, WHEEL, BASE, LOOP_R } from './bike-physics.js';

const W = 360;
const PX_PER_M = 25;
const SOUNDS = ['crash', 'record', 'coin'];

function mount(root, app) {
  const record = () => app.me.records?.bike || 0;
  const top = extra => topRecord([...(app.players || []), ...extra], p => p.records?.bike || 0);
  root.innerHTML = `<div class="row"><button class="btn" data-back>← Игры</button>
      <p class="grow dim" style="text-align:right">Мой рекорд: <b id="best">${record()}</b> м<br>Лучший: <b id="top"></b></p></div>
    <div class="stage"><canvas></canvas><div class="overlay">
      <p><b>Неон Байк</b></p>
      <p class="dim">Держи палец — газ, в воздухе — сальто. Держишь в воздухе или на заднем колесе — нос задирается, можно и на спину. Не держи без пауз: отпусти, и байк выровняется. В петлю и через обрыв — только на газу!</p>
      <p class="dim">Сальто +${SCORING.bikeFlipMeters} м, каждая монетка +${SCORING.coinPoints} очко в общий рейтинг. 1 очко за ${SCORING.bikeMetersPerPoint} м; максимум ${SCORING.doodleMaxPoints} за эту игру, с Doodle Jump складываются.</p>
      <button class="btn primary" id="go">Играть</button></div></div>`;
  const stage = root.querySelector('.stage'), canvas = stage.querySelector('canvas'),
    overlay = stage.querySelector('.overlay'), ctx = canvas.getContext('2d');
  root.querySelector('#top').textContent = top([]); // textContent: ник вводит сам игрок
  let H = 600, raf = 0, last = 0, game = null, motor = null, pointer = false, key = false;
  const silence = () => { motor?.stop(); motor = null; };
  const hush = () => document.hidden && silence(); // свёрнутая вкладка не рисует кадры
  document.addEventListener('visibilitychange', hush);

  const resize = () => {
    const { width, height } = stage.getBoundingClientRect();
    const dpr = devicePixelRatio || 1;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    const k = canvas.width / W;
    ctx.setTransform(k, 0, 0, k, 0, 0);
    H = canvas.height / k;
    if (game) draw();
  };
  const onKey = e => {
    if (e.code === 'Space' || e.code === 'ArrowUp') {
      key = e.type === 'keydown';
      e.preventDefault();
    }
  };
  canvas.onpointerdown = e => { canvas.setPointerCapture(e.pointerId); pointer = true; };
  canvas.onpointerup = canvas.onpointercancel = () => (pointer = false);
  addEventListener('keydown', onKey);
  addEventListener('keyup', onKey);
  addEventListener('resize', resize);

  const meters = () => Math.floor(game.bike.far / PX_PER_M)
    + game.bike.flips * SCORING.bikeFlipMeters;

  function start() {
    unlockAudio(SOUNDS);
    overlay.hidden = true;
    game = { bike: createBike(), track: createTrack(), camY: 0, coins: 0, taken: new Set() };
    game.track.extend(1200);
    pointer = false;
    cancelAnimationFrame(raf);
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }

  function frame(now) {
    const dt = Math.max(0, Math.min(0.033, (now - last) / 1000));
    last = now;
    const { bike, track } = game;
    const flips = bike.flips;
    const gas = pointer || key;
    step(bike, track, gas, dt);
    motor ||= engine();
    motor?.set(bike.air && gas ? 1 : bike.speed / 620, gas); // в воздухе на газу мотор ревёт вхолостую
    if (bike.flips > flips) game.toast = { text: `САЛЬТО +${(bike.flips - flips) * SCORING.bikeFlipMeters} м`, until: now + 1200 };
    for (const c of track.coins) {
      if (!game.taken.has(c) && Math.hypot(c.x - bike.x, c.y - (bike.y + 20)) < 34) {
        game.taken.add(c);
        game.coins++;
        play('coin');
        safe(app.store.tx([app.me.id], docs => addCoin(docs[app.me.id]))).catch(() => {});
      }
    }
    game.camY += (bike.y - game.camY) * Math.min(1, dt * 6);
    draw(now);
    if (bike.dead) return over();
    raf = requestAnimationFrame(frame);
  }

  /** неоновая линия: цветное свечение и белая сердцевина */
  function neon(color, path, width = 3) {
    ctx.beginPath();
    path();
    ctx.shadowColor = color;
    ctx.shadowBlur = 16;
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = width / 3;
    ctx.stroke();
  }

  // координаты мотоцикла: (0, 0) — дорога посередине между колёсами, y вниз
  function drawBike() {
    ctx.lineCap = ctx.lineJoin = 'round';
    for (const x of [-BASE / 2, BASE / 2]) neon('#31e7ff', () => ctx.arc(x, -WHEEL, WHEEL - 1.5, 0, Math.PI * 2));
    neon('#ff2fd0', () => { // корпус и руль одной линией
      for (const [x, y] of [[-BASE / 2, -WHEEL], [-16, -25], [-2, -19], [9, -30], [4, -31], [9, -30], [BASE / 2, -WHEEL]]) ctx.lineTo(x, y);
    });
  }

  function draw(now = 0) {
    const { bike, track } = game;
    const camX = (bike.loop ? bike.loop.x : bike.x) - 90; // в петле камера стоит
    const sy = y => H * 0.62 - (y - game.camY);
    ctx.fillStyle = '#0b0818';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#4a3f80';
    for (let i = 0; i < 40; i++) {
      ctx.fillRect(((i * 97 - camX * 0.2) % W + W) % W, (i * 173) % H, 3, 3);
    }
    // трасса: заливка и неоновая линия, между обрывами пусто
    for (const [from, to] of track.runs(camX - STEP, camX + W + STEP)) {
      const points = () => {
        for (let x = from; x < to; x += STEP / 2) ctx.lineTo(x - camX, sy(track.height(x)));
        ctx.lineTo(to - camX, sy(track.height(to)));
      };
      ctx.beginPath();
      points();
      ctx.lineTo(to - camX, H);
      ctx.lineTo(from - camX, H);
      ctx.fillStyle = '#1a1430';
      ctx.fill();
      neon('#31e7ff', points, 4);
    }
    for (const l of track.loops) {
      if (Math.abs(l.x - camX - W / 2) > W) continue;
      neon('#b36bff', () => ctx.arc(l.x - camX, sy(l.y + LOOP_R), LOOP_R, 0, Math.PI * 2), 4);
    }

    for (const c of track.coins) {
      if (game.taken.has(c)) continue;
      neon('#ffd23f', () => ctx.arc(c.x - camX, sy(c.y), 7, 0, Math.PI * 2));
    }

    const { y, angle } = pose(bike, track);
    ctx.save();
    ctx.translate(bike.x - camX, sy(y));
    ctx.rotate(-angle);
    drawBike();
    ctx.restore();

    ctx.fillStyle = '#ffd23f';
    ctx.font = '14px "Press Start 2P", monospace';
    ctx.fillText(`${meters()} м`, 12, 28);
    if (game.coins) ctx.fillText(`+${game.coins * SCORING.coinPoints}`, W - 60, 28);
    if (game.toast && now < game.toast.until) ctx.fillText(game.toast.text, 12, 52);
  }

  async function over() {
    silence();
    const m = meters(), me = app.me;
    const best = record(), isRecord = m > best;
    if (isRecord) play('record');
    else play('crash');
    overlay.hidden = false;
    const total = doodlePoints(me.doodleBest) + bikePoints(Math.max(m, best));
    overlay.innerHTML = `<p class="num">${m} м</p>
      ${isRecord ? `<p style="color:var(--gold)"><b>Новый рекорд!</b><br>Очки за игры: ${total}</p>` : `<p class="dim">Рекорд: ${best} м</p>`}
      <button class="btn primary" id="go">Ещё раз</button>`;
    if (isRecord) {
      root.querySelector('#best').textContent = m;
      root.querySelector('#top').textContent = top([{ name: me.name, records: { bike: m } }]);
      await safe(app.store.tx([me.id], docs => saveBikeRecord(docs[me.id], m)));
    }
  }

  overlay.onclick = e => e.target.closest('#go') && start();
  requestAnimationFrame(resize);

  return () => {
    cancelAnimationFrame(raf);
    silence();
    document.removeEventListener('visibilitychange', hush);
    removeEventListener('keydown', onKey);
    removeEventListener('keyup', onKey);
    removeEventListener('resize', resize);
  };
}

export default { id: 'bike', title: 'Неон Байк', icon: '🏍️', desc: 'Гони по неону и крути сальто', mount };
