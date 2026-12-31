export const AVATARS = ['apple', 'banana', 'strawberry', 'cherry', 'bee', 'fly', 'penguin', 'leopard',
  'knight', 'tiger', 'bunny', 'general', 'soldier', 'gentleman', 'ranger'];
export const avatarSrc = a => `assets/avatars/${AVATARS.includes(a) ? a : 'bee'}.png`;

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

export function modal(html) {
  const d = document.createElement('dialog');
  d.innerHTML = html + '<button class="btn" data-close style="width:100%">Закрыть</button>';
  d.addEventListener('click', e => (e.target.closest('[data-close]') || e.target === d) && d.close());
  d.addEventListener('close', () => d.remove());
  document.body.append(d);
  d.showModal();
  return d;
}

export function toast(text, { undo, color, ms = 5000 } = {}) {
  const t = document.createElement('div');
  t.className = 'toast';
  if (color) t.style.setProperty('--c', color);
  t.innerHTML = `<span>${esc(text)}</span>`;
  if (undo) {
    const b = document.createElement('button');
    b.textContent = 'Отменить';
    b.onclick = () => { t.remove(); undo(); };
    t.append(b);
  }
  document.getElementById('toasts').append(t);
  setTimeout(() => t.remove(), ms);
  return t;
}

export function avatarPicker(container, selected, onPick) {
  container.className = 'avatars';
  container.innerHTML = AVATARS.map(a =>
    `<button type="button" data-a="${a}" aria-label="${a}" aria-pressed="${a === selected}"><img src="${avatarSrc(a)}" alt=""></button>`).join('');
  container.onclick = e => {
    const b = e.target.closest('[data-a]');
    if (!b) return;
    container.querySelectorAll('[data-a]').forEach(x => x.setAttribute('aria-pressed', x === b));
    onPick(b.dataset.a);
  };
}

/** Ошибку записи показываем пользователю, а не теряем молча. */
/** «ник · N м» лучшего игрока; get(p) достаёт его рекорд */
export function topRecord(players, get) {
  const best = players.reduce((a, b) => (get(b) > (a ? get(a) : 0) ? b : a), null);
  return best ? `${best.name} · ${get(best)} м` : '—';
}

export async function safe(promise) {
  try { return await promise; } catch (e) {
    console.error(e);
    toast(e.code === 'permission-denied'
      ? 'Firebase запретил запись: опубликуйте firestore.rules в консоли.'
      : 'Не получилось сохранить. Проверьте интернет.');
    throw e;
  }
}
