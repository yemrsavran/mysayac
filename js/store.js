// Kayıtlar yalnızca ziyaretçinin kendi tarayıcısında (localStorage) tutulur.
window.Store = {
  read(key) {
    try { return JSON.parse(localStorage.getItem('odak.' + key)); } catch { return null; }
  },
  write(key, value) {
    // Gizli sekmede veya depolama kapalıysa sayaç yine çalışır, yalnızca hatırlamaz
    try { localStorage.setItem('odak.' + key, JSON.stringify(value)); } catch { /* yok sayılır */ }
  },
  today() { return TimerCore.dayRecord(this.read('day'), Date.now()); },
};
