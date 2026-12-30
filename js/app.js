import { openStore, isLocal } from './db.js';
import { playerId } from './actions.js';
import { esc, modal, avatarPicker, avatarSrc, safe, AVATARS } from './ui.js';
import leaderboard from './sections/leaderboard.js';
import games from './sections/games.js';
import party from './sections/party.js';
import kings from './sections/kings.js';
import achievements from './sections/achievements.js';

const SECTIONS = { leaderboard, games, party, kings, achievements };
const ME = 'pg_me';
const $ = s => document.querySelector(s);
const view = $('#view');

export const app = {
  store: null,
  players: [],
  get me() { return this.players.find(p => p.id === localStorage.getItem(ME)); },
  player(id) { return this.players.find(p => p.id === id); },
  /** создаёт профиль или возвращает существующий с тем же именем */
  async ensurePlayer(name, avatar) {
    const clean = name.trim().replace(/\s+/g, ' ');
    const id = playerId(clean);
    await safe(this.store.tx([id], docs => {
      docs[id] ||= { name: clean, avatar, createdAt: Date.now() };
    }));
    return id;
  },
};

let current, cleanup, screen;

function show(key) {
  cleanup?.();
  cleanup = null;
  current = SECTIONS[key] ? key : 'leaderboard';
  if (location.hash !== '#' + current) history.replaceState(null, '', '#' + current);
  $('#title').textContent = SECTIONS[current].title;
  $('#nav').querySelectorAll('button').forEach(b => b.toggleAttribute('aria-current', false));
  $(`#nav [data-s="${current}"]`).setAttribute('aria-current', 'page');
  view.scrollTop = 0;
  view.innerHTML = '';
  cleanup = SECTIONS[current].render(view, app) || null;
}

function render() {
  const me = app.me;
  $('#top').hidden = $('#nav').hidden = !me;
  if (!me) {
    cleanup?.();
    cleanup = null;
    if (screen !== 'login') login();
    screen = 'login';
    return;
  }
  $('#me img').src = avatarSrc(me.avatar);
  if (screen !== 'main') {
    screen = 'main';
    show(location.hash.slice(1));
  } else if (SECTIONS[current].live) {
    // игры не перерисовываем, чтобы не сбросить партию
    view.innerHTML = '';
    SECTIONS[current].render(view, app);
  }
}

function login() {
  view.innerHTML = `
    <h1 class="center">PARTY GAMES</h1>
    ${isLocal ? '<p class="banner">Локальный режим: Firebase не подключён, данные только на этом телефоне.</p>' : ''}
    <form id="login" style="display:flex;flex-direction:column;gap:12px">
      <label for="name">Как тебя зовут?</label>
      <input id="name" type="text" maxlength="20" autocomplete="off" required>
      <div id="pick" hidden><p class="dim" style="margin-bottom:8px">Новый игрок! Выбери персонажа:</p><div id="avs"></div></div>
      <button class="btn primary">Войти</button>
    </form>`;
  const form = view.querySelector('#login');
  let avatar = AVATARS[Math.floor(Math.random() * AVATARS.length)];
  avatarPicker(form.querySelector('#avs'), avatar, a => (avatar = a));
  form.onsubmit = async e => {
    e.preventDefault();
    const name = form.querySelector('#name').value.trim();
    if (!name) return;
    const pick = form.querySelector('#pick');
    if (!app.player(playerId(name)) && pick.hidden) {
      pick.hidden = false;
      form.querySelector('.btn.primary').textContent = 'Создать профиль';
      return;
    }
    localStorage.setItem(ME, await app.ensurePlayer(name, avatar));
    render();
  };
}

$('#me').onclick = () => {
  const me = app.me;
  const d = modal(`<p><b>${esc(me.name)}</b></p><div id="avs"></div>
    <button class="btn" id="out" style="width:100%">Сменить игрока</button>`);
  avatarPicker(d.querySelector('#avs'), me.avatar, a =>
    safe(app.store.tx([me.id], docs => { docs[me.id].avatar = a; })));
  d.querySelector('#out').onclick = () => {
    d.close();
    localStorage.removeItem(ME);
    render();
  };
};

$('#nav').innerHTML = Object.entries(SECTIONS)
  .map(([k, s]) => `<button data-s="${k}"><b aria-hidden="true">${s.icon}</b>${s.label}</button>`).join('');
$('#nav').onclick = e => {
  const b = e.target.closest('[data-s]');
  if (b) show(b.dataset.s);
};
addEventListener('hashchange', () => app.me && location.hash.slice(1) !== current && show(location.hash.slice(1)));

const failed = e => {
  console.error(e);
  view.innerHTML = '<p class="center">Нет связи с базой. Проверьте интернет и конфиг Firebase, затем обновите страницу.</p>';
};
try {
  app.store = await openStore();
  app.store.subscribe(list => { app.players = list; render(); }, failed);
} catch (e) {
  failed(e);
}
