// Изменения профилей: чистые мутации docs, их выполняет db.tx в одной транзакции.
export const playerId = name => 'p_' + encodeURIComponent(name.trim().replace(/\s+/g, ' ').toLowerCase());

export function addDrink(doc, drinkId, delta) {
  doc.drinks ||= {};
  doc.drinks[drinkId] = Math.max(0, (doc.drinks[drinkId] || 0) + delta);
}

/** false, если такая ачивка уже есть */
export function giveAchievement(doc, achId, by) {
  doc.achievements ||= {};
  if (doc.achievements[achId]) return false;
  doc.achievements[achId] = { by, at: Date.now() };
  return true;
}

export function finishKings(docs, drinkerId) {
  for (const [id, doc] of Object.entries(docs)) {
    doc.kings ||= { cups: 0, plays: 0 };
    if (id === drinkerId) {
      doc.kings.cups++;
      giveAchievement(doc, 'royal_cup', 'игра');
    } else {
      doc.kings.plays++;
    }
  }
}

/** true, если это новый рекорд */
export function saveRecord(doc, meters) {
  if (meters <= (doc.doodleBest || 0)) return false;
  doc.doodleBest = meters;
  return true;
}

/** монетки лежат в records, чтобы не менять правила Firestore */
export function addCoin(doc) {
  doc.records = { ...doc.records, coins: (doc.records?.coins || 0) + 1 };
}

export function saveBikeRecord(doc, meters) {
  if (meters <= (doc.records?.bike || 0)) return false;
  doc.records = { ...doc.records, bike: meters };
  return true;
}
