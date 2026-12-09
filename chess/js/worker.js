/* Фоновый поток: думает за соперника и анализирует позиции */
importScripts('core.js');
var engine = new HK.Engine();

function build(moves) {
  var pos = new HK.Position();
  for (var i = 0; i < moves.length; i++) {
    var m = pos.findUci(moves[i]);
    if (!m) break;
    pos.make(m);
  }
  return pos;
}

self.onmessage = function (e) {
  var d = e.data, pos = build(d.moves || []), out = { id: d.id, type: d.type };
  try {
    if (d.type === 'bot') {
      var r = HK.botMove(engine, pos, d.moves || [], d.prof);
      out.uci = r.move ? HK.toUci(r.move) : null;
      out.score = r.score; out.book = !!r.book;
    } else if (d.type === 'analyse') {
      var a = engine.think(pos, { ms: d.ms || 600 });
      out.uci = a.move ? HK.toUci(a.move) : null;
      out.score = a.score; out.depth = a.depth; out.pv = a.pv;
      out.white = pos.turn === HK.WHITE;
    } else if (d.type === 'review') {
      out.data = HK.reviewGame(engine, d.moves || [], { ms: d.ms, depth: d.depth }, function (done, total) {
        self.postMessage({ id: d.id, type: 'progress', done: done, total: total });
      });
    } else if (d.type === 'new') {
      engine.clear();
    }
  } catch (err) { out.error = String(err); }
  self.postMessage(out);
};
