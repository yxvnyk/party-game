import { DRINK_GROUPS } from '../config/drinks.js';
import { DRINKS, scores } from '../score.js';
import { addDrink } from '../actions.js';
import { toast, safe } from '../ui.js';
import { play, unlockAudio } from '../audio.js';

const LOCK_MS = 400; // защита только от случайного двойного касания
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
        </button>`).join('')).join('') +
      '<div style="height:110px"></div>'; // запас прокрутки: попап не закрывает нижние напитки
    root.onclick = e => {
      const b = e.target.closest('[data-id]');
      if (!b || Date.now() < lockedUntil) return;
      lockedUntil = Date.now() + LOCK_MS;
      const drink = DRINKS.find(d => d.id === b.dataset.id);
      const change = delta => safe(app.store.tx([me.id], docs => addDrink(docs[me.id], drink.id, delta)));
      unlockAudio([drink.sound]); // из касания — иначе iOS молчит
      const sound = play(drink.sound);
      const added = change(1);
      // окно сразу, не дожидаясь базы: на плохом интернете запись идёт секунды
      const popup = toast(`${drink.name}: +${drink.points}`, {
        color: drink.color,
        undo: () => {
          sound.then(src => src?.stop());
          added.then(() => change(-1), () => {}); // отменяем только то, что записалось
        },
      });
      added.catch(() => popup.remove()); // про ошибку скажет safe()
    };
    return () => (root.onclick = null);
  },
};
