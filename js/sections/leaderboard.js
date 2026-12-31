import { scores, drinkLines, achievementList, doodlePoints, bikePoints } from '../score.js';
import { SCORING } from '../config/scoring.js';
import { esc, modal, avatarSrc } from '../ui.js';
import { achIcon } from '../config/icons.js';

const line = (a, b) => `<div class="line"><span>${esc(a)}</span><span>${b}</span></div>`;
const section = (title, pts, rows) =>
  `<div class="line sect"><span>${title}</span><span>${pts}</span></div>${rows.join('') || '<p class="dim">пока пусто</p>'}`;

function details(p) {
  const s = scores(p), k = p.kings || {};
  modal(`<p><b>${esc(p.name)} · ${s.total}</b></p>
    ${section('Напитки', s.party, drinkLines(p).map(d => line(`${d.name} ×${d.count}`, d.points)))}
    ${section('Четыре короля', s.kings, [
      k.cups ? line(`Выпил(а) кубок ×${k.cups}`, k.cups * SCORING.kingsDrinker) : '',
      k.plays ? line(`Участие ×${k.plays}`, k.plays * SCORING.kingsParticipant) : '',
    ].filter(Boolean))}
    ${section('Ачивки', s.achievements, achievementList(p).map(a => line(a.name, a.points)))}
    ${section('Игры (лучшая из двух)', s.games, [
      p.doodleBest ? line(`Doodle Jump: ${p.doodleBest} м`, doodlePoints(p.doodleBest)) : '',
      p.records?.bike ? line(`Неон Байк: ${p.records.bike} м`, bikePoints(p.records.bike)) : '',
    ].filter(Boolean))}
    ${section('Монетки', s.coins, p.records?.coins ? [line(`Собрано ×${p.records.coins}`, s.coins)] : [])}`);
}

function medals(p) {
  const list = achievementList(p);
  modal(`<p><b>Ачивки: ${esc(p.name)}</b></p>` + (list.map(a => `<div class="sect row">${achIcon(a.id)}<div class="grow">
      ${line(a.name, '+' + a.points)}
      <p class="dim">${a.auto ? 'выдана автоматически' : 'вручил(а): ' + esc(a.by)}</p></div></div>`).join('')
    || '<p class="dim">Пока ни одной.</p>'));
}

export default {
  title: 'ЛИДЕРЫ', label: 'Лидеры', icon: '🏆', live: true,
  render(root, app) {
    const rows = app.players.map(p => ({ p, total: scores(p).total }))
      .sort((a, b) => b.total - a.total || a.p.name.localeCompare(b.p.name));
    root.innerHTML = `<table>
      <thead><tr><th class="c-rank">#</th><th>Игрок</th><th class="c-score">Очки</th><th class="c-btn"></th><th class="c-btn"></th></tr></thead>
      <tbody>${rows.map(({ p, total }, i) => `<tr class="${p.id === app.me?.id ? 'mine' : ''}">
        <td class="c-rank">${i + 1}</td>
        <td><div class="row"><img class="ava" src="${avatarSrc(p.avatar)}" alt=""><span class="name grow">${esc(p.name)}</span></div></td>
        <td class="c-score num">${total}</td>
        <td class="c-btn"><button class="icon" data-d="${esc(p.id)}" aria-label="За что очки">📋</button></td>
        <td class="c-btn"><button class="icon" data-m="${esc(p.id)}" aria-label="Ачивки">🎖️</button></td>
      </tr>`).join('')}</tbody></table>`;
    root.querySelector('table').onclick = e => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.d) details(app.player(b.dataset.d));
      else medals(app.player(b.dataset.m));
    };
  },
};
