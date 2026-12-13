// Piano di viaggio: ordine, giorni, tappe aggiunte o tolte. Non tocca la pagina (si può provare da solo).
var Plan = (function () {
  function dist(a, b) { return km(a[0], a[1], b[0], b[1]); }

  // ordine breve: parte da start, va sempre alla tappa più vicina, poi migliora il giro (2-opt)
  function order(start, pts) {
    var path = [], left = pts.slice(), cur = start;
    while (left.length) {
      var bi = 0, bd = 1e9;
      left.forEach(function (p, i) { var d = dist(cur, p.ll); if (d < bd) { bd = d; bi = i; } });
      cur = left[bi].ll; path.push(left.splice(bi, 1)[0]);
    }
    function len(a) { var s = 0, c = start; a.forEach(function (p) { s += dist(c, p.ll); c = p.ll; }); return s; }
    var imp = true;
    while (imp) {
      imp = false;
      for (var i = 0; i < path.length - 1; i++) for (var j = i + 1; j < path.length; j++) {
        var t = path.slice(0, i).concat(path.slice(i, j + 1).reverse(), path.slice(j + 1));
        if (len(t) < len(path) - 1e-9) { path = t; imp = true; }
      }
    }
    return path;
  }
  function flat(d) { return [].concat.apply([], d); }
  // divide una lista in n giorni con un numero quasi uguale di tappe
  function split(list, n) {
    n = Math.max(1, Math.min(n, list.length || 1));
    var out = [], base = Math.floor(list.length / n), extra = list.length % n, i = 0;
    for (var k = 0; k < n; k++) { var c = base + (k < extra ? 1 : 0); out.push(list.slice(i, i + c)); i += c; }
    return out;
  }
  function build(pts, start, n) { return split(order(start, pts).map(function (p) { return p.n; }), n); }
  function reflow(d, n) { return split(flat(d), n); }
  // mette una tappa nel punto dove allunga di meno il giro
  function insert(d, key, ll, llOf, start) {
    var best = null;
    d.forEach(function (day, di) {
      for (var pos = 0; pos <= day.length; pos++) {
        var prev = pos ? llOf(day[pos - 1]) : start, next = pos < day.length ? llOf(day[pos]) : null;
        var add = dist(prev, ll) + (next ? dist(ll, next) - dist(prev, next) : 0);
        if (!best || add < best.a) best = { a: add, di: di, pos: pos };
      }
    });
    d[best.di].splice(best.pos, 0, key);
  }
  function remove(d, key) { d.forEach(function (day) { var i = day.indexOf(key); if (i > -1) day.splice(i, 1); }); }
  function move(d, key, dir) {
    d.forEach(function (day) {
      var i = day.indexOf(key), j = i + dir;
      if (i > -1 && j >= 0 && j < day.length) { var t = day[i]; day[i] = day[j]; day[j] = t; }
    });
  }
  function toDay(d, key, n) { remove(d, key); if (d[n]) d[n].push(key); }
  return { order: order, flat: flat, split: split, build: build, reflow: reflow, insert: insert, remove: remove, move: move, toDay: toDay };
})();
