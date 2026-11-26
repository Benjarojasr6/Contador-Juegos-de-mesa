/* Arte de cada juego: paleta, fuentes, fondo de acuarela e íconos de jugador (dibujos originales). */
(function (g) {
  'use strict';
  var C = '#fff8ec', S = 'rgba(14,28,38,.30)', D = 'rgba(14,28,38,.55)';
  function sv(inner) { return '<svg viewBox="0 0 64 64" aria-hidden="true">' + inner + '</svg>'; }

  var AVS = {
    acuarela: { name: 'Wyrmspan', items: [['w1','Índigo'],['w2','Sirena'],['w3','Jade'],['w4','Musgo'],['w5','Bruma'],['w6','Dorado'],['w7','Plumas'],['w8','Carmín'],['w9','Cristal']].map(function (d, i) { return { id: d[0], n: d[1], s: '<img class="wcimg" src="dragons/' + (i + 1) + '.jpg" alt="" draggable="false">' }; }) },
    wyrmspan: { name: 'Símbolos', items: [
      { id: 'dragon', n: 'Dragón', s: sv(
        '<path d="M21 22C14 16 11 9 13 3c7 3 13 9 15 17zM43 22c7-6 10-13 8-19-7 3-13 9-15 17z" fill="' + C + '"/>' +
        '<path d="M32 13c11 0 19 6 19 16 0 5-3 9-6 11l-2 12c-4 5-18 5-22 0l-2-12c-3-2-6-6-6-11 0-10 8-16 19-16z" fill="' + C + '"/>' +
        '<path d="M13 33L6 37l8 3zM51 33l7 4-8 3z" fill="' + C + '"/>' +
        '<path d="M18 27l10 3-1 4-9-3zM46 27l-10 3 1 4 9-3z" fill="' + D + '"/><path d="M32 17v9" stroke="' + S + '" stroke-width="2" stroke-linecap="round"/>' +
        '<circle cx="27.500" cy="48" r="2" fill="' + S + '"/><circle cx="36.500" cy="48" r="2" fill="' + S + '"/><path d="M25 54h14" stroke="' + S + '" stroke-width="1.800" stroke-linecap="round"/>') },
      { id: 'egg', n: 'Huevo', s: sv(
        '<path d="M32 7c11 0 18 17 18 30 0 12-8 19-18 19S14 49 14 37C14 24 21 7 32 7z" fill="' + C + '"/><path d="M16 34l8 5 6-8 6 9 6-8 8 5" stroke="' + S + '" stroke-width="2.4" fill="none" stroke-linejoin="round" stroke-linecap="round"/>' +
        '<circle cx="25" cy="49" r="2.6" fill="' + S + '"/><circle cx="40" cy="48" r="2" fill="' + S + '"/><circle cx="32" cy="20" r="2.2" fill="' + S + '"/>') },
      { id: 'wing', n: 'Ala', s: sv(
        '<path d="M10 52C9 31 23 16 54 11c-2 6 0 11 5 13-6 2-7 7-4 11-6 0-8 4-6 8-6-2-10 1-9 7-8-6-18-4-30 2z" fill="' + C + '"/>' +
        '<path d="M10 52L52 13M10 52L57 25M10 52L53 36M10 52L47 46" stroke="' + S + '" stroke-width="1.7" fill="none" stroke-linecap="round"/>') },
      { id: 'cave', n: 'Cristales', s: sv(
        '<path d="M18 25l7 9-2 19H11V36z" fill="' + C + '"/><path d="M46 21l8 11v21H41V34z" fill="' + C + '"/><path d="M32 7l9 13-2 33H25l-2-33z" fill="' + C + '"/>' +
        '<path d="M32 7l9 13-2 33h-7zM18 25l7 9-2 19h-4zM46 21l8 11v21h-6z" fill="' + S + '"/><path d="M7 55h50" stroke="' + C + '" stroke-width="3" stroke-linecap="round"/>') },
      { id: 'flame', n: 'Llama', s: sv(
        '<path d="M32 5c4 10 17 16 17 33 0 12-7 20-17 20S15 50 15 38c0-8 5-12 8-18 2 6 4 8 7 8-1-8-3-16 2-23z" fill="' + C + '"/><path d="M32 29c3 6 9 9 9 16 0 6-4 10-9 10s-9-4-9-10c0-6 6-10 9-16z" fill="' + S + '"/>') },
      { id: 'hatch', n: 'Cría', s: sv(
        '<path d="M19 37C19 22 25 12 32 12s13 10 13 25z" fill="' + C + '"/><path d="M22 21L17 8l11 7zM42 21l5-13-11 7z" fill="' + C + '"/>' +
        '<circle cx="27" cy="27" r="2.3" fill="' + D + '"/><circle cx="37" cy="27" r="2.3" fill="' + D + '"/><path d="M12 38l6 6 6-8 6 8 6-8 6 8 6-6c0 15-8 21-18 21S12 53 12 38z" fill="' + C + '"/>' +
        '<circle cx="24" cy="51" r="2" fill="' + S + '"/><circle cx="40" cy="52" r="2.4" fill="' + S + '"/>') },
      { id: 'hood', n: 'Aventurero', s: sv(
        '<path d="M32 7C20 7 13 19 17 32c1 6-2 13-8 24h46c-6-11-9-18-8-24C51 19 44 7 32 7z" fill="' + C + '"/><path d="M32 17c-8 0-11 8-10 14 1 6 5 9 10 9s9-3 10-9c1-6-2-14-10-14z" fill="' + D + '"/>' +
        '<circle cx="27.5" cy="30" r="1.9" fill="' + C + '"/><circle cx="36.5" cy="30" r="1.9" fill="' + C + '"/><path d="M32 41v14" stroke="' + S + '" stroke-width="2" stroke-linecap="round"/>') },
      { id: 'coins', n: 'Tesoro', s: sv(
        '<path d="M13 46v6a19 6 0 0 0 38 0v-6z" fill="' + S + '"/><ellipse cx="32" cy="46" rx="19" ry="6" fill="' + C + '"/><path d="M13 36v6a19 6 0 0 0 38 0v-6z" fill="' + S + '"/><ellipse cx="32" cy="36" rx="19" ry="6" fill="' + C + '"/>' +
        '<path d="M13 26v6a19 6 0 0 0 38 0v-6z" fill="' + S + '"/><ellipse cx="32" cy="26" rx="19" ry="6" fill="' + C + '"/><path d="M32 22l4 4-4 4-4-4z" fill="' + S + '"/>') }
    ] },
    clasico: { name: 'Clásico', items: [
      { id: 'dice', n: 'Dado', s: sv('<rect x="11" y="11" width="42" height="42" rx="10" fill="' + C + '"/><g fill="' + S + '"><circle cx="22" cy="22" r="4"/><circle cx="42" cy="22" r="4"/><circle cx="32" cy="32" r="4"/><circle cx="22" cy="42" r="4"/><circle cx="42" cy="42" r="4"/></g>') },
      { id: 'meeple', n: 'Meeple', s: sv('<path d="M32 9c6 0 9 4 9 8 0 3-2 5-4 6 5 2 13 4 17 8-2 4-7 4-10 3 1 6 4 12 8 17H40l-8-8-8 8H12c4-5 7-11 8-17-3 1-8 1-10-3 4-4 12-6 17-8-2-1-4-3-4-6 0-4 3-8 9-8z" fill="' + C + '"/>') },
      { id: 'crown', n: 'Corona', s: sv('<path d="M10 47l2-28 12 12 8-18 8 18 12-12 2 28z" fill="' + C + '"/><rect x="10" y="49" width="44" height="7" rx="2.5" fill="' + C + '"/><g fill="' + S + '"><circle cx="32" cy="40" r="3"/><circle cx="19" cy="41" r="2.4"/><circle cx="45" cy="41" r="2.4"/></g>') },
      { id: 'card', n: 'Carta', s: sv('<g transform="rotate(-10 32 32)"><rect x="15" y="7" width="34" height="50" rx="5" fill="' + C + '"/><path d="M32 19c-6 8-11 12-11 16 0 4 5 5 8 2-.3 4-1.5 7-3 9h12c-1.500-2-2.700-5-3-9 3 3 8 2 8-2 0-4-5-8-11-16z" fill="' + S + '"/></g>') },
      { id: 'tower', n: 'Torre', s: sv('<path d="M15 9h9v6h5V9h6v6h5V9h9v18l-5 4 2 15 5 6v5H13v-5l5-6 2-15-5-4z" fill="' + C + '"/><path d="M26 56V44h12v12" fill="' + S + '"/>') },
      { id: 'hex', n: 'Hexágono', s: sv('<path d="M32 7l22 13v24L32 57 10 44V20z" fill="' + C + '"/><path d="M32 18l12 7v14l-12 7-12-7V25z" fill="' + S + '"/>') },
      { id: 'star', n: 'Estrella', s: sv('<path d="M32 7l7 16 17 1.500-13 11 4.500 17L32 43l-15.500 9.500L21 35.500 8 24.500 25 23z" fill="' + C + '"/>') }
    ] }
  };
  var AVBY = {}; Object.keys(AVS).forEach(function (k) { AVS[k].items.forEach(function (it) { AVBY[k + ':' + it.id] = it; }); });
  function avSvg(key) { var it = key && AVBY[key]; return it ? it.s : ''; }

  /* ---------- fondo de acuarela ---------- */
  function wash(cx, cy, rx, ry, fill, op, rot) { return '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + rx + '" ry="' + ry + '" fill="' + fill + '" opacity="' + op + '"' + (rot ? ' transform="rotate(' + rot + ' ' + cx + ' ' + cy + ')"' : '') + '/>'; }
  function bgWyr(dark) {
    var t = dark
      ? { s0: '#0b151c', s1: '#14262f', s2: '#2a2029', blue: '#2e5566', rose: '#6a3c4a', mist: '#7fb2c4', ridge1: '#1d3541', ridge2: '#142630', ridge3: '#0e1c25', wing: '#9fc6d4', wop: .10, grain: .22 }
      : { s0: '#cfe4ee', s1: '#e9f1f4', s2: '#f1d9dc', blue: '#8fbfd2', rose: '#e8aab3', mist: '#ffffff', ridge1: '#9fbccb', ridge2: '#8fb0c2', ridge3: '#7f9fb4', wing: '#ffffff', wop: .45, grain: .16 };
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 820" preserveAspectRatio="xMidYMid slice" width="100%" height="100%">' +
      '<defs><linearGradient id="wsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + t.s0 + '"/><stop offset=".55" stop-color="' + t.s1 + '"/><stop offset="1" stop-color="' + t.s2 + '"/></linearGradient>' +
      '<filter id="wedge" x="-20%" y="-20%" width="140%" height="140%"><feTurbulence type="fractalNoise" baseFrequency="0.011 0.018" numOctaves="3" seed="7" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="46"/><feGaussianBlur stdDeviation="5"/></filter>' +
      '<filter id="wsoft" x="-30%" y="-30%" width="160%" height="160%"><feTurbulence type="fractalNoise" baseFrequency="0.008 0.012" numOctaves="2" seed="3" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="60"/><feGaussianBlur stdDeviation="16"/></filter>' +
      '<filter id="wgrain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="11"/><feColorMatrix values="0 0 0 0 .35  0 0 0 0 .35  0 0 0 0 .38  0 0 0 .9 0"/></filter></defs>' +
      '<rect width="400" height="820" fill="url(#wsky)"/>' +
      '<g filter="url(#wsoft)">' + wash(320, 110, 210, 130, t.blue, .85, -15) + wash(40, 300, 190, 110, t.blue, .55, 20) + wash(330, 470, 160, 90, t.blue, .4, -8) + wash(330, 650, 220, 120, t.rose, .8, 10) + wash(50, 790, 200, 100, t.rose, .7, -12) + wash(190, 600, 150, 70, t.rose, .35, 5) + wash(200, 50, 130, 50, t.mist, .7, 0) + '</g>' +
      '<g filter="url(#wedge)">' +
      '<path d="M-40 560 C30 470 90 520 150 440 C200 380 250 470 320 420 C360 395 420 430 450 400 V820 H-40Z" fill="' + t.ridge1 + '" opacity=".4"/>' +
      '<path d="M-40 640 C40 560 110 610 190 540 C250 490 300 580 380 540 L450 560 V820 H-40Z" fill="' + t.ridge2 + '" opacity=".45"/>' +
      '<path d="M-40 730 C60 670 120 720 210 670 C290 630 340 700 450 660 V820 H-40Z" fill="' + t.ridge3 + '" opacity=".4"/>' +
      '<path d="M18 150 C26 300 6 420 12 540 L40 540 C34 420 52 300 40 150Z" fill="' + t.ridge3 + '" opacity=".16"/>' +
      '</g>' +
      '<rect width="400" height="820" filter="url(#wgrain)" opacity="' + t.grain + '"/></svg>';
  }
  function bgClasico(dark) {
    var t = dark ? { a: '#141516', b: '#1b1c1e', w1: '#3a4a54', w2: '#4a3a2a', grain: .2 } : { a: '#f1f1ef', b: '#e9e7e2', w1: '#c3ced6', w2: '#e5cfb5', grain: .14 };
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 820" preserveAspectRatio="xMidYMid slice" width="100%" height="100%">' +
      '<defs><linearGradient id="csky" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + t.a + '"/><stop offset="1" stop-color="' + t.b + '"/></linearGradient>' +
      '<filter id="csoft" x="-30%" y="-30%" width="160%" height="160%"><feTurbulence type="fractalNoise" baseFrequency="0.01" numOctaves="2" seed="5" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="50"/><feGaussianBlur stdDeviation="18"/></filter>' +
      '<filter id="cgrain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="4"/><feColorMatrix values="0 0 0 0 .4  0 0 0 0 .4  0 0 0 0 .4  0 0 0 .9 0"/></filter></defs>' +
      '<rect width="400" height="820" fill="url(#csky)"/><g filter="url(#csoft)">' + wash(320, 110, 170, 110, t.w1, .6, -10) + wash(70, 700, 190, 120, t.w2, .5, 12) + wash(80, 300, 120, 70, t.w1, .35, 0) + '</g>' +
      '<rect width="400" height="820" filter="url(#cgrain)" opacity="' + t.grain + '"/></svg>';
  }

  var ARTS = [
    { id: 'wyrmspan', name: 'Wyrmspan', desc: 'Acuarela de cielo azul niebla, riscos y rosa del dragón', cover: 'cover.png', dots: ['#2f6f86', '#b4606c', '#b9d6e3'], avset: 'wyrmspan', bg: bgWyr,
      fonts: { display: 'Cormorant Garamond', body: 'Alegreya Sans' },
      light: { '--bg': '#dfeaef', '--surface': '#f9fbfb', '--surface2': '#e2eaee', '--ink': '#1c2a33', '--muted': '#52626d', '--line': '#cbd8de', '--accent': '#2c6a82', '--accent-ink': '#ffffff', '--accent-soft': '#d5e6ec', '--rose': '#a95867', '--rose-soft': '#f0dcdf', '--display': '"Cormorant Garamond", Georgia, serif', '--body': '"Alegreya Sans", system-ui, sans-serif' },
      dark:  { '--bg': '#0d171d', '--surface': '#17232a', '--surface2': '#213039', '--ink': '#e7eef1', '--muted': '#93a4ae', '--line': '#2a3a44', '--accent': '#79b4c8', '--accent-ink': '#0f1a20', '--accent-soft': '#1f3641', '--rose': '#e08e99', '--rose-soft': '#3a2a2f', '--display': '"Cormorant Garamond", Georgia, serif', '--body': '"Alegreya Sans", system-ui, sans-serif' },
      share: { a: '#b9d6e3', b: '#f3dde0', ink: '#1c2a33', muted: '#4f616c', accent: '#2c6a82' } },
    { id: 'clasico', name: 'Clásico', desc: 'Papel gris cálido, sobrio y sin ilustración', cover: null, dots: ['#475b69', '#a8703f', '#dfe3e6'], avset: 'clasico', bg: bgClasico,
      fonts: { display: 'Cormorant Garamond', body: 'Source Sans 3' },
      light: { '--bg': '#ecebe8', '--surface': '#fbfbfa', '--surface2': '#e6e6e3', '--ink': '#222426', '--muted': '#65686a', '--line': '#d9d9d5', '--accent': '#475b69', '--accent-ink': '#ffffff', '--accent-soft': '#dde4e9', '--rose': '#a8703f', '--rose-soft': '#f1e3d4', '--display': '"Cormorant Garamond", Georgia, serif', '--body': '"Source Sans 3", system-ui, sans-serif' },
      dark:  { '--bg': '#141516', '--surface': '#1d1f20', '--surface2': '#292b2d', '--ink': '#ececea', '--muted': '#9a9c9d', '--line': '#323436', '--accent': '#9fb4c2', '--accent-ink': '#12181c', '--accent-soft': '#26333c', '--rose': '#d9a46a', '--rose-soft': '#3a2f23', '--display': '"Cormorant Garamond", Georgia, serif', '--body': '"Source Sans 3", system-ui, sans-serif' },
      share: { a: '#dfe3e6', b: '#efe6dc', ink: '#222426', muted: '#5d5f61', accent: '#475b69' } }
  ];
  g.Art = { ARTS: ARTS, AVS: AVS, avSvg: avSvg };
})(window);
