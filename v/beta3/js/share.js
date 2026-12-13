// Condivisione: immagine "I miei viaggi", PDF, tracciato su Maps, link.
var Share = (function () {
  var WORLD = 195;   // paesi del mondo (193 ONU + 2 osservatori)

  function copy(u) {
    if (navigator.clipboard) navigator.clipboard.writeText(u).then(function () { toast('Link copiato'); }, function () { toast('Non riesco a copiare il link'); });
    else toast('Non riesco a copiare il link');
  }
  function sendUrl(u, title) { if (navigator.share) navigator.share({ title: title, url: u }).catch(function () {}); else copy(u); }
  function download(blob, name) {
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
  }
  function deliver(blob, name) {
    var f = new File([blob], name, { type: blob.type });
    if (navigator.canShare && navigator.canShare({ files: [f] })) navigator.share({ files: [f], title: name }).catch(function () {});
    else download(blob, name);
  }

  /* ---------- riepilogo viaggi ---------- */
  function calc() {
    var v = jget('gaia.visited', {}), vc = CITIES.filter(function (c) { return (v[c.id] || []).length > 0; }), co = {};
    vc.forEach(function (c) { co[c.country] = 1; });
    var nC = Object.keys(co).length, stops = vc.reduce(function (a, c) { return a + v[c.id].length; }, 0);
    return { vc: vc, nC: nC, stops: stops, pct: nC / WORLD * 100 };
  }
  function pctText(p) { return (p === 0 ? '0' : p.toFixed(1).replace('.', ',')) + '%'; }
  function wrap(c, text, maxW) {
    var lines = [], line = '';
    text.split(' ').forEach(function (w) {
      var t = line ? line + ' ' + w : w;
      if (c.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t;
    });
    if (line) lines.push(line);
    return lines;
  }
  function proj(lat, lng, lat0, lng0, R, cx, cy) {
    var r = Math.PI / 180, p = lat * r, l = (lng - lng0) * r, p0 = lat0 * r;
    var cc = Math.sin(p0) * Math.sin(p) + Math.cos(p0) * Math.cos(p) * Math.cos(l);
    return { v: cc > 0, x: cx + R * Math.cos(p) * Math.sin(l), y: cy - R * (Math.cos(p0) * Math.sin(p) - Math.sin(p0) * Math.cos(p) * Math.cos(l)) };
  }
  // immagine 1080x1920 (formato storia Instagram)
  function drawCard(cv, st) {
    var c = cv.getContext('2d'), W = 1080, H = 1920, F = 'system-ui,-apple-system,Segoe UI,sans-serif';
    var g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#050a18'); g.addColorStop(0.5, '#0f2347'); g.addColorStop(1, '#060b16');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    var seed = 7; function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    for (var i = 0; i < 160; i++) { c.fillStyle = 'rgba(255,255,255,' + (0.15 + rnd() * 0.6) + ')'; c.beginPath(); c.arc(rnd() * W, rnd() * H, rnd() * 2.2 + 0.4, 0, 7); c.fill(); }
    c.textAlign = 'center';
    c.fillStyle = '#fff'; c.font = '800 70px ' + F; try { c.letterSpacing = '16px'; } catch (e) {} c.fillText('GAIA', W / 2, 160);
    try { c.letterSpacing = '0px'; } catch (e) {}
    c.fillStyle = '#9fb0c8'; c.font = '400 36px ' + F; c.fillText('il mio giro del mondo', W / 2, 218);
    // globo
    var cx = W / 2, cy = 740, R = 380, lat0 = 35, lng0 = 10;
    if (st.vc.length) { lat0 = st.vc.reduce(function (a, k) { return a + k.lat; }, 0) / st.vc.length; lng0 = st.vc.reduce(function (a, k) { return a + k.lng; }, 0) / st.vc.length; }
    c.save(); c.beginPath(); c.arc(cx, cy, R, 0, 7); c.clip();
    var rg = c.createRadialGradient(cx - R * 0.3, cy - R * 0.35, R * 0.1, cx, cy, R);
    rg.addColorStop(0, '#3a86e8'); rg.addColorStop(0.6, '#12396f'); rg.addColorStop(1, '#06142b'); c.fillStyle = rg; c.fillRect(cx - R, cy - R, 2 * R, 2 * R);
    c.strokeStyle = 'rgba(255,255,255,.14)'; c.lineWidth = 2;
    var la, lo, q, on;
    for (la = -60; la <= 60; la += 30) { c.beginPath(); on = false; for (lo = -180; lo <= 180; lo += 4) { q = proj(la, lo, lat0, lng0, R, cx, cy); if (q.v) { on ? c.lineTo(q.x, q.y) : c.moveTo(q.x, q.y); on = true; } else on = false; } c.stroke(); }
    for (lo = -180; lo < 180; lo += 30) { c.beginPath(); on = false; for (la = -90; la <= 90; la += 4) { q = proj(la, lo, lat0, lng0, R, cx, cy); if (q.v) { on ? c.lineTo(q.x, q.y) : c.moveTo(q.x, q.y); on = true; } else on = false; } c.stroke(); }
    CITIES.forEach(function (k) {
      var p = proj(k.lat, k.lng, lat0, lng0, R, cx, cy); if (!p.v) return;
      var done = st.vc.indexOf(k) > -1;
      if (!done) { c.fillStyle = 'rgba(255,255,255,.45)'; c.beginPath(); c.arc(p.x, p.y, 6, 0, 7); c.fill(); return; }
      c.shadowColor = '#ff5a4d'; c.shadowBlur = 34; c.fillStyle = '#ff5a4d'; c.beginPath(); c.arc(p.x, p.y, 15, 0, 7); c.fill();
      c.shadowBlur = 0; c.strokeStyle = '#fff'; c.lineWidth = 4; c.stroke();
    });
    c.restore();
    c.strokeStyle = 'rgba(130,185,255,.55)'; c.lineWidth = 4; c.beginPath(); c.arc(cx, cy, R, 0, 7); c.stroke();
    // numeri
    c.fillStyle = '#fff'; c.font = '800 230px ' + F; c.fillText(pctText(st.pct), W / 2, 1340);
    c.fillStyle = '#9fb0c8'; c.font = '500 42px ' + F; c.fillText('del mondo esplorato', W / 2, 1405);
    c.fillStyle = '#fff'; c.font = '700 48px ' + F;
    c.fillText(st.nC + (st.nC === 1 ? ' paese' : ' paesi') + ' su ' + WORLD, W / 2, 1500);
    c.fillText(st.vc.length + (st.vc.length === 1 ? ' città' : ' città') + ' · ' + st.stops + (st.stops === 1 ? ' tappa' : ' tappe'), W / 2, 1565);
    c.fillStyle = '#c8d6ea'; c.font = '400 38px ' + F;
    var txt = st.vc.length ? st.vc.map(function (k) { return k.name; }).join(' · ') : 'Scegli un itinerario e segna le tappe visitate';
    wrap(c, txt, 880).slice(0, 3).forEach(function (l, k) { c.fillText(l, W / 2, 1660 + k * 52); });
    c.fillStyle = '#6f84a6'; c.font = '400 32px ' + F; c.fillText('Gaia · ' + GAIA.version + ' · ' + location.host, W / 2, 1850);
  }
  function stats() {
    var st = calc(), v = jget('gaia.visited', {});
    $('statsNum').innerHTML = '<b>' + pctText(st.pct) + '</b> del mondo<br>' + st.nC + ' paesi su ' + WORLD + ' · ' + st.vc.length + ' città su ' + CITIES.length + ' · ' + st.stops + ' tappe';
    $('statsList').textContent = st.vc.length ? 'Visitate: ' + st.vc.map(function (c) { return c.name + ' (' + v[c.id].length + ')'; }).join(', ') : 'Apri un itinerario e spunta le tappe che visiti.';
    drawCard($('card'), st);
    $('stats').hidden = false;
  }

  /* ---------- itinerario ---------- */
  function menu() {
    var s = Cities.snapshot();
    $('shDay').innerHTML = s.days.map(function (_, i) { return '<option value="' + i + '">Giorno ' + (i + 1) + '</option>'; }).join('');
    $('share').hidden = false;
  }
  function maps() {
    var s = Cities.snapshot(), di = +$('shDay').value, day = s.days[di] || [];
    var pts = (s.stay ? [s.stay.ll] : []).concat(day.map(function (p) { return p.ll; }));
    if (pts.length < 2) { toast('Servono almeno due punti'); return; }
    var f = function (p) { return p[0].toFixed(6) + ',' + p[1].toFixed(6); }, w = pts.slice(1, -1).slice(0, 9);
    var u = 'https://www.google.com/maps/dir/?api=1&travelmode=' + (s.mode === 'car' ? 'driving' : 'walking') + '&origin=' + f(pts[0]) + '&destination=' + f(pts[pts.length - 1]) +
      (w.length ? '&waypoints=' + encodeURIComponent(w.map(f).join('|')) : '');
    sendUrl(u, s.name + ' · giorno ' + (di + 1));
  }
  function link() {
    var s = Cities.snapshot();
    sendUrl(location.origin + location.pathname + '#' + s.id + '~' + encodeURIComponent(Cities.exportState()), 'Itinerario ' + s.name + ' su Gaia');
  }
  function pdf() {
    var J = window.jspdf && window.jspdf.jsPDF;
    if (!J) { toast('Per il PDF serve internet (solo la prima volta): riprova'); return; }
    var s = Cities.snapshot(), doc = new J({ unit: 'mm', format: 'a4' }), M = 15, W = 180, y = M;
    function t(x) { return String(x).replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/[^\u0020-\u00FF]/g, ''); }
    function rgb(h) { return [1, 3, 5].map(function (i) { return parseInt(h.substr(i, 2), 16); }); }
    function need(h) { if (y + h > 285) { doc.addPage(); y = M; } }
    doc.setFont('helvetica', 'bold'); doc.setFontSize(26); doc.setTextColor(20); doc.text(t(s.name), M, y + 9); y += 15;
    doc.setFont('helvetica', 'normal'); doc.setFontSize(10); doc.setTextColor(110);
    doc.text(t(s.days.length + (s.days.length > 1 ? ' giorni' : ' giorno') + (s.stay ? ' - alloggio: ' + s.stay.n : '') + ' - ' + (s.mode === 'car' ? 'in auto' : 'a piedi')), M, y); y += 8;
    s.days.forEach(function (day, di) {
      if (!day.length) return;
      var col = rgb(DAYCOL[di % DAYCOL.length]); need(80);
      doc.setFont('helvetica', 'bold'); doc.setFontSize(15); doc.setTextColor(col[0], col[1], col[2]); doc.text('Giorno ' + (di + 1), M, y + 5); y += 9;
      var pts = (s.stay ? [s.stay.ll] : []).concat(day.map(function (p) { return p.ll; }));
      var r = s.routes[di], line = r && r.geometry ? r.geometry.coordinates.map(function (c) { return [c[1], c[0]]; }) : pts, all = line.concat(pts);
      var la0 = Math.min.apply(null, all.map(function (a) { return a[0]; })), la1 = Math.max.apply(null, all.map(function (a) { return a[0]; }));
      var lo0 = Math.min.apply(null, all.map(function (a) { return a[1]; })), lo1 = Math.max.apply(null, all.map(function (a) { return a[1]; }));
      var k = Math.cos((la0 + la1) / 2 * Math.PI / 180), bh = 60, pad = 7;
      var sx = (lo1 - lo0) * k || 1e-6, sy = (la1 - la0) || 1e-6, sc = Math.min((W - 2 * pad) / sx, (bh - 2 * pad) / sy);
      var ox = M + (W - sx * sc) / 2, oy = y + (bh - sy * sc) / 2;
      var X = function (p) { return ox + (p[1] - lo0) * k * sc; }, Y = function (p) { return oy + (la1 - p[0]) * sc; };
      doc.setFillColor(244, 241, 236); doc.roundedRect(M, y, W, bh, 2, 2, 'F');
      doc.setDrawColor(col[0], col[1], col[2]); doc.setLineWidth(0.8);
      for (var i = 1; i < line.length; i++) doc.line(X(line[i - 1]), Y(line[i - 1]), X(line[i]), Y(line[i]));
      pts.forEach(function (p, i) {
        var h = s.stay && i === 0, f = h ? [123, 79, 209] : col;
        doc.setFillColor(f[0], f[1], f[2]); doc.circle(X(p), Y(p), 2.8, 'F');
        doc.setTextColor(255); doc.setFontSize(7); doc.text(h ? 'H' : String(i + (s.stay ? 0 : 1)), X(p), Y(p) + 1, { align: 'center' });
      });
      y += bh + 6;
      day.forEach(function (p, pi) {
        doc.setFont('helvetica', 'normal'); doc.setFontSize(9);
        var lines = doc.splitTextToSize(t(p.d || ''), W - 6), leg = '';
        if (r && r.legs) { var li = s.stay ? pi : pi - 1; if (li >= 0 && r.legs[li]) leg = (r.legs[li].distance / 1000).toFixed(1) + ' km, ' + Math.round(r.legs[li].duration / 60) + ' min'; }
        need(9 + lines.length * 4);
        doc.setFont('helvetica', 'bold'); doc.setFontSize(11); doc.setTextColor(30); doc.text(t((pi + 1) + '. ' + p.n), M, y);
        if (leg) { doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.setTextColor(130); doc.text(leg, M + W, y, { align: 'right' }); }
        y += 5; doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(80);
        lines.forEach(function (l) { doc.text(l, M + 3, y); y += 4; });
        y += 2;
      });
      y += 4;
    });
    doc.setFontSize(8); doc.setTextColor(150); doc.text('Creato con Gaia ' + GAIA.version, M, 292);
    deliver(doc.output('blob'), 'Gaia-' + s.id + '.pdf');
  }

  $('trophy').onclick = stats;
  $('shPdf').onclick = pdf; $('shMaps').onclick = maps; $('shLink').onclick = link;
  $('imgShare').onclick = function () { $('card').toBlob(function (b) { deliver(b, 'gaia-il-mio-giro-del-mondo.png'); }, 'image/png'); };
  $('imgSave').onclick = function () { $('card').toBlob(function (b) { download(b, 'gaia-il-mio-giro-del-mondo.png'); }, 'image/png'); };
  [].forEach.call(document.querySelectorAll('.modal'), function (m) {
    m.addEventListener('click', function (e) { if (e.target === m || e.target.classList.contains('x')) m.hidden = true; });
  });
  return { menu: menu, stats: stats };
})();
