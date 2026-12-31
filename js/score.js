// Чистые функции: очки всегда считаются из фактов в профиле и конфигов.
import { SCORING } from './config/scoring.js';
import { DRINK_GROUPS } from './config/drinks.js';
import { ACHIEVEMENTS } from './config/achievements.js';

export const DRINKS = DRINK_GROUPS.flatMap(g => g.drinks.map(d => ({ ...d, points: g.points, sound: g.sound, color: g.color })));

export function drinkLines(p) {
  return DRINKS.filter(d => p.drinks?.[d.id] > 0)
    .map(d => ({ name: d.name, count: p.drinks[d.id], points: d.points * p.drinks[d.id] }));
}

export function achievementList(p) {
  // за кубок очки начисляются при каждой победе, остальные ачивки выдаются однажды
  return ACHIEVEMENTS.filter(a => p.achievements?.[a.id]).map(a => ({
    ...a, ...p.achievements[a.id], points: a.points * ((a.id === 'royal_cup' && p.kings?.cups) || 1),
  }));
}

export const doodlePoints = meters =>
  Math.min(SCORING.doodleMaxPoints, Math.floor((meters || 0) / SCORING.doodleMetersPerPoint));

export const bikePoints = meters =>
  Math.min(SCORING.doodleMaxPoints, Math.floor((meters || 0) / SCORING.bikeMetersPerPoint));

export function scores(p) {
  const sum = list => list.reduce((s, x) => s + x.points, 0);
  const s = {
    games: Math.max(doodlePoints(p.doodleBest), bikePoints(p.records?.bike)),
    party: sum(drinkLines(p)),
    kings: (p.kings?.cups || 0) * SCORING.kingsDrinker + (p.kings?.plays || 0) * SCORING.kingsParticipant,
    achievements: sum(achievementList(p)),
    coins: (p.records?.coins || 0) * SCORING.coinPoints,
  };
  s.total = s.games + s.party + s.kings + s.achievements + s.coins;
  return s;
}
