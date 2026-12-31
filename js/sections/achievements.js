import { ACHIEVEMENTS } from '../config/achievements.js';
import { giveAchievement } from '../actions.js';
import { esc, modal, toast, safe } from '../ui.js';
import { play, unlockAudio } from '../audio.js';
import { achIcon } from '../config/icons.js';

function give(app, a) {
  const players = [...app.players].sort((x, y) => x.name.localeCompare(y.name));
  const d = modal(`<p class="center">${achIcon(a.id)}</p><p><b>${esc(a.name)} · +${a.points}</b></p><p class="dim">${esc(a.desc)}</p>
    <label for="to">Кому вручаем?</label>
    <select id="to"><option value="">Выбери игрока</option>${players.map(p => {
      const has = p.achievements?.[a.id];
      return `<option value="${esc(p.id)}" ${has ? 'disabled' : ''}>${esc(p.name)}${has ? ' — уже есть' : ''}</option>`;
    }).join('')}</select>
    <button class="btn primary" id="ok" style="width:100%" disabled>Вручить</button>`);
  const select = d.querySelector('#to'), ok = d.querySelector('#ok');
  select.onchange = () => (ok.disabled = !select.value);
  ok.onclick = async () => {
    ok.disabled = true;
    unlockAudio(['achievement']); // звук разрешён только из касания, поэтому до await
    const id = select.value, by = app.me.name;
    const done = await safe(app.store.tx([id], docs => giveAchievement(docs[id], a.id, by)));
    d.close();
    if (done) play('achievement');
    toast(done ? `${app.player(id).name} получает «${a.name}»` : 'Эта ачивка у игрока уже есть');
  };
}

export default {
  title: 'АЧИВКИ', label: 'Ачивки', icon: '🎖️',
  render(root, app) {
    root.innerHTML = ACHIEVEMENTS.map(a => `
      <button class="btn item" data-id="${a.id}" ${a.auto ? 'disabled' : ''}>
        ${achIcon(a.id)}
        <span class="grow">${esc(a.name)}<br><span class="dim">${esc(a.desc)}${a.auto ? ' (выдаётся автоматически)' : ''}</span></span>
        <span class="num">+${a.points}</span>
      </button>`).join('');
    root.onclick = e => {
      const b = e.target.closest('[data-id]');
      if (b) give(app, ACHIEVEMENTS.find(a => a.id === b.dataset.id));
    };
    return () => (root.onclick = null);
  },
};
