(function () {
  'use strict';
  var L = window.Logic, num = L.num;
  var KEY = 'cuaderno-mesa-v1';
  var GAME = { id: 'wyrmspan', name: 'Wyrmspan', min: 1, max: 5, cover: 'cover.png' };
  var GAMES = { wyrmspan: GAME };
  var ARTS = Art.ARTS, AVS = Art.AVS;
  var PCOL = ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#008a17', '#6a4ce2', '#ec4647'];
  function artById(id) { return ARTS.filter(function (a) { return a.id === id; })[0] || ARTS[0]; }
  var bgKey = '';
  /* Biblioteca y menús usan el arte elegido; al entrar a un juego se usa el arte de ese juego. */
  function curArtId() {
    var inGame = ['game', 'setup', 'match', 'detail'].indexOf(S.view) >= 0;
    if (inGame && db.settings.gameArt !== false) {
      var m = S.cur ? getM() : null, gid = (m && (S.view === 'match' || S.view === 'detail')) ? m.game : 'wyrmspan';
      if (ARTS.some(function (a) { return a.id === gid; })) return gid;
    }
    return artById(db.settings.art).id;
  }
  function applyArt(dark, id) {
    var a = artById(id), root = document.documentElement, t = dark ? a.dark : a.light;
    ARTS.forEach(function (x) { Object.keys(x.light).forEach(function (k) { root.style.removeProperty(k); }); });
    Object.keys(t).forEach(function (k) { root.style.setProperty(k, t[k]); });
    var key = a.id + (dark ? 'd' : 'l');
    if (key !== bgKey) { bgKey = key; document.getElementById('bg').innerHTML = a.bg(dark); }
  }
  function pc(p) { return p.hex ? p.hex : 'var(--p' + (p.color || 1) + ')'; }
  function pcHex(p) { return p.hex || PCOL[(p.color || 1) - 1]; }
  function hex2rgb(h) { h = h.replace('#', ''); return [parseInt(h.substr(0, 2), 16), parseInt(h.substr(2, 2), 16), parseInt(h.substr(4, 2), 16)]; }
  function rgb2hex(r, g, b) { return '#' + [r, g, b].map(function (v) { return ('0' + Math.max(0, Math.min(255, v)).toString(16)).slice(-2); }).join(''); }
  function avSvg(k) { return Art.avSvg(k); }

  /* ---------- estado ---------- */
  var db = load(); try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) {}
  var S = { view: 'home', cur: null, setup: null, modal: null, statsPlayer: 'all', histPlayer: 'all' };
  var timerId = null;

  function load() {
    var d = null;
    try { d = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
    if (!d || !d.matches) {
      d = { players: [], matches: [], settings: { theme: null, admin: true, roundVP: clone(L.DEFAULT_ROUND_VP) } };
    }
    /* limpieza: quita los datos de ejemplo de versiones de prueba anteriores */
    d.matches = d.matches.filter(function (m) { return !m.demo; }); d.players = (d.players || []).filter(function (p) { return !p.demo; });
    var AVD = { 'd-ana': 'acuarela:w1', 'd-bruno': 'acuarela:w6', 'd-carla': 'acuarela:w3' }, OLDAV = { 'wyrmspan:dragon': 1, 'wyrmspan:egg': 1, 'wyrmspan:cave': 1 };
    var fixAv = function (p) { var q = String(p.avatar || ''); if (q.indexOf('acuarela:') === 0 && !/^acuarela:w[1-9]$/.test(q)) { if (AVD[p.id]) { p.avatar = AVD[p.id]; return; } var h = 0; for (var i = 0; i < p.id.length; i++) h = (h * 31 + p.id.charCodeAt(i)) % 9; p.avatar = 'acuarela:w' + (h + 1); } };
    d.players.forEach(fixAv); d.matches.forEach(function (m) { m.players.forEach(fixAv); });
    d.players.forEach(function (p) { if (AVD[p.id] && (!p.avatar || OLDAV[p.avatar])) p.avatar = AVD[p.id]; });
    d.matches.forEach(function (m) { m.players.forEach(function (p) { if (AVD[p.id] && (!p.avatar || OLDAV[p.avatar])) p.avatar = AVD[p.id]; }); });
    var OLDVP = JSON.stringify([[4, 2, 1], [5, 3, 1], [6, 3, 1], [8, 4, 2]]), NEWVP = L.DEFAULT_ROUND_VP;
    if (d.settings && d.settings.roundVP && JSON.stringify(d.settings.roundVP) === OLDVP) d.settings.roundVP = clone(NEWVP);
    d.matches.forEach(function (m) { if (m.status === 'en_curso' && m.roundVP && JSON.stringify(m.roundVP) === OLDVP) m.roundVP = clone(NEWVP); });
    d.settings = d.settings || {}; if (!d.settings.roundVP) d.settings.roundVP = clone(L.DEFAULT_ROUND_VP);
    return d;
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) {} }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function uid() { return 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function isAdmin() { return true; }
  function getM() { return db.matches.filter(function (m) { return m.id === S.cur; })[0]; }
  function canEdit(m) { return m.status === 'en_curso' || isAdmin(); }
  function activeMatches() { return db.matches.filter(function (m) { return m.status === 'en_curso'; }); }
  function finished(gf) { return db.matches.filter(function (m) { return m.status === 'terminada' && (!gf || gf === 'all' || m.game === gf); }).sort(function (a, b) { return a.startedAt - b.startedAt; }); }

  /* ---------- formato ---------- */
  var dtf = new Intl.DateTimeFormat('es-CL', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false });
  var df = new Intl.DateTimeFormat('es-CL', { day: 'numeric', month: 'short' });
  function fdt(t) { return dtf.format(new Date(t)); }
  function fd(t) { return df.format(new Date(t)); }
  function clock(ms) { var s = Math.floor(ms / 1000), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m + ':' + (x < 10 ? '0' : '') + x; }
  function fnum(n) { return (Math.round(n * 10) / 10).toString().replace('.', ','); }

  /* ---------- iconos ---------- */
  var IC = {
    lib: '<path d="M4 4v16M9 4v16M14 6l5 13"/>', hist: '<path d="M3 12a9 9 0 1 0 3-6.7M3 4v5h5M12 7v5l3 2"/>', stats: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.6-3.6 3.2-5.5 6.5-5.5s5.9 1.9 6.5 5.5M16 4.8a3.4 3.4 0 0 1 0 6.4M18.5 14.8c1.8.7 3 2.3 3.4 4.7"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    moon: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>', back: '<path d="M15 5l-7 7 7 7"/>', plus: '<path d="M12 5v14M5 12h14"/>',
    pause: '<path d="M8 5v14M16 5v14"/>', play: '<path d="M7 4l13 8-13 8z"/>', lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>', crown: '<path d="M3 8l4 4 5-7 5 7 4-4-2 11H5z"/>', share: '<path d="M12 3v12M7 8l5-5 5 5M5 13v7h14v-7"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    chev: '<path d="M9 5l7 7-7 7"/>', clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', info: '<circle cx="12" cy="12" r="9"/><path d="M12 8h.01M11 12h1v5h1"/>'
  };
  function ico(n, cls) { return '<svg class="' + (cls || 'ico') + '" viewBox="0 0 24 24" aria-hidden="true">' + IC[n] + '</svg>'; }
  function tok(p, sz) {
    var av = avSvg(p.avatar);
    return '<span class="tok ' + (sz || '') + (av ? ' hasav' : '') + '" style="--c:' + pc(p) + '" aria-hidden="true">' + (av || esc((p.name || '?').trim().charAt(0).toUpperCase())) + '</span>';
  }
  function gameBar(label) {
    var m = (S.view === 'match' && S.cur) ? getM() : null, g = GAMES[m ? m.game : 'wyrmspan'];
    return '<div class="gbar"><img class="gthumb" src="' + g.cover + '" alt=""><div><div class="gname">' + esc(g.name) + '</div><div class="small muted">' + esc(label) + '</div></div></div>';
  }

  /* ---------- navegación / render ---------- */
  function go(view, extra) {
    S.view = view; if (extra) for (var k in extra) S[k] = extra[k];
    render(); window.scrollTo(0, 0);
  }
  function render() {
    renderTop(); renderNav();
    var v = S.view, main = document.getElementById('main'), m = S.cur ? getM() : null;
    var html = '';
    if (v === 'home') html = vHome();
    else if (v === 'game') html = vGame();
    else if (v === 'setup') html = vSetup();
    else if (v === 'match' && m) html = vMatch(m);
    else if (v === 'detail' && m) html = vDetail(m);
    else if (v === 'history') html = vHistory();
    else if (v === 'stats') html = vStats();
    else if (v === 'players') html = vPlayers();
    else if (v === 'player') html = vProfile();
    else html = vHome();
    main.innerHTML = html;
    var sm0 = document.querySelector('.sheet-modal'), st0 = sm0 ? sm0.scrollTop : 0;
    document.getElementById('overlay').innerHTML = S.modal ? vModal() : '';
    var sm1 = document.querySelector('.sheet-modal'); if (sm1 && st0) sm1.scrollTop = st0;
    startTimer();
  }
  function renderTop() {
    var t = db.settings.theme, dark = t === 'dark' || (!t && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.removeAttribute('data-theme'); if (t) document.documentElement.setAttribute('data-theme', t);
    applyArt(dark, curArtId());
    var showBack = ['game', 'setup', 'match', 'detail', 'player'].indexOf(S.view) >= 0;
    var back = S.view === 'detail' ? 'history' : S.view === 'setup' ? 'game' : S.view === 'player' ? 'players' : 'home';
    document.getElementById('top').innerHTML =
      (showBack ? '<button class="iconbtn" data-act="go" data-v="' + back + '" aria-label="Volver">' + ico('back') + '</button>' : '') +
      '<div class="brand">Bitácora de Mesa' + (showBack ? '' : '') + '</div>' +
      '<button class="chip" data-act="modal" data-m="settings">Ajustes</button>' +
      '<button class="iconbtn" data-act="theme" aria-label="Cambiar tema claro u oscuro">' + ico(dark ? 'sun' : 'moon') + '</button>';
  }
  function renderNav() {
    var nav = document.getElementById('nav'), hide = ['setup', 'match'].indexOf(S.view) >= 0;
    nav.hidden = hide; if (hide) { nav.innerHTML = ''; return; }
    var cur = { home: 'home', game: 'home', history: 'history', detail: 'history', stats: 'stats', players: 'players', player: 'players' }[S.view];
    var items = [['home', 'Biblioteca', 'lib'], ['history', 'Historial', 'hist'], ['stats', 'Estadísticas', 'stats'], ['players', 'Jugadores', 'users']];
    nav.innerHTML = items.map(function (i) { return '<button data-act="go" data-v="' + i[0] + '" ' + (cur === i[0] ? 'aria-current="page"' : '') + '>' + ico(i[2]) + i[1] + '</button>'; }).join('');
  }

  /* ---------- cronómetro ---------- */
  function startTimer() {
    if (timerId) clearInterval(timerId); timerId = null;
    if (document.getElementById('timer')) {
      timerId = setInterval(function () {
        var el = document.getElementById('timer'), m = S.cur ? getM() : null;
        if (!el || !m) return; el.textContent = clock(L.duration(m, Date.now()));
      }, 1000);
    }
  }
  function paused(m) { var s = m.segments[m.segments.length - 1]; return m.status === 'en_curso' && s && s.end != null && !m.endedAt; }

  /* ---------- biblioteca ---------- */
  function gameStats() { var f = finished(); return { n: f.length, last: f.length ? f[f.length - 1].startedAt : null }; }
  function vHome() {
    var g = gameStats(), act = activeMatches();
    return act.map(function (m) {
        return '<button class="resume" data-act="open" data-id="' + m.id + '"><span class="grow"><b>Partida en curso · Wyrmspan</b><br><span class="small">' + (paused(m) ? 'En pausa' : 'Jugando') + ' · ' + L.fmtDur(L.duration(m, Date.now())) + ' · iniciada ' + fdt(m.startedAt) + '</span></span><b>Retomar</b></button>';
      }).join('') +
      '<div><div class="eyebrow" style="margin:4px 2px 10px">Mi biblioteca</div><div class="shelf">' +
      '<button class="cover-card" data-act="go" data-v="game"><img class="cover" src="cover.png" alt="Caja de Wyrmspan"><div class="stack" style="gap:10px"><div><div class="gtitle">Wyrmspan</div><div class="muted small">Un juego de Wingspan</div></div>' +
      '<div class="row wrap" style="gap:6px"><span class="chip">1 a 5 jugadores</span><span class="chip">' + g.n + ' partidas</span></div>' +
      (g.last ? '<div class="small muted">Última partida: ' + fd(g.last) + '</div>' : '') + '</div></button><div class="shelf-edge"></div></div></div>' +
      '<div class="soon">Aquí irán tus próximos juegos de mesa.<br>Dime cuál sigue y lo agrego a la biblioteca.</div>';
  }
  function vGame() {
    var f = finished('wyrmspan').slice(-3).reverse();
    return '<div class="hero"><img class="cover" src="cover.png" alt="Caja de Wyrmspan"><div class="gtitle">Wyrmspan</div><div class="muted small">Un juego de Wingspan · 1 a 5 jugadores · ' + finished('wyrmspan').length + ' partidas</div></div>' +
      '<button class="btn primary block" data-act="newgame">Nueva partida</button>' +
      (f.length ? '<div class="eyebrow">Últimas partidas</div>' + f.map(hcard).join('') + '<button class="btn block" data-act="go" data-v="history">Ver historial completo</button>' : '<div class="soon">Aún no hay partidas registradas.</div>') +
      '<button class="btn block" data-act="go" data-v="stats">Ver estadísticas</button>';
  }

  /* ---------- nueva partida ---------- */
  function vSetup() {
    var s = S.setup, n = s.sel.length;
    var pl = db.players.map(function (p) {
      var on = s.sel.indexOf(p.id) >= 0;
      return '<button class="chip" style="padding:6px 12px 6px 6px" aria-pressed="' + on + '" data-act="selp" data-id="' + p.id + '">' + tok(p, 'sm') + esc(p.name) + '</button>';
    }).join('');
    return gameBar('Nueva partida') +
      '<div class="card stack"><div class="row"><b class="grow">Jugadores</b><span class="chip ' + (n ? 'accent' : '') + '">' + n + ' de 5</span></div>' +
      (pl || '<p class="muted small">Aún no tienes jugadores. Agrega el primero abajo.</p>').replace(/^(.*)$/, '<div class="row wrap" style="gap:8px">$1</div>') +
      '<button class="btn small" style="align-self:flex-start" data-act="newplayer">' + ico('plus') + ' Nuevo jugador</button></div>' +
      (n === 1 ? '<div class="card stack"><b>Modo solitario con Automa</b><p class="hint">Con un solo jugador, compites contra el Automa. Si empatan, ganas tú.</p><div class="small muted">Nivel de dificultad</div><div class="seg" style="grid-template-columns:repeat(3,1fr)">' + [1, 2, 3].map(function (l) { return '<button data-act="alevel" data-l="' + l + '" aria-pressed="' + (s.level === l) + '">Nivel ' + l + '</button>'; }).join('') + '</div><button class="chip ' + (s.ravel ? 'accent' : '') + '" style="align-self:flex-start" aria-pressed="' + s.ravel + '" data-act="ravel">Variante Ravel</button></div>' : '') +
      '<div class="card stack"><b>Cuándo puntuar</b><div class="seg" style="grid-template-columns:1fr 1fr"><button data-act="slive" data-v="final" aria-pressed="' + (s.live === 'final') + '">Al final</button><button data-act="slive" data-v="live" aria-pressed="' + (s.live === 'live') + '">En vivo</button></div>' +
      '<p class="hint">' + (s.live === 'final' ? 'Parte el cronómetro y puntúas cuando terminen de jugar.' : 'Vas sumando puntos durante la partida, con el total a la vista.') + '</p>' +
      '<b>Cómo puntuar</b><div class="seg" style="grid-template-columns:1fr 1fr"><button data-act="sstyle" data-v="steps" aria-pressed="' + (s.style === 'steps') + '">Paso a paso</button><button data-act="sstyle" data-v="sheet" aria-pressed="' + (s.style === 'sheet') + '">Planilla rápida</button></div></div>' +
      '<button class="btn primary block" data-act="startmatch" ' + (n < 1 ? 'disabled' : '') + '>Comenzar partida</button>';
  }
  function startMatch() {
    var s = S.setup, now = Date.now();
    var pls = s.sel.map(function (id) { var p = db.players.filter(function (x) { return x.id === id; })[0]; return { id: p.id, name: p.name, color: p.color, hex: p.hex, avatar: p.avatar }; });
    var solo = pls.length === 1;
    var m = { id: uid(), game: 'wyrmspan', style: s.style, live: s.live === 'live', phase: s.live === 'live' ? 'puntuando' : 'jugando', status: 'en_curso',
      startedAt: now, endedAt: null, segments: [{ start: now, end: null }], players: pls, scores: {}, ranks: {}, dragons: {}, roundVP: clone(db.settings.roundVP),
      automa: solo ? { level: s.level, ravel: s.ravel, dragons: 0, caves: 0, steps: 0, obj: 0, guild: 0 } : null, step: 0, sum: false };
    db.matches.push(m); save(); S.cur = m.id; go('match');
  }

  /* ---------- partida en curso ---------- */
  function steps(m) {
    var a = L.CATS.map(function (c) { return { t: 'num', k: c.k, title: c.label, hint: c.hint }; });
    for (var r = 0; r < 4; r++) a.push({ t: 'round', r: r, title: 'Objetivo de la ronda ' + (r + 1) });
    a.push({ t: 'left', title: 'Monedas y objetos sobrantes' });
    if (m.automa) a.push({ t: 'automa', title: 'Puntaje del Automa' });
    return a;
  }
  function sc(m, id) { return m.scores[id] || (m.scores[id] = {}); }
  function liveTotals(m) {
    return '<div class="totals">' + m.players.map(function (p) { var b = L.breakdown(m, p.id); return '<div class="t">' + tok(p, 'sm') + '<b>' + b.total + '</b><span class="small muted">' + esc(p.name) + '</span></div>'; }).join('') +
      (m.automa ? '<div class="t"><span class="tok sm" style="--c:var(--muted)">A</span><b>' + L.automaBreakdown(m).total + '</b><span class="small muted">Automa</span></div>' : '') + '</div>';
  }
  function timerBar(m) {
    return '<div class="row"><span class="pill">' + ico('clock') + '<span id="timer">' + clock(L.duration(m, Date.now())) + '</span></span><span class="grow small muted">' + (paused(m) ? 'En pausa' : 'Jugando') + ' · iniciada ' + fdt(m.startedAt) + '</span>' +
      (m.endedAt ? '' : '<button class="btn small" data-act="pause">' + ico(paused(m) ? 'play' : 'pause') + (paused(m) ? 'Retomar' : 'Pausar') + '</button>') + '</div>';
  }
  function vMatch(m) {
    if (m.phase === 'jugando') {
      return gameBar('Partida en curso') + '<div class="card stack" style="align-items:center;text-align:center;gap:14px"><div class="eyebrow">Cronómetro</div><div class="timer" id="timer">' + clock(L.duration(m, Date.now())) + '</div>' +
        '<div class="muted small">Iniciada el ' + fdt(m.startedAt) + '<br>' + (paused(m) ? 'En pausa. Puedes retomarla otro día.' : 'El tiempo corre solo.') + '</div>' +
        '<div class="row wrap" style="justify-content:center">' + m.players.map(function (p) { return '<span class="chip" style="padding:4px 12px 4px 4px">' + tok(p, 'sm') + esc(p.name) + '</span>'; }).join('') + (m.automa ? '<span class="chip rose">Automa nivel ' + m.automa.level + (m.automa.ravel ? ' Ravel' : '') + '</span>' : '') + '</div></div>' +
        '<button class="btn block" data-act="pause">' + ico(paused(m) ? 'play' : 'pause') + (paused(m) ? 'Retomar partida' : 'Pausar partida') + '</button>' +
        '<button class="btn primary block" data-act="endplay">Terminar partida y puntuar</button>' +
        '<button class="btn ghost block" data-act="home-keep">Salir y volver después</button>' +
        '<button class="btn rose block" data-act="modal" data-m="cancel">Descartar partida</button>';
    }
    var isSum = m.style === 'steps' ? m.step >= steps(m).length : m.sum;
    var head = gameBar('Partida en curso') + timerBar(m) + liveTotals(m);
    if (isSum) return head + summary(m, false);
    return head + (m.style === 'steps' ? wizard(m) : sheet(m)) +
      '<button class="btn ghost small" style="align-self:center" data-act="swstyle">' + (m.style === 'steps' ? 'Cambiar a planilla rápida' : 'Cambiar a paso a paso') + '</button>';
  }
  function playerNum(m, p, k) {
    return '<div class="pcard"><div class="prow">' + tok(p) + '<b>' + esc(p.name) + '</b><input class="big" type="number" inputmode="numeric" data-in="score" data-pid="' + p.id + '" data-key="' + k + '" value="' + num(sc(m, p.id)[k]) + '" aria-label="' + esc(p.name) + '"></div>' +
      '<div class="adj">' + [-10, -1, 1, 10].map(function (d) { return '<button class="btn" data-act="adj" data-pid="' + p.id + '" data-key="' + k + '" data-d="' + d + '">' + (d > 0 ? '+' : '−') + Math.abs(d) + '</button>'; }).join('') + '</div></div>';
  }
  function wizard(m) {
    var st = steps(m), i = Math.min(m.step, st.length - 1), s = st[i], h = '';
    h += '<div class="dots">' + st.map(function (_, j) { return '<i class="' + (j <= i ? 'on' : '') + '"></i>'; }).join('') + '</div>';
    h += '<div><div class="eyebrow">Paso ' + (i + 1) + ' de ' + st.length + '</div><h2>' + esc(s.title) + '</h2></div>';
    if (s.t === 'num') {
      h += '<p class="hint">' + esc(s.hint) + '</p>' + m.players.map(function (p) { return playerNum(m, p, s.k); }).join('');
    } else if (s.t === 'round') {
      var vp = m.roundVP[s.r];
      h += '<p class="hint">Marca el lugar de cada jugador según el tablero de rondas. Los empates son amistosos: quienes empatan en 1.º reciben el puntaje completo de 1.º y el siguiente queda 2.º. Quien tiene cero en el objetivo va en «Otros».</p>';
      h += '<div class="card flat vp3"><b style="font-size:14px">Puntos de esta ronda</b>' + [0, 1, 2].map(function (j) { return '<label>' + (j + 1) + '.º <input class="sm" type="number" inputmode="numeric" data-in="rvp" data-r="' + s.r + '" data-j="' + j + '" value="' + num(vp[j]) + '"></label>'; }).join('') + '</div>';
      h += m.players.map(function (p) {
        var cur = (m.ranks[p.id] || [])[s.r] || 0, pts = cur ? num(vp[cur - 1]) : 0;
        return '<div class="pcard"><div class="prow">' + tok(p) + '<b>' + esc(p.name) + '</b><span class="chip accent">' + pts + ' pts</span></div><div class="seg">' +
          [[1, '1.º'], [2, '2.º'], [3, '3.º'], [0, 'Otros']].map(function (o) { return '<button data-act="rank" data-pid="' + p.id + '" data-r="' + s.r + '" data-v="' + o[0] + '" aria-pressed="' + (cur === o[0]) + '">' + o[1] + '</button>'; }).join('') + '</div></div>';
      }).join('');
    } else if (s.t === 'left') {
      h += '<p class="hint">1 punto por moneda y 1 punto por cada 4 objetos sobrantes (recursos, dragones y cuevas en cualquier combinación), redondeando hacia abajo.</p>';
      h += m.players.map(function (p) {
        var c = sc(m, p.id);
        return '<div class="pcard"><div class="prow">' + tok(p) + '<b>' + esc(p.name) + '</b><span class="chip accent">' + L.leftover(c) + ' pts</span></div>' +
          ['coins', 'items'].map(function (k) { return '<div class="row"><span class="grow">' + (k === 'coins' ? 'Monedas' : 'Objetos sobrantes') + '</span><button class="btn small" data-act="adj" data-pid="' + p.id + '" data-key="' + k + '" data-d="-1">−</button><input class="sm" type="number" inputmode="numeric" data-in="score" data-pid="' + p.id + '" data-key="' + k + '" value="' + num(c[k]) + '"><button class="btn small" data-act="adj" data-pid="' + p.id + '" data-key="' + k + '" data-d="1">+</button></div>'; }).join('') + '</div>';
      }).join('');
    } else if (s.t === 'automa') { h += automaCard(m); }
    h += '<div class="row"><button class="btn grow" data-act="prev" ' + (i === 0 ? 'disabled' : '') + '>Anterior</button><button class="btn primary grow" data-act="next">' + (i === st.length - 1 ? 'Ver resultado' : 'Siguiente') + '</button></div>';
    return h;
  }
  function automaCard(m) {
    var a = m.automa, ab = L.automaBreakdown(m);
    var f = [['dragons', 'Dragones del Automa', '× ' + ab.per + ' pts'], ['caves', 'Cartas de cueva', '× 2 pts'], ['steps', 'Pasos desde la última casilla marrón', '1 pt por paso'], ['obj', 'Puntos de objetivos públicos', ''], ].concat(a.ravel ? [['guild', 'Marcadores en el Gremio (Ravel)', '']] : []);
    return '<div class="card stack"><p class="hint">Automa nivel ' + a.level + (a.ravel ? ' · variante Ravel' : '') + '. Si empatan, ganas tú.</p>' +
      f.map(function (x) { return '<div class="row"><span class="grow">' + x[1] + '<br><span class="small muted">' + x[2] + '</span></span><input class="sm" type="number" inputmode="numeric" data-in="auto" data-key="' + x[0] + '" value="' + num(a[x[0]]) + '"></div>'; }).join('') +
      '<div class="row"><b class="grow">Total del Automa</b><span class="pill">' + ab.total + ' pts</span></div></div>';
  }
  function sheet(m) {
    var cols = m.players, h = '<div class="sheetwrap"><table class="sheet"><thead><tr><th></th>' + cols.map(function (p) { return '<th>' + tok(p, 'sm') + '<br><span class="small">' + esc(p.name) + '</span></th>'; }).join('') + '</tr></thead><tbody>';
    L.CATS.forEach(function (c) { h += '<tr><td>' + c.short + '</td>' + cols.map(function (p) { return '<td><input class="sm" type="number" inputmode="numeric" data-in="score" data-pid="' + p.id + '" data-key="' + c.k + '" value="' + num(sc(m, p.id)[c.k]) + '"></td>'; }).join('') + '</tr>'; });
    for (var r = 0; r < 4; r++) h += '<tr><td>Objetivo ronda ' + (r + 1) + '</td>' + cols.map(function (p) { var cur = (m.ranks[p.id] || [])[r] || 0; return '<td><select class="sm" data-in="ranksel" data-pid="' + p.id + '" data-r="' + r + '">' + [[0, 'Otros'], [1, '1.º'], [2, '2.º'], [3, '3.º']].map(function (o) { return '<option value="' + o[0] + '"' + (cur === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></td>'; }).join('') + '</tr>';
    h += '<tr><td>Monedas</td>' + cols.map(function (p) { return '<td><input class="sm" type="number" inputmode="numeric" data-in="score" data-pid="' + p.id + '" data-key="coins" value="' + num(sc(m, p.id).coins) + '"></td>'; }).join('') + '</tr>';
    h += '<tr><td>Objetos sobrantes</td>' + cols.map(function (p) { return '<td><input class="sm" type="number" inputmode="numeric" data-in="score" data-pid="' + p.id + '" data-key="items" value="' + num(sc(m, p.id).items) + '"></td>'; }).join('') + '</tr>';
    h += '<tr class="total"><td>Total</td>' + cols.map(function (p) { return '<td>' + L.breakdown(m, p.id).total + '</td>'; }).join('') + '</tr></tbody></table></div>';
    h += '<p class="hint">Puntos de objetivos por lugar: ' + m.roundVP.map(function (v, i) { return 'R' + (i + 1) + ' ' + v.join('/'); }).join(' · ') + '. Puedes ajustarlos en el modo paso a paso.</p>';
    if (m.automa) h += '<h3>Automa</h3>' + automaCard(m);
    h += '<button class="btn primary block" data-act="showsum">Ver resultado</button>';
    return h;
  }

  /* ---------- resultado ---------- */
  function summary(m, readonly) {
    var ev = L.evaluate(m), h = '', byId = {}; m.players.forEach(function (p) { byId[p.id] = p; });
    var finishedNow = m.status === 'terminada';
    if (ev.solo) {
      var me = ev.rows[0];
      h += '<div class="verdict"><div class="eyebrow" style="color:inherit;opacity:.8">Partida solitaria</div><h2>' + (ev.winners.length ? '¡Le ganaste al Automa!' : 'Esta vez ganó el Automa') + '</h2><p>' + esc(me.name) + ' ' + me.total + ' pts · Automa ' + ev.automa.total + ' pts' + (me.total === ev.automa.total ? ' · empate, ganas tú' : '') + '</p></div>';
    } else if (ev.needTiebreak) {
      h += '<div class="notice">' + ico('info') + '<span>Hay empate en puntos. Desempata con los dragones visibles en cada tablero (sin contar los escondidos).</span></div>';
    } else {
      var names = ev.winners.map(function (id) { return byId[id].name; });
      h += '<div class="verdict"><div class="eyebrow" style="color:inherit;opacity:.8">' + (ev.shared ? 'Victoria compartida' : 'Ganador') + '</div><h2>' + esc(names.join(' y ')) + '</h2>' +
        (ev.tieByDragons ? '<p>' + (ev.shared ? 'Empate también en dragones en el tablero' : 'Desempate por dragones en el tablero') + '</p>' : (ev.margin != null ? '<p>Por ' + ev.margin + ' punto' + (ev.margin === 1 ? '' : 's') + ' de diferencia</p>' : '')) + '</div>';
    }
    if (ev.tied.length > 1 && !readonly || (ev.tied.length > 1 && ev.tieByDragons)) {
      h += '<div class="card stack"><b>Desempate: dragones en el tablero</b>' + ev.tied.map(function (id) {
        var p = byId[id], d = m.dragons[id]; return '<div class="row">' + tok(p, 'sm') + '<span class="grow">' + esc(p.name) + '</span>' + (readonly ? '<b>' + num(d) + '</b>' : '<input class="sm" type="number" inputmode="numeric" data-in="dragons" data-pid="' + id + '" value="' + (d === undefined || d === null ? '' : d) + '" placeholder="0">') + '</div>';
      }).join('') + '<p class="hint">Si siguen empatados, comparten la victoria.</p></div>';
    }
    h += '<div class="podium">' + ev.rows.map(function (r) {
      var win = ev.winners.indexOf(r.id) >= 0 && !ev.needTiebreak;
      return '<div class="pl ' + (win ? 'win' : '') + '"><span class="place">' + (win ? ico('crown', 'ico') : ev.place[r.id]) + '</span>' + tok(r) + '<b class="grow">' + esc(r.name) + '</b><span class="score">' + r.total + '</span></div>';
    }).join('') + (ev.solo ? '<div class="pl"><span class="place">A</span><span class="tok" style="--c:var(--muted)">A</span><b class="grow">Automa</b><span class="score">' + ev.automa.total + '</span></div>' : '') + '</div>';
    // desglose
    h += '<div class="card"><table class="bd"><thead><tr><th>Categoría</th>' + ev.rows.map(function (r) { return '<th>' + esc(r.name) + '</th>'; }).join('') + '</tr></thead><tbody>' +
      [['guild', 'Gremio'], ['printed', 'Impresos'], ['endgame', 'Habilidades'], ['eggs', 'Huevos'], ['cached', 'Recursos'], ['tucked', 'Escondidas'], ['obj', 'Objetivos'], ['left', 'Sobrantes']].map(function (c) { return '<tr><td>' + c[1] + '</td>' + ev.rows.map(function (r) { return '<td>' + r.b[c[0]] + '</td>'; }).join('') + '</tr>'; }).join('') +
      '<tr><td>Total</td>' + ev.rows.map(function (r) { return '<td>' + r.total + '</td>'; }).join('') + '</tr></tbody></table></div>';
    // tiempos
    h += '<div class="card stack" style="gap:6px"><div class="row"><span class="grow muted">Inicio</span><b>' + fdt(m.startedAt) + '</b></div>' +
      '<div class="row"><span class="grow muted">Fin</span><b>' + (m.endedAt ? fdt(m.endedAt) : 'Se registra al guardar') + '</b></div>' +
      '<div class="row"><span class="grow muted">Tiempo jugado</span><b>' + L.fmtDur(L.duration(m, m.endedAt || Date.now())) + '</b></div>' +
      (m.segments.length > 1 ? '<div class="small muted">Jugada en ' + m.segments.length + ' tramos (con pausas).</div>' : '') + '</div>';
    if (readonly) return h;
    h += '<div class="row"><button class="btn grow" data-act="backscore">Volver a puntajes</button>' +
      '<button class="btn primary grow" data-act="finish" ' + (ev.needTiebreak ? 'disabled' : '') + '>' + (finishedNow ? 'Guardar cambios' : 'Guardar partida') + '</button></div>';
    return h;
  }
  function vDetail(m) {
    var admin = isAdmin();
    return '<div class="row"><div class="grow"><div class="eyebrow">Wyrmspan</div><h2>' + fdt(m.startedAt) + '</h2></div>' + (m.demo ? '<span class="chip rose">Ejemplo</span>' : '') + '</div>' + summary(m, true) +
      '<button class="btn block" data-act="share" data-id="' + m.id + '">' + ico('share') + 'Crear imagen para compartir</button>' +
      (admin ? '<div class="row"><button class="btn grow" data-act="editm" data-id="' + m.id + '">Editar partida</button><button class="btn rose grow" data-act="modal" data-m="delmatch">' + ico('trash') + 'Eliminar</button></div>'
             : '<div class="lock">' + ico('lock') + 'Partida guardada. Solo el administrador puede corregirla.</div>');
  }

  /* ---------- historial ---------- */
  var CAB = [['guild', 'Gr', 'Gremio'], ['printed', 'Im', 'Impresos'], ['endgame', 'Hb', 'Habilidades'], ['eggs', 'Hu', 'Huevos'], ['cached', 'Re', 'Recursos'], ['tucked', 'Es', 'Escondidas'], ['obj', 'Ob', 'Objetivos'], ['left', 'So', 'Sobrantes']];
  function matchNo(m) { var n = 0; finished().forEach(function (x) { if (x.game === m.game && x.startedAt <= m.startedAt) n++; }); return n; }
  function winText(ev) { return ev.solo ? (ev.winners.length ? 'Ganó al Automa' : 'Ganó el Automa') : (ev.shared ? 'Victoria compartida' : ev.rows.filter(function (r) { return ev.winners.indexOf(r.id) >= 0; }).map(function (r) { return r.name; }).join(', ') + ' ganó'); }
  function hcard(m) {
    var ev = L.evaluate(m), mins = L.fmtDur(L.duration(m, m.endedAt || Date.now())), open = !!(S.hopen && S.hopen[m.id]), n = ev.rows.length;
    var h = '<div class="hcard' + (open ? ' open' : '') + '"><button class="hhead" data-act="htoggle" data-id="' + m.id + '" aria-expanded="' + open + '">' +
      '<div class="row"><b class="hno">#' + matchNo(m) + '</b><span class="grow small muted">' + fdt(m.startedAt) + '</span>' + (m.demo ? '<span class="chip rose">Ejemplo</span>' : '') + '<span class="chev' + (open ? ' up' : '') + '">' + ico('chev') + '</span></div>' +
      '<div class="row">' + ico('crown') + '<b class="grow">' + esc(winText(ev)) + '</b><span class="muted small">' + (ev.solo ? 'Solitario' : n + ' jugadores') + ' · ' + mins + '</span></div></button>';
    if (open) {
      h += '<div class="hbody"><div class="tscroll"><table class="htab"><thead><tr><th>#</th><th class="l">Jugador</th><th>Pts</th>' + CAB.map(function (c) { return '<th>' + c[1] + '</th>'; }).join('') + '</tr></thead><tbody>' +
        ev.rows.map(function (r) { var w = ev.winners.indexOf(r.id) >= 0; return '<tr' + (w ? ' class="w"' : '') + '><td>' + (ev.place[r.id] || '') + '</td><td class="l"><span class="pn">' + tok(r, 'sm') + esc(r.name) + '</span></td><td><b>' + r.total + '</b></td>' + CAB.map(function (c) { return '<td>' + r.b[c[0]] + '</td>'; }).join('') + '</tr>'; }).join('') +
        '</tbody></table></div>';
      if (ev.solo) h += '<p class="small muted">Automa nivel ' + m.automa.level + (m.automa.ravel ? ' con Ravel' : '') + ': <b>' + ev.automa.total + ' pts</b> (diferencia ' + (ev.margin >= 0 ? '+' : '') + ev.margin + ').</p>';
      if (ev.tieByDragons) h += '<p class="small muted">Empate en puntos resuelto por dragones en el tablero' + (ev.shared ? ' (victoria compartida).' : '.') + '</p>';
      h += '<p class="small muted">' + CAB.map(function (c) { return '<b>' + c[1] + '</b> ' + c[2]; }).join(' · ') + '</p><button class="btn small" data-act="detail" data-id="' + m.id + '">Ver partida completa</button></div>';
    }
    return h + '</div>';
  }
  function allNames() { var o = {}; finished().forEach(function (m) { m.players.forEach(function (p) { o[p.id] = p; }); }); return Object.keys(o).map(function (k) { return o[k]; }); }
  function vHistory() {
    var list = finished().reverse(), f = S.histPlayer;
    if (f !== 'all') list = list.filter(function (m) { return m.players.some(function (p) { return p.id === f; }); });
    return '<h2>Historial</h2><div class="row wrap" style="gap:6px"><button class="chip" aria-pressed="' + (f === 'all') + '" data-act="hfilter" data-id="all">Todos</button>' + allNames().map(function (p) { return '<button class="chip" aria-pressed="' + (f === p.id) + '" data-act="hfilter" data-id="' + p.id + '">' + esc(p.name) + '</button>'; }).join('') + '</div>' +
      activeMatches().map(function (m) { return '<button class="resume" data-act="open" data-id="' + m.id + '"><span class="grow"><b>Partida en curso</b><br><span class="small">Iniciada ' + fdt(m.startedAt) + '</span></span><b>Retomar</b></button>'; }).join('') +
      (list.length ? list.map(hcard).join('') : '<div class="soon">No hay partidas con este filtro.</div>');
  }

  /* ---------- estadísticas ---------- */
  function rowsFor(sel, gf) { var out = []; finished(gf).forEach(function (m) { var ev = L.evaluate(m); ev.rows.forEach(function (r) { if (sel === 'all' || r.id === sel) out.push({ m: m, r: r, win: ev.winners.indexOf(r.id) >= 0 && !ev.needTiebreak, ev: ev }); }); }); return out; }
  function avg(a) { return a.length ? a.reduce(function (s, x) { return s + x; }, 0) / a.length : 0; }
  var CATK = [['guild', 'Gremio'], ['printed', 'Impresos'], ['endgame', 'Habilidades'], ['eggs', 'Huevos'], ['cached', 'Recursos'], ['tucked', 'Escondidas'], ['obj', 'Objetivos'], ['left', 'Sobrantes']];
  function gameChips(cur, act) {
    return '<div class="row wrap" style="gap:6px"><button class="chip" aria-pressed="' + (cur === 'all') + '" data-act="' + act + '" data-id="all">Todos los juegos</button>' +
      Object.keys(GAMES).map(function (id) { return '<button class="chip" aria-pressed="' + (cur === id) + '" data-act="' + act + '" data-id="' + id + '">' + esc(GAMES[id].name) + '</button>'; }).join('') + '</div>';
  }
  function vStats() {
    if (!finished().length) return '<h2>Estadísticas</h2><div class="soon">Cuando guardes partidas, aquí verás tus estadísticas.</div>';
    var sel = S.statsPlayer, names = allNames();
    return '<h2>Estadísticas</h2><div class="row wrap" style="gap:6px"><button class="chip" aria-pressed="' + (sel === 'all') + '" data-act="sfilter" data-id="all">Todos</button>' + names.map(function (p) { return '<button class="chip" aria-pressed="' + (sel === p.id) + '" data-act="sfilter" data-id="' + p.id + '">' + esc(p.name) + '</button>'; }).join('') + '</div>' + statsBody(sel, 'all', false);
  }
  function nm(x) { var o = {}; return x.filter(function (r) { return !o[r.r.id] && (o[r.r.id] = 1); }).map(function (r) { return r.r.name; }).join(', '); }
  function extreme(rs, f, hi) {
    if (!rs.length) return null;
    var v = rs.reduce(function (a, x) { var q = f(x); return a === null || (hi ? q > a : q < a) ? q : a; }, null);
    var who = rs.filter(function (x) { return f(x) === v; });
    return { v: v, who: who, txt: nm(who), date: who.length === 1 ? fd(who[0].m.startedAt) : '' };
  }
  function recordsHtml(mine, profile) {
    var rs = mine.filter(function (x) { return !x.ev.solo; });
    if (!rs.length) return '';
    var t = function (r) { return r.r.total; };
    var hi = extreme(rs, t, true), lo = extreme(rs, t, false);
    var line = function (lab, e, ic) { return '<div class="rec"><span class="lab">' + lab + '</span><span class="val"><b>' + e.v + '</b> pts</span><span class="who">' + (profile ? '' : esc(e.txt) + ' · ') + (e.date || '') + (e.who.length === 1 ? ' · ' + e.who[0].ev.rows.length + ' jug.' : '') + '</span></div>'; };
    var h = '<div class="card stack"><h3>' + (profile ? 'Mejor y peor puntaje' : 'Puntaje más alto y más bajo') + '</h3>' + line('▲ Más alto', hi) + line('▼ Más bajo', lo) + '<p class="hint">No incluye partidas en solitario contra el Automa.</p></div>';
    h += '<div class="card stack"><h3>Récords por categoría</h3>' + CATK.map(function (c) {
      var f = function (x) { return x.r.b[c[0]]; }, a = extreme(rs, f, true), b = extreme(rs, f, false);
      var cell = function (sym, e) { return '<span class="rc"><b>' + sym + ' ' + e.v + '</b><small>' + (profile ? (e.date || '') : esc(e.txt) + (e.date ? ' · ' + e.date : '')) + '</small></span>'; };
      return '<div class="reccat"><span class="rn">' + c[1] + '</span>' + cell('▲', a) + cell('▼', b) + '</div>';
    }).join('') + '<p class="hint">▲ mayor y ▼ menor puntaje logrado en cada categoría.</p></div>';
    return h;
  }
  function perPlayerHtml(all) {
    var by = {}; all.filter(function (x) { return !x.ev.solo; }).forEach(function (x) { (by[x.r.id] = by[x.r.id] || { p: x.r, t: [], w: 0 }).t.push(x.r.total); if (x.win) by[x.r.id].w++; });
    var L2 = Object.keys(by).map(function (k) { var o = by[k]; o.avg = avg(o.t); o.max = Math.max.apply(null, o.t); o.min = Math.min.apply(null, o.t); return o; }).sort(function (a, b) { return b.avg - a.avg; });
    if (!L2.length) return '';
    var mostW = Math.max.apply(null, L2.map(function (o) { return o.w; })), elig = L2.filter(function (o) { return o.t.length >= 2; });
    var bestPct = elig.length ? Math.max.apply(null, elig.map(function (o) { return o.w / o.t.length; })) : 0;
    var h = '<div class="card stack"><h3>Puntajes por jugador</h3><div class="tscroll"><table class="htab"><thead><tr><th class="l">Jugador</th><th>Prom.</th><th>Más alto</th><th>Más bajo</th><th>Part.</th></tr></thead><tbody>' +
      L2.map(function (o) { return '<tr><td class="l"><span class="pn">' + tok(o.p, 'sm') + esc(o.p.name) + '</span></td><td><b>' + fnum(o.avg) + '</b></td><td>' + o.max + '</td><td>' + o.min + '</td><td>' + o.t.length + '</td></tr>'; }).join('') + '</tbody></table></div>';
    if (mostW > 0) h += '<div class="row"><span class="grow muted">Mayor ganador (absoluto)</span><b>' + esc(L2.filter(function (o) { return o.w === mostW; }).map(function (o) { return o.p.name; }).join(', ')) + ' · ' + mostW + (mostW === 1 ? ' victoria' : ' victorias') + '</b></div>';
    if (bestPct > 0) h += '<div class="row"><span class="grow muted">Mayor ganador (relativo)</span><b>' + esc(elig.filter(function (o) { return o.w / o.t.length === bestPct; }).map(function (o) { return o.p.name; }).join(', ')) + ' · ' + Math.round(bestPct * 100) + '%</b></div><p class="hint">El relativo cuenta jugadores con 2 o más partidas.</p>';
    return h + '</div>';
  }
  function byCountHtml(mine) {
    var by = {}; mine.filter(function (x) { return !x.ev.solo; }).forEach(function (x) { var n = x.ev.rows.length; (by[n] = by[n] || { ms: {}, t: [] }).ms[x.m.id] = 1; by[n].t.push(x.r.total); });
    var ks = Object.keys(by).sort(); if (!ks.length) return '';
    return '<div class="card stack"><h3>Según cantidad de jugadores</h3><div class="tscroll"><table class="htab"><thead><tr><th class="l">Mesa</th><th>Partidas</th><th>Prom. por jugador</th><th>Más alto</th></tr></thead><tbody>' +
      ks.map(function (k) { var o = by[k]; return '<tr><td class="l">' + k + ' jugadores</td><td>' + Object.keys(o.ms).length + '</td><td><b>' + fnum(avg(o.t)) + '</b></td><td>' + Math.max.apply(null, o.t) + '</td></tr>'; }).join('') + '</tbody></table></div><p class="hint">Con más jugadores el promedio por persona suele bajar.</p></div>';
  }
  function automaHtml(mine) {
    var rs = mine.filter(function (x) { return x.ev.solo; }); if (!rs.length) return '';
    var by = {}; rs.forEach(function (x) { var k = 'Nivel ' + x.m.automa.level + (x.m.automa.ravel ? ' + Ravel' : ''); (by[k] = by[k] || []).push(x); });
    var wins = rs.filter(function (x) { return x.win; }).length, best = rs.reduce(function (a, x) { return !a || x.r.total > a.r.total ? x : a; }, null);
    return '<div class="card stack"><h3>Contra el Automa</h3><div class="row"><span class="grow muted">Partidas en solitario</span><b>' + rs.length + '</b></div><div class="row"><span class="grow muted">Victorias</span><b>' + wins + ' de ' + rs.length + '</b></div><div class="row"><span class="grow muted">Mejor puntaje</span><b>' + best.r.total + ' · ' + fd(best.m.startedAt) + '</b></div>' +
      '<div class="tscroll"><table class="htab"><thead><tr><th class="l">Dificultad</th><th>Partidas</th><th>Victorias</th><th>Mejor</th><th>Dif. media</th></tr></thead><tbody>' +
      Object.keys(by).sort().map(function (k) { var a = by[k]; return '<tr><td class="l">' + k + '</td><td>' + a.length + '</td><td>' + a.filter(function (x) { return x.win; }).length + '</td><td>' + Math.max.apply(null, a.map(function (x) { return x.r.total; })) + '</td><td>' + (function (d) { return (d >= 0 ? '+' : '') + fnum(d); })(avg(a.map(function (x) { return x.ev.margin; }))) + '</td></tr>'; }).join('') + '</tbody></table></div><p class="hint">Estas partidas no entran en los demás récords.</p></div>';
  }
  function moreHtml(f, sel, profile) {
    var mm = f.filter(function (m) { return sel === 'all' || m.players.some(function (p) { return p.id === sel; }); });
    var dur = function (m) { return L.duration(m, m.endedAt); }, long = mm.slice().sort(function (a, b) { return dur(b) - dur(a); })[0], short = mm.filter(function (m) { return dur(m) > 60000; }).sort(function (a, b) { return dur(a) - dur(b); })[0];
    var evs = mm.map(function (m) { return { m: m, ev: L.evaluate(m) }; }).filter(function (x) { return !x.ev.solo; });
    var close = evs.filter(function (x) { return x.ev.margin != null; }).sort(function (a, b) { return a.ev.margin - b.ev.margin; })[0];
    var shared = evs.filter(function (x) { return x.ev.shared && (sel === 'all' || x.ev.winners.indexOf(sel) >= 0); }).length, tb = evs.filter(function (x) { return x.ev.tieByDragons; }).length;
    var obj = {}; mm.forEach(function (m) { m.players.forEach(function (p) { if (sel !== 'all' && p.id !== sel) return; var r = (m.ranks && m.ranks[p.id]) || [], c = r.filter(function (k) { return k === 1; }).length; if (c) { (obj[p.id] = obj[p.id] || { p: p, c: 0 }).c += c; } }); });
    var ol = Object.keys(obj).map(function (k) { return obj[k]; }).sort(function (a, b) { return b.c - a.c; });
    return '<div class="card stack"><h3>Más datos</h3>' +
      (close ? '<div class="row"><span class="grow muted">Victoria más ajustada</span><b>' + close.ev.margin + ' pt · ' + fd(close.m.startedAt) + '</b></div>' : '') +
      (long ? '<div class="row"><span class="grow muted">Partida más larga</span><b>' + L.fmtDur(dur(long)) + '</b></div>' : '') +
      (short ? '<div class="row"><span class="grow muted">Partida más corta</span><b>' + L.fmtDur(dur(short)) + '</b></div>' : '') +
      '<div class="row"><span class="grow muted">Victorias compartidas</span><b>' + shared + '</b></div>' +
      '<div class="row"><span class="grow muted">Desempates por dragones en tablero</span><b>' + tb + '</b></div>' +
      (ol.length ? '<div class="row"><span class="grow muted">Más objetivos de ronda en 1.º lugar</span><b>' + (profile ? ol[0].c : esc(ol[0].p.name) + ' · ' + ol[0].c) + '</b></div>' : '') + '</div>';
  }
  function statsBody(sel, gf, profile) {
    var f = finished(gf), all = rowsFor('all', gf), mine = rowsFor(sel, gf), names = allNames();
    if (!f.length || !mine.length) return '<div class="soon">Aún no hay partidas guardadas' + (gf !== 'all' ? ' en este juego' : '') + '.</div>';
    var h = '';
    var multi = mine.filter(function (x) { return !x.ev.solo; });
    var best = (multi.length ? multi : mine).reduce(function (a, x) { return !a || x.r.total > a.r.total ? x : a; }, null);
    var _m = multi, wins = multi.filter(function (x) { return x.win; }).length;
    h += '<div class="tiles"><div class="tile"><span class="muted small">Partidas</span><b>' + (sel === 'all' ? f.length : mine.length) + '</b></div>' +
      (profile ? '<div class="tile"><span class="muted small">Victorias</span><b>' + wins + (multi.length ? ' <span class="small muted">de ' + multi.length + '</span>' : '') + '</b></div>' : '<div class="tile"><span class="muted small">Duración media</span><b>' + L.fmtDur(avg(f.map(function (m) { return L.duration(m, m.endedAt); }))) + '</b></div>') +
      '<div class="tile"><span class="muted small">Puntaje medio</span><b>' + fnum(avg(mine.map(function (x) { return x.r.total; }))) + '</b></div>' +
      '<div class="tile"><span class="muted small">Récord</span><b>' + best.r.total + '</b><span class="small muted">' + fd(best.m.startedAt) + '</span></div></div>';
    if (!profile) {
      var pw = names.map(function (p) { var rs = rowsFor(p.id, gf).filter(function (x) { return !x.ev.solo; }); return { p: p, g: rs.length, w: rs.filter(function (x) { return x.win; }).length }; }).filter(function (x) { return x.g; }).sort(function (a, b) { return b.w / b.g - a.w / a.g; });
      h += '<div class="card stack"><h3>Victorias</h3>' + pw.map(function (x) { var pct = Math.round(x.w / x.g * 100); return '<div class="bar" data-tip="' + esc(x.p.name) + ': ' + x.w + ' de ' + x.g + ' partidas"><span class="lab">' + tok(x.p, 'sm') + ' ' + esc(x.p.name) + '</span><span class="trk"><span class="fill" style="display:block;width:' + pct + '%;background:' + pc(x.p) + '"></span></span><span class="val">' + pct + '%</span></div>'; }).join('') + '<p class="hint">Porcentaje de partidas ganadas en juegos de 2 o más jugadores. Las victorias compartidas cuentan para todos.</p></div>';
    }
    var gAvg = {}, pAvg = {}; CATK.forEach(function (c) { gAvg[c[0]] = avg(all.map(function (x) { return x.r.b[c[0]]; })); pAvg[c[0]] = avg(mine.map(function (x) { return x.r.b[c[0]]; })); });
    var mx = Math.max.apply(null, CATK.map(function (c) { return Math.max(gAvg[c[0]], pAvg[c[0]]); })) || 1;
    h += '<div class="card stack"><h3>Promedio por categoría</h3>' + CATK.map(function (c) { var v = pAvg[c[0]]; return '<div class="bar" data-tip="' + c[1] + ': ' + fnum(v) + (sel !== 'all' ? ' (promedio general ' + fnum(gAvg[c[0]]) + ')' : '') + '"><span class="lab">' + c[1] + '</span><span class="trk"><span class="fill" style="display:block;width:' + (v / mx * 100) + '%"></span>' + (sel !== 'all' ? '<span class="tick" style="left:' + (gAvg[c[0]] / mx * 100) + '%"></span>' : '') + '</span><span class="val">' + fnum(v) + '</span></div>'; }).join('') +
      (sel !== 'all' ? '<p class="hint">La marca vertical es el promedio de todos los jugadores.</p>' : '') + '</div>';
    h += '<div class="card stack"><h3>Evolución del puntaje</h3>' + lineChart(f, sel) + '</div>';
    h += '<div class="card stack"><h3>Perfil de puntos</h3>' + radar(pAvg, gAvg, sel) + '</div>';
    h += recordsHtml(mine, profile);
    if (!profile) h += perPlayerHtml(all);
    h += byCountHtml(mine);
    h += automaHtml(mine);
    h += moreHtml(f, sel, profile);
    return h;
  }
  function vProfile() {
    var id = S.profile, p = db.players.filter(function (x) { return x.id === id; })[0], inRoster = !!p;
    if (!p) finished().forEach(function (m) { m.players.forEach(function (q) { if (q.id === id) p = q; }); });
    if (!p) return '<div class="soon">No encontré a este jugador.</div>';
    return '<div class="profile-head">' + tok(p, 'xl') + '<div class="grow"><h2>' + esc(p.name) + '</h2><div class="small muted">Estadísticas del jugador</div></div>' +
      (inRoster && isAdmin() ? '<button class="btn small" data-act="editp" data-id="' + p.id + '">Editar</button>' : '<span class="lock">' + ico('lock') + '</span>') + '</div>' +
      gameChips(S.profGame || 'all', 'pgame') + statsBody(id, S.profGame || 'all', true);
  }
  function lineChart(f, sel) {
    var W = 340, H = 190, pl = 30, pr = 24, pt = 12, pb = 24, ps = {};
    f.forEach(function (m, i) { L.evaluate(m).rows.forEach(function (r) { if (sel !== 'all' && r.id !== sel) return; (ps[r.id] = ps[r.id] || { p: r, pts: [] }).pts.push({ i: i, v: r.total, m: m }); }); });
    var vals = []; Object.keys(ps).forEach(function (k) { ps[k].pts.forEach(function (p) { vals.push(p.v); }); });
    var lo = Math.floor(Math.min.apply(null, vals) / 10) * 10 - 10, hi = Math.ceil(Math.max.apply(null, vals) / 10) * 10 + 5, n = Math.max(1, f.length - 1);
    var x = function (i) { return pl + (W - pl - pr) * (f.length === 1 ? .5 : i / n); }, y = function (v) { return pt + (H - pt - pb) * (1 - (v - lo) / (hi - lo)); };
    var s = '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Evolución del puntaje por partida">';
    for (var g = 0; g <= 3; g++) { var gv = lo + (hi - lo) * g / 3; s += '<line class="grid" x1="' + pl + '" x2="' + (W - pr) + '" y1="' + y(gv) + '" y2="' + y(gv) + '"/><text x="' + (pl - 5) + '" y="' + (y(gv) + 4) + '" text-anchor="end">' + Math.round(gv) + '</text>'; }
    f.forEach(function (m, i) { if (f.length <= 8 || i % 2 === 0) s += '<text x="' + x(i) + '" y="' + (H - 6) + '" text-anchor="middle">' + fd(m.startedAt).replace('.', '') + '</text>'; });
    Object.keys(ps).forEach(function (k) {
      var o = ps[k], c = pc(o.p);
      s += '<polyline fill="none" stroke="' + c + '" stroke-width="2" stroke-linejoin="round" points="' + o.pts.map(function (p) { return x(p.i) + ',' + y(p.v); }).join(' ') + '"/>';
      o.pts.forEach(function (p) { s += '<circle cx="' + x(p.i) + '" cy="' + y(p.v) + '" r="4" fill="' + c + '" stroke="var(--surface)" stroke-width="2" data-tip="' + esc(o.p.name) + ': ' + p.v + ' pts · ' + fd(p.m.startedAt) + '"/>'; });
    });
    s += '</svg><div class="legend">' + Object.keys(ps).map(function (k) { return '<span style="--c:' + pc(ps[k].p) + '"><i></i>' + esc(ps[k].p.name) + '</span>'; }).join('') + '</div>';
    return s;
  }
  function radar(mine, all, sel) {
    var W = 300, cx = 150, cy = 140, R = 90, n = CATK.length, mx = Math.max.apply(null, CATK.map(function (c) { return Math.max(mine[c[0]], all[c[0]]); })) || 1, s = '<svg class="chart" viewBox="0 0 ' + W + ' 280" role="img" aria-label="Perfil de puntos por categoría">';
    var pt = function (i, v) { var a = -Math.PI / 2 + i * 2 * Math.PI / n; return [cx + Math.cos(a) * R * v / mx, cy + Math.sin(a) * R * v / mx]; };
    [.5, 1].forEach(function (f) { s += '<polygon class="grid" fill="none" points="' + CATK.map(function (_, i) { var p = pt(i, mx * f); return p[0] + ',' + p[1]; }).join(' ') + '"/>'; });
    CATK.forEach(function (c, i) { var e = pt(i, mx), l = pt(i, mx * 1.28); s += '<line class="grid" x1="' + cx + '" y1="' + cy + '" x2="' + e[0] + '" y2="' + e[1] + '"/><text x="' + l[0] + '" y="' + (l[1] + 4) + '" text-anchor="middle">' + c[1] + '</text>'; });
    var poly = function (o) { return CATK.map(function (c, i) { var p = pt(i, o[c[0]]); return p[0] + ',' + p[1]; }).join(' '); };
    if (sel !== 'all') s += '<polygon points="' + poly(all) + '" fill="none" stroke="var(--muted)" stroke-width="1.5" stroke-dasharray="4 3"/>';
    s += '<polygon points="' + poly(mine) + '" fill="var(--accent)" fill-opacity=".22" stroke="var(--accent)" stroke-width="2"/>';
    CATK.forEach(function (c, i) { var p = pt(i, mine[c[0]]); s += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="4" fill="var(--accent)" stroke="var(--surface)" stroke-width="2" data-tip="' + c[1] + ': ' + fnum(mine[c[0]]) + '"/>'; });
    return s + '</svg><div class="legend"><span style="--c:var(--accent)"><i></i>' + (sel === 'all' ? 'Promedio general' : 'Jugador seleccionado') + '</span>' + (sel !== 'all' ? '<span><i style="background:none;border:1.5px dashed var(--muted)"></i>Promedio general</span>' : '') + '</div>';
  }

  /* ---------- jugadores ---------- */
  function vPlayers() {
    return '<h2>Jugadores</h2><p class="hint" style="margin-top:-6px">Toca un jugador para ver sus estadísticas.</p>' + db.players.map(function (p) {
      var rs = rowsFor(p.id), w = rs.filter(function (x) { return x.win && !x.ev.solo; }).length;
      return '<div class="card pcardlink" data-act="profile" data-id="' + p.id + '" role="button" tabindex="0">' + tok(p, 'lg') + '<div class="grow"><b>' + esc(p.name) + '</b><div class="small muted">' + rs.length + (rs.length === 1 ? ' partida' : ' partidas') + ' · ' + w + (w === 1 ? ' victoria' : ' victorias') + '</div></div>' +
        (isAdmin() ? '<button class="iconbtn" data-act="modal" data-m="delplayer" data-id="' + p.id + '" aria-label="Eliminar a ' + esc(p.name) + '">' + ico('trash') + '</button>' : '') + '<span class="chev">' + ico('chev') + '</span></div>';
    }).join('') +
      '<button class="btn primary block" data-act="newplayer">' + ico('plus') + 'Nuevo jugador</button>' +
      (isAdmin() ? '' : '<p class="hint">Como invitado puedes agregar jugadores y ver sus estadísticas, pero solo el administrador puede editarlos o eliminarlos.</p>');
  }
  function editorHtml() {
    var e = S.edit, rgb = hex2rgb(e.hex), h = '<h3>' + (e.mode === 'new' ? 'Nuevo jugador' : 'Editar jugador') + '</h3>';
    var av = avSvg(e.avatar), ini = esc((e.name || '?').trim().charAt(0).toUpperCase());
    h += '<div class="row" style="gap:14px"><span class="tok xl ' + (av ? 'hasav' : '') + '" id="epreview" style="--c:var(--ec)">' + (av || ini) + '</span><div class="grow stack" style="gap:6px"><label class="small muted" for="ename">Nombre</label><input class="txt" id="ename" maxlength="18" value="' + esc(e.name) + '" placeholder="Nombre del jugador">' + (e.err ? '<span class="small" style="color:var(--rose)">Escribe un nombre para continuar.</span>' : '') + '</div></div>';
    h += '<div class="stack" style="gap:8px"><b>Ícono</b><div class="avtabs">' + Object.keys(AVS).map(function (k) { return '<button class="chip" data-act="avtab" data-v="' + k + '" aria-pressed="' + (e.avTab === k) + '">' + esc(AVS[k].name) + '</button>'; }).join('') + '</div>' +
      '<div class="avgrid">' + AVS[e.avTab].items.map(function (it) { var key = e.avTab + ':' + it.id; return '<button class="avbtn" data-act="setav" data-v="' + key + '" aria-pressed="' + (e.avatar === key) + '"><span class="tok hasav">' + it.s + '</span>' + esc(it.n) + '</button>'; }).join('') + '</div>' +
      '<p class="hint">Los íconos de cada pestaña están inspirados en el arte de ese juego.</p></div>';
    h += '<div class="stack" style="gap:8px"><b>Color</b><div class="swatches">' + PCOL.map(function (c) { return '<button style="--c:' + c + '" aria-label="Color ' + c + '" aria-pressed="' + (e.hex.toLowerCase() === c) + '" data-act="epick" data-v="' + c + '"></button>'; }).join('') + '</div>';
    ['r', 'g', 'b'].forEach(function (k, i) {
      var lo = rgb.slice(), hi = rgb.slice(); lo[i] = 0; hi[i] = 255;
      h += '<div class="sl"><b>' + k.toUpperCase() + '</b><input class="rgb" type="range" min="0" max="255" id="s' + k + '" value="' + rgb[i] + '" style="background:linear-gradient(90deg,rgb(' + lo + '),rgb(' + hi + '))" aria-label="Rojo, verde o azul ' + k.toUpperCase() + '"><output id="o' + k + '">' + rgb[i] + '</output></div>';
    });
    h += '<div class="row"><span class="hexchip"><i></i><span class="muted small">Código</span></span><input class="txt" id="ehex" maxlength="7" style="max-width:130px;text-transform:lowercase;font-variant-numeric:tabular-nums" value="' + esc(e.hex) + '" aria-label="Código de color hexadecimal"></div></div>';
    h += '<div class="row"><button class="btn grow" data-act="closeedit">Cancelar</button><button class="btn primary grow" data-act="saveplayer">' + (e.mode === 'new' ? 'Agregar jugador' : 'Guardar cambios') + '</button></div>';
    return h;
  }
  function syncColor(fromHex) {
    var e = S.edit, rgb = hex2rgb(e.hex), m = document.querySelector('.sheet-modal'); if (!m) return;
    m.style.setProperty('--ec', e.hex);
    ['r', 'g', 'b'].forEach(function (k, i) {
      var el = document.getElementById('s' + k), o = document.getElementById('o' + k); if (!el) return;
      if (fromHex) el.value = rgb[i]; o.textContent = rgb[i];
      var lo = rgb.slice(), hi = rgb.slice(); lo[i] = 0; hi[i] = 255; el.style.background = 'linear-gradient(90deg,rgb(' + lo + '),rgb(' + hi + '))';
    });
    var hx = document.getElementById('ehex'); if (hx && !fromHex) hx.value = e.hex;
  }

  /* ---------- modales ---------- */
  function vModal() {
    var m = S.modal, h = '';
    if (m.t === 'settings') {
      h = '<h3>Ajustes</h3><div class="stack"><b>Tema</b><div class="seg" style="grid-template-columns:repeat(3,1fr)">' +
        [[null, 'Automático'], ['light', 'Claro'], ['dark', 'Oscuro']].map(function (o) { return '<button data-act="settheme" data-v="' + (o[0] || '') + '" aria-pressed="' + ((db.settings.theme || null) === o[0]) + '">' + o[1] + '</button>'; }).join('') + '</div>' +
        '<b>Arte de la app</b><div class="stack" style="gap:8px">' + ARTS.map(function (a) {
          return '<button class="artopt" data-act="setart" data-v="' + a.id + '" aria-pressed="' + (artById(db.settings.art).id === a.id) + '">' +
            (a.cover ? '<img src="' + a.cover + '" alt="">' : '<span class="artdots"></span>') +
            '<span class="grow"><b>' + esc(a.name) + '</b><br><span class="small muted">' + esc(a.desc) + '</span></span><span class="dotrow">' + a.dots.map(function (c) { return '<i style="background:' + c + '"></i>'; }).join('') + '</span></button>';
        }).join('') + '<button class="chip ' + (db.settings.gameArt !== false ? 'accent' : '') + '" style="align-self:flex-start" data-act="togglegameart" aria-pressed="' + (db.settings.gameArt !== false) + '">Usar el arte de cada juego al jugar</button><p class="hint">Este arte se ve en la biblioteca y los menús. Al entrar a un juego, la app toma el arte de ese juego. Cada juego nuevo sumará el suyo aquí.</p></div>' +
        '<b>Respaldo de datos</b><p class="hint">Tus partidas se guardan solo en este dispositivo. Descarga un respaldo para tenerlo guardado o para pasar todo a otro dispositivo.</p>' +
        '<button class="btn" data-act="exportdb">Descargar respaldo</button>' +
        '<label class="btn" style="text-align:center;cursor:pointer">Restaurar desde un archivo<input type="file" id="impfile" accept=".json,application/json" hidden></label>' +
        '<p class="hint">' + (db.settings.lastBackup ? 'Último respaldo: ' + fdt(db.settings.lastBackup) + '.' : 'Aún no has descargado un respaldo.') + '</p>' +
        '<button class="btn rose" data-act="modal" data-m="wipe">Borrar todos los datos</button><p class="hint">Quita todos los jugadores, partidas y estadísticas de este dispositivo.</p>' +
        '<button class="btn primary" data-act="closemodal">Listo</button>' +
        '<p class="hint center">Bitácora de Mesa · versión ' + (window.APP_VERSION || '—') + (window.APP_DATE ? ' · ' + window.APP_DATE : '') + '</p></div>';
    } else if (m.t === 'wipe') {
      h = '<h3>¿Borrar todos los datos?</h3><p class="hint">Se eliminan los jugadores, las partidas y las estadísticas de este dispositivo. No se puede deshacer. Si quieres conservarlos, descarga antes un respaldo.</p><div class="stack"><button class="btn" data-act="exportdb">Descargar respaldo primero</button><div class="row"><button class="btn grow" data-act="closemodal">Cancelar</button><button class="btn rose grow" data-act="dowipe">Borrar todo</button></div></div>';
    } else if (m.t === 'import') {
      h = '<h3>¿Restaurar este respaldo?</h3><p class="hint">Contiene ' + m.pending.matches.length + ' partidas y ' + m.pending.players.length + ' jugadores. Reemplaza todo lo que hay ahora en este dispositivo.</p><div class="row"><button class="btn grow" data-act="closemodal">Cancelar</button><button class="btn primary grow" data-act="doimport">Restaurar</button></div>';
    } else if (m.t === 'gap') {
      h = '<h3>El reloj siguió corriendo</h3><p class="hint">La última vez que la app estuvo abierta fue el ' + fdt(m.last) + '. Desde entonces el tiempo siguió contando. ¿Qué hacemos?</p><div class="stack"><button class="btn" data-act="gapcut">Contar solo hasta ese momento (queda en pausa)</button><button class="btn primary" data-act="gapkeep">Contar todo el tiempo</button></div>';
    } else if (m.t === 'editp') { h = editorHtml();
    } else if (m.t === 'cancel') {
      h = '<h3>¿Descartar esta partida?</h3><p class="hint">Se perderán los puntajes y el tiempo registrado.</p><div class="row"><button class="btn grow" data-act="closemodal">Seguir jugando</button><button class="btn rose grow" data-act="discard">Descartar</button></div>';
    } else if (m.t === 'delmatch') {
      h = '<h3>¿Eliminar esta partida?</h3><p class="hint">Se borra del historial y de las estadísticas. No se puede deshacer.</p><div class="row"><button class="btn grow" data-act="closemodal">Cancelar</button><button class="btn rose grow" data-act="delmatch">Eliminar</button></div>';
    } else if (m.t === 'delplayer') {
      h = '<h3>¿Eliminar jugador?</h3><p class="hint">Sus partidas anteriores se conservan en el historial con su nombre.</p><div class="row"><button class="btn grow" data-act="closemodal">Cancelar</button><button class="btn rose grow" data-act="delplayer" data-id="' + m.id + '">Eliminar</button></div>';
    } else if (m.t === 'share') {
      h = '<h3>Imagen de la partida</h3>' + (m.src ? '<img class="share" src="' + m.src + '" alt="Resultado de la partida"><p class="hint">Mantén presionada la imagen para guardarla o compartirla.</p>' : '<p class="hint">' + (m.err ? 'No se pudo crear la imagen. Intenta de nuevo.' : 'Preparando imagen…') + '</p>') + '<button class="btn primary" data-act="closemodal">Cerrar</button>';
    }
    return '<div class="scrim" data-act="scrim"><div class="sheet-modal" role="dialog" aria-modal="true"' + (m.t === 'editp' ? ' style="--ec:' + S.edit.hex + '"' : '') + '>' + h + '</div></div>';
  }

  /* ---------- imagen para compartir (infografía de la partida) ---------- */
  var CSHORT = { guild: 'Gremio', printed: 'Impresos', endgame: 'Habilid.', eggs: 'Huevos', cached: 'Recursos', tucked: 'Escond.', obj: 'Objetivos', left: 'Sobrantes' };
  var CLONG = { guild: 'Gremio', printed: 'Impresos', endgame: 'Habilidades', eggs: 'Huevos', cached: 'Recursos', tucked: 'Escondidas', obj: 'Objetivos', left: 'Sobrantes' };
  var dday = new Intl.DateTimeFormat('es-CL', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  function hhmm(t) { return new Date(t).toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit', hour12: false }); }
  function shareImage(m) {
    var ev = L.evaluate(m), A = artById(curArtId()), art = A.share, game = GAMES[m.game] || GAME;
    var img = new Image(), loaded = new Promise(function (res, rej) { img.onload = res; img.onerror = rej; }); img.src = game.cover;
    var fonts = Promise.resolve();
    if (document.fonts && document.fonts.load) fonts = Promise.race([Promise.all([document.fonts.load('700 60px "' + A.fonts.display + '"'), document.fonts.load('500 24px "' + A.fonts.body + '"'), document.fonts.load('700 24px "' + A.fonts.body + '"')]), new Promise(function (r) { setTimeout(r, 1500); })]).catch(function () {});
    Promise.all([loaded, fonts]).then(function () {
      var W = 1080, n = ev.rows.length, rowsN = n + (ev.solo ? 1 : 0), H = 1290 + rowsN * 88 + 110;
      var cv = document.createElement('canvas'); cv.width = W; cv.height = H; var c = cv.getContext('2d');
      var DISP = '"' + A.fonts.display + '", Georgia, serif', BODY = '"' + A.fonts.body + '", system-ui, sans-serif';
      var txt = function (t, x, y, font, color, al, ls) { c.font = font; c.fillStyle = color; c.textAlign = al || 'left'; try { c.letterSpacing = ls || '0px'; } catch (e) {} c.fillText(t, x, y); try { c.letterSpacing = '0px'; } catch (e) {} };
      var card = function (x, y, w, h, r, a) { c.fillStyle = 'rgba(255,255,255,' + (a || .78) + ')'; rr(c, x, y, w, h, r); c.fill(); };
      // fondo
      var g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, art.a); g.addColorStop(1, art.b); c.fillStyle = g; c.fillRect(0, 0, W, H);
      var rg = c.createRadialGradient(W * .85, 120, 10, W * .85, 120, 700); rg.addColorStop(0, 'rgba(255,255,255,.55)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = rg; c.fillRect(0, 0, W, H);
      // encabezado
      txt('RESULTADO DE LA PARTIDA', 60, 96, '700 22px ' + BODY, art.muted, 'left', '3px');
      txt(game.name.toUpperCase(), 60, 186, '700 96px ' + DISP, art.ink, 'left', '4px');
      txt(dday.format(new Date(m.startedAt)) + '  ·  ' + hhmm(m.startedAt) + ' a ' + (m.endedAt ? hhmm(m.endedAt) : '—'), 60, 238, '600 27px ' + BODY, art.muted);
      // portada
      c.save(); c.shadowColor = 'rgba(20,40,50,.28)'; c.shadowBlur = 40; c.shadowOffsetY = 18; card(60, 290, 380, 445, 28, .95); c.restore();
      var bw = 352, bh = 417, k = Math.min(bw / img.width, bh / img.height), dw = img.width * k, dh = img.height * k;
      c.drawImage(img, 60 + (380 - dw) / 2, 290 + (445 - dh) / 2, dw, dh);
      // datos
      var top = ev.solo ? ev.rows[0].total : ev.top, winRow = ev.rows.filter(function (r) { return ev.winners.indexOf(r.id) >= 0; })[0] || ev.rows[0];
      var best = Object.keys(CLONG).reduce(function (a, k2) { return !a || winRow.b[k2] > winRow.b[a] ? k2 : a; }, null);
      var mins = Math.round(L.duration(m, m.endedAt || Date.now()) / 60000), dur = mins >= 60 ? Math.floor(mins / 60) + ':' + (mins % 60 < 10 ? '0' : '') + (mins % 60) : String(mins);
      var tiles = [
        [String(top), ev.solo ? 'TUS PUNTOS' : 'PUNTOS DEL GANADOR'],
        ev.solo ? [String(ev.automa.total), 'PUNTOS DEL AUTOMA'] : (ev.shared ? ['Empate', 'VICTORIA COMPARTIDA'] : ['+' + ev.margin, 'PUNTOS DE DIFERENCIA']),
        [dur, mins >= 60 ? 'HORAS DE JUEGO' : 'MINUTOS DE JUEGO'],
        [String(n), n === 1 ? 'JUGADOR' : 'JUGADORES'],
        ev.solo ? [m.automa.level + (m.automa.ravel ? ' R' : ''), 'NIVEL DEL AUTOMA'] : [fnum(ev.rows.reduce(function (s2, r) { return s2 + r.total; }, 0) / n), 'PUNTAJE PROMEDIO'],
        [String(winRow.b[best]), 'MEJOR: ' + CLONG[best].toUpperCase()]
      ];
      tiles.forEach(function (t, i) {
        var x = 480 + (i % 2) * 280, y = 290 + Math.floor(i / 2) * 155; card(x, y, 260, 135, 24, .8);
        txt(t[0], x + 130, y + 76, '700 ' + (t[0].length > 5 ? 46 : 62) + 'px ' + DISP, art.ink, 'center');
        txt(t[1], x + 130, y + 112, '700 15px ' + BODY, art.muted, 'center', '1px');
      });
      // gráfico por categoría
      card(60, 775, 960, 480, 28, .8);
      txt('Puntos por categoría', 96, 832, '700 34px ' + DISP, art.ink);
      var lx = 96; ev.rows.forEach(function (r) { c.fillStyle = pcHex(r); rr(c, lx, 856, 16, 16, 4); c.fill(); txt(r.name, lx + 24, 870, '600 20px ' + BODY, art.ink); c.font = '600 20px ' + BODY; lx += 24 + c.measureText(r.name).width + 28; });
      var keys = Object.keys(CSHORT), px0 = 130, px1 = 996, pyT = 910, pyB = 1165, slot = (px1 - px0) / keys.length;
      var mx = Math.max(5, Math.ceil(Math.max.apply(null, ev.rows.map(function (r) { return Math.max.apply(null, keys.map(function (k2) { return r.b[k2]; })); })) / 5) * 5);
      [0, .5, 1].forEach(function (f) { var y = pyB - (pyB - pyT) * f; c.strokeStyle = 'rgba(28,42,51,.16)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(px0 - 8, y); c.lineTo(px1, y); c.stroke(); txt(String(Math.round(mx * f)), px0 - 16, y + 6, '600 17px ' + BODY, art.muted, 'right'); });
      var barw = Math.min(28, (slot - 20) / n - 3);
      keys.forEach(function (k2, i) {
        var gw = n * barw + (n - 1) * 3, gx = px0 + slot * i + (slot - gw) / 2, hi = Math.max.apply(null, ev.rows.map(function (r) { return r.b[k2]; }));
        ev.rows.forEach(function (r, j) {
          var v = Math.max(0, r.b[k2]), h = (pyB - pyT) * v / mx, x = gx + j * (barw + 3);
          c.fillStyle = pcHex(r); if (h > 0) { rr(c, x, pyB - h, barw, h, Math.min(6, barw / 2)); c.fill(); c.fillRect(x, pyB - Math.min(h, 6), barw, Math.min(h, 6)); }
          if (r.b[k2] === hi && hi > 0) txt(String(r.b[k2]), x + barw / 2, pyB - h - 8, '700 17px ' + BODY, art.ink, 'center');
        });
        txt(CSHORT[k2], px0 + slot * i + slot / 2, pyB + 34, '600 18px ' + BODY, art.muted, 'center');
      });
      // posiciones
      var y = 1290;
      var list = ev.rows.map(function (r) { return { r: r, win: ev.winners.indexOf(r.id) >= 0 && !ev.needTiebreak, col: pcHex(r) }; });
      if (ev.solo) list.push({ r: { name: 'Automa', total: ev.automa.total }, win: false, col: '#7b8790', automa: true });
      list.forEach(function (o, i) {
        card(60, y, 960, 76, 22, .85);
        if (o.win) { c.strokeStyle = art.accent; c.lineWidth = 3; rr(c, 61.5, y + 1.5, 957, 73, 21); c.stroke(); }
        c.fillStyle = o.win ? art.accent : 'rgba(28,42,51,.12)'; rr(c, 84, y + 16, 44, 44, 12); c.fill();
        txt(o.automa ? 'A' : String(ev.place[o.r.id]), 106, y + 49, '700 28px ' + DISP, o.win ? '#fff' : art.ink, 'center');
        c.fillStyle = o.col; c.beginPath(); c.arc(176, y + 38, 22, 0, 7); c.fill();
        txt(o.r.name.charAt(0).toUpperCase(), 176, y + 48, '700 26px ' + DISP, '#fff', 'center');
        txt(o.r.name, 218, y + 49, '700 32px ' + BODY, art.ink);
        if (o.win) txt(ev.shared ? 'VICTORIA COMPARTIDA' : 'GANADOR', 1000 - 110, y + 46, '700 15px ' + BODY, art.accent, 'right', '1.5px');
        txt(String(o.r.total), 996, y + 54, '700 50px ' + DISP, art.ink, 'right');
        y += 88;
      });
      txt('Bitácora de Mesa', 60, H - 52, '700 26px ' + DISP, art.ink, 'left', '1px');
      txt(m.segments.length > 1 ? 'Jugada en ' + m.segments.length + ' tramos' : '', W - 60, H - 52, '600 20px ' + BODY, art.muted, 'right');
      S.modal = { t: 'share', src: cv.toDataURL('image/png') }; render();
    }).catch(function () { S.modal = { t: 'share', src: null, err: true }; render(); });
  }
  function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }

  /* ---------- acciones ---------- */
  function addPlayer(name, color) {
    name = (name || '').trim(); if (!name) return null;
    var p = { id: uid(), name: name, color: color || 1 }; db.players.push(p); save(); return p;
  }
  function closeSeg(m) { var s = m.segments[m.segments.length - 1]; if (s && s.end == null) s.end = Date.now(); }
  var ACT = {
    go: function (d) { S.cur = (d.v === 'home' || d.v === 'history') ? S.cur : S.cur; go(d.v); },
    theme: function () { var t = db.settings.theme, dark = t === 'dark' || (!t && matchMedia('(prefers-color-scheme: dark)').matches); db.settings.theme = dark ? 'light' : 'dark'; save(); render(); },
    modal: function (d) { S.modal = { t: d.m, id: d.id }; render(); },
    closemodal: function () { S.modal = null; render(); },
    scrim: function (d, e) { if (e.target.classList.contains('scrim')) { S.modal = null; render(); } },
    togglegameart: function () { db.settings.gameArt = db.settings.gameArt === false; save(); render(); },
    profile: function (d) { S.profile = d.id; S.profGame = 'all'; go('player'); },
    pgame: function (d) { S.profGame = d.id; render(); },
    newplayer: function () { var i = db.players.length, set = Object.keys(AVS)[0], it = AVS[set].items[i % AVS[set].items.length]; S.edit = { mode: 'new', name: '', hex: PCOL[i % PCOL.length], avatar: set + ':' + it.id, avTab: set, fromSetup: S.view === 'setup' }; S.modal = { t: 'editp' }; render(); },
    editp: function (d) { var p = db.players.filter(function (x) { return x.id === d.id; })[0]; if (!p) return; S.edit = { mode: 'edit', id: p.id, name: p.name, hex: pcHex(p), avatar: p.avatar || null, avTab: ((p.avatar || '').split(':')[0] in AVS) ? p.avatar.split(':')[0] : Object.keys(AVS)[0] }; S.modal = { t: 'editp' }; render(); },
    avtab: function (d) { S.edit.avTab = d.v; render(); },
    setav: function (d) { S.edit.avatar = d.v; render(); },
    epick: function (d) { S.edit.hex = d.v; render(); },
    closeedit: function () { S.modal = null; S.edit = null; render(); },
    saveplayer: function () {
      var e = S.edit, name = (e.name || '').trim(); if (!name) { e.err = true; render(); return; }
      if (e.mode === 'new') { var p = { id: uid(), name: name, color: 1, hex: e.hex, avatar: e.avatar }; db.players.push(p); if (e.fromSetup && S.setup && S.setup.sel.length < 5) S.setup.sel.push(p.id); }
      else { var q = db.players.filter(function (x) { return x.id === e.id; })[0]; if (q) { q.name = name; q.hex = e.hex; q.avatar = e.avatar; db.matches.forEach(function (m) { m.players.forEach(function (z) { if (z.id === q.id) { z.name = name; z.hex = e.hex; z.avatar = e.avatar; } }); }); } }
      save(); S.modal = null; S.edit = null; render();
    },
    setart: function (d) { db.settings.art = d.v; save(); render(); },
    settheme: function (d) { db.settings.theme = d.v || null; save(); render(); },
    exportdb: function () {
      var d = new Date(), p2 = function (n) { return ('0' + n).slice(-2); }, ymd = d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());
      var blob = new Blob([JSON.stringify({ app: 'bitacora-de-mesa', version: 1, exportedAt: Date.now(), data: db })], { type: 'application/json' });
      var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'bitacora-de-mesa-respaldo-' + ymd + '.json'; document.body.appendChild(a); a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
      db.settings.lastBackup = Date.now(); save(); render();
    },
    dowipe: function () { var st = db.settings || {}; db = { players: [], matches: [], settings: { theme: st.theme || null, art: st.art, gameArt: st.gameArt, admin: true, roundVP: clone(L.DEFAULT_ROUND_VP) } }; save(); S.modal = null; S.view = 'home'; S.cur = null; S.setup = null; render(); },
    doimport: function () { var d = S.modal.pending; d.settings = d.settings || {}; if (!d.settings.roundVP) d.settings.roundVP = clone(L.DEFAULT_ROUND_VP); db = d; save(); S.modal = null; S.view = 'home'; S.cur = null; render(); },
    gapcut: function () { var m = getM2(S.modal.id), s = m && m.segments[m.segments.length - 1]; if (s && s.end == null) s.end = Math.max(s.start, S.modal.last); db.settings.lastSeen = Date.now(); save(); S.modal = null; render(); },
    gapkeep: function () { db.settings.lastSeen = Date.now(); save(); S.modal = null; render(); },
    setadmin: function (d) { db.settings.admin = d.v === '1'; save(); render(); },
    cleardemo: function () { db.matches = db.matches.filter(function (m) { return !m.demo; }); db.players = db.players.filter(function (p) { return !p.demo; }); save(); S.modal = null; render(); },
    restoredemo: function () { var dm = L.demo(Date.now()); dm.players.forEach(function (p) { if (!db.players.some(function (x) { return x.id === p.id; })) db.players.push(p); }); db.matches = db.matches.concat(dm.matches); save(); S.modal = null; render(); },
    newgame: function () { S.setup = { sel: [], style: 'steps', live: 'final', level: 1, ravel: false, newName: '', newColor: (db.players.length % 8) + 1 }; go('setup'); },
    selp: function (d) { var s = S.setup, i = s.sel.indexOf(d.id); if (i >= 0) s.sel.splice(i, 1); else if (s.sel.length < 5) s.sel.push(d.id); render(); },
    ncolor: function (d) { if (S.view === 'setup') S.setup.newColor = +d.c; else S.newColor = +d.c; render(); },
    'addplayer-setup': function () { var s = S.setup, inp = document.getElementById('newname'), p = addPlayer(inp.value, s.newColor); if (p) { if (s.sel.length < 5) s.sel.push(p.id); s.newName = ''; s.newColor = (db.players.length % 8) + 1; } render(); },
    addplayer: function () { var inp = document.getElementById('newname'), p = addPlayer(inp.value, S.newColor || (db.players.length % 8) + 1); S.newName = ''; S.newColor = (db.players.length % 8) + 1; render(); },
    delplayer: function (d) { db.players = db.players.filter(function (p) { return p.id !== d.id; }); save(); S.modal = null; render(); },
    alevel: function (d) { S.setup.level = +d.l; render(); }, ravel: function () { S.setup.ravel = !S.setup.ravel; render(); },
    slive: function (d) { S.setup.live = d.v; render(); }, sstyle: function (d) { S.setup.style = d.v; render(); },
    startmatch: function () { startMatch(); },
    open: function (d) { S.cur = d.id; var m = getM(); go('match'); },
    'home-keep': function () { go('home'); },
    pause: function () { var m = getM(); if (paused(m)) m.segments.push({ start: Date.now(), end: null }); else closeSeg(m); save(); render(); },
    endplay: function () { var m = getM(); closeSeg(m); m.endedAt = m.segments[m.segments.length - 1].end; m.phase = 'puntuando'; save(); render(); },
    discard: function () { db.matches = db.matches.filter(function (m) { return m.id !== S.cur; }); S.cur = null; S.modal = null; save(); go('home'); },
    adj: function (d) { var m = getM(), c = sc(m, d.pid); c[d.key] = num(c[d.key]) + (+d.d); save(); render(); },
    rank: function (d) { var m = getM(); (m.ranks[d.pid] = m.ranks[d.pid] || [])[+d.r] = +d.v; save(); render(); },
    prev: function () { var m = getM(); m.step = Math.max(0, m.step - 1); save(); render(); window.scrollTo(0, 0); },
    next: function () { var m = getM(); m.step++; save(); render(); window.scrollTo(0, 0); },
    showsum: function () { var m = getM(); m.sum = true; save(); render(); window.scrollTo(0, 0); },
    backscore: function () { var m = getM(); if (m.style === 'steps') m.step = steps(m).length - 1; else m.sum = false; save(); render(); },
    swstyle: function () { var m = getM(); m.style = m.style === 'steps' ? 'sheet' : 'steps'; m.step = 0; m.sum = false; save(); render(); },
    finish: function () { var m = getM(); if (m.status === 'en_curso') { if (!m.endedAt) { closeSeg(m); m.endedAt = m.segments[m.segments.length - 1].end; } m.status = 'terminada'; } save(); S.cur = m.id; go('detail'); },
    detail: function (d) { S.cur = d.id; var m = getM(); if (m.status === 'en_curso') go('match'); else go('detail'); },
    editm: function (d) { var m = getM(); m.phase = 'puntuando'; m.style = 'sheet'; m.sum = false; save(); go('match'); },
    delmatch: function () { db.matches = db.matches.filter(function (m) { return m.id !== S.cur; }); S.cur = null; S.modal = null; save(); go('history'); },
    htoggle: function (d) { S.hopen = S.hopen || {}; S.hopen[d.id] = !S.hopen[d.id]; render(); },
    hfilter: function (d) { S.histPlayer = d.id; render(); }, sfilter: function (d) { S.statsPlayer = d.id; render(); },
    share: function (d) { S.modal = { t: 'share', src: null }; render(); shareImage(getM()); }
  };
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-act]'); if (!t) return;
    var fn = ACT[t.dataset.act]; if (!fn) return;
    if (t.dataset.act !== 'scrim' && t.classList.contains('scrim')) return;
    fn(t.dataset, e);
  });
  document.addEventListener('input', function (e) {
    var t = e.target; if (!S.edit) return;
    if (t.id === 'ename') { S.edit.name = t.value; S.edit.err = false; var pv = document.getElementById('epreview'); if (pv && !S.edit.avatar) pv.textContent = (t.value || '?').trim().charAt(0).toUpperCase(); }
    else if (t.classList && t.classList.contains('rgb')) { S.edit.hex = rgb2hex(+document.getElementById('sr').value, +document.getElementById('sg').value, +document.getElementById('sb').value); syncColor(false); }
    else if (t.id === 'ehex') { var v = t.value.trim(); if (/^#?[0-9a-f]{6}$/i.test(v)) { S.edit.hex = '#' + v.replace('#', '').toLowerCase(); syncColor(true); } }
  });
  document.addEventListener('change', function (e) {
    var t = e.target, k = t.dataset && t.dataset.in; if (!k) return;
    var m = S.cur ? getM() : null; if (!m) return;
    if (!canEdit(m)) return;
    var v = t.value === '' ? '' : Number(t.value);
    if (k === 'score') { sc(m, t.dataset.pid)[t.dataset.key] = v === '' ? 0 : v; }
    else if (k === 'ranksel') { (m.ranks[t.dataset.pid] = m.ranks[t.dataset.pid] || [])[+t.dataset.r] = +t.value; }
    else if (k === 'rvp') { m.roundVP[+t.dataset.r][+t.dataset.j] = v === '' ? 0 : v; db.settings.roundVP = clone(m.roundVP); }
    else if (k === 'dragons') { m.dragons[t.dataset.pid] = v === '' ? null : v; }
    else if (k === 'auto') { m.automa[t.dataset.key] = v === '' ? 0 : v; }
    save(); render();
  });
  /* tooltips al pasar el dedo o el cursor */
  var tip = document.getElementById('tip');
  function showTip(e) { var t = e.target.closest && e.target.closest('[data-tip]'); if (!t) { tip.hidden = true; return; } tip.textContent = t.getAttribute('data-tip'); tip.hidden = false; var x = Math.min(window.innerWidth - 250, Math.max(8, e.clientX + 10)); tip.style.left = x + 'px'; tip.style.top = Math.max(8, e.clientY - 44) + 'px'; }
  document.addEventListener('pointerover', showTip); document.addEventListener('pointermove', showTip); document.addEventListener('pointerdown', showTip);
  document.addEventListener('pointerout', function (e) { if (!e.relatedTarget || !e.relatedTarget.closest || !e.relatedTarget.closest('[data-tip]')) tip.hidden = true; });
  document.addEventListener('scroll', function () { tip.hidden = true; }, true);


  /* ---------- importar respaldo y reloj de la partida ---------- */
  document.addEventListener('change', function (e) {
    var t = e.target; if (t.id !== 'impfile' || !t.files || !t.files[0]) return;
    var rd = new FileReader();
    rd.onload = function () {
      try { var o = JSON.parse(rd.result), d = o && o.data ? o.data : o; if (!d || !Array.isArray(d.players) || !Array.isArray(d.matches)) throw 0; S.modal = { t: 'import', pending: d }; render(); }
      catch (err) { alert('Ese archivo no es un respaldo válido de Bitácora de Mesa.'); }
      t.value = '';
    };
    rd.readAsText(t.files[0]);
  });
  function getM2(id) { return db.matches.filter(function (m) { return m.id === id; })[0]; }
  function runningMatch() { return activeMatches().filter(function (m) { var s = m.segments[m.segments.length - 1]; return s && s.end == null; })[0]; }
  function stamp() { db.settings.lastSeen = Date.now(); save(); }
  function checkGap() {
    var m = runningMatch(); if (!m || S.modal) return false;
    var ls = db.settings.lastSeen, s = m.segments[m.segments.length - 1];
    if (ls && ls > s.start && Date.now() - ls > 10 * 60000) { S.modal = { t: 'gap', id: m.id, last: ls }; render(); return true; }
    return false;
  }
  var WL = null;
  function wake() { try { if (navigator.wakeLock && !WL) navigator.wakeLock.request('screen').then(function (l) { WL = l; l.addEventListener('release', function () { WL = null; }); }).catch(function () {}); } catch (e) {} }
  function beat() {
    var m = runningMatch(); if (!m) return;
    if (document.visibilityState === 'hidden') { stamp(); return; }
    if (S.modal && S.modal.t === 'gap') return;
    if (checkGap()) return;
    stamp(); wake();
  }
  setInterval(beat, 15000);
  document.addEventListener('visibilitychange', beat);
  window.addEventListener('pagehide', function () { if (runningMatch()) stamp(); });
  window.addEventListener('pageshow', beat);

  try { matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function () { render(); }); } catch (e) {}
  render();
  setTimeout(beat, 300);
})();
