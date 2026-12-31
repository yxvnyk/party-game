// Два хранилища с одним интерфейсом: subscribe(cb) и tx(ids, fn).
// fn получает { id: doc | undefined }, меняет объект; всё, что в нём осталось, записывается.
import { firebaseConfig } from './config/firebase.js';

const SDK = 'https://www.gstatic.com/firebasejs/11.10.0/';
export const isLocal = !firebaseConfig.apiKey;

function localStore() {
  const KEY = 'pg_players';
  const read = () => JSON.parse(localStorage.getItem(KEY) || '{}');
  const subs = new Set();
  const emit = () => {
    const list = Object.entries(read()).map(([id, d]) => ({ id, ...d }));
    subs.forEach(cb => cb(list));
  };
  addEventListener('storage', e => e.key === KEY && emit());
  return {
    subscribe(cb) { subs.add(cb); emit(); },
    async tx(ids, fn) {
      const all = read();
      const docs = Object.fromEntries(ids.map(id => [id, all[id]]));
      const result = fn(docs);
      for (const id of ids) if (docs[id]) all[id] = docs[id];
      localStorage.setItem(KEY, JSON.stringify(all));
      emit();
      return result;
    },
    async wipe() {
      localStorage.removeItem(KEY);
      emit();
    },
  };
}

async function firestoreStore() {
  const { initializeApp } = await import(SDK + 'firebase-app.js');
  const fs = await import(SDK + 'firebase-firestore.js');
  const db = fs.getFirestore(initializeApp(firebaseConfig));
  return {
    subscribe(cb, onError) {
      fs.onSnapshot(fs.collection(db, 'players'),
        snap => cb(snap.docs.map(d => ({ id: d.id, ...d.data() }))), onError);
    },
    tx(ids, fn) {
      return fs.runTransaction(db, async t => {
        const refs = ids.map(id => fs.doc(db, 'players', id));
        const snaps = await Promise.all(refs.map(r => t.get(r)));
        const docs = Object.fromEntries(ids.map((id, i) => [id, snaps[i].data()]));
        const result = fn(docs);
        ids.forEach((id, i) => docs[id] && t.set(refs[i], docs[id]));
        return result;
      });
    },
    /** удаляет всех игроков; пароль сверяют правила Firestore, в коде сайта его нет */
    async wipe(password) {
      const { docs } = await fs.getDocsFromServer(fs.collection(db, 'players'));
      const mark = fs.writeBatch(db), drop = fs.writeBatch(db);
      docs.forEach(d => {
        mark.update(d.ref, { wipe: password });
        drop.delete(d.ref);
      });
      await mark.commit(); // неверный пароль отклоняется здесь, ничего не удаляется
      await drop.commit();
    },
  };
}

export const openStore = () => (isLocal ? localStore() : firestoreStore());
