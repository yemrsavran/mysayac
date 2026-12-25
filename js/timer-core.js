// Sayaç mantığı: ekranla ilgisi yoktur, yalnızca hesap yapar.
// Kalan süre "her saniye bir eksilt" diye değil, bitiş saatine bakılarak bulunur;
// böylece sekme arka planda yavaşlasa bile süre doğru kalır.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.TimerCore = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  const create = (durationMs) => ({ status: 'idle', durationMs, remainingMs: durationMs, endAt: null });

  function start(timer, now) {
    if (timer.status === 'running') return timer;
    const left = timer.status === 'finished' ? timer.durationMs : timer.remainingMs;
    return { ...timer, status: 'running', remainingMs: left, endAt: now + left };
  }

  function remaining(timer, now) {
    return timer.status === 'running' ? Math.max(0, timer.endAt - now) : timer.remainingMs;
  }

  function pause(timer, now) {
    if (timer.status !== 'running') return timer;
    return { ...timer, status: 'paused', remainingMs: remaining(timer, now), endAt: null };
  }

  const finish = (timer) => ({ ...timer, status: 'finished', remainingMs: 0, endAt: null });
  const elapsed = (timer, now) => timer.durationMs - remaining(timer, now);
  const isDue = (timer, now) => timer.status === 'running' && now >= timer.endAt;

  function formatTime(ms) {
    const total = Math.ceil(ms / 1000);
    const h = Math.floor(total / 3600);
    const pad = (n) => String(n).padStart(2, '0');
    const rest = pad(Math.floor((total % 3600) / 60)) + ':' + pad(total % 60);
    return h ? h + ':' + rest : rest;
  }

  function parseMinutes(text) {
    const value = String(text).trim();
    if (!/^\d+$/.test(value)) return null;
    const n = Number(value);
    return n >= 1 && n <= 600 ? n : null;
  }

  function dayKey(now) {
    const d = new Date(now);
    return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  }

  // Kayıt bugüne ait değilse boş bir gün döndürür
  function dayRecord(saved, now) {
    const date = dayKey(now);
    return saved && saved.date === date ? saved : { date, studiedMs: 0, done: {} };
  }

  // completedMode verilirse o yöntemin tamamlanan tur sayısı da artar
  function addStudy(record, ms, completedMode) {
    const done = { ...record.done };
    if (completedMode) done[completedMode] = (done[completedMode] || 0) + 1;
    return { ...record, studiedMs: record.studiedMs + ms, done };
  }

  return { create, start, pause, finish, remaining, elapsed, isDue, formatTime, parseMinutes, dayKey, dayRecord, addStudy };
});
