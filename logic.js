/* Lógica pura del Cuaderno de Mesa (sin DOM). */
(function (g) {
  'use strict';

  var CATS = [
    { k: 'guild',   label: 'Marcadores del Gremio de Dragones', short: 'Gremio',     hint: 'Puntos de tus marcadores en el Gremio de Dragones que coinciden con los beneficios de fin de partida.' },
    { k: 'printed', label: 'Puntos impresos en dragones',        short: 'Impresos',   hint: 'Suma los puntos impresos de los dragones visibles en tu tablero (no los de tu mano ni los escondidos).' },
    { k: 'endgame', label: 'Habilidades de fin de partida',      short: 'Habilidades',hint: 'Puntos de las habilidades de fin de partida de tus dragones visibles.' },
    { k: 'eggs',    label: 'Huevos',                             short: 'Huevos',     hint: '1 punto por huevo, salvo que la carta indique otra cosa.' },
    { k: 'cached',  label: 'Recursos guardados',                 short: 'Recursos',   hint: '1 punto por recurso guardado, salvo que la carta indique otra cosa.' },
    { k: 'tucked',  label: 'Cartas escondidas',                  short: 'Escondidas', hint: '1 punto por dragón escondido, salvo que la carta indique otra cosa.' }
  ];
  var DEFAULT_ROUND_VP = [[4, 2, 1], [5, 3, 1], [6, 3, 1], [8, 4, 2]];

  function num(v) { v = Number(v); return isFinite(v) ? v : 0; }

  function objPoints(m, pid) {
    var r = (m.ranks && m.ranks[pid]) || [], s = 0;
    for (var i = 0; i < 4; i++) {
      var k = r[i];
      if (k >= 1 && k <= 3) s += num(((m.roundVP || [])[i] || [])[k - 1]);
    }
    return s;
  }
  function leftover(sc) {
    sc = sc || {};
    return Math.trunc(num(sc.coins)) + Math.floor(Math.max(0, num(sc.items)) / 4);
  }
  function breakdown(m, pid) {
    var sc = (m.scores && m.scores[pid]) || {};
    var b = { guild: num(sc.guild), printed: num(sc.printed), endgame: num(sc.endgame),
              eggs: num(sc.eggs), cached: num(sc.cached), tucked: num(sc.tucked),
              obj: objPoints(m, pid), left: leftover(sc) };
    b.total = b.guild + b.printed + b.endgame + b.eggs + b.cached + b.tucked + b.obj + b.left;
    return b;
  }
  function automaBreakdown(m) {
    var a = m.automa; if (!a) return null;
    var per = (a.level === 3) ? 8 : 7;
    var b = { dragons: Math.max(0, num(a.dragons)) * per, caves: 2 * Math.max(0, num(a.caves)),
              steps: Math.max(0, num(a.steps)), obj: num(a.obj), guild: a.ravel ? num(a.guild) : 0, per: per };
    b.total = b.dragons + b.caves + b.steps + b.obj + b.guild;
    return b;
  }

  /* Resultado de la partida: ganadores, empates, desempate por dragones en tablero. */
  function evaluate(m) {
    var rows = m.players.map(function (p) {
      var b = breakdown(m, p.id), d = m.dragons ? m.dragons[p.id] : null;
      return { id: p.id, name: p.name, color: p.color, hex: p.hex, avatar: p.avatar, b: b, total: b.total,
               dragons: (d === undefined || d === null || d === '') ? null : num(d) };
    });
    if (m.automa && m.players.length === 1) {
      var ab = automaBreakdown(m), me = rows[0], win = me.total >= ab.total;
      return { rows: rows, solo: true, automa: ab, winners: win ? [me.id] : [], needTiebreak: false,
               shared: false, tied: [], margin: me.total - ab.total, place: (function(){var o={};o[me.id]=1;return o;})(), tieByDragons: false };
    }
    var sorted = rows.slice().sort(function (a, b) {
      return (b.total - a.total) || ((b.dragons === null ? -1 : b.dragons) - (a.dragons === null ? -1 : a.dragons));
    });
    var top = Math.max.apply(null, rows.map(function (r) { return r.total; }));
    var tied = rows.filter(function (r) { return r.total === top; });
    var winners = tied.map(function (r) { return r.id; }), need = false, shared = false, byDr = false;
    if (tied.length > 1) {
      if (tied.some(function (r) { return r.dragons === null; })) need = true;
      else {
        var md = Math.max.apply(null, tied.map(function (r) { return r.dragons; }));
        var w = tied.filter(function (r) { return r.dragons === md; });
        winners = w.map(function (r) { return r.id; }); shared = w.length > 1; byDr = true;
      }
    }
    var place = {}, pl = 0;
    sorted.forEach(function (r, i) {
      var p = sorted[i - 1];
      if (!p || p.total !== r.total || p.dragons !== r.dragons) pl = i + 1;
      place[r.id] = pl;
    });
    var second = sorted.length > 1 ? sorted[1].total : null;
    return { rows: sorted, solo: false, winners: winners, needTiebreak: need, shared: shared,
             tied: tied.length > 1 ? tied.map(function (r) { return r.id; }) : [], tieByDragons: byDr,
             margin: second === null ? null : top - second, place: place, top: top };
  }

  function duration(m, now) {
    return (m.segments || []).reduce(function (s, x) { return s + ((x.end == null ? now : x.end) - x.start); }, 0);
  }
  function fmtDur(ms) {
    var min = Math.round(ms / 60000), h = Math.floor(min / 60), mm = min % 60;
    return h ? (h + ' h ' + (mm < 10 ? '0' : '') + mm + ' min') : (mm + ' min');
  }

  /* Datos de ejemplo (claramente marcados como demo). */
  function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function demo(now) {
    var R = rng(2611), ri = function (a, b) { return a + Math.floor(R() * (b - a + 1)); };
    var players = [{ id: 'd-ana', name: 'Ana', color: 1, avatar: 'acuarela:w1', demo: true }, { id: 'd-bruno', name: 'Bruno', color: 2, avatar: 'acuarela:w6', demo: true }, { id: 'd-carla', name: 'Carla', color: 3, avatar: 'acuarela:w3', demo: true }];
    var DAY = 86400000, specs = [[40, 3], [33, 3], [26, 2], [19, 3], [12, 3], [8, 1], [3, 3]], matches = [];
    specs.forEach(function (sp, idx) {
      var n = sp[1], pl = n === 1 ? [players[0]] : n === 2 ? [players[0], players[2]] : players.slice();
      var d = new Date(now - sp[0] * DAY); d.setHours(20, 15 + ri(0, 30), 0, 0);
      var start = d.getTime(), len = ri(70, 115) * 60000, segs = [{ start: start, end: start + len }];
      if (idx === 3) { var s2 = start + DAY; segs = [{ start: start, end: start + 45 * 60000 }, { start: s2, end: s2 + 50 * 60000 }]; }
      var m = { id: 'demo-' + idx, demo: true, game: 'wyrmspan', style: 'steps', live: false, phase: 'puntuando', status: 'terminada',
        startedAt: start, endedAt: segs[segs.length - 1].end, segments: segs, scores: {}, ranks: {}, dragons: {}, roundVP: JSON.parse(JSON.stringify(DEFAULT_ROUND_VP)),
        players: pl.map(function (p) { return { id: p.id, name: p.name, color: p.color, avatar: p.avatar }; }), automa: null, step: 0 };
      pl.forEach(function (p, pi) {
        var boost = p.id === 'd-ana' ? 3 : p.id === 'd-bruno' ? 1 : 0;
        m.scores[p.id] = { guild: ri(4, 12) + boost, printed: ri(22, 40), endgame: ri(2, 13), eggs: ri(5, 17), cached: ri(0, 8), tucked: ri(2, 9), coins: ri(0, 5), items: ri(0, 9) };
        m.dragons[p.id] = ri(6, 9);
        m.ranks[p.id] = [];
      });
      for (var r = 0; r < 4; r++) {
        var order = pl.map(function (p) { return p.id; }).sort(function () { return R() - 0.5; });
        order.forEach(function (id, pos) { m.ranks[id][r] = n === 1 ? (pos === 0 && R() > 0.5 ? 1 : 0) : (pos < 3 ? pos + 1 : 0); });
      }
      if (n === 1) {
        m.automa = { level: 2, ravel: false, dragons: 9, caves: 12, steps: 5, obj: 9, guild: 0 };
        m.scores['d-ana'] = { guild: 9, printed: 38, endgame: 12, eggs: 15, cached: 6, tucked: 7, coins: 3, items: 8 };
      }
      matches.push(m);
    });
    return { players: players, matches: matches };
  }

  g.Logic = { CATS: CATS, DEFAULT_ROUND_VP: DEFAULT_ROUND_VP, num: num, objPoints: objPoints, leftover: leftover,
    breakdown: breakdown, automaBreakdown: automaBreakdown, evaluate: evaluate, duration: duration, fmtDur: fmtDur, demo: demo };
})(typeof window !== 'undefined' ? window : globalThis);
