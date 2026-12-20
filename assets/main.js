/* Hanji Days — tiny vanilla JS: reveal, tear-off pad demo, paper sound */
(function () {
  'use strict';
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Scroll reveal
  var els = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    els.forEach(function (el) { io.observe(el); });
  } else { els.forEach(function (el) { el.classList.add('in'); }); }

  // Video: hide gracefully if missing; no autoplay with reduced motion
  var v = document.querySelector('.phone video');
  if (v) {
    v.addEventListener('error', function () { v.style.display = 'none'; }, true);
    var srcs = v.querySelectorAll('source');
    if (srcs.length) srcs[srcs.length - 1].addEventListener('error', function () { v.style.display = 'none'; });
    if (reduce) { v.removeAttribute('autoplay'); v.pause(); }
  }

  // ---- Tear-off pad ----
  var pad = document.getElementById('pad');
  if (!pad) return;
  var KO = (document.documentElement.lang || 'ko').indexOf('ko') === 0;
  var WD_KO = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'];
  var WD_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var MONTHS_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  // [month, day, Korean name, English name] — solar public holidays (demo; substitute holidays are not included)
  var SOLAR_HOL = [[1, 1, '신정', "New Year’s Day"], [3, 1, '삼일절', 'Independence Movement Day'], [5, 5, '어린이날', "Children’s Day"],
    [6, 6, '현충일', 'Memorial Day'], [8, 15, '광복절', 'Liberation Day'], [10, 3, '개천절', 'National Foundation Day'],
    [10, 9, '한글날', 'Hangul Day'], [12, 25, '성탄절', 'Christmas Day']];
  var N = 5, offset = 0, busy = false, soundOn = false, ctx = null;
  var now = new Date();
  var base = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12, 0, 0); // visitor's local today

  // Lunar date via the browser's Korean (dangi) calendar data; null if unsupported
  var fmt = null;
  try {
    fmt = new Intl.DateTimeFormat('ko-KR-u-ca-dangi', { month: 'numeric', day: 'numeric', timeZone: 'Asia/Seoul' });
    if (!fmt.resolvedOptions().calendar || fmt.resolvedOptions().calendar.indexOf('dangi') < 0) fmt = null;
  } catch (e) { fmt = null; }
  function lunarAt(y, mo, da) {
    if (!fmt) return null;
    try {
      var d = new Date(Date.UTC(y, mo, da, 3, 0, 0)); // 12:00 in Korea Standard Time
      var m, dd, leap = false;
      fmt.formatToParts(d).forEach(function (x) {
        if (x.type === 'month') { leap = /\D/.test(x.value); m = parseInt(x.value.replace(/\D/g, ''), 10); }
        if (x.type === 'day') dd = parseInt(x.value.replace(/\D/g, ''), 10);
      });
      return (m >= 1 && m <= 12 && dd >= 1 && dd <= 30) ? { m: m, d: dd, leap: leap } : null;
    } catch (e) { return null; }
  }
  function holiday(date, l) { // returns [ko, en] or null
    var m = date.getMonth() + 1, d = date.getDate(), i;
    for (i = 0; i < SOLAR_HOL.length; i++) if (SOLAR_HOL[i][0] === m && SOLAR_HOL[i][1] === d) return [SOLAR_HOL[i][2], SOLAR_HOL[i][3]];
    if (l && !l.leap) {
      if (l.m === 1 && (l.d === 1 || l.d === 2)) return ['설날', 'Seollal (Lunar New Year)'];
      if (l.m === 4 && l.d === 8) return ['부처님오신날', "Buddha’s Birthday"];
      if (l.m === 8 && l.d >= 14 && l.d <= 16) return ['추석', 'Chuseok'];
      if (l.m === 12) { // day before Seollal
        var t = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1, 12), n = lunarAt(t.getFullYear(), t.getMonth(), t.getDate());
        if (n && n.m === 1 && n.d === 1) return ['설날', 'Seollal (Lunar New Year)'];
      }
    }
    return null;
  }
  function build(i) {
    var d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + i, 12, 0, 0);
    var wd = d.getDay(), l = lunarAt(d.getFullYear(), d.getMonth(), d.getDate()), h = holiday(d, l);
    var son = l && !l.leap && (l.d % 10 === 9 || l.d % 10 === 0);
    var s = document.createElement('div');
    s.className = 'sheet' + (wd === 0 ? ' sun' : wd === 6 ? ' sat' : '') + (h ? ' hol' : '');
    s.dataset.i = i;
    var top, sub, foot = '';
    if (KO) {
      top = '<b>' + (d.getMonth() + 1) + '월</b> ' + d.getFullYear() + '년';
      sub = h ? '<em>' + h[0] + '</em>' : '';
      if (l) foot = '<div><strong>음력 ' + (l.leap ? '윤' : '') + l.m + '월 ' + l.d + '일</strong>' + (son ? '손 없는 날 · 전통에 따른 풀이예요' : '&nbsp;') + '</div>' + (son ? '<span class="seal" aria-hidden="true">손</span>' : '');
    } else {
      top = '<b>' + MONTHS_EN[d.getMonth()] + '</b> ' + d.getFullYear();
      sub = h ? '<em>' + h[1] + '</em>' : '';
      if (l) foot = '<div><strong>Lunar ' + (l.leap ? 'leap ' : '') + l.m + '/' + l.d + '</strong>' + (son ? '“No-son” day (손 없는 날), a tradition' : '&nbsp;') + '</div>' + (son ? '<span class="seal" aria-hidden="true">손</span>' : '');
    }
    s.innerHTML = '<div class="mo">' + top + '</div>' +
      '<div class="num" aria-hidden="true">' + d.getDate() + '</div>' +
      '<div class="wd">' + (KO ? WD_KO[wd] : WD_EN[wd]) + '</div>' +
      '<div class="sub">' + sub + '</div>' +
      (foot ? '<div class="foot">' + foot + '</div>' : '');
    s.setAttribute('aria-label', KO ? ((d.getMonth() + 1) + '월 ' + d.getDate() + '일 ' + WD_KO[wd] + (h ? ', ' + h[0] : '') + (l ? ', 음력 ' + l.m + '월 ' + l.d + '일' : ''))
      : (WD_EN[wd] + ', ' + MONTHS_EN[d.getMonth()] + ' ' + d.getDate() + (h ? ', ' + h[1] : '') + (l ? ', lunar ' + l.m + '/' + l.d : '')));
    return s;
  }
  function layout() {
    var list = pad.querySelectorAll('.sheet:not(.gone)');
    list.forEach(function (s, k) { s.dataset.pos = Math.min(k, 3); });
  }
  for (var k = 0; k < N; k++) pad.appendChild(build(offset + k));
  layout();
  var live = document.getElementById('pad-live');

  // Paper rustle: short band-passed noise, synthesized; only after a user gesture and only when enabled
  function flick() {
    if (!soundOn) return;
    try {
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state === 'suspended') ctx.resume();
      var dur = 0.34, n = Math.floor(ctx.sampleRate * dur), buf = ctx.createBuffer(1, n, ctx.sampleRate), ch = buf.getChannelData(0);
      for (var i = 0; i < n; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / n) * (0.55 + 0.45 * Math.random());
      var src = ctx.createBufferSource(); src.buffer = buf;
      var bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 0.8;
      bp.frequency.setValueAtTime(1500, ctx.currentTime); bp.frequency.exponentialRampToValueAtTime(5200, ctx.currentTime + dur);
      var hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 600;
      var g = ctx.createGain(); g.gain.setValueAtTime(0.0001, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.4, ctx.currentTime + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
      src.connect(bp); bp.connect(hp); hp.connect(g); g.connect(ctx.destination); src.start();
    } catch (e) { /* sound is optional */ }
  }
  function turn() {
    if (busy) return; busy = true;
    var top = pad.querySelector('.sheet:not(.gone)');
    flick();
    var i = +top.dataset.i;
    pad.appendChild(build(i + N));
    top.classList.add('gone'); layout();
    var done = function () { if (top.parentNode) top.parentNode.removeChild(top); busy = false; layout(); };
    if (reduce) done(); else setTimeout(done, 800);
    if (live) live.textContent = pad.querySelector('.sheet:not(.gone)').getAttribute('aria-label');
  }
  var y0 = null;
  pad.addEventListener('pointerdown', function (e) { y0 = e.clientY; });
  pad.addEventListener('pointerup', function (e) {
    if (y0 === null) return;
    var dy = e.clientY - y0; y0 = null;
    if (Math.abs(dy) < 8 || dy < -24) turn();
  });
  pad.addEventListener('pointercancel', function () { y0 = null; });
  pad.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowUp') { e.preventDefault(); turn(); } });
  var b = document.getElementById('turn-btn'); if (b) b.addEventListener('click', turn);
  var t = document.getElementById('sound-btn');
  if (t) t.addEventListener('click', function () {
    soundOn = !soundOn; t.setAttribute('aria-pressed', soundOn);
    t.textContent = KO ? (soundOn ? '소리: 켜짐' : '소리: 꺼짐') : (soundOn ? 'Sound: on' : 'Sound: off');
    if (soundOn) flick();
  });
})();
