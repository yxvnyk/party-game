// Очки задаются на группу. id напитка хранится в базе: не меняйте его у уже выпитых.
export const DRINK_GROUPS = [
  { title: 'Лёгкие (до 6%)', points: 3, color: '#6cf06c', drinks: [
    { id: 'beer', name: 'Пиво', icon: '🍺' },
    { id: 'cider', name: 'Сидр', icon: '🍏' },
  ] },
  { title: 'Средние (10–20%)', points: 6, color: '#ffd23f', drinks: [
    { id: 'wine', name: 'Вино', icon: '🍷' },
    { id: 'champagne', name: 'Шампанское', icon: '🥂' },
    { id: 'cocktail', name: 'Коктейль', icon: '🍹' },
  ] },
  { title: 'Крепкие (35–40%+)', points: 10, color: '#ff5d7a', drinks: [
    { id: 'vodka', name: 'Водка', icon: '🍸' },
    { id: 'whiskey', name: 'Виски', icon: '🥃' },
    { id: 'tequila', name: 'Текила', icon: '🌵' },
    { id: 'rum', name: 'Ром', icon: '🏴‍☠️' },
    { id: 'gin', name: 'Джин', icon: '🌿' },
  ] },
  { title: 'Элитные', points: 15, color: '#c77dff', drinks: [
    { id: 'samogon', name: 'Самогон', icon: '🫙' },
  ] },
];
