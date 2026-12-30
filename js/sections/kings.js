// Pass & Play: партия хранится в localStorage, поэтому переживает перезагрузку и переход по разделам.
import { CARD_RULES, DEFAULT_CARD_SOUND, FINAL_KING, SUITS } from '../config/cards.js';
import { SCORING } from '../config/scoring.js';
import { finishKings } from '../actions.js';
import { esc, modal, toast, safe, avatarSrc, AVATARS } from '../ui.js';
import { play, unlockAudio } from '../audio.js';

const KEY = 'pg_kings';
const load = () => JSON.parse(localStorage.getItem(KEY) || 'null');
const save = g => (g ? localStorage.setItem(KEY, JSON.stringify(g)) : localStorage.removeItem(KEY));
const SOUNDS = [...new Set([DEFAULT_CARD_SOUND, FINAL_KING.sound, ...Object.values(CARD_RULES).map(r => r.sound).filter(Boolean)])];

const newDeck = () => SUITS.flatMap(s => Object.keys(CARD_RULES).map(r => ({ r, s })));

let root, app, picked = [];

function setup() {
  const players = [...app.players].sort((a, b) => a.name.localeCompare(b.name));
  picked = picked.filter(id => app.player(id));
  root.innerHTML = `<p class="dim">Отметь игроков по порядку, как вы сидите. Так пойдут ходы.</p>
    ${players.map(p => {
      const n = picked.indexOf(p.id) + 1;
      return `<button class="btn item" data-id="${esc(p.id)}" aria-pressed="${n > 0}" style="${n ? '--c:var(--gold)' : ''}">
        <img class="ava" src="${avatarSrc(p.avatar)}" alt=""><span class="grow name">${esc(p.name)}</span>
        <span class="num">${n || ''}</span></button>`;
    }).join('')}
    <form class="row"><input class="grow" type="text" maxlength="20" placeholder="Новый игрок" aria-label="Имя нового игрока">
      <button class="btn">Добавить</button></form>
    <button class="btn primary" id="start" ${picked.length < 2 ? 'disabled' : ''}>Начать партию (${picked.length})</button>`;
  root.querySelector('form').onsubmit = async e => {
    e.preventDefault();
    const name = e.target.querySelector('input').value.trim();
    if (!name) return;
    const id = await app.ensurePlayer(name, AVATARS[Math.floor(Math.random() * AVATARS.length)]);
    if (!picked.includes(id)) picked.push(id);
    setup();
  };
  root.onclick = e => {
    const b = e.target.closest('[data-id]');
    if (b) {
      const id = b.dataset.id;
      picked = picked.includes(id) ? picked.filter(x => x !== id) : [...picked, id];
      setup();
    } else if (e.target.closest('#start')) {
      unlockAudio(SOUNDS);
      save({ players: picked, turn: 0, deck: newDeck(), kings: 0, rules: [], last: null });
      board();
    }
  };
}

const nameOf = id => app.player(id)?.name ?? '?';

function board() {
  const g = load();
  const last = g.last;
  const final = g.kings === 4;
  const rule = last && (last.r === 'K' && final ? FINAL_KING : CARD_RULES[last.r]);
  const left = g.deck.filter(Boolean).length;
  root.innerHTML = `
    ${final ? '<p class="turn"><b>Партия окончена</b></p>' : `<div class="turn">
      <img src="${avatarSrc(app.player(g.players[g.turn])?.avatar)}" alt="">
      <p><span>Ходит</span><b>${esc(nameOf(g.players[g.turn]))}</b></p></div>`}
    <div class="stats"><div>Карт в колоде<b>${left}</b></div><div>Короли<b>${g.kings}/4</b></div></div>
    <div class="cardzone">${last ? `
      <div class="card ${'♥♦'.includes(last.s) ? 'red' : ''}">${last.r}<span>${last.s}</span></div>
      <div><p class="dim">Вытянул(а) ${esc(nameOf(last.by))}</p><p><b>${rule.title}</b></p><p>${rule.text}</p></div>`
      : '<p class="center dim" style="width:100%">Нажми на любую карту</p>'}</div>
    ${last?.r === 'J' && !last.ruled ? `<form class="row"><input class="grow" type="text" maxlength="80" placeholder="Новое правило" aria-label="Новое правило"><button class="btn">ОК</button></form>` : ''}
    ${g.rules.length ? `<div><h2>Правила партии</h2>${g.rules.map(r => `<p>• ${esc(r)}</p>`).join('')}</div>` : ''}
    ${final ? '<button class="btn primary" id="results">Подвести итоги</button>'
      : `<div class="deck">${g.deck.map((c, i) => c ? `<button data-card="${i}" aria-label="Карта"></button>` : '<span></span>').join('')}</div>`}
    <button class="btn" id="quit">Отменить партию</button>`;

  root.onclick = e => {
    const slot = e.target.closest('[data-card]');
    if (slot) draw(Number(slot.dataset.card));
    else if (e.target.closest('#results')) results();
    else if (e.target.closest('#quit') && confirm('Отменить партию без начисления очков?')) {
      save(null);
      setup();
    }
  };
  const form = root.querySelector('form');
  if (form) form.onsubmit = e => {
    e.preventDefault();
    const text = form.querySelector('input').value.trim();
    if (!text) return;
    const s = load();
    s.rules.push(text);
    s.last.ruled = true;
    save(s);
    board();
  };
}

let lastDraw = 0;
function draw(i) {
  if (Date.now() - lastDraw < 600) return; // двойное нажатие не тянет две карты
  lastDraw = Date.now();
  unlockAudio(SOUNDS);
  const g = load();
  // рубашки одинаковые: на нажатое место кладём случайную из оставшихся и открываем её
  const free = g.deck.map((c, k) => (c ? k : -1)).filter(k => k >= 0);
  const j = free[crypto.getRandomValues(new Uint32Array(1))[0] % free.length];
  const card = g.deck[j];
  g.deck[j] = g.deck[i];
  g.deck[i] = null;
  if (card.r === 'K') g.kings++;
  g.last = { ...card, by: g.players[g.turn] };
  g.turn = (g.turn + 1) % g.players.length;
  save(g);
  const final = g.kings === 4;
  play((final ? FINAL_KING : CARD_RULES[card.r]).sound || DEFAULT_CARD_SOUND);
  board();
  if (final) results();
}

function results() {
  const g = load();
  const d = modal(`<p><b>4-й король!</b></p><label for="who">Кто пьёт кубок?</label>
    <select id="who">${g.players.map(id => `<option value="${esc(id)}" ${id === g.last.by ? 'selected' : ''}>${esc(nameOf(id))}</option>`).join('')}</select>
    <p class="dim">Ему: +${SCORING.kingsDrinker} и ачивка «Королевский кубок». Остальным участникам: +${SCORING.kingsParticipant}.</p>
    <button class="btn primary" id="ok" style="width:100%">Подтвердить</button>`);
  const ok = d.querySelector('#ok');
  ok.onclick = async () => {
    ok.disabled = true;
    const drinker = d.querySelector('#who').value;
    try {
      await safe(app.store.tx(g.players, docs => finishKings(docs, drinker)));
    } catch {
      ok.disabled = false;
      return;
    }
    save(null);
    d.close();
    toast(`Очки начислены. ${nameOf(drinker)} — до дна!`);
    setup();
  };
}

export default {
  title: '4 КОРОЛЯ', label: '4 короля', icon: '👑',
  render(container, context) {
    root = container;
    app = context;
    load() ? board() : setup();
    return () => (root.onclick = null);
  },
};
