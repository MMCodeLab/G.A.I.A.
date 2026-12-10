// Mappa di una città: tappe in ordine dall'alloggio, posizione attuale, foto, percorso su Google Maps.
var Cities = (function () {
  var map, layer, meLL, meM, D, stay, id, mk = [];
  var KEY = function () { return 'gaia.stay.' + id; };

  function saved() { try { return JSON.parse(localStorage.getItem(KEY())); } catch (e) { return null; } }
  function save(s) { try { s ? localStorage.setItem(KEY(), JSON.stringify(s)) : localStorage.removeItem(KEY()); } catch (e) {} }
  function inside(ll, b) { return ll[0] >= b[0][0] && ll[0] <= b[1][0] && ll[1] >= b[0][1] && ll[1] <= b[1][1]; }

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

  // ordine delle tappe: parte dall'alloggio, prende sempre la più vicina, poi migliora il giro (2-opt)
  function order(start, pts) {
    var path = [], left = pts.slice(), cur = start;
    while (left.length) {
      var bi = 0, bd = 1e9;
      left.forEach(function (p, i) { var d = km(cur[0], cur[1], p.ll[0], p.ll[1]); if (d < bd) { bd = d; bi = i; } });
      cur = left[bi].ll; path.push(left.splice(bi, 1)[0]);
    }
    function len(a) { var s = 0, c = start; a.forEach(function (p) { s += km(c[0], c[1], p.ll[0], p.ll[1]); c = p.ll; }); return s; }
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

  function popup(p, i) {
    return '<div class="pop"><img alt="">' + (p.g ? '<div class="g">' + esc(p.g) + '</div>' : '') + '<h3>' + esc(p.n) + '</h3><p>' + esc(p.d || '') +
      '</p><p class="t">' + esc(p.t || '') + '</p><button onclick="Cities.go(' + i + ')">🚆 Come ci arrivo da dove sono ora</button><small></small></div>';
  }
  function marker(p, label, i, cls) {
    var m = L.marker(p.ll, { icon: L.divIcon({ className: '', html: '<div class="pin ' + (cls || '') + '">' + label + '</div>', iconSize: [26, 26] }) }).addTo(layer);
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
    layer.clearLayers(); mk = [];
    var near = D.places.filter(function (p) { return !p.far; }), far = D.places.filter(function (p) { return p.far; });
    var start = stay ? stay.ll : D.center, path = order(start, near), c = start, tot = 0, rows = '';
    if (stay) marker(stay, '🏨', -1, 'stay');
    path.forEach(function (p, k) {
      var d = km(c[0], c[1], p.ll[0], p.ll[1]); tot += d; c = p.ll;
      mk[k] = marker(p, k + 1, D.places.indexOf(p));
      rows += '<li><button onclick="Cities.focus(' + k + ')"><span class="pin sm">' + (k + 1) + '</span><span><b>' + esc(p.n) + '</b><small>' +
        (k ? '+' : (stay ? 'dall’alloggio ' : 'dal centro ')) + d.toFixed(1) + ' km</small></span></button></li>';
    });
    far.forEach(function (p, j) {
      var k = path.length + j;
      mk[k] = marker(p, '↗', D.places.indexOf(p), 'far');
      rows += '<li><button onclick="Cities.focus(' + k + ')"><span class="pin sm far">↗</span><span><b>' + esc(p.n) + '</b><small>Gita fuori città</small></span></button></li>';
    });
    $('stops').innerHTML = rows;
    $('total').textContent = 'Percorso: circa ' + tot.toFixed(1) + ' km in linea d’aria. Le strade reali sono più lunghe.';
    $('stayInfo').textContent = stay ? 'Partenza: ' + stay.n : 'Imposta dove alloggi: ordino le tappe partendo da lì.';
    $('stayDel').hidden = !saved();
  }

  function defStay() { var b = D.base; return b ? { n: b.n, ll: b.ll, q: b.q, d: b.d, t: b.t, g: 'Dove alloggi' } : null; }
  function setStay(s) {
    save({ n: s.n, ll: s.ll, q: s.q || null });
    stay = { n: s.n, ll: s.ll, q: s.q || null, g: 'Dove alloggi', d: 'Il tuo alloggio: le tappe sono ordinate partendo da qui.', t: '' };
    render(); map.panTo(s.ll);
  }

  function go(i) {
    var p = i < 0 ? stay : D.places[i];
    var u = 'https://www.google.com/maps/dir/?api=1&travelmode=transit&destination=' + (p.q ? encodeURIComponent(p.q) : p.ll[0] + ',' + p.ll[1]);
    if (!navigator.geolocation) { location.href = u; return; }
    navigator.geolocation.getCurrentPosition(
      function (r) { location.href = u + '&origin=' + r.coords.latitude + ',' + r.coords.longitude; },
      function () { location.href = u; }, { timeout: 8000, enableHighAccuracy: true });
  }
  function focus(k) {
    var m = mk[k]; if (!m) return;
    map.setView(m.getLatLng(), Math.max(map.getZoom(), 15)); m.openPopup();
    if (innerWidth < 700) $('side').classList.add('closed');
  }
  // punto blu 2D: la tua posizione
  function setMe(ll) {
    meLL = ll;
    if (!map) return;
    if (meM) meM.setLatLng(ll);
    else meM = L.circleMarker(ll, { radius: 8, color: '#fff', weight: 3, fillColor: '#2f80ff', fillOpacity: 1, interactive: false }).addTo(map);
  }

  function open(city) {
    id = city.id;
    return fetch(city.data).then(function (r) { return r.json(); }).then(function (d) {
      D = d;
      if (!map) {
        map = L.map('map', { zoomControl: false, maxBoundsViscosity: 1 });
        L.control.zoom({ position: 'bottomright' }).addTo(map);
        L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(map);
        layer = L.layerGroup().addTo(map);
        if (meLL) setMe(meLL);
      }
      var s = saved();
      stay = s ? { n: s.n, ll: s.ll, q: s.q, g: 'Dove alloggi', d: 'Il tuo alloggio: le tappe sono ordinate partendo da qui.', t: '' } : defStay();
      if (!s && D.base && D.base.geo) geocode(D.base.geo).then(function (ll) { if (ll && id === city.id && stay) { stay.ll = ll; render(); } });
      map.setMinZoom(d.minZoom || 11); map.setMaxBounds(d.bounds); map.setView(d.center, d.zoom);
      $('sideTitle').textContent = 'Tappe · ' + d.name;
      $('side').classList.toggle('closed', innerWidth < 700);
      $('stayIn').value = '';
      render();
    });
  }

  $('sideBtn').onclick = function () { $('side').classList.toggle('closed'); };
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
  $('stayDel').onclick = function () { save(null); stay = defStay(); render(); };

  return { open: open, go: go, focus: focus, setMe: setMe };
})();
