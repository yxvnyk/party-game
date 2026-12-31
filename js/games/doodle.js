import { SCORING } from '../config/scoring.js';
import { doodlePoints, bikePoints } from '../score.js';
import { saveRecord, addCoin } from '../actions.js';
import { AVATARS, avatarSrc, safe, topRecord } from '../ui.js';
import { play, playRare, unlockAudio, loop } from '../audio.js';

const W = 360;            // логическая ширина поля
const GRAVITY = 1800, JUMP = 830, SPEED = 330; // высота прыжка JUMP² / 2·GRAVITY ≈ 190
const PX_PER_M = 10;
const PLAT_W = 56, PLAT_H = 10, BODY = 58, FEET = 30;
const ENEMY = 46, ENEMY_SPEED = 80;
const CRY_NEAR = 80, CRY_FAR = 500; // ближе первого — звук существа в полную силу, дальше второго — тишина
const TILT_DEAD = 2, TILT_FULL = 12; // градусы: мёртвая зона и наклон, при котором уже полная скорость
const SOUNDS = ['land', 'land-rare', 'fall', 'fall-rare', 'record', 'coin', 'enemy'];
const COIN_R = 9, COIN_UP = 32; // радиус и высота над платформой; звук — assets/sounds/coin.mp3

const image = src => Object.assign(new Image(), { src });
const platformImg = image('assets/platform.png'); // необязательный файл, без него рисуем заглушку

function mount(root, app) {
  root.innerHTML = `<div class="row"><button class="btn" data-back>← Игры</button>
      <p class="grow dim" style="text-align:right">Мой рекорд: <b id="best">${app.me.doodleBest || 0}</b> м<br>Лучший: <b id="top"></b></p></div>
    <div class="stage"><canvas></canvas><div class="overlay">
      <p><b>Doodle Jump</b></p>
      <p class="dim">Наклоняй телефон или держи палец слева / справа. На компьютере — стрелки.</p>
      <p class="dim">Каждая монетка +${SCORING.coinPoints} очко в общий рейтинг. На существ прыгай только сверху.</p>
      <p class="dim">1 очко за ${SCORING.doodleMetersPerPoint} м; максимум ${SCORING.doodleMaxPoints} за эту игру, с «Неон Байк» складываются. Считаются только рекорды.</p>
      <button class="btn primary" id="go">Играть</button></div></div>`;
  const stage = root.querySelector('.stage'), canvas = stage.querySelector('canvas'),
    overlay = stage.querySelector('.overlay'), ctx = canvas.getContext('2d');
  const top = extra => topRecord([...(app.players || []), ...extra], p => p.doodleBest || 0);
  root.querySelector('#top').textContent = top([]); // textContent: ник вводит сам игрок
  const hero = image(avatarSrc(app.me.avatar));
  const enemyImgs = AVATARS.filter(a => a !== app.me.avatar).map(a => image(avatarSrc(a)));
  let H = 600, raf = 0, last = 0, game = null, cry = null, tilt = 0, touch = 0, keys = {};

  const resize = () => {
    const { width, height } = stage.getBoundingClientRect();
    const dpr = devicePixelRatio || 1;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    const k = canvas.width / W;
    ctx.setTransform(k, 0, 0, k, 0, 0);
    ctx.imageSmoothingEnabled = false;
    H = canvas.height / k;
    if (game) draw();
  };

  const onTilt = e => {
    const g = e.gamma ?? 0;
    tilt = Math.abs(g) < TILT_DEAD ? 0 : Math.sign(g) * Math.min(1, (Math.abs(g) - TILT_DEAD) / (TILT_FULL - TILT_DEAD));
  };
  const onKey = e => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      keys[e.key] = e.type === 'keydown';
      e.preventDefault();
    }
  };
  canvas.onpointerdown = canvas.onpointermove = e => {
    if (e.type === 'pointerdown') canvas.setPointerCapture(e.pointerId);
    else if (!touch) return;
    touch = e.offsetX < canvas.clientWidth / 2 ? -1 : 1;
  };
  canvas.onpointerup = canvas.onpointercancel = () => (touch = 0);
  addEventListener('keydown', onKey);
  addEventListener('keyup', onKey);
  addEventListener('resize', resize);

  function addPlatform(y) {
    const m = y / PX_PER_M;
    const moving = m > 150 && Math.random() < Math.min(0.4, m / 1500);
    game.platforms.push({
      x: Math.random() * (W - PLAT_W), y,
      vx: moving ? (Math.random() < 0.5 ? -1 : 1) * 70 : 0,
      coin: Math.random() < SCORING.coinChance,
    });
    game.top = y;
  }

  function fill() {
    // чем выше, тем реже платформы, но всегда ниже высоты прыжка (~190)
    while (game.top < game.camera + H + 50) {
      const hard = Math.min(1, game.top / (600 * PX_PER_M));
      addPlatform(game.top + 55 + Math.random() * (40 + 60 * hard));
      if (game.top >= game.nextEnemy * PX_PER_M) addEnemy(game.top + 12);
    }
  }

  function addEnemy(y) {
    game.enemies.push({
      x: Math.random() * (W - ENEMY), y,
      vx: (Math.random() < 0.5 ? -1 : 1) * ENEMY_SPEED,
      img: enemyImgs[Math.floor(Math.random() * enemyImgs.length)],
    });
    game.nextEnemy += SCORING.enemyEveryMeters * (0.7 + Math.random() * 0.6);
  }

  /** сверху — раздавили и подпрыгнули; сбоку или снизу — проигрыш (true) */
  function meetEnemies(prev, dt) {
    for (const e of game.enemies) {
      e.x += e.vx * dt;
      if (e.x < 0 || e.x > W - ENEMY) {
        e.vx = -e.vx;
        e.x = Math.max(0, Math.min(W - ENEMY, e.x));
      }
      let dx = Math.abs(e.x + ENEMY / 2 - game.x);
      dx = Math.min(dx, W - dx);
      if (dx > (FEET + ENEMY * 0.6) / 2 || game.y > e.y + ENEMY * 0.8 || game.y + BODY * 0.8 < e.y) continue;
      if (game.vy < 0 && prev >= e.y + ENEMY / 2) {
        e.dead = true;
        game.stomped = true;
        game.vy = JUMP;
        play('land');
      } else return true;
    }
    game.enemies = game.enemies.filter(e => !e.dead && e.y > game.camera - CRY_FAR); // ушедших вниз ещё слышно, пока не стихнут
    return false;
  }

  /** чем ближе живое существо, тем громче; нет существ — тишина */
  function cryVolume() {
    const near = Math.min(CRY_FAR, ...game.enemies.map(e => {
      const dx = Math.abs(e.x + ENEMY / 2 - game.x);
      return Math.hypot(Math.min(dx, W - dx), e.y - game.y);
    }));
    const t = Math.min(1, (CRY_FAR - near) / (CRY_FAR - CRY_NEAR));
    // квадрат — на слух нарастает ровно; мгновенно только после прыжка на существо
    cry.volume(t * t, game.stomped ? 0 : 0.3);
    game.stomped = false;
  }
  const hush = () => document.hidden && cry?.volume(0, 0); // свёрнутая вкладка не рисует кадры
  document.addEventListener('visibilitychange', hush);

  function start() {
    unlockAudio(SOUNDS);
    cry?.stop();
    cry = loop('enemy');
    // iOS 13+: разрешение на датчики можно просить только прямо из нажатия
    const D = window.DeviceOrientationEvent;
    const listen = () => addEventListener('deviceorientation', onTilt);
    if (D?.requestPermission) D.requestPermission().then(r => r === 'granted' && listen()).catch(() => {});
    else if (D) listen();

    overlay.hidden = true;
    game = { x: W / 2, y: 20, vy: JUMP, camera: 0, best: 0, coins: 0, enemies: [], nextEnemy: SCORING.enemyFirstMeters, facing: 1, top: 0, platforms: [{ x: W / 2 - PLAT_W / 2, y: 20, vx: 0 }] };
    game.top = 20;
    fill();
    cancelAnimationFrame(raf);
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }

  function frame(now) {
    const dt = Math.min(0.033, (now - last) / 1000);
    last = now;
    const dir = touch || (keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0) || tilt;
    if (dir) game.facing = Math.sign(dir);
    game.x = (game.x + dir * SPEED * dt + W) % W;
    const prev = game.y;
    game.vy -= GRAVITY * dt;
    game.y += game.vy * dt;
    for (const p of game.platforms) {
      if (p.vx) {
        p.x += p.vx * dt;
        if (p.x < 0 || p.x > W - PLAT_W) p.vx = -p.vx;
      }
      if (game.vy < 0 && prev >= p.y && game.y <= p.y && game.x + FEET / 2 > p.x && game.x - FEET / 2 < p.x + PLAT_W) {
        game.y = p.y;
        game.vy = JUMP;
        playRare('land', 'land-rare', 100);
      }
    }
    for (const p of game.platforms) {
      if (!p.coin) continue;
      let dx = Math.abs(p.x + PLAT_W / 2 - game.x);
      dx = Math.min(dx, W - dx); // персонаж переходит через край экрана
      if (dx < FEET / 2 + COIN_R && Math.abs(p.y + COIN_UP - (game.y + BODY / 2)) < BODY / 2 + COIN_R) {
        p.coin = false;
        game.coins++;
        play('coin');
        safe(app.store.tx([app.me.id], docs => addCoin(docs[app.me.id]))).catch(() => {});
      }
    }
    const hit = meetEnemies(prev, dt);
    cryVolume(); // раздавленного уже нет в списке — замолкает в этом же кадре
    game.best = Math.max(game.best, game.y - 20);
    game.camera = Math.max(game.camera, game.y - H * 0.45);
    game.platforms = game.platforms.filter(p => p.y > game.camera - 20);
    fill();
    draw();
    if (hit || game.y + BODY < game.camera) return over();
    raf = requestAnimationFrame(frame);
  }

  const meters = () => Math.floor(game.best / PX_PER_M);

  function pill(x, y, color) {
    ctx.strokeStyle = color;
    ctx.lineWidth = PLAT_H;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x + PLAT_H / 2, y + PLAT_H / 2);
    ctx.lineTo(x + PLAT_W - PLAT_H / 2, y + PLAT_H / 2);
    ctx.stroke();
  }

  function coin(x, y) {
    for (const [r, color] of [[COIN_R, '#b8860b'], [COIN_R - 2, '#ffd23f'], [3, '#fff3b0']]) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function draw() {
    ctx.fillStyle = '#120e24';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#4a3f80';
    for (let i = 0; i < 40; i++) {
      // звёзды с параллаксом
      ctx.fillRect((i * 97) % W, ((i * 173 + game.camera * 0.3) % H), 3, 3);
    }
    const sy = y => H - (y - game.camera);
    for (const p of game.platforms) {
      if (platformImg.complete && platformImg.naturalWidth) {
        ctx.drawImage(platformImg, p.x, sy(p.y), PLAT_W, PLAT_W * platformImg.naturalHeight / platformImg.naturalWidth);
      } else {
        pill(p.x, sy(p.y) + 3, '#0b0818'); // тень
        pill(p.x, sy(p.y), p.vx ? '#31e7ff' : '#6cf06c');
      }
    }
    for (const p of game.platforms) {
      if (p.coin) coin(p.x + PLAT_W / 2, sy(p.y + COIN_UP));
    }
    for (const e of game.enemies) {
      ctx.save();
      ctx.translate(e.x + ENEMY / 2, sy(e.y));
      ctx.scale(Math.sign(e.vx), 1);
      // покачивается при ходьбе
      ctx.rotate(Math.sin(e.x / 8) * 0.12);
      ctx.drawImage(e.img, -ENEMY / 2, -ENEMY, ENEMY, ENEMY);
      ctx.restore();
    }
    // персонаж, с переходом через край экрана
    for (const x of [game.x, game.x - W, game.x + W]) {
      ctx.save();
      ctx.translate(x, sy(game.y));
      ctx.scale(game.facing, 1);
      ctx.shadowColor = '#fff'; // светлый ореол: тёмных персонажей видно на ночном фоне
      ctx.shadowBlur = 8;
      ctx.drawImage(hero, -BODY / 2, -BODY, BODY, BODY);
      ctx.restore();
    }
    ctx.fillStyle = '#ffd23f';
    ctx.font = '14px "Press Start 2P", monospace';
    ctx.fillText(`${meters()} м`, 12, 28);
    if (game.coins) {
      coin(20, 48);
      ctx.fillStyle = '#ffd23f';
      ctx.fillText(`${game.coins}`, 36, 55);
    }
  }

  async function over() {
    cry?.stop();
    const m = meters(), me = app.me;
    const record = m > (me.doodleBest || 0);
    if (record) play('record');
    else playRare('fall', 'fall-rare', 15);
    overlay.hidden = false;
    overlay.innerHTML = `<p class="num">${m} м</p>
      ${record ? `<p style="color:var(--gold)"><b>Новый рекорд!</b><br>Очки за игры: ${doodlePoints(m) + bikePoints(me.records?.bike)}</p>` : `<p class="dim">Рекорд: ${me.doodleBest || 0} м</p>`}
      <button class="btn primary" id="go">Ещё раз</button>`;
    if (record) {
      root.querySelector('#best').textContent = m;
      root.querySelector('#top').textContent = top([{ name: me.name, doodleBest: m }]);
      await safe(app.store.tx([me.id], docs => saveRecord(docs[me.id], m)));
    }
  }

  overlay.onclick = e => e.target.closest('#go') && start();
  requestAnimationFrame(resize);

  return () => {
    cancelAnimationFrame(raf);
    cry?.stop();
    document.removeEventListener('visibilitychange', hush);
    removeEventListener('deviceorientation', onTilt);
    removeEventListener('keydown', onKey);
    removeEventListener('keyup', onKey);
    removeEventListener('resize', resize);
  };
}

export default { id: 'doodle', title: 'Doodle Jump', icon: '🐸', desc: 'Прыгай как можно выше', mount };
