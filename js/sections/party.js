import { DRINK_GROUPS } from '../config/drinks.js';
import { DRINKS, scores } from '../score.js';
import { addDrink } from '../actions.js';
import { toast, safe } from '../ui.js';
import { play, unlockAudio } from '../audio.js';

const LOCK_MS = 1500; // защита от двойного нажатия
let lockedUntil = 0;

export default {
  title: 'PARTY TASKS', label: 'Напитки', icon: '🍹', live: true,
  render(root, app) {
    const me = app.me;
    root.innerHTML = `<p class="dim">Твои очки за напитки: <b>${scores(me).party}</b></p>` +
      DRINK_GROUPS.map(g => `<h2>${g.title} · +${g.points}</h2>` + g.drinks.map(d => `
        <button class="btn item" style="--c:${g.color}" data-id="${d.id}">
          <span aria-hidden="true">${d.icon}</span><span class="grow">${d.name}</span>
          ${me.drinks?.[d.id] ? `<span class="dim">×${me.drinks[d.id]}</span>` : ''}
          <span class="num" style="color:${g.color}">+${g.points}</span>
        </button>`).join('')).join('');
    root.onclick = async e => {
      const b = e.target.closest('[data-id]');
      if (!b || Date.now() < lockedUntil) return;
      lockedUntil = Date.now() + LOCK_MS;
      const drink = DRINKS.find(d => d.id === b.dataset.id);
      const change = delta => safe(app.store.tx([me.id], docs => addDrink(docs[me.id], drink.id, delta)));
      unlockAudio([drink.sound]); // из касания, до await — иначе iOS молчит
      const sound = play(drink.sound);
      await change(1);
      const src = await sound;
      toast(`${drink.name}: +${drink.points}`, {
        color: drink.color,
        // «Отменить» живёт, пока играет мелодия, и обрывает её
        ms: Math.max(6000, (src?.buffer.duration || 0) * 1000),
        undo: () => {
          src?.stop();
          change(-1);
        },
      });
    };
    return () => (root.onclick = null);
  },
};
