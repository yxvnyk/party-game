// Новая игра: файл в js/games/ с { id, title, icon, desc, mount(root, app) => cleanup } и строка в GAMES.
import doodle from '../games/doodle.js';
import bike from '../games/bike.js';

const GAMES = [doodle, bike];

export default {
  title: 'ИГРЫ', label: 'Игры', icon: '🎮',
  render(root, app) {
    let stop;
    const catalog = () => {
      root.innerHTML = GAMES.map(g => `<button class="btn item" data-id="${g.id}">
        <span style="font-size:32px" aria-hidden="true">${g.icon}</span>
        <span class="grow"><b>${g.title}</b><br><span class="dim">${g.desc}</span></span></button>`).join('');
    };
    root.onclick = e => {
      const b = e.target.closest('[data-id]');
      if (b) {
        root.innerHTML = '';
        stop = GAMES.find(g => g.id === b.dataset.id).mount(root, app);
      } else if (e.target.closest('[data-back]')) {
        stop?.();
        stop = null;
        catalog();
      }
    };
    catalog();
    return () => { stop?.(); root.onclick = null; };
  },
};
