// Sayaç mantığının otomatik kontrolleri. Çalıştırmak için: node --test
const test = require('node:test');
const assert = require('node:assert/strict');
const core = require('../js/timer-core.js');

const MIN = 60000;

test('süre gerçek saate göre azalır', () => {
  const t = core.start(core.create(25 * MIN), 1000);
  assert.equal(core.remaining(t, 1000 + 10 * MIN), 15 * MIN);
  assert.equal(core.elapsed(t, 1000 + 10 * MIN), 10 * MIN);
});

test('süre sıfırın altına inmez ve bittiği anlaşılır', () => {
  const t = core.start(core.create(MIN), 0);
  assert.equal(core.isDue(t, MIN - 1), false);
  assert.equal(core.isDue(t, MIN), true);
  assert.equal(core.remaining(t, 5 * MIN), 0);
});

test('duraklatılan sayaç beklerken süre kaybetmez', () => {
  let t = core.start(core.create(10 * MIN), 0);
  t = core.pause(t, 4 * MIN);
  assert.equal(core.remaining(t, 60 * MIN), 6 * MIN);
  assert.equal(core.isDue(t, 60 * MIN), false);
  t = core.start(t, 60 * MIN);
  assert.equal(core.remaining(t, 61 * MIN), 5 * MIN);
});

test('biten sayaç sıfır gösterir, tekrar başlatılınca baştan başlar', () => {
  let t = core.finish(core.start(core.create(MIN), 0));
  assert.equal(core.remaining(t, 9 * MIN), 0);
  t = core.start(t, 10 * MIN);
  assert.equal(core.remaining(t, 10 * MIN), MIN);
});

test('süre yazımı', () => {
  assert.equal(core.formatTime(25 * MIN), '25:00');
  assert.equal(core.formatTime(59001), '01:00');
  assert.equal(core.formatTime(0), '00:00');
  assert.equal(core.formatTime(165 * MIN), '2:45:00');
});

test('dakika girişi 1 ile 600 arasında tam sayı olmalı', () => {
  assert.equal(core.parseMinutes('45'), 45);
  for (const bad of ['', '0', '-5', '601', '12.5', 'abc']) assert.equal(core.parseMinutes(bad), null);
});

test('yeni günde günlük kayıt sıfırlanır', () => {
  const day1 = new Date(2026, 0, 1, 23, 0).getTime();
  const day2 = new Date(2026, 0, 2, 1, 0).getTime();
  const rec = core.addStudy(core.dayRecord(null, day1), 25 * MIN, 'pomodoro');
  assert.equal(core.dayRecord(rec, day1).done.pomodoro, 1);
  assert.equal(core.dayRecord(rec, day1).studiedMs, 25 * MIN);
  assert.equal(core.dayRecord(rec, day2).studiedMs, 0);
});
