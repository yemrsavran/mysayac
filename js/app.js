// Dört sayaç sayfasının ortak ekranı. Hangi yöntem olduğunu sayfadaki data-mode belirler.
(function () {
  const MIN = 60000;
  const C = window.TimerCore;

  // Süreleri değiştirmek için bu bölümü düzenleyin (dakika)
  const MODES = {
    pomodoro: { study: 25, rest: 5, unit: 'pomodoro', goal: 4 },
    etut: { study: 50, rest: 10, unit: 'etüt', goal: 4 },
    'geri-sayim': { quick: [15, 30, 45, 60, 90] },
    'sinav-sayaci': {
      // Kaynak: ÖSYM 2026 YKS ve KPSS lisans duyuruları, MEB 2026 LGS duyurusu
      exams: [
        { id: 'tyt', name: 'TYT', minutes: 165 },
        { id: 'ayt', name: 'AYT', minutes: 180 },
        { id: 'lgs1', name: 'LGS sözel', minutes: 75 },
        { id: 'lgs2', name: 'LGS sayısal', minutes: 80 },
        { id: 'kpss', name: 'KPSS lisans (GY-GK)', minutes: 130 },
        { id: 'diger', name: 'Diğer' },
      ],
    },
  };

  const root = document.getElementById('app');
  const modeId = root.dataset.mode;
  const mode = MODES[modeId];
  const cycle = Boolean(mode.rest); // ders ve mola turları olan yöntemler

  const settings = { goal: mode.goal, minutes: 40, exam: 'tyt', ...Store.read('settings.' + modeId) };
  let state = Store.read('timer.' + modeId) || fresh('study');

  function lengthOf(phase) {
    if (cycle) return (phase === 'rest' ? mode.rest : mode.study) * MIN;
    const exam = mode.exams && mode.exams.find((e) => e.id === settings.exam);
    return ((exam && exam.minutes) || settings.minutes) * MIN;
  }
  function fresh(phase) { return { phase, timer: C.create(lengthOf(phase)) }; }

  /* ---------- Ekranın kurulması ---------- */

  const ticks = Array.from({ length: 60 }, (_, i) =>
    `<line x1="50" y1="3" x2="50" y2="${i % 5 ? 8 : 11}" transform="rotate(${i * 6} 50 50)"/>`).join('');

  const minutesField = (label) => `
    <div id="minutesBox">
      <div class="minutes">
        <input id="minutes" type="text" inputmode="numeric" maxlength="3" aria-label="${label}" aria-describedby="minutesError">
        <span>dakika</span>
      </div>
      <p class="error" id="minutesError" role="alert" hidden>1 ile 600 arasında bir tam sayı yazın.</p>
    </div>`;

  let setup;
  if (cycle) {
    setup = `<section>
      <h2>Bugünkü hedef</h2>
      <div class="stepper">
        <button type="button" id="less" aria-label="Hedefi azalt">−</button>
        <output id="goal"></output>
        <button type="button" id="more" aria-label="Hedefi artır">+</button>
        <span>${mode.unit}</span>
      </div>
      <ul class="bubbles" id="bubbles" aria-hidden="true"></ul>
      <p class="hint" id="goalText"></p>
    </section>`;
  } else if (mode.exams) {
    setup = `<fieldset id="setup"><legend>Hangi sınav?</legend><div class="options">${mode.exams.map((e) => `
      <label><input type="radio" name="exam" value="${e.id}"><span>${e.name}</span>
      <span>${e.minutes ? e.minutes + ' dakika' : 'süreyi siz yazın'}</span></label>`).join('')}</div>
      ${minutesField('Sınav süresi')}<p class="hint" id="lockHint" hidden>Sınavı değiştirmek için önce sayacı sıfırlayın.</p></fieldset>`;
  } else {
    setup = `<fieldset id="setup"><legend>Ne kadar çalışacaksınız?</legend>${minutesField('Çalışma süresi')}
      <div class="quick">${mode.quick.map((m) => `<button type="button" data-minutes="${m}" aria-label="${m} dakika">${m}</button>`).join('')}</div>
      <p class="hint" id="lockHint" hidden>Süreyi değiştirmek için önce sayacı sıfırlayın.</p></fieldset>`;
  }

  root.innerHTML = `
    <div class="clock">
      <div class="face">
        <svg viewBox="0 0 100 100" aria-hidden="true">${ticks}</svg>
        <div class="readout"><div class="digits" id="digits" role="timer"></div><div class="phase" id="phase"></div></div>
      </div>
      <p class="status" id="status" role="status"></p>
      <div class="actions">
        <button type="button" class="btn" id="main"></button>
        <button type="button" class="btn plain" id="reset"></button>
      </div>
      <div class="extras">
        <button type="button" class="textbtn" id="full">Tam ekran</button>
        <button type="button" class="textbtn" id="bell">Zili dene</button>
      </div>
    </div>
    <div class="side">${setup}
      <section><h2>Bugün toplam</h2><p class="total" id="total"></p>
      <p class="hint">Molalar sayılmaz. Kayıt yalnızca bu tarayıcıda tutulur.</p></section>
    </div>`;

  const $ = (id) => document.getElementById(id);
  const lines = [...root.querySelectorAll('.face line')];
  const baseTitle = document.title;

  /* ---------- Zil ve ekranın açık kalması ---------- */

  let audio = null;
  function unlockAudio() {
    // Tarayıcılar sese ancak kullanıcı bir yere tıkladıktan sonra izin verir
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    audio ||= new Audio();
    if (audio.state !== 'running') audio.resume().catch(() => {});
  }
  function ring() {
    if (!audio) return;
    [0, 0.9, 1.8].forEach((delay) => {
      [[660, 0.3], [1320, 0.12], [1980, 0.06]].forEach(([freq, volume]) => {
        const osc = audio.createOscillator();
        const gain = audio.createGain();
        const at = audio.currentTime + delay;
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(volume, at);
        gain.gain.exponentialRampToValueAtTime(0.0001, at + 1.6);
        osc.connect(gain).connect(audio.destination);
        osc.start(at);
        osc.stop(at + 1.7);
      });
    });
  }

  let wakeLock = null;
  let wakePending = false;
  async function syncWakeLock() {
    const wanted = () => state.timer.status === 'running' && document.visibilityState === 'visible';
    if (!('wakeLock' in navigator) || wakePending) return;
    if (wanted() && !wakeLock) {
      wakePending = true;
      try {
        const lock = await navigator.wakeLock.request('screen');
        wakeLock = lock;
        lock.addEventListener('release', () => { if (wakeLock === lock) wakeLock = null; });
      } catch { /* pil tasarrufu gibi durumlarda izin verilmeyebilir */ }
      wakePending = false;
    }
    if (!wanted() && wakeLock) { wakeLock.release(); wakeLock = null; }
  }

  /* ---------- Durum değişiklikleri ---------- */

  function setState(next) {
    state = next;
    Store.write('timer.' + modeId, state);
    syncWakeLock();
    render();
  }

  function addToDay(ms, at, completed) {
    // Dün biten bir sayaç bugünün toplamına yazılmaz
    if (C.dayKey(at) !== C.dayKey(Date.now())) return;
    Store.write('day', C.addStudy(Store.today(), ms, completed ? modeId : null));
  }

  function complete() {
    // Aynı sayaç başka sekmede de açıksa tur iki kez sayılmasın
    const saved = Store.read('timer.' + modeId);
    if (saved && saved.timer.status !== 'running') { state = saved; syncWakeLock(); render(); return; }
    const { timer, phase } = state;
    if (phase === 'study') addToDay(timer.durationMs, timer.endAt, cycle);
    const late = Date.now() - timer.endAt > MIN;
    setState({ phase, timer: C.finish(timer) });
    if (!late) ring();
  }

  function onMain() {
    unlockAudio();
    const now = Date.now();
    if (C.isDue(state.timer, now)) return complete();
    const { status } = state.timer;
    if (status === 'running') return setState({ ...state, timer: C.pause(state.timer, now) });
    if (status === 'finished') {
      const next = cycle && state.phase === 'study' ? 'rest' : 'study';
      const ready = fresh(next);
      return setState({ ...ready, timer: C.start(ready.timer, now) });
    }
    if (status === 'idle' && !minutesValid()) { $('minutes').focus(); return; }
    setState({ ...state, timer: C.start(state.timer, now) });
  }

  function onReset() {
    const now = Date.now();
    if (C.isDue(state.timer, now)) complete();
    const { status } = state.timer;
    // Yarıda bırakılan dersin çalışılan kısmı günlük toplama eklenir
    if (state.phase === 'study' && (status === 'running' || status === 'paused')) {
      addToDay(C.elapsed(state.timer, now), now, false);
    }
    setState(fresh('study'));
  }

  /* ---------- Ayarlar ---------- */

  const usesMinutes = () => !cycle && (!mode.exams || settings.exam === 'diger');
  const minutesValid = () => !usesMinutes() || C.parseMinutes($('minutes').value) !== null;

  function applySettings() {
    Store.write('settings.' + modeId, settings);
    if (!cycle && !['running', 'paused'].includes(state.timer.status)) setState(fresh('study'));
    else render();
  }

  if (cycle) {
    $('less').onclick = () => { settings.goal = Math.max(1, settings.goal - 1); applySettings(); };
    $('more').onclick = () => { settings.goal = Math.min(12, settings.goal + 1); applySettings(); };
  } else {
    const input = $('minutes');
    input.value = settings.minutes;
    input.oninput = () => {
      const value = C.parseMinutes(input.value);
      input.setAttribute('aria-invalid', String(value === null));
      $('minutesError').hidden = value !== null;
      if (value !== null) { settings.minutes = value; applySettings(); }
    };
    root.querySelectorAll('[data-minutes]').forEach((b) => {
      b.onclick = () => { input.value = b.dataset.minutes; input.oninput(); };
    });
    root.querySelectorAll('[name=exam]').forEach((r) => {
      r.checked = r.value === settings.exam;
      r.onchange = () => { settings.exam = r.value; applySettings(); };
    });
  }

  /* ---------- Çizim ---------- */

  function setText(el, text) { if (el.textContent !== text) el.textContent = text; }

  function labels() {
    const { status } = state.timer;
    const rest = state.phase === 'rest';
    if (status === 'running') return ['Duraklat', 'Sıfırla', ''];
    if (status === 'paused') return ['Devam et', 'Sıfırla', 'Duraklatıldı'];
    if (status === 'idle') return ['Başlat', '', ''];
    if (!cycle) return ['Yeniden başlat', 'Sıfırla', 'Süre doldu.'];
    if (rest) return ['Derse başla', 'Sıfırla', 'Mola bitti.'];
    const reached = (Store.today().done[modeId] || 0) === settings.goal;
    return ['Molayı başlat', 'Molayı atla', reached ? 'Bugünkü hedefinizi tamamladınız.' : 'Ders bitti, mola zamanı.'];
  }

  function render() {
    const now = Date.now();
    const { timer, phase } = state;
    const left = C.remaining(timer, now);
    const text = C.formatTime(left);
    const digits = $('digits');
    if (digits.dataset.text !== text) {
      digits.dataset.text = text;
      digits.classList.toggle('long', text.length > 5);
      digits.innerHTML = [...text].map((c) => `<span${c === ':' ? ' class="sep"' : ''}>${c}</span>`).join('');
      digits.setAttribute('aria-label', 'Kalan süre ' + text);
    }

    const used = 1 - left / timer.durationMs;
    lines.forEach((line, i) => line.classList.toggle('on', left > 0 && i / 60 >= used - 1e-9));
    root.classList.toggle('is-break', phase === 'rest');

    const exam = mode.exams && mode.exams.find((e) => e.id === settings.exam);
    setText($('phase'), phase === 'rest' ? 'Mola' : exam ? (exam.minutes ? exam.name : 'Sınav') : 'Ders');

    const [main, reset, status] = labels();
    setText($('main'), main);
    setText($('reset'), reset);
    $('reset').hidden = !reset;
    setText($('status'), status);

    const busy = timer.status === 'running' || timer.status === 'paused';
    document.title = busy ? `${text} ${phase === 'rest' ? 'mola' : 'kaldı'} | ${baseTitle}`
      : timer.status === 'finished' ? `Süre doldu | ${baseTitle}` : baseTitle;

    const day = Store.today();
    const live = busy && phase === 'study' ? C.elapsed(timer, now) : 0;
    const total = Math.floor((day.studiedMs + live) / MIN);
    setText($('total'), total < 60 ? `${total} dakika` : `${Math.floor(total / 60)} saat ${total % 60} dakika`);

    if (cycle) {
      const done = day.done[modeId] || 0;
      const key = done + '/' + settings.goal;
      if ($('bubbles').dataset.key !== key) {
        $('bubbles').dataset.key = key;
        $('goal').textContent = settings.goal;
        $('less').disabled = settings.goal <= 1;
        $('more').disabled = settings.goal >= 12;
        $('bubbles').innerHTML = Array.from({ length: Math.max(done, settings.goal) }, (_, i) =>
          `<li${i < done ? ' class="done"' : ''}>${i + 1}</li>`).join('');
        $('goalText').textContent = done ? `${done} ${mode.unit} tamamlandı.` : `Her biten ${mode.unit} bir yuvarlağı doldurur.`;
      }
    } else {
      $('setup').disabled = busy;
      $('lockHint').hidden = !busy;
      $('minutesBox').hidden = !usesMinutes();
    }
  }

  function tick() {
    if (C.isDue(state.timer, Date.now())) complete();
    else if (state.timer.status === 'running') render();
  }

  /* ---------- Bağlantılar ---------- */

  $('main').onclick = onMain;
  $('reset').onclick = onReset;
  $('bell').onclick = () => { unlockAudio(); ring(); };
  document.addEventListener('pointerdown', unlockAudio, { once: true });

  if (document.fullscreenEnabled) {
    $('full').onclick = () => {
      const change = document.fullscreenElement ? document.exitFullscreen() : root.requestFullscreen();
      change.catch(() => {}); // tarayıcı izin vermezse normal görünümde kalınır
    };
    document.addEventListener('fullscreenchange', () => {
      setText($('full'), document.fullscreenElement ? 'Tam ekrandan çık' : 'Tam ekran');
    });
  } else $('full').hidden = true;

  document.addEventListener('visibilitychange', () => { tick(); render(); syncWakeLock(); });
  window.addEventListener('storage', () => {
    state = Store.read('timer.' + modeId) || fresh('study');
    syncWakeLock();
    render();
  });

  // Arka plandaki sekmelerde zamanlayıcılar dakikada bire kadar yavaşlatılır ve zil gecikir.
  // Worker (sayfadan ayrı çalışan küçük betik) bu yavaşlatmadan etkilenmez.
  try {
    const url = URL.createObjectURL(new Blob(['setInterval(() => postMessage(0), 250)'], { type: 'text/javascript' }));
    new Worker(url).onmessage = tick;
  } catch { setInterval(tick, 250); }

  render();
  tick();
  syncWakeLock();
})();
