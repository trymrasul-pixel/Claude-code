/* Собственный набор фигур «Ход конём»: силуэты в поле 100×100 */
(function (root) {
  'use strict';
  var BASE = 'M21 91 Q21 83 29 83 H71 Q79 83 79 91 Z';
  var COLLAR = 'M27 84 Q29 76 36 76 H64 Q71 76 73 84 Z';
  var SHAPES = {
    p: {
      body: ['M40 45 H60 Q57 54 59 62 Q61 71 68 77 H32 Q39 71 41 62 Q43 54 40 45 Z',
        'M36 47 Q36 41 42 41 H58 Q64 41 64 47 Z',
        'M50 15 A13 13 0 1 1 49.9 15 Z'],
      detail: []
    },
    r: {
      body: ['M35 40 H65 Q62 58 66 77 H34 Q38 58 35 40 Z',
        'M27 17 H37 V25 H45 V17 H55 V25 H63 V17 H73 V36 Q73 42 67 42 H33 Q27 42 27 36 Z'],
      detail: ['M37 49 H63', 'M36 68 H64']
    },
    n: {
      body: ['M30 77 C31 66 38 59 45 54 C39 55 32 57 26 56 C20 56 14 53 13 47 C12 42 16 37 21 32 L33 21 L35 11 L43 19 C52 16 61 18 67 25 C76 35 77 56 71 77 Z'],
      detail: ['M27.5 33.5 m-2.6 0 a2.6 2.6 0 1 0 5.2 0 a2.6 2.6 0 1 0 -5.2 0', 'M17 46 Q19 47 20 45', 'M50 24 Q62 30 64 46', 'M45 31 Q55 36 57 50']
    },
    b: {
      body: ['M40 53 H60 Q57 64 66 77 H34 Q43 64 40 53 Z',
        'M35 56 Q35 50 41 50 H59 Q65 50 65 56 Z',
        'M50 15 C64 24 67 38 61 51 H39 C33 38 36 24 50 15 Z',
        'M50 5 A5.5 5.5 0 1 1 49.9 5 Z'],
      detail: ['M47 26 L57 37']
    },
    q: {
      body: ['M39 62 H61 Q58 70 67 77 H33 Q42 70 39 62 Z',
        'M33 58 L26 29 L39 45 L39 22 L50 43 L61 22 L61 45 L74 29 L67 58 Z',
        'M33 64 Q33 57 39 57 H61 Q67 57 67 64 Z',
        'M26 22 a4.6 4.6 0 1 1 -0.1 0 Z', 'M39 15 a4.6 4.6 0 1 1 -0.1 0 Z', 'M50 9 a4.6 4.6 0 1 1 -0.1 0 Z',
        'M61 15 a4.6 4.6 0 1 1 -0.1 0 Z', 'M74 22 a4.6 4.6 0 1 1 -0.1 0 Z'],
      detail: ['M37 51 H63']
    },
    k: {
      body: ['M39 60 H61 Q58 69 67 77 H33 Q42 69 39 60 Z',
        'M47 5 H53 V11 H59 V17 H53 V25 H47 V17 H41 V11 H47 Z',
        'M50 25 C62 22 75 27 73 38 C72 45 67 51 65 56 H35 C33 51 28 45 27 38 C25 27 38 22 50 25 Z',
        'M33 62 Q33 55 39 55 H61 Q67 55 67 62 Z'],
      detail: ['M36 46 Q50 41 64 46']
    }
  };

  /* Геометрический набор: простые фигуры в духе Баухауса */
  var GEO_BASE = 'M28 80 H72 Q76 80 76 84 V87 Q76 91 72 91 H28 Q24 91 24 87 V84 Q24 80 28 80 Z';
  var GEO = {
    p: { body: ['M40 50 H60 L66 80 H34 Z', 'M50 20 A15 15 0 1 1 49.9 20 Z'], detail: [] },
    r: { body: ['M29 18 H39 V26 H45 V18 H55 V26 H61 V18 H71 V38 H29 Z', 'M35 38 H65 L67 80 H33 Z'], detail: ['M35 50 H65'] },
    n: { body: ['M31 80 L35 62 L45 53 L27 57 Q19 58 19 50 L21 42 L39 22 L41 11 L50 18 Q71 23 73 50 L71 80 Z'], detail: ['M33.5 36 m-3 0 a3 3 0 1 0 6 0 a3 3 0 1 0 -6 0', 'M50 30 L63 60'] },
    b: { body: ['M50 15 C67 30 67 51 57 64 H43 C33 51 33 30 50 15 Z', 'M42 64 H58 L62 80 H38 Z', 'M50 5 A5 5 0 1 1 49.9 5 Z'], detail: ['M44 34 L57 47'] },
    q: { body: ['M24 27 L37 49 L50 22 L63 49 L76 27 L67 80 H33 Z', 'M24 15 A5 5 0 1 1 23.9 15 Z', 'M50 10 A5 5 0 1 1 49.9 10 Z', 'M76 15 A5 5 0 1 1 75.9 15 Z'], detail: ['M35 64 H65'] },
    k: { body: ['M45 6 H55 V16 H65 V26 H55 V36 H45 V26 H35 V16 H45 Z', 'M30 36 H70 L64 80 H36 Z'], detail: ['M34 52 H66', 'M36 64 H64'] }
  };

  /* Наборы фигур. fill — заливка (две или три точки градиента), rad — объёмный радиальный градиент */
  var SETS = {
    hk:    { name: 'Ход конём', w: { fill: ['#ffffff', '#e6dfcf'], stroke: '#22231f', det: '#22231f', op: .85 },
             b: { fill: ['#4a4d46', '#151613'], stroke: '#0b0c0a', det: '#e8e2d2', op: .75 }, sw: 3.4 },
    wood:  { name: 'Дерево', w: { fill: ['#f7e4c0', '#d6a868'], stroke: '#4b2c12', det: '#6b3f1a', op: .8 },
             b: { fill: ['#8a5530', '#3a1f0d'], stroke: '#1c0e04', det: '#f0c995', op: .7 }, sw: 3.2 },
    gloss: { name: 'Глянец', rad: true, w: { fill: ['#ffffff', '#efe8d8', '#a99d84'], stroke: '#2a2925', det: '#3b3a33', op: .7 },
             b: { fill: ['#9aa095', '#2f332d', '#070806'], stroke: '#050605', det: '#dcd6c6', op: .6 }, sw: 2.4, shadow: true },
    ink:   { name: 'Чернила', w: { fill: ['#ffffff'], stroke: '#111111', det: '#111111', op: 1 },
             b: { fill: ['#111111'], stroke: '#111111', det: '#ffffff', op: 1 }, sw: 4.6 },
    geo:   { name: 'Геометрия', shapes: GEO, scale: 1.09, base: [GEO_BASE], w: { fill: ['#f6f1e6'], stroke: '#1d1c19', det: '#1d1c19', op: 1 },
             b: { fill: ['#1d1c19'], stroke: '#1d1c19', det: '#e9c46a', op: 1 }, sw: 3.6 },
    alpha: { name: 'Буквы', letters: true, w: { fill: ['#fbf8f1', '#e4dccb'], stroke: '#26251f', det: '#26251f' },
             b: { fill: ['#3d403a', '#121310'], stroke: '#0b0c0a', det: '#f3eee2' }, sw: 3 }
  };
  var LETTER = { k: 'Кр', q: 'Ф', r: 'Л', b: 'С', n: 'К', p: 'п' };

  function svg(type, white, uid, set) {
    var S = SETS[set] || SETS.hk, c = white ? S.w : S.b;
    var id = 'g' + (uid || '') + (set || 'hk') + type + (white ? 'w' : 'b');
    var stops = c.fill.map(function (col, i, a) { return '<stop offset="' + (a.length > 1 ? i / (a.length - 1) : 0) + '" stop-color="' + col + '"/>'; }).join('');
    var grad = S.rad
      ? '<radialGradient id="' + id + '" cx=".36" cy=".26" r=".95">' + stops + '</radialGradient>'
      : '<linearGradient id="' + id + '" x1="0" y1="0" x2="1" y2="1">' + stops + '</linearGradient>';
    var head = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs>' + grad +
      (S.shadow ? '<filter id="s' + id + '" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="2.5" stdDeviation="2" flood-color="#000" flood-opacity=".35"/></filter>' : '') + '</defs>';
    if (S.letters) {
      var t = LETTER[type], fs = t.length > 1 ? 34 : 44;
      return head + '<circle cx="50" cy="50" r="38" fill="url(#' + id + ')" stroke="' + c.stroke + '" stroke-width="' + S.sw + '"/>' +
        '<circle cx="50" cy="50" r="31" fill="none" stroke="' + c.det + '" stroke-width="1.2" opacity=".35"/>' +
        '<text x="50" y="50" dy=".35em" text-anchor="middle" font-family="Georgia,\'Noto Serif\',\'Times New Roman\',serif" font-weight="700" font-size="' + fs + '" fill="' + c.det + '">' + t + '</text></svg>';
    }
    var sh = (S.shapes || SHAPES)[type];
    var parts = sh.body.concat(S.base || [COLLAR, BASE]);
    var g = parts.map(function (d) { return '<path d="' + d + '"/>'; }).join('');
    var dt = sh.detail.map(function (d) { return '<path d="' + d + '"/>'; }).join('');
    return head +
      (S.scale ? '<g transform="translate(50 50) scale(' + S.scale + ') translate(-50 -50)">' : '<g>') +
      '<g fill="url(#' + id + ')" stroke="' + c.stroke + '" stroke-width="' + S.sw + '" stroke-linejoin="round" stroke-linecap="round"' + (S.shadow ? ' filter="url(#s' + id + ')"' : '') + '>' + g + '</g>' +
      '<g fill="none" stroke="' + c.det + '" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" opacity="' + c.op + '">' + dt + '</g></g></svg>';
  }
  function uri(type, white, set) { return 'url("data:image/svg+xml,' + encodeURIComponent(svg(type, white, '', set)) + '")'; }

  root.HKPieces = { SHAPES: SHAPES, GEO: GEO, SETS: SETS, BASE: BASE, COLLAR: COLLAR, svg: svg, uri: uri };
})(typeof self !== 'undefined' ? self : this);
