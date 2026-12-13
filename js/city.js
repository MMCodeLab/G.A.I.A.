// Mappa di una città: giorni, tappe, percorso stradale, visitato, alloggio, posizione attuale.
var Cities = (function () {
  var map, layer, rlayer, meLL, meM, D, id, stay, plan, S = [], mk = {}, sel = 'all', pick = null, rid = 0, RT = {}, CACHE = {}, warned = false;
  var mode = jget('gaia.mode', 'foot');

  var planKey = function () { return 'gaia.plan.' + id; };
  var stayKey = function () { return 'gaia.stay.' + id; };
  function inside(ll, b) { return ll[0] >= b[0][0] && ll[0] <= b[1][0] && ll[1] >= b[0][1] && ll[1] <= b[1][1]; }
  function start() { return stay ? stay.ll : D.center; }
  function get(k) { return S.filter(function (p) { return p.n === k; })[0]; }
  function llOf(k) { return get(k).ll; }
  function fmtMin(m) { m = Math.round(m); return m < 60 ? m + ' min' : Math.floor(m / 60) + ' h ' + ('0' + (m % 60)).slice(-2); }
  function fmtKm(x) { return x.toFixed(1).replace('.', ',') + ' km'; }

  function photo(p) {
    if (p.img) return Promise.resolve(p.img);
    if (p._img !== undefined) return Promise.resolve(p._img);
    if (!p.w) return Promise.resolve('');
    return fetch('https://en.wikipedia.org/w/api.php?action=query&generator=search&gsrlimit=1&prop=pageimages&piprop=thumbnail&pithumbsize=500&format=json&origin=*&gsrsearch=' + encodeURIComponent(p.w))
      .then(function (r) { return r.json(); })
      .then(function (j) { var pg = j.query && Object.values(j.query.pages)[0]; return (p._img = (pg && pg.thumbnail && pg.thumbnail.source) || ''); })
      .catch(function () { return ''; });
  }
  function geocode(q, b) {
    var v = b ? '&bounded=1&viewbox=' + b[0][1] + ',' + b[1][0] + ',' + b[1][1] + ',' + b[0][0] : '';
    return fetch('https://nominatim.openstreetmap.org/search?format=json&limit=1' + v + '&q=' + encodeURIComponent(q))
      .then(function (r) { return r.json(); })
      .then(function (j) { return j[0] ? [+j[0].lat, +j[0].lon] : null; })
      .catch(function () { return null; });
  }

  /* ---------- piano ---------- */
  function buildS() {
    S = D.places.concat(plan.c.map(function (c) { return { n: c.n, ll: c.ll, d: c.d || 'Tappa aggiunta da te.', t: '', custom: true }; }));
  }
  function included() { return S.filter(function (p) { return plan.x.indexOf(p.n) < 0; }); }
  function loadPlan() {
    var p = jget(planKey(), null);
    plan = p && p.d ? p : { n: 1, d: [[]], x: D.places.filter(function (q) { return q.far; }).map(function (q) { return q.n; }), c: [] };
    plan.x = plan.x || []; plan.c = plan.c || [];
  }
  // tiene il piano allineato alle tappe esistenti
  function sync() {
    buildS();
    var keys = included().map(function (p) { return p.n; });
    plan.d = plan.d.map(function (day) { return day.filter(function (k) { return keys.indexOf(k) > -1; }); });
    if (!plan.d.length) plan.d = [[]];
    var have = Plan.flat(plan.d), miss = included().filter(function (p) { return have.indexOf(p.n) < 0; });
    if (miss.length) {
      if (!have.length) plan.d = Plan.build(miss, start(), plan.n || 1);
      else miss.forEach(function (p) { Plan.insert(plan.d, p.n, p.ll, llOf, start()); });
    }
    plan.n = plan.d.length;
    if (sel !== 'all' && sel >= plan.d.length) sel = 'all';
  }
  function reorder() { sync(); plan.d = Plan.build(included(), start(), plan.d.length); render(); }

  /* ---------- mappa ---------- */
  function popup(p, i) {
    return '<div class="pop"><img alt="">' + (i < 0 && p.g ? '<div class="g">' + esc(p.g) + '</div>' : '') + '<h3>' + esc(p.n) + '</h3><p>' + esc(p.d || '') +
      '</p><p class="t">' + esc(p.t || '') + '</p><button onclick="Cities.go(' + i + ')">' + ic('route') + ' Come ci arrivo da dove sono ora</button><small></small></div>';
  }
  function marker(p, label, i, cls, color) {
    var st = color ? ' style="background:' + color + '"' : '';
    var m = L.marker(p.ll, { icon: L.divIcon({ className: '', html: '<div class="pin ' + (cls || '') + '"' + st + '>' + label + '</div>', iconSize: [26, 26] }) }).addTo(layer);
    m.bindPopup(popup(p, i), { maxWidth: 260, autoPanPadding: [20, 20] });
    m.on('popupopen', function (e) {
      var el = e.popup.getElement(), img = el.querySelector('img'), sm = el.querySelector('small');
      photo(p).then(function (u) {
        if (!u) return;
        img.onload = function () { img.style.display = 'block'; if (!p.img) sm.textContent = 'Foto: Wikipedia'; };
        img.src = u;
      });
    });
    return m;
  }
  function render() {
    sync(); jset(planKey(), plan);
    layer.clearLayers(); rlayer.clearLayers(); mk = {};
    var v = jget('gaia.visited', {})[id] || [];
    if (stay) marker(stay, ic('home'), -1, 'stay');
    plan.d.forEach(function (day, di) {
      if (sel !== 'all' && sel !== di) return;
      day.forEach(function (k, pi) { var p = get(k); mk[k] = marker(p, v.indexOf(k) > -1 ? '✓' : pi + 1, S.indexOf(p), '', DAYCOL[di % DAYCOL.length]); });
    });
    panel(); routes();
  }
  function fit() {
    var pts = [];
    plan.d.forEach(function (day, di) { if (sel === 'all' || sel === di) day.forEach(function (k) { pts.push(llOf(k)); }); });
    if (pts.length > 1) map.fitBounds(pts, { padding: [50, 50], maxZoom: 16 });
  }

  /* ---------- percorso stradale (dentro l'app) ---------- */
  function routeUrl(pts) {
    return 'https://routing.openstreetmap.de/routed-' + (mode === 'car' ? 'car' : 'foot') + '/route/v1/driving/' +
      pts.map(function (p) { return p[1] + ',' + p[0]; }).join(';') + '?overview=full&geometries=geojson';
  }
  function drawRoute(di, ll, dashed) {
    if (sel !== 'all' && sel !== di) return;
    L.polyline(ll, { color: DAYCOL[di % DAYCOL.length], weight: 5, opacity: 0.85, dashArray: dashed ? '6 8' : null }).addTo(rlayer);
  }
  function routes() {
    var my = ++rid; RT = {};
    plan.d.forEach(function (day, di) {
      var pts = (stay ? [stay.ll] : []).concat(day.map(llOf));
      if (pts.length < 2) { RT[di] = null; return; }
      var u = routeUrl(pts);
      (CACHE[u] ? Promise.resolve(CACHE[u]) : fetch(u).then(function (r) { return r.json(); }).then(function (j) {
        if (!j.routes || !j.routes[0]) throw new Error('no route');
        CACHE[u] = j.routes[0]; return j.routes[0];
      })).then(function (r) {
        if (my !== rid) return;
        RT[di] = r; drawRoute(di, r.geometry.coordinates.map(function (c) { return [c[1], c[0]]; }), false); panel();
      }).catch(function () {
        if (my !== rid) return;
        RT[di] = { fail: true }; drawRoute(di, pts, true); panel();
        if (!warned) { warned = true; toast('Percorso stradale non disponibile: uso la linea d’aria'); }
      });
    });
  }

  /* ---------- pannello ---------- */
  function panel() {
    var v = jget('gaia.visited', {})[id] || [], days = plan.d, html = '', totKm = 0, totMin = 0, real = true;
    var tabs = '<button class="' + (sel === 'all' ? 'on' : '') + '" onclick="Cities.tab(\'all\')">Tutti</button>';
    days.forEach(function (_, di) { tabs += '<button class="' + (sel === di ? 'on' : '') + '" onclick="Cities.tab(' + di + ')">G' + (di + 1) + '</button>'; });
    $('tabs').innerHTML = days.length > 1 ? tabs : '';
    $('dN').textContent = days.length;
    $('mFoot').classList.toggle('on', mode === 'foot'); $('mCar').classList.toggle('on', mode === 'car');
    $('stayInfo').textContent = stay ? 'Partenza: ' + stay.n : 'Imposta dove alloggi: ordino le tappe partendo da lì.';
    $('stayDel').hidden = !jget(stayKey(), null);
    days.forEach(function (day, di) {
      if (sel !== 'all' && sel !== di) return;
      var r = RT[di], rr = r && r.legs ? r : null, prev = start(), dk = 0, col = DAYCOL[di % DAYCOL.length], rows = '';
      var opts = days.map(function (_, k) { return '<option value="' + k + '"' + (k === di ? ' selected' : '') + '>G' + (k + 1) + '</option>'; }).join('');
      day.forEach(function (k, pi) {
        var p = get(k), idx = S.indexOf(p), leg = '';
        if (rr) { var li = stay ? pi : pi - 1; if (li >= 0 && rr.legs[li]) leg = fmtKm(rr.legs[li].distance / 1000) + ' · ' + fmtMin(rr.legs[li].duration / 60); }
        else if (stay || pi > 0) { var d0 = km(prev[0], prev[1], p.ll[0], p.ll[1]); dk += d0; leg = '~' + fmtKm(d0) + ' in linea d’aria'; }
        prev = p.ll;
        rows += '<li class="stop"><div class="top"><button class="chk" onclick="Cities.vis(' + idx + ')">' + ic(v.indexOf(k) > -1 ? 'checkon' : 'checkoff') + '</button>' +
          '<button class="nm" onclick="Cities.focus(' + idx + ')"><b><span class="dot" style="background:' + col + '"></span> ' + (pi + 1) + '. ' + esc(p.n) + '</b><small>' + leg + '</small></button></div>' +
          '<div class="ctl"><select onchange="Cities.day(' + idx + ',this.value)">' + opts + '</select><button onclick="Cities.mv(' + idx + ',-1)">' + ic('up') + '</button><button onclick="Cities.mv(' + idx + ',1)">' + ic('down') + '</button><button onclick="Cities.del(' + idx + ')">' + ic('x') + '</button></div></li>';
      });
      if (rr) { totKm += rr.distance / 1000; totMin += rr.duration / 60; } else { totKm += dk; real = false; }
      var head = rr ? fmtKm(rr.distance / 1000) + ' · ' + fmtMin(rr.duration / 60) : (r === undefined ? 'calcolo…' : '~' + fmtKm(dk));
      html += '<h4><span class="dot" style="background:' + col + '"></span> Giorno ' + (di + 1) + ' · ' + day.length + ' tappe · ' + head + '</h4><ol>' + rows + '</ol>';
    });
    var ex = S.filter(function (p) { return plan.x.indexOf(p.n) > -1; });
    if (ex.length) html += '<h4>Non nel giro</h4><ol>' + ex.map(function (p) { return '<li class="stop off"><div class="top"><button class="nm" onclick="Cities.add(' + S.indexOf(p) + ')"><b>' + ic('plus') + ' ' + esc(p.n) + '</b></button></div></li>'; }).join('') + '</ol>';
    $('days').innerHTML = html;
    $('total').textContent = 'Totale ' + (real ? '' : '~') + fmtKm(totKm) + (real ? ' · ' + fmtMin(totMin) : ' in linea d’aria') + ' · ' + (mode === 'car' ? 'in auto' : 'a piedi');
  }

  /* ---------- azioni ---------- */
  function go(i) {
    var p = i < 0 ? stay : S[i];
    var u = 'https://www.google.com/maps/dir/?api=1&travelmode=transit&destination=' + (p.q ? encodeURIComponent(p.q) : p.ll[0] + ',' + p.ll[1]);
    if (!navigator.geolocation) { location.href = u; return; }
    navigator.geolocation.getCurrentPosition(
      function (r) { location.href = u + '&origin=' + r.coords.latitude + ',' + r.coords.longitude; },
      function () { location.href = u; }, { timeout: 8000, enableHighAccuracy: true });
  }
  function focus(i) {
    var m = mk[S[i].n]; if (!m) return;
    map.setView(m.getLatLng(), Math.max(map.getZoom(), 15)); m.openPopup();
    if (mob()) sheet('peek');
  }
  function vis(i) {
    var v = jget('gaia.visited', {}), a = v[id] || [], k = S[i].n, j = a.indexOf(k);
    if (j > -1) a.splice(j, 1); else a.push(k);
    v[id] = a; jset('gaia.visited', v); render();
  }
  function tab(x) { sel = x; render(); fit(); }
  function setDays(n) {
    n = Math.max(1, Math.min(n, 7, included().length));
    plan.d = Plan.reflow(plan.d, n); sel = 'all'; render();
  }
  function setMode(m) { mode = m; jset('gaia.mode', m); render(); }
  function mv(i, dir) { Plan.move(plan.d, S[i].n, dir); render(); }
  function day(i, k) { Plan.toDay(plan.d, S[i].n, +k); render(); }
  function del(i) {
    var p = S[i];
    if (p.custom) plan.c = plan.c.filter(function (c) { return c.n !== p.n; }); else plan.x.push(p.n);
    Plan.remove(plan.d, p.n); render();
  }
  function add(i) { plan.x = plan.x.filter(function (k) { return k !== S[i].n; }); render(); }
  function addCustom(n, ll) {
    var base = n, k = 2;
    while (S.some(function (p) { return p.n === n; })) n = base + ' ' + k++;
    plan.c.push({ n: n, ll: ll, d: 'Tappa aggiunta da te.' });
    buildS(); Plan.insert(plan.d, n, ll, llOf, start());
    $('addIn').value = ''; render(); toast('Tappa aggiunta: ' + n);
  }

  /* ---------- alloggio ---------- */
  function defStay() { var b = D.base; return b ? { n: b.n, ll: b.ll, q: b.q, d: b.d, t: b.t, g: 'Dove alloggi' } : null; }
  function setStay(s) {
    jset(stayKey(), { n: s.n, ll: s.ll, q: s.q || null });
    stay = { n: s.n, ll: s.ll, q: s.q || null, g: 'Dove alloggi', d: 'Il tuo alloggio: le tappe sono ordinate partendo da qui.', t: '' };
    reorder(); map.panTo(s.ll);
  }
  // posizione attuale: puntino blu 2D
  function setMe(ll) {
    meLL = ll;
    if (!map) return;
    if (meM) meM.setLatLng(ll);
    else meM = L.circleMarker(ll, { radius: 8, color: '#fff', weight: 3, fillColor: '#2f80ff', fillOpacity: 1, interactive: false }).addTo(map);
  }

  /* ---------- condivisione ---------- */
  function snapshot() {
    return { id: id, name: D.name, mode: mode, routes: RT, stay: stay ? { n: stay.n, ll: stay.ll } : null, days: plan.d.map(function (day) { return day.map(get); }) };
  }
  function exportState() {
    return btoa(unescape(encodeURIComponent(JSON.stringify({ n: plan.n, d: plan.d, x: plan.x, c: plan.c, s: stay ? { n: stay.n, ll: stay.ll, q: stay.q } : null }))));
  }
  function importState(cid, s) {
    try {
      var o = JSON.parse(decodeURIComponent(escape(atob(decodeURIComponent(s)))));
      jset('gaia.plan.' + cid, { n: o.n, d: o.d, x: o.x, c: o.c });
      if (o.s) jset('gaia.stay.' + cid, o.s);
    } catch (e) {}
  }

  /* ---------- tipo di mappa ---------- */
  var tile, base = 'std';
  var BASES = {
    std: { n: 'Standard', u: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png', o: { maxZoom: 19, attribution: '© OpenStreetMap' } },
    relief: { n: 'Rilievo', u: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', o: { maxZoom: 19, maxNativeZoom: 17, subdomains: 'abc', attribution: '© OpenStreetMap, © OpenTopoMap (CC-BY-SA)' } },
    sat: { n: 'Satellite', u: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', o: { maxZoom: 19, attribution: 'Tiles © Esri' } },
    light: { n: 'Chiara', u: 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', o: { maxZoom: 20, subdomains: 'abcd', attribution: '© OpenStreetMap © CARTO' } },
    dark: { n: 'Scura', u: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', o: { maxZoom: 20, subdomains: 'abcd', attribution: '© OpenStreetMap © CARTO' } }
  };
  function drawMaps() {
    $('mapList').innerHTML = Object.keys(BASES).map(function (k) {
      return '<button class="cell' + (k === base ? ' on' : '') + '" onclick="Cities.setBase(\'' + k + '\')"><span>' + BASES[k].n + '</span>' + (k === base ? ic('checkon') : '') + '</button>';
    }).join('');
  }
  function setBase(k) {
    if (!BASES[k]) k = 'std';
    jset('gaia.base', k); base = k;
    if (map) { if (tile) map.removeLayer(tile); tile = L.tileLayer(BASES[k].u, BASES[k].o).addTo(map); tile.bringToBack(); }
    drawMaps(); $('maps').hidden = true;
    if ($('setMap')) $('setMap').value = k;
  }
  function locate() { if (meLL && map) map.setView(meLL, 16); }

  /* ---------- pannello: sheet in basso su telefono ---------- */
  function mob() { return innerWidth < 700; }
  function sheet(st) {
    var s = $('side'); s.classList.remove('sh-peek', 'sh-half', 'sh-full'); s.classList.add('sh-' + st); s.dataset.st = st;
  }
  (function () {
    var g = $('grab'), s = $('side'), y0, base0, drag = false;
    function at(st) { return st === 'full' ? 0 : st === 'half' ? innerHeight * 0.42 : s.offsetHeight - 130; }
    g.addEventListener('pointerdown', function (e) { drag = true; y0 = e.clientY; base0 = at(s.dataset.st || 'peek'); s.style.transition = 'none'; g.setPointerCapture(e.pointerId); });
    g.addEventListener('pointermove', function (e) { if (drag) s.style.transform = 'translateY(' + Math.max(0, base0 + e.clientY - y0) + 'px)'; });
    function end(e) {
      if (!drag) return; drag = false;
      var y = Math.max(0, base0 + e.clientY - y0); s.style.transition = ''; s.style.transform = '';
      var best = ['full', 'half', 'peek'].sort(function (a, b) { return Math.abs(at(a) - y) - Math.abs(at(b) - y); })[0];
      sheet(Math.abs(e.clientY - y0) < 6 ? (s.dataset.st === 'peek' ? 'half' : 'peek') : best);
    }
    g.addEventListener('pointerup', end); g.addEventListener('pointercancel', end);
  })();

  function open(city) {
    id = city.id;
    return fetch(city.data).then(function (r) { return r.json(); }).then(function (d) {
      D = d; sel = 'all'; pick = null; warned = false;
      if (!map) {
        map = L.map('map', { zoomControl: false, maxBoundsViscosity: 1 });
        L.control.zoom({ position: 'bottomright' }).addTo(map);
        setBase(jget('gaia.base', 'std'));
        rlayer = L.layerGroup().addTo(map); layer = L.layerGroup().addTo(map);
        map.on('click', function (e) { $('maps').hidden = true; if (pick) { var n = pick; pick = null; addCustom(n, [e.latlng.lat, e.latlng.lng]); } });
        if (meLL) setMe(meLL);
      }
      var s = jget(stayKey(), null);
      stay = s ? { n: s.n, ll: s.ll, q: s.q, g: 'Dove alloggi', d: 'Il tuo alloggio: le tappe sono ordinate partendo da qui.', t: '' } : defStay();
      if (!s && D.base && D.base.geo) geocode(D.base.geo).then(function (ll) { if (ll && id === city.id && stay) { stay.ll = ll; render(); } });
      loadPlan();
      map.setMinZoom(d.minZoom || 11); map.setMaxBounds(d.bounds); map.setView(d.center, d.zoom);
      $('sideTitle').textContent = 'Tappe · ' + d.name;
      $('side').classList.remove('closed'); if (mob()) sheet('peek');
      $('stayIn').value = ''; $('addBox').hidden = true;
      render();
    });
  }

  $('sideBtn').onclick = function () { if (mob()) sheet($('side').dataset.st === 'peek' ? 'half' : 'peek'); else $('side').classList.toggle('closed'); };
  $('layersBtn').onclick = function () { $('maps').hidden = !$('maps').hidden; };
  $('mFoot').onclick = function () { setMode('foot'); };
  $('mCar').onclick = function () { setMode('car'); };
  $('dMinus').onclick = function () { setDays(plan.d.length - 1); };
  $('dPlus').onclick = function () { setDays(plan.d.length + 1); };
  $('reord').onclick = function () { reorder(); toast('Tappe riordinate dal percorso più breve'); };
  $('addBtn').onclick = function () { $('addBox').hidden = !$('addBox').hidden; };
  $('shareBtn').onclick = function () { Share.menu(); };
  $('addGo').onclick = function () {
    var q = $('addIn').value.trim(); if (!q) return;
    geocode(q + ', ' + D.name, D.bounds).then(function (ll) {
      if (!ll) { toast('Non trovo questo posto: aggiungi più dettagli o usa la mappa'); return; }
      addCustom(q, ll);
    });
  };
  $('addMap').onclick = function () {
    pick = $('addIn').value.trim() || 'La mia tappa';
    toast('Tocca la mappa dove vuoi la tappa');
    if (mob()) sheet('peek');
  };
  $('stayGo').onclick = function () {
    var q = $('stayIn').value.trim(); if (!q) return;
    $('stayInfo').textContent = 'Cerco…';
    geocode(q + ', ' + D.name, D.bounds).then(function (ll) {
      if (!ll) { $('stayInfo').textContent = 'Non trovo questo indirizzo: prova con più dettagli (via, numero, nome hotel).'; return; }
      setStay({ n: q, ll: ll, q: q + ', ' + D.name });
    });
  };
  $('stayMe').onclick = function () {
    if (!navigator.geolocation) { $('stayInfo').textContent = 'Posizione non disponibile.'; return; }
    navigator.geolocation.getCurrentPosition(function (r) {
      var ll = [r.coords.latitude, r.coords.longitude];
      if (!inside(ll, D.bounds)) { $('stayInfo').textContent = 'Ora non sei a ' + D.name + ': scrivi l’indirizzo dell’alloggio.'; return; }
      setStay({ n: 'La mia posizione', ll: ll });
    }, function () { $('stayInfo').textContent = 'Non riesco a leggere la posizione: controlla i permessi.'; });
  };
  $('stayDel').onclick = function () { try { localStorage.removeItem(stayKey()); } catch (e) {} stay = defStay(); reorder(); };

  return { open: open, setBase: setBase, locate: locate, go: go, focus: focus, setMe: setMe, vis: vis, tab: tab, mv: mv, day: day, del: del, add: add, snapshot: snapshot, exportState: exportState, importState: importState };
})();
