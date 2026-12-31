// node --test
import test from 'node:test';
import assert from 'node:assert/strict';
import { scores, doodlePoints } from '../js/score.js';
import { addDrink, giveAchievement, finishKings, saveRecord, playerId, addCoin } from '../js/actions.js';

test('doodle: 1 очко за 50 м, потолок 15', () => {
  assert.equal(doodlePoints(49), 0);
  assert.equal(doodlePoints(520), 10);
  assert.equal(doodlePoints(100000), 15);
});

test('напитки и отмена', () => {
  const p = {};
  addDrink(p, 'beer', 1); addDrink(p, 'vodka', 1); addDrink(p, 'vodka', -1); addDrink(p, 'vodka', -1);
  assert.equal(scores(p).party, 3);
});

test('ачивку нельзя выдать дважды', () => {
  const p = {};
  assert.equal(giveAchievement(p, 'rapper', 'Маша'), true);
  assert.equal(giveAchievement(p, 'rapper', 'Игорь'), false);
  assert.equal(scores(p).achievements, 7);
});

test('итоги «Четырёх королей»: +50 и кубок, остальным +15', () => {
  const docs = { a: {}, b: {} };
  finishKings(docs, 'a');
  assert.deepEqual([scores(docs.a).kings, scores(docs.a).achievements, scores(docs.a).total], [50, 10, 60]);
  assert.deepEqual([scores(docs.b).kings, scores(docs.b).achievements], [15, 0]);
  finishKings(docs, 'a'); // повторный кубок: очки растут в обеих категориях
  assert.deepEqual([scores(docs.a).kings, scores(docs.a).achievements], [100, 20]);
});

test('рекорд и идентификатор по имени', () => {
  const p = {};
  assert.equal(saveRecord(p, 100), true);
  assert.equal(saveRecord(p, 90), false);
  assert.equal(playerId('  Маша '), playerId('маша'));
});

test('лучшие результаты двух игр складываются, потолок у каждой свой', () => {
  assert.equal(scores({ doodleBest: 520, records: { bike: 800 } }).games, 18);
  assert.equal(scores({ doodleBest: 100, records: { bike: 99999 } }).games, 17);
});

test('монетки добавляются в общий рейтинг без потолка', () => {
  const doc = { records: { bike: 500 } };
  for (let i = 0; i < 20; i++) addCoin(doc);
  assert.equal(doc.records.bike, 500);
  assert.equal(scores(doc).coins, 20);
  assert.equal(scores(doc).total, 25);
});
