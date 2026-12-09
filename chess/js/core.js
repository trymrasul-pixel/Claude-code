/* Ход конём — правила и движок.
   0x88-доска, Zobrist-хеш, альфа-бета с итеративным углублением,
   таблица транспозиций, нулевой ход, LMR, тихий поиск, оценка PeSTO. */
(function (root) {
  'use strict';

  var WHITE = 0, BLACK = 8;
  var PAWN = 1, KNIGHT = 2, BISHOP = 3, ROOK = 4, QUEEN = 5, KING = 6;
  var F_CAP = 1, F_EP = 2, F_CASTLE = 4, F_DOUBLE = 8, F_PROMO = 16;
  var N_OFF = [-33, -31, -18, -14, 14, 18, 31, 33];
  var B_OFF = [-17, -15, 15, 17];
  var R_OFF = [-16, -1, 1, 16];
  var K_OFF = [-17, -16, -15, -1, 1, 15, 16, 17];
  var START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
  var MATE = 30000, INF = 32000;
  var LETTERS = ' pnbrqk';

  function mv(from, to, promo, fl) { return from | (to << 7) | (promo << 14) | (fl << 17); }
  function mFrom(m) { return m & 127; }
  function mTo(m) { return (m >> 7) & 127; }
  function mPromo(m) { return (m >> 14) & 7; }
  function mFlags(m) { return m >> 17; }
  function sqName(sq) { return 'abcdefgh'[sq & 7] + (8 - (sq >> 4)); }
  function parseSq(s) { return (8 - (s.charCodeAt(1) - 48)) * 16 + (s.charCodeAt(0) - 97); }
  function toUci(m) {
    var p = mPromo(m);
    return sqName(mFrom(m)) + sqName(mTo(m)) + (p ? LETTERS[p] : '');
  }

  /* ---------- Zobrist ---------- */
  var seed = 0x2545F491;
  function rnd32() { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return seed | 0; }
  var ZLO = new Int32Array(16 * 128), ZHI = new Int32Array(16 * 128);
  for (var zi = 0; zi < ZLO.length; zi++) { ZLO[zi] = rnd32(); ZHI[zi] = rnd32(); }
  var ZSIDE_LO = rnd32(), ZSIDE_HI = rnd32();
  var ZCAS_LO = new Int32Array(16), ZCAS_HI = new Int32Array(16);
  for (zi = 0; zi < 16; zi++) { ZCAS_LO[zi] = rnd32(); ZCAS_HI[zi] = rnd32(); }
  var ZEP_LO = new Int32Array(8), ZEP_HI = new Int32Array(8);
  for (zi = 0; zi < 8; zi++) { ZEP_LO[zi] = rnd32(); ZEP_HI[zi] = rnd32(); }

  /* Маски прав на рокировку по полям */
  var CR = new Int32Array(128).fill(15);
  CR[0x74] = 15 & ~3; CR[0x77] = 15 & ~1; CR[0x70] = 15 & ~2;
  CR[0x04] = 15 & ~12; CR[0x07] = 15 & ~4; CR[0x00] = 15 & ~8;

  /* ---------- Позиция ---------- */
  function Position(fen) {
    this.b = new Int8Array(128);
    this.kings = [0, 0];
    var N = 1200;
    this.uM = new Int32Array(N); this.uCap = new Int32Array(N); this.uCas = new Int32Array(N);
    this.uEp = new Int32Array(N); this.uHalf = new Int32Array(N);
    this.uLo = new Int32Array(N); this.uHi = new Int32Array(N);
    this.load(fen || START);
  }
  var P = Position.prototype;

  P.load = function (fen) {
    var parts = fen.trim().split(/\s+/), b = this.b, r = 0, c = 0, i, ch;
    b.fill(0);
    for (i = 0; i < parts[0].length; i++) {
      ch = parts[0][i];
      if (ch === '/') { r++; c = 0; continue; }
      if (ch >= '1' && ch <= '8') { c += +ch; continue; }
      var lower = ch.toLowerCase(), t = LETTERS.indexOf(lower);
      var col = ch === lower ? BLACK : WHITE;
      b[r * 16 + c] = t | col;
      if (t === KING) this.kings[col >> 3] = r * 16 + c;
      c++;
    }
    this.turn = parts[1] === 'b' ? BLACK : WHITE;
    var cs = parts[2] || '-';
    this.castle = (cs.indexOf('K') >= 0 ? 1 : 0) | (cs.indexOf('Q') >= 0 ? 2 : 0) |
      (cs.indexOf('k') >= 0 ? 4 : 0) | (cs.indexOf('q') >= 0 ? 8 : 0);
    this.ep = parts[3] && parts[3] !== '-' ? parseSq(parts[3]) : -1;
    this.half = parseInt(parts[4] || '0', 10);
    this.full = parseInt(parts[5] || '1', 10);
    this.ply = 0;
    this.computeHash();
  };

  P.computeHash = function () {
    var lo = 0, hi = 0, b = this.b;
    for (var sq = 0; sq < 128; sq++) {
      if (sq & 0x88) { sq += 7; continue; }
      if (b[sq]) { lo ^= ZLO[b[sq] * 128 + sq]; hi ^= ZHI[b[sq] * 128 + sq]; }
    }
    if (this.turn) { lo ^= ZSIDE_LO; hi ^= ZSIDE_HI; }
    lo ^= ZCAS_LO[this.castle]; hi ^= ZCAS_HI[this.castle];
    if (this.ep >= 0) { lo ^= ZEP_LO[this.ep & 7]; hi ^= ZEP_HI[this.ep & 7]; }
    this.lo = lo; this.hi = hi;
  };

  P.fen = function () {
    var s = '', b = this.b;
    for (var r = 0; r < 8; r++) {
      var e = 0;
      for (var c = 0; c < 8; c++) {
        var p = b[r * 16 + c];
        if (!p) { e++; continue; }
        if (e) { s += e; e = 0; }
        var l = LETTERS[p & 7];
        s += p & BLACK ? l : l.toUpperCase();
      }
      if (e) s += e;
      if (r < 7) s += '/';
    }
    var cs = (this.castle & 1 ? 'K' : '') + (this.castle & 2 ? 'Q' : '') + (this.castle & 4 ? 'k' : '') + (this.castle & 8 ? 'q' : '');
    return s + ' ' + (this.turn ? 'b' : 'w') + ' ' + (cs || '-') + ' ' + (this.ep >= 0 ? sqName(this.ep) : '-') + ' ' + this.half + ' ' + this.full;
  };

  P.attacked = function (sq, by) {
    var b = this.b, i, s, p;
    if (by === WHITE) {
      s = sq + 15; if (!(s & 0x88) && b[s] === PAWN) return true;
      s = sq + 17; if (!(s & 0x88) && b[s] === PAWN) return true;
    } else {
      s = sq - 15; if (!(s & 0x88) && b[s] === (PAWN | BLACK)) return true;
      s = sq - 17; if (!(s & 0x88) && b[s] === (PAWN | BLACK)) return true;
    }
    for (i = 0; i < 8; i++) {
      s = sq + N_OFF[i]; if (!(s & 0x88) && b[s] === (KNIGHT | by)) return true;
      s = sq + K_OFF[i]; if (!(s & 0x88) && b[s] === (KING | by)) return true;
    }
    for (i = 0; i < 4; i++) {
      var d = B_OFF[i]; s = sq + d;
      while (!(s & 0x88)) {
        p = b[s];
        if (p) { if (p === (BISHOP | by) || p === (QUEEN | by)) return true; break; }
        s += d;
      }
      d = R_OFF[i]; s = sq + d;
      while (!(s & 0x88)) {
        p = b[s];
        if (p) { if (p === (ROOK | by) || p === (QUEEN | by)) return true; break; }
        s += d;
      }
    }
    return false;
  };

  /* Самая дешёвая фигура стороны by, бьющая поле sq: 0 — никто */
  var ATT_VAL = [0, 1, 3, 3, 5, 9, 100];
  P.minAttacker = function (sq, by) {
    var b = this.b, best = 0, s, p, i, d;
    function take(t) { if (!best || ATT_VAL[t] < ATT_VAL[best]) best = t; }
    if (by === WHITE) {
      s = sq + 15; if (!(s & 0x88) && b[s] === PAWN) return PAWN;
      s = sq + 17; if (!(s & 0x88) && b[s] === PAWN) return PAWN;
    } else {
      s = sq - 15; if (!(s & 0x88) && b[s] === (PAWN | BLACK)) return PAWN;
      s = sq - 17; if (!(s & 0x88) && b[s] === (PAWN | BLACK)) return PAWN;
    }
    for (i = 0; i < 8; i++) {
      s = sq + N_OFF[i]; if (!(s & 0x88) && b[s] === (KNIGHT | by)) take(KNIGHT);
      s = sq + K_OFF[i]; if (!(s & 0x88) && b[s] === (KING | by)) take(KING);
    }
    for (i = 0; i < 8; i++) {
      d = K_OFF[i]; s = sq + d;
      var diag = (d === -17 || d === -15 || d === 15 || d === 17);
      while (!(s & 0x88)) {
        p = b[s];
        if (p) {
          if ((p & 8) === by) {
            var t = p & 7;
            if (t === QUEEN || (diag && t === BISHOP) || (!diag && t === ROOK)) take(t);
          }
          break;
        }
        s += d;
      }
    }
    return best;
  };
  P.inCheck = function () { return this.attacked(this.kings[this.turn >> 3], this.turn ^ 8); };

  P.gen = function (out, capsOnly) {
    var b = this.b, us = this.turn, them = us ^ 8, sq, p, t, to, q, i, d;
    for (sq = 0; sq < 128; sq++) {
      if (sq & 0x88) { sq += 7; continue; }
      p = b[sq];
      if (!p || (p & 8) !== us) continue;
      t = p & 7;
      if (t === PAWN) {
        var dir = us === WHITE ? -16 : 16, row = sq >> 4;
        var startRow = us === WHITE ? 6 : 1, preRow = us === WHITE ? 1 : 6;
        to = sq + dir;
        if (!b[to]) {
          if (row === preRow) {
            out.push(mv(sq, to, QUEEN, F_PROMO));
            if (!capsOnly) { out.push(mv(sq, to, KNIGHT, F_PROMO)); out.push(mv(sq, to, ROOK, F_PROMO)); out.push(mv(sq, to, BISHOP, F_PROMO)); }
          } else if (!capsOnly) {
            out.push(mv(sq, to, 0, 0));
            if (row === startRow && !b[to + dir]) out.push(mv(sq, to + dir, 0, F_DOUBLE));
          }
        }
        for (i = -1; i <= 1; i += 2) {
          to = sq + dir + i;
          if (to & 0x88) continue;
          q = b[to];
          if (q && (q & 8) === them) {
            if (row === preRow) {
              out.push(mv(sq, to, QUEEN, F_PROMO | F_CAP));
              if (!capsOnly) { out.push(mv(sq, to, KNIGHT, F_PROMO | F_CAP)); out.push(mv(sq, to, ROOK, F_PROMO | F_CAP)); out.push(mv(sq, to, BISHOP, F_PROMO | F_CAP)); }
            } else out.push(mv(sq, to, 0, F_CAP));
          } else if (to === this.ep) out.push(mv(sq, to, 0, F_CAP | F_EP));
        }
      } else if (t === KNIGHT || t === KING) {
        var offs = t === KNIGHT ? N_OFF : K_OFF;
        for (i = 0; i < 8; i++) {
          to = sq + offs[i];
          if (to & 0x88) continue;
          q = b[to];
          if (!q) { if (!capsOnly) out.push(mv(sq, to, 0, 0)); }
          else if ((q & 8) === them) out.push(mv(sq, to, 0, F_CAP));
        }
        if (t === KING && !capsOnly) {
          if (us === WHITE && sq === 0x74) {
            if ((this.castle & 1) && !b[0x75] && !b[0x76] && b[0x77] === ROOK &&
              !this.attacked(0x74, them) && !this.attacked(0x75, them) && !this.attacked(0x76, them))
              out.push(mv(0x74, 0x76, 0, F_CASTLE));
            if ((this.castle & 2) && !b[0x73] && !b[0x72] && !b[0x71] && b[0x70] === ROOK &&
              !this.attacked(0x74, them) && !this.attacked(0x73, them) && !this.attacked(0x72, them))
              out.push(mv(0x74, 0x72, 0, F_CASTLE));
          } else if (us === BLACK && sq === 0x04) {
            if ((this.castle & 4) && !b[0x05] && !b[0x06] && b[0x07] === (ROOK | BLACK) &&
              !this.attacked(0x04, them) && !this.attacked(0x05, them) && !this.attacked(0x06, them))
              out.push(mv(0x04, 0x06, 0, F_CASTLE));
            if ((this.castle & 8) && !b[0x03] && !b[0x02] && !b[0x01] && b[0x00] === (ROOK | BLACK) &&
              !this.attacked(0x04, them) && !this.attacked(0x03, them) && !this.attacked(0x02, them))
              out.push(mv(0x04, 0x02, 0, F_CASTLE));
          }
        }
      } else {
        var dirs = t === BISHOP ? B_OFF : t === ROOK ? R_OFF : K_OFF;
        for (i = 0; i < dirs.length; i++) {
          d = dirs[i]; to = sq + d;
          while (!(to & 0x88)) {
            q = b[to];
            if (!q) { if (!capsOnly) out.push(mv(sq, to, 0, 0)); }
            else { if ((q & 8) === them) out.push(mv(sq, to, 0, F_CAP)); break; }
            to += d;
          }
        }
      }
    }
    return out;
  };

  P.make = function (m) {
    var b = this.b, from = m & 127, to = (m >> 7) & 127, promo = (m >> 14) & 7, fl = m >> 17;
    var us = this.turn, p = b[from], cap = b[to], k = this.ply;
    this.uM[k] = m; this.uCas[k] = this.castle; this.uEp[k] = this.ep;
    this.uHalf[k] = this.half; this.uLo[k] = this.lo; this.uHi[k] = this.hi;
    var lo = this.lo, hi = this.hi;
    lo ^= ZLO[p * 128 + from]; hi ^= ZHI[p * 128 + from];
    if (fl & F_EP) {
      var cs = to + (us === WHITE ? 16 : -16);
      cap = b[cs]; b[cs] = 0;
      lo ^= ZLO[cap * 128 + cs]; hi ^= ZHI[cap * 128 + cs];
    } else if (cap) { lo ^= ZLO[cap * 128 + to]; hi ^= ZHI[cap * 128 + to]; }
    this.uCap[k] = cap;
    var np = promo ? (promo | us) : p;
    b[to] = np; b[from] = 0;
    lo ^= ZLO[np * 128 + to]; hi ^= ZHI[np * 128 + to];
    if ((p & 7) === KING) {
      this.kings[us >> 3] = to;
      if (fl & F_CASTLE) {
        var rf, rt;
        if (to === 0x76) { rf = 0x77; rt = 0x75; } else if (to === 0x72) { rf = 0x70; rt = 0x73; }
        else if (to === 0x06) { rf = 0x07; rt = 0x05; } else { rf = 0x00; rt = 0x03; }
        var rk = b[rf]; b[rt] = rk; b[rf] = 0;
        lo ^= ZLO[rk * 128 + rf] ^ ZLO[rk * 128 + rt]; hi ^= ZHI[rk * 128 + rf] ^ ZHI[rk * 128 + rt];
      }
    }
    lo ^= ZCAS_LO[this.castle]; hi ^= ZCAS_HI[this.castle];
    this.castle &= CR[from] & CR[to];
    lo ^= ZCAS_LO[this.castle]; hi ^= ZCAS_HI[this.castle];
    if (this.ep >= 0) { lo ^= ZEP_LO[this.ep & 7]; hi ^= ZEP_HI[this.ep & 7]; }
    this.ep = fl & F_DOUBLE ? (from + to) >> 1 : -1;
    if (this.ep >= 0) { lo ^= ZEP_LO[this.ep & 7]; hi ^= ZEP_HI[this.ep & 7]; }
    this.half = ((p & 7) === PAWN || cap) ? 0 : this.half + 1;
    if (us === BLACK) this.full++;
    this.turn = us ^ 8;
    lo ^= ZSIDE_LO; hi ^= ZSIDE_HI;
    this.lo = lo; this.hi = hi;
    this.ply = k + 1;
  };

  P.unmake = function () {
    var k = --this.ply, m = this.uM[k], b = this.b;
    var from = m & 127, to = (m >> 7) & 127, promo = (m >> 14) & 7, fl = m >> 17;
    this.turn ^= 8;
    var us = this.turn, p = b[to];
    if (promo) p = PAWN | us;
    b[from] = p; b[to] = 0;
    var cap = this.uCap[k];
    if (fl & F_EP) b[to + (us === WHITE ? 16 : -16)] = cap;
    else b[to] = cap;
    if ((p & 7) === KING) {
      this.kings[us >> 3] = from;
      if (fl & F_CASTLE) {
        var rf, rt;
        if (to === 0x76) { rf = 0x77; rt = 0x75; } else if (to === 0x72) { rf = 0x70; rt = 0x73; }
        else if (to === 0x06) { rf = 0x07; rt = 0x05; } else { rf = 0x00; rt = 0x03; }
        b[rf] = b[rt]; b[rt] = 0;
      }
    }
    if (us === BLACK) this.full--;
    this.castle = this.uCas[k]; this.ep = this.uEp[k]; this.half = this.uHalf[k];
    this.lo = this.uLo[k]; this.hi = this.uHi[k];
  };

  P.makeNull = function () {
    var k = this.ply;
    this.uM[k] = 0; this.uCas[k] = this.castle; this.uEp[k] = this.ep; this.uHalf[k] = this.half;
    this.uLo[k] = this.lo; this.uHi[k] = this.hi; this.uCap[k] = 0;
    if (this.ep >= 0) { this.lo ^= ZEP_LO[this.ep & 7]; this.hi ^= ZEP_HI[this.ep & 7]; }
    this.ep = -1; this.half++;
    this.turn ^= 8; this.lo ^= ZSIDE_LO; this.hi ^= ZSIDE_HI;
    this.ply = k + 1;
  };
  P.unmakeNull = function () {
    var k = --this.ply;
    this.turn ^= 8; this.ep = this.uEp[k]; this.half = this.uHalf[k];
    this.lo = this.uLo[k]; this.hi = this.uHi[k];
  };

  P.legalMoves = function () {
    var all = this.gen([], false), out = [], us = this.turn;
    for (var i = 0; i < all.length; i++) {
      this.make(all[i]);
      if (!this.attacked(this.kings[us >> 3], this.turn)) out.push(all[i]);
      this.unmake();
    }
    return out;
  };

  /* Повторение позиции: count — сколько раз встречалась ранее */
  P.repCount = function () {
    var n = 0, lim = Math.max(0, this.ply - this.half);
    for (var k = this.ply - 2; k >= lim; k -= 2)
      if (this.uLo[k] === this.lo && this.uHi[k] === this.hi) n++;
    return n;
  };

  P.insufficient = function () {
    var b = this.b, minors = 0, bishopsColor = [];
    for (var sq = 0; sq < 128; sq++) {
      if (sq & 0x88) { sq += 7; continue; }
      var t = b[sq] & 7;
      if (!t || t === KING) continue;
      if (t === PAWN || t === ROOK || t === QUEEN) return false;
      minors++;
      if (t === BISHOP) bishopsColor.push(((sq >> 4) + (sq & 7)) & 1);
    }
    if (minors <= 1) return true;
    if (minors === bishopsColor.length && bishopsColor.every(function (c) { return c === bishopsColor[0]; })) return true;
    return false;
  };

  /* Состояние партии: null | {result, reason} */
  P.status = function () {
    var legal = this.legalMoves();
    if (!legal.length) {
      if (this.inCheck()) return { result: this.turn === WHITE ? '0-1' : '1-0', reason: 'mate' };
      return { result: '1/2-1/2', reason: 'stalemate' };
    }
    if (this.insufficient()) return { result: '1/2-1/2', reason: 'material' };
    if (this.half >= 100) return { result: '1/2-1/2', reason: 'fifty' };
    if (this.repCount() >= 2) return { result: '1/2-1/2', reason: 'repetition' };
    return null;
  };

  P.san = function (m) {
    var from = mFrom(m), to = mTo(m), fl = mFlags(m), p = this.b[from], t = p & 7, s;
    if (fl & F_CASTLE) s = (to & 7) === 6 ? 'O-O' : 'O-O-O';
    else {
      if (t === PAWN) {
        s = (fl & F_CAP) ? 'abcdefgh'[from & 7] + 'x' : '';
        s += sqName(to);
        if (mPromo(m)) s += '=' + LETTERS[mPromo(m)].toUpperCase();
      } else {
        s = LETTERS[t].toUpperCase();
        var legal = this.legalMoves(), amb = false, sameFile = false, sameRank = false;
        for (var i = 0; i < legal.length; i++) {
          var o = legal[i], of = mFrom(o);
          if (o === m || mTo(o) !== to || of === from || (this.b[of] & 7) !== t) continue;
          amb = true;
          if ((of & 7) === (from & 7)) sameFile = true;
          if ((of >> 4) === (from >> 4)) sameRank = true;
        }
        if (amb) {
          if (!sameFile) s += 'abcdefgh'[from & 7];
          else if (!sameRank) s += (8 - (from >> 4));
          else s += sqName(from);
        }
        if (fl & F_CAP) s += 'x';
        s += sqName(to);
      }
    }
    this.make(m);
    if (this.inCheck()) s += this.legalMoves().length ? '+' : '#';
    this.unmake();
    return s;
  };

  P.findUci = function (uci) {
    var legal = this.legalMoves();
    for (var i = 0; i < legal.length; i++) if (toUci(legal[i]) === uci) return legal[i];
    return 0;
  };

  P.perft = function (d) {
    if (d === 0) return 1;
    var moves = this.gen([], false), n = 0, us = this.turn;
    for (var i = 0; i < moves.length; i++) {
      this.make(moves[i]);
      if (!this.attacked(this.kings[us >> 3], this.turn)) n += this.perft(d - 1);
      this.unmake();
    }
    return n;
  };

  /* ---------- Оценка (PeSTO) ---------- */
  var MG_VAL = [0, 82, 337, 365, 477, 1025, 0], EG_VAL = [0, 94, 281, 297, 512, 936, 0];
  var PHASE_INC = [0, 0, 1, 1, 2, 4, 0];
  var MG_T = [null,
    [0, 0, 0, 0, 0, 0, 0, 0, 98, 134, 61, 95, 68, 126, 34, -11, -6, 7, 26, 31, 65, 56, 25, -20, -14, 13, 6, 21, 23, 12, 17, -23, -27, -2, -5, 12, 17, 6, 10, -25, -26, -4, -4, -10, 3, 3, 33, -12, -35, -1, -20, -23, -15, 24, 38, -22, 0, 0, 0, 0, 0, 0, 0, 0],
    [-167, -89, -34, -49, 61, -97, -15, -107, -73, -41, 72, 36, 23, 62, 7, -17, -47, 60, 37, 65, 84, 129, 73, 44, -9, 17, 19, 53, 37, 69, 18, 22, -13, 4, 16, 13, 28, 19, 21, -8, -23, -9, 12, 10, 19, 17, 25, -16, -29, -53, -12, -3, -1, 18, -14, -19, -105, -21, -58, -33, -17, -28, -19, -23],
    [-29, 4, -82, -37, -25, -42, 7, -8, -26, 16, -18, -13, 30, 59, 18, -47, -16, 37, 43, 40, 35, 50, 37, -2, -4, 5, 19, 50, 37, 37, 7, -2, -6, 13, 13, 26, 34, 12, 10, 4, 0, 15, 15, 15, 14, 27, 18, 10, 4, 15, 16, 0, 7, 21, 33, 1, -33, -3, -14, -21, -13, -12, -39, -21],
    [32, 42, 32, 51, 63, 9, 31, 43, 27, 32, 58, 62, 80, 67, 26, 44, -5, 19, 26, 36, 17, 45, 61, 16, -24, -11, 7, 26, 24, 35, -8, -20, -36, -26, -12, -1, 9, -7, 6, -23, -45, -25, -16, -17, 3, 0, -5, -33, -44, -16, -20, -9, -1, 11, -6, -71, -19, -13, 1, 17, 16, 7, -37, -26],
    [-28, 0, 29, 12, 59, 44, 43, 45, -24, -39, -5, 1, -16, 57, 28, 54, -13, -17, 7, 8, 29, 56, 47, 57, -27, -27, -16, -16, -1, 17, -2, 1, -9, -26, -9, -10, -2, -4, 3, -3, -14, 2, -11, -2, -5, 2, 14, 5, -35, -8, 11, 2, 8, 15, -3, 1, -1, -18, -9, 10, -15, -25, -31, -50],
    [-65, 23, 16, -15, -56, -34, 2, 13, 29, -1, -20, -7, -8, -4, -38, -29, -9, 24, 2, -16, -20, 6, 22, -22, -17, -20, -12, -27, -30, -25, -14, -36, -49, -1, -27, -39, -46, -44, -33, -51, -14, -14, -22, -46, -44, -30, -15, -27, 1, 7, -8, -64, -43, -16, 9, 8, -15, 36, 12, -54, 8, -28, 24, 14]];
  var EG_T = [null,
    [0, 0, 0, 0, 0, 0, 0, 0, 178, 173, 158, 134, 147, 132, 165, 187, 94, 100, 85, 67, 56, 53, 82, 84, 32, 24, 13, 5, -2, 4, 17, 17, 13, 9, -3, -7, -7, -8, 3, -1, 4, 7, -6, 1, 0, -5, -1, -8, 13, 8, 8, 10, 13, 0, 2, -7, 0, 0, 0, 0, 0, 0, 0, 0],
    [-58, -38, -13, -28, -31, -27, -63, -99, -25, -8, -25, -2, -9, -25, -24, -52, -24, -20, 10, 9, -1, -9, -19, -41, -17, 3, 22, 22, 22, 11, 8, -18, -18, -6, 16, 25, 16, 17, 4, -18, -23, -3, -1, 15, 10, -3, -20, -22, -42, -20, -10, -5, -2, -20, -23, -44, -29, -51, -23, -15, -22, -18, -50, -64],
    [-14, -21, -11, -8, -7, -9, -17, -24, -8, -4, 7, -12, -3, -13, -4, -14, 2, -8, 0, -1, -2, 6, 0, 4, -3, 9, 12, 9, 14, 10, 3, 2, -6, 3, 13, 19, 7, 10, -3, -9, -12, -3, 8, 10, 13, 3, -7, -15, -14, -18, -7, -1, 4, -9, -15, -27, -23, -9, -23, -5, -9, -16, -5, -17],
    [13, 10, 18, 15, 12, 12, 8, 5, 11, 13, 13, 11, -3, 3, 8, 3, 7, 7, 7, 5, 4, -3, -5, -3, 4, 3, 13, 1, 2, 1, -1, 2, 3, 5, 8, 4, -5, -6, -8, -11, -4, 0, -5, -1, -7, -12, -8, -16, -6, -6, 0, 2, -9, -9, -11, -3, -9, 2, 3, -1, -5, -13, 4, -20],
    [-9, 22, 22, 27, 27, 19, 10, 20, -17, 20, 32, 41, 58, 25, 30, 0, -20, 6, 9, 49, 47, 35, 19, 9, 3, 22, 24, 45, 57, 40, 57, 36, -18, 28, 19, 47, 31, 34, 39, 23, -16, -27, 15, 6, 9, 17, 10, 5, -22, -23, -30, -16, -16, -23, -36, -32, -33, -28, -22, -43, -5, -32, -20, -41],
    [-74, -35, -18, -18, -11, 15, 4, -17, -12, 17, 14, 17, 17, 38, 23, 11, 10, 17, 23, 15, 20, 45, 44, 13, -8, 22, 24, 27, 26, 33, 26, 3, -18, -4, 21, 24, 27, 23, 9, -11, -19, -3, 11, 21, 23, 16, 7, -9, -27, -11, 4, 13, 14, 4, -5, -17, -53, -34, -21, -11, -28, -14, -24, -43]];
  /* Предрасчёт: [piece 0..15][sq 0..127] */
  var PST_MG = new Int16Array(16 * 128), PST_EG = new Int16Array(16 * 128);
  (function () {
    for (var t = 1; t <= 6; t++) for (var sq = 0; sq < 128; sq++) {
      if (sq & 0x88) continue;
      var i64 = (sq >> 4) * 8 + (sq & 7);
      PST_MG[t * 128 + sq] = MG_VAL[t] + MG_T[t][i64];
      PST_EG[t * 128 + sq] = EG_VAL[t] + EG_T[t][i64];
      PST_MG[(t | 8) * 128 + sq] = MG_VAL[t] + MG_T[t][i64 ^ 56];
      PST_EG[(t | 8) * 128 + sq] = EG_VAL[t] + EG_T[t][i64 ^ 56];
    }
  })();
  function cheb(a, b) { return Math.max(Math.abs((a >> 4) - (b >> 4)), Math.abs((a & 7) - (b & 7))); }
  function centerDist(s) { var r = s >> 4, c = s & 7; return Math.max(3 - r, r - 4) + Math.max(3 - c, c - 4); }

  /* Оценка с точки зрения стороны, которая ходит. style: {aggr, mat} */
  function evaluate(pos, style) {
    var b = pos.b, mg = [0, 0], eg = [0, 0], phase = 0, bishops = [0, 0], nonPawn = [0, 0];
    var aggr = style ? style.aggr || 0 : 0, att = [0, 0];
    var wk = pos.kings[0], bk = pos.kings[1];
    for (var sq = 0; sq < 128; sq++) {
      if (sq & 0x88) { sq += 7; continue; }
      var p = b[sq];
      if (!p) continue;
      var c = p >> 3, t = p & 7;
      mg[c] += PST_MG[p * 128 + sq]; eg[c] += PST_EG[p * 128 + sq];
      phase += PHASE_INC[t];
      if (t === BISHOP) bishops[c]++;
      if (t !== PAWN && t !== KING) nonPawn[c] += MG_VAL[t];
      if (aggr && t !== KING && t !== PAWN) {
        var dist = cheb(sq, c ? wk : bk);
        if (dist <= 3) att[c] += (4 - dist) * (t === QUEEN ? 2 : 1);
      }
    }
    if (bishops[0] >= 2) { mg[0] += 30; eg[0] += 45; }
    if (bishops[1] >= 2) { mg[1] += 30; eg[1] += 45; }
    if (phase > 24) phase = 24;
    var mgS = mg[0] - mg[1], egS = eg[0] - eg[1];
    var score = ((mgS * phase + egS * (24 - phase)) / 24) | 0;
    if (aggr) score += ((att[0] - att[1]) * aggr * 6 * phase / 24) | 0;
    /* Доматовывание: прижать короля слабейшей стороны к краю */
    var diff = (mg[0] + eg[0] - mg[1] - eg[1]) >> 1;
    if (phase <= 7 && Math.abs(diff) > 250) {
      var strong = diff > 0 ? 0 : 1, sk = strong ? bk : wk, wkk = strong ? wk : bk;
      var mop = centerDist(wkk) * 12 + (14 - (Math.abs((sk >> 4) - (wkk >> 4)) + Math.abs((sk & 7) - (wkk & 7)))) * 5;
      score += strong ? -mop : mop;
    }
    /* Ничейные окончания: лёгкая фигура без пешек не выигрывает */
    if (score > 0 && nonPawn[0] < 400 && !hasPawns(b, WHITE)) score >>= 3;
    if (score < 0 && nonPawn[1] < 400 && !hasPawns(b, BLACK)) score >>= 3;
    score += pos.turn === WHITE ? 12 : -12;
    return pos.turn === WHITE ? score : -score;
  }
  function hasPawns(b, col) {
    for (var sq = 0; sq < 128; sq++) { if (sq & 0x88) { sq += 7; continue; } if (b[sq] === (PAWN | col)) return true; }
    return false;
  }

  /* ---------- Поиск ---------- */
  var TT_BITS = 19, TT_SIZE = 1 << TT_BITS, TT_MASK = TT_SIZE - 1;
  var EXACT = 1, LOWER = 2, UPPER = 3;
  var SEE_VAL = [0, 100, 320, 330, 500, 900, 2000];

  function Engine() {
    this.ttHi = new Int32Array(TT_SIZE); this.ttMove = new Int32Array(TT_SIZE);
    this.ttScore = new Int32Array(TT_SIZE); this.ttDF = new Int32Array(TT_SIZE);
    this.killers = new Int32Array(128 * 2);
    this.history = new Int32Array(16 * 128);
    this.style = null;
  }
  var E = Engine.prototype;

  E.clear = function () {
    this.ttHi.fill(0); this.ttMove.fill(0); this.ttScore.fill(0); this.ttDF.fill(0);
    this.history.fill(0); this.killers.fill(0);
  };

  E.timeUp = function () {
    if ((++this.nodes & 1023) === 0) {
      if (Date.now() > this.deadline || this.nodes > this.maxNodes) this.stopped = true;
    }
    return this.stopped;
  };

  E.order = function (pos, moves, scores, ttMove, ply) {
    var b = pos.b;
    for (var i = 0; i < moves.length; i++) {
      var m = moves[i], s;
      if (m === ttMove) s = 2000000;
      else if (m & (F_CAP << 17)) {
        var victim = (m >> 17) & F_EP ? PAWN : b[mTo(m)] & 7;
        s = 1000000 + SEE_VAL[victim] * 10 - (b[mFrom(m)] & 7);
      } else if (mPromo(m)) s = 900000 + mPromo(m);
      else if (m === this.killers[ply * 2]) s = 800000;
      else if (m === this.killers[ply * 2 + 1]) s = 790000;
      else s = this.history[b[mFrom(m)] * 128 + mTo(m)];
      scores[i] = s;
    }
  };

  function pickNext(moves, scores, i) {
    var best = i;
    for (var j = i + 1; j < moves.length; j++) if (scores[j] > scores[best]) best = j;
    if (best !== i) {
      var t = moves[i]; moves[i] = moves[best]; moves[best] = t;
      t = scores[i]; scores[i] = scores[best]; scores[best] = t;
    }
    return moves[i];
  }

  E.qsearch = function (pos, alpha, beta, ply) {
    if (this.timeUp()) return 0;
    var stand = evaluate(pos, this.style);
    if (ply >= 60) return stand;
    if (stand >= beta) return stand;
    if (stand > alpha) alpha = stand;
    var moves = pos.gen([], true), scores = new Array(moves.length), us = pos.turn;
    this.order(pos, moves, scores, 0, Math.min(ply, 127));
    for (var i = 0; i < moves.length; i++) {
      var m = pickNext(moves, scores, i);
      /* Дельта-отсечение */
      if (!mPromo(m)) {
        var victim = (m >> 17) & F_EP ? PAWN : pos.b[mTo(m)] & 7;
        if (stand + SEE_VAL[victim] + 200 < alpha) continue;
      }
      pos.make(m);
      if (pos.attacked(pos.kings[us >> 3], pos.turn)) { pos.unmake(); continue; }
      var sc = -this.qsearch(pos, -beta, -alpha, ply + 1);
      pos.unmake();
      if (this.stopped) return 0;
      if (sc >= beta) return sc;
      if (sc > alpha) alpha = sc;
    }
    return alpha;
  };

  E.search = function (pos, depth, alpha, beta, ply, allowNull) {
    if (this.timeUp()) return 0;
    var pv = beta - alpha > 1;
    if (ply > 0) {
      if (pos.half >= 100 || pos.repCount() >= 1 || pos.insufficient()) return this.contempt || 0;
      /* Отсечение по расстоянию до мата */
      var ma = -MATE + ply, mb = MATE - ply - 1;
      if (ma > alpha) alpha = ma;
      if (mb < beta) beta = mb;
      if (alpha >= beta) return alpha;
    }
    var check = pos.inCheck();
    if (check) depth++;
    if (depth <= 0) return this.qsearch(pos, alpha, beta, ply);
    if (ply >= 100) return evaluate(pos, this.style);

    var idx = pos.lo & TT_MASK, ttMove = 0;
    if (this.ttHi[idx] === pos.hi) {
      ttMove = this.ttMove[idx];
      var df = this.ttDF[idx], tdep = df >> 2, tfl = df & 3;
      if (tdep >= depth && ply > 0 && !pv) {
        var ts = this.ttScore[idx];
        if (ts > MATE - 200) ts -= ply; else if (ts < -MATE + 200) ts += ply;
        if (tfl === EXACT || (tfl === LOWER && ts >= beta) || (tfl === UPPER && ts <= alpha)) return ts;
      }
    }

    var us = pos.turn;
    var staticEval = check ? -INF : evaluate(pos, this.style);
    /* Обратная бритва (reverse futility) */
    if (!pv && !check && depth <= 3 && staticEval - 120 * depth >= beta && Math.abs(beta) < MATE - 200) return staticEval;
    /* Нулевой ход */
    if (allowNull && !pv && !check && depth >= 3 && ply > 0 && staticEval >= beta && this.hasPieces(pos, us)) {
      var R = depth > 6 ? 3 : 2;
      pos.makeNull();
      var ns = -this.search(pos, depth - 1 - R, -beta, -beta + 1, ply + 1, false);
      pos.unmakeNull();
      if (this.stopped) return 0;
      if (ns >= beta) return ns >= MATE - 200 ? beta : ns;
    }

    var moves = pos.gen([], false), scores = new Array(moves.length);
    this.order(pos, moves, scores, ttMove, Math.min(ply, 127));
    var best = -INF, bestMove = 0, legal = 0, oldAlpha = alpha;
    for (var i = 0; i < moves.length; i++) {
      var m = pickNext(moves, scores, i);
      if (ply === 0 && m === this.exclude) continue;
      pos.make(m);
      if (pos.attacked(pos.kings[us >> 3], pos.turn)) { pos.unmake(); continue; }
      legal++;
      var quiet = !(m & ((F_CAP | F_PROMO) << 17)), sc;
      var givesCheck = pos.inCheck();
      /* Футильность на последних ступенях */
      if (depth <= 2 && quiet && !check && !givesCheck && legal > 1 && staticEval + 150 * depth < alpha) { pos.unmake(); continue; }
      if (legal === 1) sc = -this.search(pos, depth - 1, -beta, -alpha, ply + 1, true);
      else {
        var red = 0;
        if (depth >= 3 && legal > 3 && quiet && !check && !givesCheck) red = legal > 10 ? 2 : 1;
        sc = -this.search(pos, depth - 1 - red, -alpha - 1, -alpha, ply + 1, true);
        if (sc > alpha && red) sc = -this.search(pos, depth - 1, -alpha - 1, -alpha, ply + 1, true);
        if (sc > alpha && sc < beta) sc = -this.search(pos, depth - 1, -beta, -alpha, ply + 1, true);
      }
      pos.unmake();
      if (this.stopped) return 0;
      if (sc > best) {
        best = sc; bestMove = m;
        if (sc > alpha) {
          alpha = sc;
          if (ply === 0) this.rootBest = m;
          if (sc >= beta) {
            if (quiet) {
              var k = Math.min(ply, 127) * 2;
              if (this.killers[k] !== m) { this.killers[k + 1] = this.killers[k]; this.killers[k] = m; }
              this.history[pos.b[mFrom(m)] * 128 + mTo(m)] += depth * depth;
            }
            break;
          }
        }
      }
    }
    if (!legal) return check ? -MATE + ply : 0;
    var flag = best >= beta ? LOWER : best > oldAlpha ? EXACT : UPPER;
    var store = best;
    if (store > MATE - 200) store += ply; else if (store < -MATE + 200) store -= ply;
    this.ttHi[idx] = pos.hi; this.ttMove[idx] = bestMove; this.ttScore[idx] = store;
    this.ttDF[idx] = (depth << 2) | flag;
    return best;
  };

  E.hasPieces = function (pos, us) {
    var b = pos.b;
    for (var sq = 0; sq < 128; sq++) {
      if (sq & 0x88) { sq += 7; continue; }
      var p = b[sq];
      if (p && (p & 8) === us) { var t = p & 7; if (t !== PAWN && t !== KING) return true; }
    }
    return false;
  };

  E.pv = function (pos, first, n) {
    var line = [], made = 0, m = first;
    while (m && line.length < n) {
      var legal = pos.legalMoves();
      if (legal.indexOf(m) < 0) break;
      line.push(toUci(m)); pos.make(m); made++;
      var idx = pos.lo & TT_MASK;
      m = this.ttHi[idx] === pos.hi ? this.ttMove[idx] : 0;
    }
    while (made--) pos.unmake();
    return line;
  };

  /* Итеративное углубление. Возвращает {move, score, depth, pv, nodes} */
  E.think = function (pos, opt) {
    opt = opt || {};
    this.style = opt.style || null;
    this.contempt = opt.contempt || 0;
    this.exclude = opt.exclude || 0;
    this.nodes = 0; this.stopped = false;
    this.deadline = Date.now() + (opt.ms || 1000);
    this.maxNodes = opt.nodes || 5e8;
    this.history.fill(0); this.killers.fill(0);
    var maxDepth = opt.depth || 64, legal = pos.legalMoves();
    if (this.exclude) legal = legal.filter(function (x) { return x !== opt.exclude; });
    if (!legal.length) return { move: 0, score: pos.inCheck() ? -MATE : 0, depth: 0, pv: [] };
    var best = legal[0], bestScore = 0, done = 0;
    for (var d = 1; d <= maxDepth; d++) {
      this.rootBest = 0;
      var sc = this.search(pos, d, -INF, INF, 0, false);
      if (this.stopped) { if (this.rootBest) best = this.rootBest; break; }
      if (this.rootBest) best = this.rootBest;
      bestScore = sc; done = d;
      if (Math.abs(sc) > MATE - 100 && d >= 4) break;
      if (Date.now() > this.deadline - (opt.ms || 1000) * 0.45 && d >= 3) break;
    }
    this.exclude = 0;
    return { move: best, score: bestScore, depth: done, pv: this.pv(pos, best, 8), nodes: this.nodes };
  };

  /* Оценка всех ходов корня (для «живых» слабых соперников) */
  E.rootScores = function (pos, depth, opt) {
    this.style = opt.style || null; this.contempt = 0; this.exclude = 0;
    this.nodes = 0; this.stopped = false; this.deadline = Date.now() + (opt.ms || 4000); this.maxNodes = 5e8;
    var legal = pos.legalMoves(), out = [];
    for (var i = 0; i < legal.length; i++) {
      pos.make(legal[i]);
      var s = depth <= 1 ? -this.qsearch(pos, -INF, INF, 1) : -this.search(pos, depth - 1, -INF, INF, 1, true);
      pos.unmake();
      if (this.stopped) s = s || 0;
      out.push({ move: legal[i], score: s });
    }
    out.sort(function (a, c) { return c.score - a.score; });
    return out;
  };

  /* ---------- Дебютная книга ---------- */
  var BOOK = [
    'e2e4 e7e5 g1f3 b8c6 f1b5 a7a6 b5a4 g8f6 e1g1 f8e7 f1e1 b7b5 a4b3 d7d6',
    'e2e4 e7e5 g1f3 b8c6 f1c4 f8c5 c2c3 g8f6 d2d3 d7d6 e1g1 e8g8',
    'e2e4 e7e5 g1f3 b8c6 f1c4 g8f6 d2d3 f8e7 e1g1 e8g8',
    'e2e4 e7e5 g1f3 b8c6 d2d4 e5d4 f3d4 g8f6 d4c6 b7c6 e4e5 d8e7',
    'e2e4 e7e5 g1f3 g8f6 f3e5 d7d6 e5f3 f6e4 d2d4 d6d5',
    'e2e4 e7e5 f2f4 e5f4 g1f3 g7g5 h2h4 g5g4 f3e5',
    'e2e4 e7e5 b1c3 g8f6 f2f4 d7d5',
    'e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6 b1c3 a7a6 c1e3 e7e5',
    'e2e4 c7c5 g1f3 b8c6 d2d4 c5d4 f3d4 g7g6 b1c3 f8g7',
    'e2e4 c7c5 g1f3 e7e6 d2d4 c5d4 f3d4 b8c6 b1c3 d8c7',
    'e2e4 c7c5 b1c3 b8c6 g2g3 g7g6 f1g2 f8g7 d2d3 d7d6',
    'e2e4 e7e6 d2d4 d7d5 b1c3 g8f6 c1g5 f8e7 e4e5 f6d7',
    'e2e4 e7e6 d2d4 d7d5 e4e5 c7c5 c2c3 b8c6 g1f3 d8b6',
    'e2e4 c7c6 d2d4 d7d5 e4e5 c8f5 g1f3 e7e6 f1e2 c6c5',
    'e2e4 c7c6 d2d4 d7d5 b1c3 d5e4 c3e4 c8f5 e4g3 f5g6',
    'e2e4 d7d5 e4d5 d8d5 b1c3 d5a5 d2d4 g8f6 g1f3 c8f5',
    'e2e4 g7g6 d2d4 f8g7 b1c3 d7d6 f2f4 g8f6',
    'd2d4 d7d5 c2c4 e7e6 b1c3 g8f6 c1g5 f8e7 e2e3 e8g8 g1f3 h7h6',
    'd2d4 d7d5 c2c4 c7c6 g1f3 g8f6 b1c3 d5c4 a2a4 c8f5',
    'd2d4 d7d5 c2c4 d5c4 g1f3 g8f6 e2e3 e7e6 f1c4 c7c5',
    'd2d4 g8f6 c2c4 g7g6 b1c3 f8g7 e2e4 d7d6 g1f3 e8g8 f1e2 e7e5',
    'd2d4 g8f6 c2c4 e7e6 b1c3 f8b4 e2e3 e8g8 f1d3 d7d5',
    'd2d4 g8f6 c2c4 e7e6 g1f3 b7b6 g2g3 c8b7 f1g2 f8e7',
    'd2d4 g8f6 c2c4 c7c5 d4d5 b7b5 c4b5 a7a6',
    'd2d4 d7d5 g1f3 g8f6 c1f4 e7e6 e2e3 c7c5 c2c3 b8c6',
    'd2d4 f7f5 g2g3 g8f6 f1g2 g7g6 g1f3 f8g7',
    'c2c4 e7e5 b1c3 g8f6 g2g3 d7d5 c4d5 f6d5 f1g2 d5b6',
    'c2c4 c7c5 g1f3 g8f6 b1c3 b8c6 g2g3 g7g6',
    'g1f3 d7d5 g2g3 g8f6 f1g2 e7e6 e1g1 f8e7 d2d3 e8g8'
  ].map(function (l) { return l.split(' '); });

  function bookMove(history, rng) {
    rng = rng || Math.random;
    var cands = [];
    for (var i = 0; i < BOOK.length; i++) {
      var line = BOOK[i];
      if (line.length <= history.length) continue;
      var ok = true;
      for (var j = 0; j < history.length; j++) if (line[j] !== history[j]) { ok = false; break; }
      if (ok) cands.push(line[history.length]);
    }
    if (!cands.length) return null;
    return cands[Math.floor(rng() * cands.length)];
  }

  /* ---------- Ход соперника по профилю ---------- */
  /* prof: {depth, ms, temp, blunder, aggr, book} */
  function botMove(engine, pos, history, prof) {
    if (prof.book && history.length < 14) {
      var bm = bookMove(history);
      if (bm) { var m0 = pos.findUci(bm); if (m0) return { move: m0, score: 0, book: true }; }
    }
    var style = { aggr: prof.aggr || 0 };
    if (prof.temp > 0) {
      var list = engine.rootScores(pos, prof.depth, { style: style, ms: 6000 });
      if (!list.length) return { move: 0, score: 0 };
      var top = list[0].score, temp = prof.temp;
      /* Мат в один ход видят все, кроме совсем новичков */
      if (top > MATE - 100 && prof.depth >= 2) return { move: list[0].move, score: top };
      if (Math.random() < (prof.blunder || 0)) temp = temp * 5;
      var w = list.map(function (x) {
        var d = Math.max(-3000, x.score - top);
        return Math.exp(d / temp);
      });
      var sum = w.reduce(function (a, c) { return a + c; }, 0), r = Math.random() * sum;
      for (var i = 0; i < list.length; i++) { r -= w[i]; if (r <= 0) return { move: list[i].move, score: list[i].score, top: top }; }
      return { move: list[0].move, score: top };
    }
    var res = engine.think(pos, { ms: prof.ms, depth: prof.maxDepth, style: style, contempt: -15 });
    return { move: res.move, score: res.score, depth: res.depth, pv: res.pv };
  }

  /* ---------- Разбор партии ---------- */
  /* Для каждой позиции P_0..P_N: оценка для стороны на ходу, лучший ход,
     оценка второго хода (если сыгран лучший), число легальных ходов. */
  function reviewGame(engine, moves, opt, progress) {
    opt = opt || {};
    var pos = new Position(), N = moves.length, out = { score: [], best: [], second: [], legal: [] };
    for (var i = 0; i <= N; i++) {
      var legal = pos.legalMoves(), sc, best = null, second = null;
      if (!legal.length) sc = pos.inCheck() ? -MATE : 0;
      else if (pos.insufficient() || pos.half >= 100 || pos.repCount() >= 2) { sc = 0; best = toUci(legal[0]); }
      else {
        var r = engine.think(pos, { ms: opt.ms || 260, depth: opt.depth || 14 });
        sc = r.score; best = toUci(r.move);
        if (i < N && moves[i] === best && legal.length > 1) {
          var r2 = engine.think(pos, { ms: (opt.ms || 260) * 0.6, depth: opt.depth || 14, exclude: r.move });
          second = r2.score;
        }
      }
      out.score.push(sc); out.best.push(best); out.second.push(second); out.legal.push(legal.length);
      if (progress) progress(i + 1, N + 1);
      if (i < N) { var m = pos.findUci(moves[i]); if (!m) break; pos.make(m); }
    }
    return out;
  }

  var api = {
    reviewGame: reviewGame, BOOK: BOOK.map(function (l) { return l.join(' '); }), ATT_VAL: ATT_VAL,
    Position: Position, Engine: Engine, evaluate: evaluate, botMove: botMove, bookMove: bookMove,
    toUci: toUci, sqName: sqName, parseSq: parseSq, mFrom: mFrom, mTo: mTo, mPromo: mPromo, mFlags: mFlags,
    START: START, MATE: MATE, WHITE: WHITE, BLACK: BLACK, F_CAP: F_CAP, F_EP: F_EP, F_CASTLE: F_CASTLE, F_PROMO: F_PROMO,
    LETTERS: LETTERS
  };
  root.HK = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof self !== 'undefined' ? self : this);
