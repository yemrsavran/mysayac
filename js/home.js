// Ana sayfa: bugünkü toplamı ve yarım kalan sayaçları gösterir
(function () {
  const names = { pomodoro: 'Pomodoroya', etut: 'Etüde', 'geri-sayim': 'Geri sayıma', 'sinav-sayaci': 'Sınava' };
  function refresh() {
    const minutes = Math.floor(Store.today().studiedMs / 60000);
    const line = document.getElementById('today');
    line.hidden = minutes < 1;
    line.textContent = `Bugün ${minutes} dakika çalıştınız.`;
    document.querySelectorAll('[data-open]').forEach((link) => {
      const mode = link.dataset.open;
      const saved = Store.read('timer.' + mode);
      const open = saved && ['running', 'paused'].includes(saved.timer.status);
      link.dataset.label ||= link.textContent;
      link.textContent = open ? names[mode] + ' dön' : link.dataset.label;
    });
  }
  refresh();
  window.addEventListener('storage', refresh);
  window.addEventListener('pageshow', refresh);
})();
