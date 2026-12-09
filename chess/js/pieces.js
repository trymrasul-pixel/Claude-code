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

  function svg(type, white, uid) {
    var s = SHAPES[type], id = 'g' + (uid || '') + type + (white ? 'w' : 'b');
    var fill = white ? ['#ffffff', '#e6dfcf'] : ['#4a4d46', '#151613'];
    var stroke = white ? '#22231f' : '#0b0c0a';
    var det = white ? '#22231f' : '#e8e2d2';
    var parts = s.body.concat([COLLAR, BASE]);
    var g = parts.map(function (d) { return '<path d="' + d + '"/>'; }).join('');
    var dt = s.detail.map(function (d) { return '<path d="' + d + '"/>'; }).join('');
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">' +
      '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + fill[0] + '"/><stop offset="1" stop-color="' + fill[1] + '"/></linearGradient></defs>' +
      '<g fill="url(#' + id + ')" stroke="' + stroke + '" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round">' + g + '</g>' +
      '<g fill="none" stroke="' + det + '" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" opacity="' + (white ? '.85' : '.75') + '">' + dt + '</g></svg>';
  }
  function uri(type, white) { return 'url("data:image/svg+xml,' + encodeURIComponent(svg(type, white)) + '")'; }

  root.HKPieces = { SHAPES: SHAPES, BASE: BASE, COLLAR: COLLAR, svg: svg, uri: uri };
})(typeof self !== 'undefined' ? self : this);
