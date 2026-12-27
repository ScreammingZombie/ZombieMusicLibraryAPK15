(function () {
'use strict';

var ZR = window.ZR || null;
var base = null, serverName = '', failures = 0, discovering = false, connState = 'search';

function $(s, r) { return (r || document).querySelector(s); }
function el(tag, cls, html) {
  var e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html != null) e.innerHTML = html;
  return e;
}
function pad2(n) { return (n < 10 ? '0' : '') + n; }
function fmtTime(sec) { sec = Math.max(0, Math.floor(sec)); return pad2(Math.floor(sec / 60)) + ':' + pad2(sec % 60); }
function buzz(ms) { if (ZR && ZR.vibrate) { try { ZR.vibrate(ms || 12); } catch (e) {} } }

/* ------------------------------------------------------------ iconos */
var P = {
  power: '<path d="M12 3v9"/><path d="M6.3 6.8a8 8 0 1 0 11.4 0"/>',
  screen: '<rect x="2.5" y="4" width="19" height="12.5" rx="2"/><path d="M8 20.5h8M12 16.5v4"/>',
  navigation: '<path d="M12 3v18M3 12h18"/><path d="M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3"/>',
  input: '<rect x="6.5" y="2.5" width="11" height="19" rx="5.5"/><path d="M12 2.5v7M6.5 9.5h11"/>',
  fkeys: '<rect x="2" y="5" width="20" height="14" rx="2.5"/><path d="M8 9.5v5M8 9.5h3M8 12h2.4"/><path d="M14 9.5h3M14 12h3M14 14.5h3"/>',
  tasks: '<rect x="3" y="3.5" width="18" height="17" rx="2.5"/><path d="M6.5 15.5l3-3 2.5 2 4.5-5.5"/>',
  winamp: '<path d="M13 2.5L5 13.5h6l-1 8 8-11h-6z"/>',
  keyboard: '<rect x="2" y="5" width="20" height="14" rx="2.5"/><path d="M6 9h.01M10 9h.01M14 9h.01M18 9h.01M6 12.5h.01M10 12.5h.01M14 12.5h.01M18 12.5h.01M7.5 16h9"/>',
  vlc: '<path d="M12 3l7 17H5z"/><path d="M9.3 10.5h5.4M7.6 15h8.8M3.5 20.5h17"/>',
  video: '<rect x="2" y="6" width="20" height="12" rx="2"/><path d="M10 10.5l6 4v-8z" fill="currentColor"/>',
  switch: '<rect x="3" y="8" width="13" height="11" rx="2"/><path d="M8 8V6a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-3"/>',
  back: '<path d="M15 5l-7 7 7 7"/>',
  up: '<path d="M6 15l6-6 6 6"/>', down: '<path d="M6 9l6 6 6-6"/>', left: '<path d="M15 6l-6 6 6 6"/>', right: '<path d="M9 6l6 6-6 6"/>',
  play: '<path d="M7 4.5v15l12-7.5z" fill="currentColor"/>',
  pause: '<rect x="6" y="4.5" width="4" height="15" rx="1" fill="currentColor"/><rect x="14" y="4.5" width="4" height="15" rx="1" fill="currentColor"/>',
  stop: '<rect x="5.5" y="5.5" width="13" height="13" rx="2" fill="currentColor"/>',
  next: '<path d="M5 5v14l10-7z" fill="currentColor"/><path d="M18.5 5v14"/>',
  prev: '<path d="M19 5v14L9 12z" fill="currentColor"/><path d="M5.5 5v14"/>',
  rew: '<path d="M12 6v12l-8.5-6z" fill="currentColor"/><path d="M21 6v12l-8.5-6z" fill="currentColor"/>',
  fwd: '<path d="M12 6v12l8.5-6z" fill="currentColor"/><path d="M3 6v12l8.5-6z" fill="currentColor"/>',
  volup: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/>',
  voldn: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor"/><path d="M15.5 9a4 4 0 0 1 0 6"/>',
  mute: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor"/><path d="M16 9.5l5 5M21 9.5l-5 5"/>',
  shuffle: '<path d="M3 7h3.5c5 0 5 10 10 10H21M3 17h3.5c1.8 0 3-1 4-2.3M13.5 9.3C14.5 8 15.7 7 17.5 7H21"/><path d="M18.5 4.5L21 7l-2.5 2.5M18.5 14.5L21 17l-2.5 2.5"/>',
  repeat: '<path d="M4 11V9a3 3 0 0 1 3-3h12M20 13v2a3 3 0 0 1-3 3H5"/><path d="M16.5 3L20 6l-3.5 3M7.5 21L4 18l3.5-3"/>',
  full: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  sub: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M10 10.5a2.2 2.2 0 1 0 0 3M17 10.5a2.2 2.2 0 1 0 0 3"/>',
  audio: '<path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5" fill="currentColor"/><circle cx="16.5" cy="16" r="2.5" fill="currentColor"/>',
  lock: '<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>',
  sleep: '<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z"/>',
  hibernate: '<path d="M12 2.5v19M3.8 7.2l16.4 9.6M3.8 16.8L20.2 7.2"/><path d="M9.5 4.5L12 7l2.5-2.5M9.5 19.5L12 17l2.5 2.5"/>',
  logoff: '<path d="M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4"/><path d="M15 8l4 4-4 4M19 12H9"/>',
  restart: '<path d="M20 12a8 8 0 1 1-2.6-5.9"/><path d="M20.5 4v5h-5"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  open: '<path d="M14 4h6v6M20 4l-9 9"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>'
};
function ic(k, cls) {
  return '<svg class="' + (cls || 'ico') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + (P[k] || '') + '</svg>';
}

/* ------------------------------------------------------------ conexión */
function setConn(state) {
  connState = state;
  var cls = state === 'ok' ? 'dot ok' : (state === 'bad' ? 'dot bad' : 'dot');
  var dots = document.querySelectorAll('.dot');
  for (var i = 0; i < dots.length; i++) dots[i].className = cls;
  var t = state === 'ok' ? 'Connected to ' + serverName : (state === 'bad' ? 'Server not found' : 'Searching for server');
  $('#statusText').textContent = t;
}

function startDiscovery() {
  if (discovering) return;
  if (!ZR) return;
  discovering = true;
  setConn('search');
  try { ZR.discover(); } catch (e) { discovering = false; }
}
window.zrFound = function (ip, port, name) {
  discovering = false;
  base = 'http://' + ip + ':' + port;
  serverName = name || ip;
  failures = 0;
  setConn('ok');
};
window.zrNotFound = function () {
  discovering = false;
  base = null;
  setConn('bad');
  setTimeout(startDiscovery, 2500);
};
window.zrResume = function () { if (!base) startDiscovery(); else ping(); };

function onFail() {
  failures++;
  if (failures >= 2 && base) {
    base = null;
    failures = 0;
    setConn('search');
    startDiscovery();
  }
}
function ping() {
  if (!base) return;
  fetch(base + '/api/ping', { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) {
    failures = 0;
    if (j && j.name) serverName = j.name;
    if (connState !== 'ok') setConn('ok');
  }).catch(onFail);
}
setInterval(ping, 4000);

function call(path, body) {
  if (!base) return Promise.resolve(null);
  var o = { method: 'POST', cache: 'no-store' };
  if (body !== undefined) o.body = body;
  return fetch(base + path, o).then(function (r) { failures = 0; return r.json(); }).catch(function () { onFail(); return null; });
}
function getJSON(path) {
  if (!base) return Promise.resolve(null);
  return fetch(base + path, { cache: 'no-store' }).then(function (r) { failures = 0; return r.json(); }).catch(function () { onFail(); return null; });
}

/* ------------------------------------------------------------ botones */
function kbtn(html, onTap, opts) {
  opts = opts || {};
  var b = el('button', 'kbtn' + (opts.cls ? ' ' + opts.cls : ''), html);
  b.type = 'button';
  if (opts.click) {
    b.addEventListener('click', function () { buzz(); onTap(b); });
    return b;
  }
  var timer = null, rep = null;
  function fire() { buzz(); onTap(b); }
  function stop() { clearTimeout(timer); clearInterval(rep); timer = rep = null; b.classList.remove('down'); }
  b.addEventListener('pointerdown', function (e) {
    e.preventDefault();
    b.classList.add('down');
    fire();
    if (opts.repeat) timer = setTimeout(function () { rep = setInterval(fire, 85); }, 380);
  });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (ev) { b.addEventListener(ev, stop); });
  return b;
}
function flash(btn) { btn.classList.add('sent'); setTimeout(function () { btn.classList.remove('sent'); }, 600); }
function lbl(icon, text) { return (icon ? ic(icon) : '') + '<span class="t">' + text + '</span>'; }
function grid(cols, rows, cls) {
  var g = el('div', 'row ' + (cls || ''));
  g.style.gridTemplateColumns = 'repeat(' + cols + ',1fr)';
  if (rows) g.style.gridTemplateRows = 'repeat(' + rows + ',1fr)';
  return g;
}
function keyCall(name, mods) {
  return call('/api/key?name=' + encodeURIComponent(name) + (mods && mods.length ? '&mods=' + mods.join(',') : ''));
}

// Modificadores "pegajosos" (Ctrl, Alt, Shift, Win): se aplican a la próxima tecla.
function makeLatches(only) {
  var state = { ctrl: false, alt: false, shift: false, win: false };
  var btns = {};
  var list = [['ctrl', 'Ctrl'], ['alt', 'Alt'], ['shift', 'Shift'], ['win', 'Win']].filter(function (m) { return !only || only.indexOf(m[0]) >= 0; });
  var wrap = grid(list.length, 0);
  list.forEach(function (m) {
    var b = kbtn('<span class="t">' + m[1] + '</span>', function () {
      state[m[0]] = !state[m[0]];
      b.classList.toggle('on', state[m[0]]);
    });
    btns[m[0]] = b;
    wrap.appendChild(b);
  });
  return {
    el: wrap,
    active: function () { return Object.keys(state).filter(function (k) { return state[k]; }); },
    clear: function () { Object.keys(state).forEach(function (k) { state[k] = false; btns[k].classList.remove('on'); }); }
  };
}

/* ------------------------------------------------------------ remotes */
function buildPower(body) {
  var g = grid(2, 3, 'grow');
  [['Shutdown', 'power', 'shutdown'], ['Restart', 'restart', 'restart'], ['Log off', 'logoff', 'logoff'],
   ['Sleep', 'sleep', 'sleep'], ['Hibernate', 'hibernate', 'hibernate'], ['Lock', 'lock', 'lock']].forEach(function (it) {
    g.appendChild(kbtn(lbl(it[1], it[0]), function (b) { call('/api/power?cmd=' + it[2]); flash(b); }, { cls: 'big', click: true }));
  });
  body.appendChild(g);
}

function buildScreen(body) {
  var box = el('div', 'screenbox');
  var img = new Image();
  img.draggable = false;
  box.appendChild(img);
  body.appendChild(box);
  var alive = true, seq = 0, shown = 0, inflight = 0, lastUrl = null, lastStart = 0;
  var MAXIN = 2, MINGAP = 55;
  var view = { x: 0, y: 0, w: 1, h: 1 }, shownView = { x: 0, y: 0, w: 1, h: 1 };
  // La imagen llena todo el marco manteniendo la proporción de la pantalla: a zoom 1 se ve la pantalla
  // entera a lo alto (o a lo ancho) y el resto se recorre arrastrando con 2 dedos.
  var zoom = 1, sAspect = 16 / 9, placed = false;
  getJSON('/api/ping').then(function (j) { if (j && j.sw > 0 && j.sh > 0) { sAspect = j.sw / j.sh; placed = false; } });
  function baseSize() {
    var bA = Math.max(0.2, box.clientWidth / Math.max(1, box.clientHeight));
    return bA < sAspect ? { w: bA / sAspect, h: 1 } : { w: 1, h: sAspect / bA };
  }
  function fit() {
    var b = baseSize();
    view.w = b.w / zoom; view.h = b.h / zoom;
    if (!placed) { view.x = (1 - view.w) / 2; view.y = (1 - view.h) / 2; placed = true; }
    view.x = Math.min(1 - view.w, Math.max(0, view.x));
    view.y = Math.min(1 - view.h, Math.max(0, view.y));
  }
  var ptrs = {}, nptr = 0, down = null, lastMove = 0, lpTimer = null, gest = null, ignoreUp = false;

  function frameW() {
    var w = Math.round(box.clientWidth * (window.devicePixelRatio || 1));
    return Math.max(480, Math.min(1280, w));
  }
  // Pide fotogramas sin parar: siempre hay 2 pedidos en vuelo, así la imagen es continua.
  function pump() {
    if (!alive) return;
    if (!base) { setTimeout(pump, 500); return; }
    var wait = lastStart + MINGAP - Date.now();
    if (wait > 0) { setTimeout(pump, wait); return; }
    if (inflight < MAXIN) { lastStart = Date.now(); fetchFrame(); }
    if (inflight < MAXIN) setTimeout(pump, MINGAP);
  }
  function fetchFrame() {
    inflight++;
    fit();
    var my = ++seq, v = { x: view.x, y: view.y, w: view.w, h: view.h };
    var url = base + '/screen.jpg?w=' + frameW() + '&q=50&x=' + v.x.toFixed(4) + '&y=' + v.y.toFixed(4) +
      '&zw=' + v.w.toFixed(4) + '&zh=' + v.h.toFixed(4) + '&t=' + my;
    // se carga con un <img> común (sin fetch/blob): es lo más compatible con el WebView de Android
    var im = new Image();
    im.draggable = false;
    im.onload = function () {
      inflight--;
      failures = 0;
      if (alive && my > shown) { shown = my; show(im, v); }
      pump();
    };
    im.onerror = function () {
      inflight--;
      if (alive) { diag(url); onFail(); setTimeout(pump, 700); }
    };
    im.src = url;
  }
  // si la imagen no carga, se muestra el motivo real en pantalla (para saber qué falla)
  var diagAt = 0, note = null;
  function diag(url) {
    if (Date.now() - diagAt < 4000) return;
    diagAt = Date.now();
    fetch(url, { cache: 'no-store' }).then(function (r) {
      return r.text().then(function (t) { return 'HTTP ' + r.status + ' ' + (r.ok ? '(imagen ilegible, ' + t.length + ' bytes)' : t.slice(0, 120)); });
    }).catch(function (e) { return 'Sin respuesta: ' + e; }).then(function (msg) {
      if (!note) { note = el('div', ''); note.style.cssText = 'position:absolute;left:8px;right:8px;top:8px;color:#fff;background:#a00;padding:6px;font:13px monospace;border-radius:6px;z-index:5'; box.style.position = 'relative'; box.appendChild(note); }
      note.textContent = 'Screen: ' + msg;
    });
  }
  function show(im, v) {
    if (note) { note.remove(); note = null; }
    shownView = v;
    if (img.parentNode === box) box.replaceChild(im, img);
    img = im;
  }
  pump();

  // rectángulo que ocupa realmente la imagen dentro de la caja
  function content() {
    var r = img.getBoundingClientRect(), nw = img.naturalWidth, nh = img.naturalHeight;
    if (!nw || !nh) return r;
    var sc = Math.min(r.width / nw, r.height / nh), w = nw * sc, h = nh * sc;
    return { left: r.left + (r.width - w) / 2, top: r.top + (r.height - h) / 2, width: w, height: h };
  }
  // posición del dedo -> posición en la pantalla de la PC (0..1), teniendo en cuenta el zoom
  function toScreen(cx, cy) {
    var c = content();
    var fx = Math.min(1, Math.max(0, (cx - c.left) / c.width)), fy = Math.min(1, Math.max(0, (cy - c.top) / c.height));
    return { x: shownView.x + fx * shownView.w, y: shownView.y + fy * shownView.h };
  }
  function moveTo(f) { return call('/api/mouse/moveto?x=' + f.x.toFixed(4) + '&y=' + f.y.toFixed(4)); }

  function startGesture() {
    var ids = Object.keys(ptrs), a = ptrs[ids[0]], b = ptrs[ids[1]], c = content();
    var mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    gest = {
      d0: Math.max(10, Math.hypot(a.x - b.x, a.y - b.y)), z0: zoom,
      ax: view.x + ((mx - c.left) / c.width) * view.w, ay: view.y + ((my - c.top) / c.height) * view.h
    };
  }
  function updateGesture() {
    var ids = Object.keys(ptrs);
    if (ids.length < 2 || !gest) return;
    var a = ptrs[ids[0]], b = ptrs[ids[1]], c = content();
    zoom = Math.min(8, Math.max(1, gest.z0 * Math.hypot(a.x - b.x, a.y - b.y) / gest.d0));
    var bs = baseSize(), w = bs.w / zoom, h = bs.h / zoom;
    var fx = ((a.x + b.x) / 2 - c.left) / c.width, fy = ((a.y + b.y) / 2 - c.top) / c.height;
    view.w = w; view.h = h;
    view.x = Math.min(1 - w, Math.max(0, gest.ax - fx * w));
    view.y = Math.min(1 - h, Math.max(0, gest.ay - fy * h));
  }

  box.addEventListener('pointerdown', function (e) {
    try { box.setPointerCapture(e.pointerId); } catch (x) {}
    ptrs[e.pointerId] = { x: e.clientX, y: e.clientY };
    nptr++;
    if (nptr === 1) {
      ignoreUp = false;
      down = { x: e.clientX, y: e.clientY, moved: false, long: false };
      var f0 = toScreen(e.clientX, e.clientY);
      lpTimer = setTimeout(function () {
        if (down && !down.moved && !down.long) {
          down.long = true;
          buzz(30);
          moveTo(f0).then(function () { call('/api/mouse/click?btn=right'); });
        }
      }, 550);
    } else if (nptr === 2) {
      clearTimeout(lpTimer);
      down = null; ignoreUp = true;
      startGesture();
    }
  });
  box.addEventListener('pointermove', function (e) {
    var p = ptrs[e.pointerId];
    if (!p) return;
    p.x = e.clientX; p.y = e.clientY;
    if (nptr >= 2) { updateGesture(); return; }
    if (!down || ignoreUp) return;
    if (Math.abs(e.clientX - down.x) + Math.abs(e.clientY - down.y) > 12) down.moved = true;
    var now = Date.now();
    if (down.moved && now - lastMove > 60) { lastMove = now; moveTo(toScreen(e.clientX, e.clientY)); }
  });
  function release(e, cancel) {
    if (!ptrs[e.pointerId]) return;
    delete ptrs[e.pointerId];
    nptr = Math.max(0, nptr - 1);
    clearTimeout(lpTimer);
    if (nptr === 1) { gest = null; ignoreUp = true; }
    if (nptr === 0) {
      if (down && !cancel && !ignoreUp && !down.moved && !down.long) {
        buzz();
        moveTo(toScreen(e.clientX, e.clientY)).then(function () { call('/api/mouse/click?btn=left'); });
      }
      down = null; gest = null; ignoreUp = false;
    }
  }
  box.addEventListener('pointerup', function (e) { release(e, false); });
  box.addEventListener('pointercancel', function (e) { release(e, true); });

  return {
    destroy: function () {
      alive = false; clearTimeout(lpTimer);
      img.src = '';
    }
  };
}

function buildNavigation(body) {
  function k(name, mods) { return function () { keyCall(name, mods); }; }
  // Alt+Tab y Space arriba de todo, la cruceta con E abajo
  var g = grid(2, 1, 'grow');
  g.style.flex = '0.4'; g.style.minHeight = '72px';
  g.appendChild(altTabBtn());
  g.appendChild(kbtn('<span class="t">Space</span>', k('space')));
  body.appendChild(g);
  var dp = el('div', 'dpad');
  var cells = [null, ['up', 'up'], null, ['left', 'left'], ['e', 'e'], ['right', 'right'], null, ['down', 'down'], null];
  cells.forEach(function (c) {
    if (!c) { dp.appendChild(el('div')); return; }
    if (c[0] === 'e') dp.appendChild(kbtn('<span class="t" style="font-size:36px">E</span>', k('e'), { cls: 'big' }));
    else dp.appendChild(kbtn(ic(c[0]), k(c[1]), { repeat: true }));
  });
  body.appendChild(dp);
}

function buildInput(body) {
  var pad = el('div', 'pad');
  body.appendChild(pad);

  var prev = {}, accX = 0, accY = 0, scrollAcc = 0, inflight = false, tap = null;
  pad.addEventListener('touchstart', function (e) {
    e.preventDefault();
    for (var i = 0; i < e.changedTouches.length; i++) { var t = e.changedTouches[i]; prev[t.identifier] = { x: t.clientX, y: t.clientY }; }
    if (!tap) tap = { t: Date.now(), travel: 0, max: e.touches.length };
    else tap.max = Math.max(tap.max, e.touches.length);
  }, { passive: false });
  pad.addEventListener('touchmove', function (e) {
    e.preventDefault();
    for (var i = 0; i < e.changedTouches.length; i++) {
      var t = e.changedTouches[i], p = prev[t.identifier];
      if (!p) continue;
      var dx = t.clientX - p.x, dy = t.clientY - p.y;
      p.x = t.clientX; p.y = t.clientY;
      if (tap) tap.travel += Math.abs(dx) + Math.abs(dy);
      if (e.touches.length === 1) {
        var sp = Math.sqrt(dx * dx + dy * dy);
        var gain = 1.3 + Math.min(sp / 9, 1.9);
        accX += dx * gain; accY += dy * gain;
      } else if (i === 0) {
        scrollAcc -= dy;
      }
    }
  }, { passive: false });
  function tEnd(e) {
    e.preventDefault();
    for (var i = 0; i < e.changedTouches.length; i++) delete prev[e.changedTouches[i].identifier];
    if (e.touches.length === 0 && tap) {
      if (tap.travel < 14 && Date.now() - tap.t < 300) { buzz(); call('/api/mouse/click?btn=' + (tap.max >= 2 ? 'right' : 'left')); }
      tap = null;
    }
  }
  pad.addEventListener('touchend', tEnd, { passive: false });
  pad.addEventListener('touchcancel', function (e) { tap = null; prev = {}; }, { passive: false });

  var loop = setInterval(function () {
    if (!inflight && (Math.abs(accX) >= 1 || Math.abs(accY) >= 1)) {
      var sx = Math.round(accX), sy = Math.round(accY);
      accX -= sx; accY -= sy;
      inflight = true;
      call('/api/mouse/move?dx=' + sx + '&dy=' + sy).then(function () { inflight = false; });
    }
    var n = Math.trunc(scrollAcc / 22);
    if (n !== 0) { scrollAcc -= n * 22; call('/api/mouse/scroll?n=' + n); }
  }, 16);
  return { destroy: function () { clearInterval(loop); } };
}

// Alt+Tab con selector: el primer toque abre el selector de programas, cada toque siguiente pasa al
// siguiente; se confirma solo al dejar de tocar (lo resuelve el servidor).
function altTabBtn(extra) {
  return kbtn(lbl('switch', 'Alt+Tab'), function () { call('/api/alttab'); }, extra);
}

function buildFKeys(body) {
  var lat = makeLatches(['ctrl', 'alt', 'win']);
  function send(name) { keyCall(name, lat.active()); lat.clear(); }
  var f = grid(4, 3, 'grow');
  for (var i = 1; i <= 12; i++) (function (n) { f.appendChild(kbtn('<span class="t">F' + n + '</span>', function () { send('f' + n); })); })(i);
  body.appendChild(f);
  lat.el.style.minHeight = '60px';
  body.appendChild(lat.el);
  var s = grid(2, 1, 'grow');
  s.style.flex = '0.6'; s.style.minHeight = '64px';
  s.appendChild(kbtn('<span class="t">Esc</span>', function () { send('esc'); }));
  s.appendChild(altTabBtn());
  body.appendChild(s);
}

function buildTasks(body) {
  var mode = 'apps', alive = true, timer = null;
  var tabs = el('div', 'tabs');
  var tA = kbtn('<span class="t">Applications</span>', function () { setMode('apps'); }, { click: true });
  var tP = kbtn('<span class="t">Processes</span>', function () { setMode('procs'); }, { click: true });
  tabs.appendChild(tA); tabs.appendChild(tP);
  var list = el('div', 'list');
  body.appendChild(tabs); body.appendChild(list);

  function setMode(m) { mode = m; tA.classList.toggle('on', m === 'apps'); tP.classList.toggle('on', m === 'procs'); list.innerHTML = ''; clearTimeout(timer); load(); }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

  function render(data) {
    var st = list.scrollTop;
    list.innerHTML = '';
    if (!data.length) list.appendChild(el('div', 'note', 'Nothing to show'));
    data.forEach(function (d) {
      var it = el('div', 'item');
      var nm = el('div', 'nm');
      if (mode === 'apps') {
        nm.innerHTML = esc(d.title) + '<span class="sub">' + esc(d.exe || '') + '</span>';
        it.appendChild(nm);
        it.appendChild(kbtn('<span class="t">Switch</span>', function () { call('/api/tasks/focus?hwnd=' + d.hwnd); }, { click: true }));
        it.appendChild(kbtn('<span class="t">Close</span>', function () { call('/api/tasks/close?hwnd=' + d.hwnd).then(function () { setTimeout(function () { clearTimeout(timer); load(); }, 600); }); }, { click: true, cls: 'red' }));
      } else {
        nm.innerHTML = esc(d.name) + '<span class="sub">' + d.count + (d.count === 1 ? ' process' : ' processes') + ' · ' + d.mem + ' MB</span>';
        it.appendChild(nm);
        it.appendChild(kbtn('<span class="t">End</span>', function () { call('/api/tasks/kill?name=' + encodeURIComponent(d.name)).then(function () { setTimeout(function () { clearTimeout(timer); load(); }, 500); }); }, { click: true, cls: 'red' }));
      }
      list.appendChild(it);
    });
    list.scrollTop = st;
  }
  function load() {
    if (!alive) return;
    var m = mode;
    getJSON(m === 'apps' ? '/api/tasks/apps' : '/api/tasks/procs').then(function (d) {
      if (!alive) return;
      if (d && m === mode) render(d);
      timer = setTimeout(load, 3000);
    });
  }
  setMode('apps');
  return { destroy: function () { alive = false; clearTimeout(timer); } };
}

function buildMusic(body) {
  var alive = true, timer = null, seekDrag = false, volHold = 0, lastVol = 0;
  var title = el('div', 'title-now', 'Music');
  var state = el('div', 'state', '');
  body.appendChild(title); body.appendChild(state);

  var seekRow = el('div', 'sl');
  var tCur = el('span', 'tm', '00:00'), tLen = el('span', 'tm', '00:00');
  var seek = el('input'); seek.type = 'range'; seek.min = 0; seek.max = 1; seek.value = 0;
  seekRow.appendChild(tCur); seekRow.appendChild(seek); seekRow.appendChild(tLen);
  body.appendChild(seekRow);
  seek.addEventListener('input', function () { seekDrag = true; tCur.textContent = fmtTime(seek.value / 1000); });
  seek.addEventListener('change', function () { call('/api/music/seek?ms=' + seek.value); setTimeout(function () { seekDrag = false; }, 600); });

  var msg = el('div', 'note', '');
  function cmd(c) { call('/api/music/cmd?c=' + c).then(function (r) { if (r && r.ok === false) { msg.textContent = r.err; setTimeout(function () { msg.textContent = ''; }, 2500); } }); }

  var main = grid(5, 0);
  [['prev', 'prev'], ['play', 'play'], ['pause', 'pause'], ['stop', 'stop'], ['next', 'next']].forEach(function (it) {
    main.appendChild(kbtn(ic(it[0]), function () { cmd(it[1]); }, { cls: 'big', repeat: false }));
  });
  main.classList.add('grow'); main.style.flex = '2';
  body.appendChild(main);

  var ex = grid(2, 0);
  [['rew', 'rew', '-5s'], ['fwd', 'fwd', '+5s']].forEach(function (it) {
    ex.appendChild(kbtn(lbl(it[0], it[2]), function () { cmd(it[1]); }));
  });
  ex.classList.add('grow'); ex.style.flex = '1';
  body.appendChild(ex);

  var volRow = el('div', 'sl panel');
  volRow.innerHTML = ic('volup');
  var vol = el('input'); vol.type = 'range'; vol.min = 0; vol.max = 255; vol.value = 128;
  volRow.appendChild(vol);
  body.appendChild(volRow);
  vol.addEventListener('input', function () {
    volHold = Date.now();
    var now = Date.now();
    if (now - lastVol > 100) { lastVol = now; call('/api/music/volume?v=' + vol.value); }
  });
  vol.addEventListener('change', function () { volHold = Date.now(); call('/api/music/volume?v=' + vol.value); });

  var running = null;
  var openBtn = kbtn(lbl('open', 'Open Music'), function () { cmd(running ? 'close' : 'open'); }, { click: true });
  body.appendChild(openBtn);
  body.appendChild(msg);
  function setRunning(r) {
    if (r === running) return;
    running = r;
    openBtn.innerHTML = r ? lbl('close', 'Close Music') : lbl('open', 'Open Music');
  }

  function poll() {
    if (!alive) return;
    getJSON('/api/music/status').then(function (s) {
      if (!alive) return;
      if (s) {
        setRunning(!!s.running);
        if (!s.running) { title.textContent = 'Music is not running'; state.textContent = ''; }
        else {
          title.textContent = s.title || 'Music';
          state.textContent = s.state === 'playing' ? 'Playing' : (s.state === 'paused' ? 'Paused' : 'Stopped');
          var len = Math.max(0, s.len), pos = Math.max(0, s.pos);
          if (!seekDrag) {
            seek.max = Math.max(1, len * 1000); seek.value = pos;
            tCur.textContent = fmtTime(pos / 1000);
          }
          tLen.textContent = fmtTime(len);
          if (Date.now() - volHold > 1200 && s.vol >= 0) vol.value = s.vol;
        }
      }
      timer = setTimeout(poll, 1000);
    });
  }
  poll();
  return { destroy: function () { alive = false; clearTimeout(timer); } };
}

function buildKeyboard(body) {
  var PADSTR = '\u200b\u200b\u200b\u200b\u200b\u200b\u200b\u200b';
  var input = el('input'); input.id = 'typebox'; input.type = 'text';
  input.setAttribute('autocomplete', 'off'); input.setAttribute('autocorrect', 'off');
  input.setAttribute('autocapitalize', 'off'); input.setAttribute('spellcheck', 'false');
  input.setAttribute('enterkeyhint', 'enter'); input.placeholder = 'Tap here and type';
  body.appendChild(input);

  var lat = makeLatches();
  var last = '', queue = Promise.resolve();
  function enqueue(fn) { queue = queue.then(fn).catch(function () {}); }
  function reset() { input.value = PADSTR; last = PADSTR; try { input.setSelectionRange(PADSTR.length, PADSTR.length); } catch (e) {} }
  function toEnd() { var n = input.value.length; try { input.setSelectionRange(n, n); } catch (e) {} }
  reset();

  input.addEventListener('input', function () {
    var cur = input.value, i = 0;
    while (i < last.length && i < cur.length && last.charAt(i) === cur.charAt(i)) i++;
    var del = last.length - i, add = cur.slice(i);
    last = cur;
    if (del > 0) enqueue(function () { return call('/api/backspace?n=' + del); });
    if (add) {
      var mods = lat.active();
      if (mods.length && add.length === 1 && /[a-z0-9]/i.test(add)) {
        enqueue(function () { return keyCall(add.toLowerCase(), mods); });
        lat.clear();
      } else {
        enqueue(function () { return call('/api/text', add); });
      }
    }
    if (cur.length < PADSTR.length || cur.length > 160) reset();
  });
  input.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') { e.preventDefault(); enqueue(function () { return keyCall('enter', lat.active()); }); lat.clear(); }
  });
  ['click', 'touchend', 'focus'].forEach(function (ev) { input.addEventListener(ev, function () { setTimeout(toEnd, 0); }); });

  function k(name) { return function () { enqueue(function () { return keyCall(name, lat.active()); }); lat.clear(); }; }
  var r1 = grid(5, 0);
  [['Esc', 'esc'], ['Tab', 'tab'], ['Enter', 'enter'], ['Back', 'backspace'], ['Del', 'delete']].forEach(function (it) {
    r1.appendChild(kbtn('<span class="t">' + it[0] + '</span>', k(it[1]), { repeat: it[1] === 'backspace' || it[1] === 'delete' }));
  });
  var r2 = grid(4, 0);
  [['left', 'left'], ['up', 'up'], ['down', 'down'], ['right', 'right']].forEach(function (it) {
    r2.appendChild(kbtn(ic(it[0]), k(it[1]), { repeat: true }));
  });
  body.appendChild(r1); body.appendChild(r2); body.appendChild(lat.el);
  body.appendChild(kbtn('<span class="t">Space</span>', k('space'), { repeat: true }));

  // el foco se pide ya mismo, dentro del toque que abrió la pantalla (si no, Android no abre el teclado),
  // y se repite un par de veces por si el teclado tarda
  function openKb() { try { input.focus(); toEnd(); } catch (e) {} if (ZR && ZR.showKeyboard) { try { ZR.showKeyboard(); } catch (e) {} } }
  openKb();
  setTimeout(openKb, 120); setTimeout(openKb, 400);
  return { destroy: function () { input.blur(); } };
}

function buildVideo(body) {
  var alive = true, timer = null;
  var title = el('div', 'title-now', 'Video');
  body.appendChild(title);
  var msg = el('div', 'note', '');
  function cmd(c) { call('/api/video/cmd?c=' + c).then(function (r) { if (r && r.ok === false) { msg.textContent = r.err; setTimeout(function () { msg.textContent = ''; }, 2500); } }); }
  function row(cols, items, big) {
    var g = grid(cols, 0);
    items.forEach(function (it) {
      g.appendChild(kbtn(it[2] ? lbl(it[1], it[2]) : ic(it[1]), function () { cmd(it[0]); }, { cls: big ? 'big' : '', repeat: it[0] === 'volup' || it[0] === 'voldn' }));
    });
    g.classList.add('grow'); g.style.flex = big ? '2' : '1';
    body.appendChild(g);
  }
  row(4, [['prev', 'prev'], ['playpause', 'play'], ['stop', 'stop'], ['next', 'next']], true);
  row(3, [['voldn', 'voldn'], ['mute', 'mute'], ['volup', 'volup']], false);
  row(4, [['back', 'rew', '-10s'], ['fwd', 'fwd', '+10s'], ['backlong', 'rew', '-1m'], ['fwdlong', 'fwd', '+1m']], false);
  row(3, [['full', 'full', 'Full'], ['sub', 'sub', 'Subs'], ['audio', 'audio', 'Audio']], false);
  var running = null;
  var openBtn = kbtn(lbl('open', 'Open Video'), function () { cmd(running ? 'close' : 'open'); }, { click: true });
  body.appendChild(openBtn);
  body.appendChild(msg);
  function setRunning(r) {
    if (r === running) return;
    running = r;
    openBtn.innerHTML = r ? lbl('close', 'Close Video') : lbl('open', 'Open Video');
  }

  function poll() {
    if (!alive) return;
    getJSON('/api/video/status').then(function (s) {
      if (!alive) return;
      if (s) { setRunning(!!s.running); title.textContent = !s.running ? 'Video is not running' : (s.title || 'Video'); }
      timer = setTimeout(poll, 1000);
    });
  }
  poll();
  return { destroy: function () { alive = false; clearTimeout(timer); } };
}

/* ------------------------------------------------------------ pantallas */
var REMOTES = [
  { id: 'power', title: 'Power', icon: 'power', build: buildPower },
  { id: 'screen', title: 'Screen', icon: 'screen', build: buildScreen },
  { id: 'navigation', title: 'Navigation', icon: 'navigation', build: buildNavigation },
  { id: 'input', title: 'Basic Input', icon: 'input', build: buildInput },
  { id: 'fkeys', title: 'Keyboard (Function)', icon: 'fkeys', build: buildFKeys },
  { id: 'tasks', title: 'Task Manager', icon: 'tasks', build: buildTasks },
  { id: 'music', title: 'Music', icon: 'audio', build: buildMusic },
  { id: 'keyboard', title: 'Keyboard', icon: 'keyboard', build: buildKeyboard },
  { id: 'video', title: 'Video', icon: 'video', build: buildVideo }
];
var current = null;

// Orden de los botones principales por uso: el último usado primero, después el anterior, etc.
// Se guarda en el teléfono (los que nunca se usaron quedan al final, en el orden original).
var USED_KEY = 'zr_used';
function getUsed() {
  try { var a = JSON.parse(localStorage.getItem(USED_KEY) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; }
}
function touchUsed(id) {
  var a = getUsed().filter(function (x) { return x !== id; });
  a.unshift(id);
  try { localStorage.setItem(USED_KEY, JSON.stringify(a)); } catch (e) {}
  usedMem = a;
}
var usedMem = null;
function sortTiles() {
  var used = usedMem || getUsed(), g = $('#grid');
  REMOTES.slice().sort(function (a, b) {
    var ia = used.indexOf(a.id), ib = used.indexOf(b.id);
    if (ia < 0) ia = 1000 + REMOTES.indexOf(a);
    if (ib < 0) ib = 1000 + REMOTES.indexOf(b);
    return ia - ib;
  }).forEach(function (d) { g.appendChild(d.tile); });
}

// Accesos directos (solo el icono) en la parte inferior de cada pantalla.
var SHORTCUTS = ['input', 'keyboard', 'fkeys', 'screen'];
function remoteById(id) { for (var i = 0; i < REMOTES.length; i++) if (REMOTES[i].id === id) return REMOTES[i]; return null; }
function buildShortcuts(curId) {
  var bar = $('#shortcuts');
  bar.innerHTML = '';
  SHORTCUTS.forEach(function (id) {
    var d = remoteById(id);
    var b = el('button', id === curId ? 'cur' : '', ic(d.icon, 'ico'));
    b.type = 'button'; b.setAttribute('aria-label', d.title);
    b.addEventListener('click', function () {
      if (id === curId) return;
      buzz();
      if (current && current.destroy) current.destroy();
      current = null;
      touchUsed(id);
      openRemote(d);
    });
    bar.appendChild(b);
  });
}

function openRemote(def) {
  var body = $('#remoteBody');
  body.innerHTML = '';
  var th = '<img class="th" src="logo_thumb.png" alt="">';
  $('#remoteTitle').innerHTML = th + '<span class="tt' + (def.title.length > 13 ? ' long' : '') + '">' + def.title + '</span>' + th;
  $('#remote').hidden = false;
  $('#home').style.display = 'none';
  buildShortcuts(def.id);
  current = def.build(body) || {};
}
function closeRemote() {
  if (current && current.destroy) current.destroy();
  current = null;
  $('#remoteBody').innerHTML = '';
  $('#remote').hidden = true;
  $('#home').style.display = '';
  sortTiles();
  if (ZR && ZR.hideKeyboard) { try { ZR.hideKeyboard(); } catch (e) {} }
}
window.zrBack = function () {
  if (!$('#remote').hidden) { closeRemote(); return true; }
  return false;
};

(function init() {
  var g = $('#grid');
  REMOTES.forEach(function (d) {
    var t = el('button', 'tile', ic(d.icon, 'ico') + '<span class="lbl">' + d.title + '</span>');
    t.type = 'button';
    t.addEventListener('click', function () { buzz(); touchUsed(d.id); openRemote(d); });
    d.tile = t;
  });
  sortTiles();
  $('#back').innerHTML = ic('back');
  $('#back').addEventListener('click', closeRemote);

  var q = /[?&]server=([^&]+)/.exec(location.search);
  if (q) { base = 'http://' + decodeURIComponent(q[1]); serverName = 'test'; setConn('ok'); ping(); }
  else startDiscovery();

  setTimeout(function () {
    var s = $('#splash');
    s.classList.add('hide');
    setTimeout(function () { if (s.parentNode) s.parentNode.removeChild(s); }, 600);
  }, 2300);
})();

})();
