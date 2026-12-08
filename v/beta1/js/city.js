// Mappa di una città: punti, foto da Wikipedia, bottone "come ci arrivo".
var Cities = (function () {
  var map, layer, ALL = [];

  function photo(p) {
    if (p.img) return Promise.resolve(p.img);
    if (p._img !== undefined) return Promise.resolve(p._img);
    if (!p.w) return Promise.resolve('');
    return fetch('https://en.wikipedia.org/w/api.php?action=query&generator=search&gsrlimit=1&prop=pageimages&piprop=thumbnail&pithumbsize=500&format=json&origin=*&gsrsearch=' + encodeURIComponent(p.w))
      .then(function (r) { return r.json(); })
      .then(function (j) {
        var pg = j.query && Object.values(j.query.pages)[0];
        return (p._img = (pg && pg.thumbnail && pg.thumbnail.source) || '');
      })
      .catch(function () { return ''; });
  }

  function geocode(q) {
    return fetch('https://nominatim.openstreetmap.org/search?format=json&limit=1&q=' + encodeURIComponent(q))
      .then(function (r) { return r.json(); })
      .then(function (j) { return j[0] ? [+j[0].lat, +j[0].lon] : null; })
      .catch(function () { return null; });
  }

  function popupHtml(p, i) {
    var g = p.g ? '<div class="g">' + p.g + '</div>' : '';
    return '<div class="pop"><img alt="' + p.n + '">' + g + '<h3>' + p.n + '</h3><p>' + p.d + '</p><p class="t">' + p.t +
      '</p><button onclick="Cities.go(' + i + ')">🚆 Come ci arrivo da dove sono ora</button><small></small></div>';
  }

  // apre Google Maps con il percorso in mezzi pubblici dalla tua posizione
  function go(i) {
    var p = ALL[i];
    var u = 'https://www.google.com/maps/dir/?api=1&travelmode=transit&destination=' + (p.q ? encodeURIComponent(p.q) : p.ll[0] + ',' + p.ll[1]);
    if (!navigator.geolocation) { location.href = u; return; }
    navigator.geolocation.getCurrentPosition(
      function (r) { location.href = u + '&origin=' + r.coords.latitude + ',' + r.coords.longitude; },
      function () { location.href = u; },
      { timeout: 8000, enableHighAccuracy: true });
  }

  function addPoint(p, i) {
    function put(ll) {
      p.ll = ll;
      var m = L.circleMarker(ll, { radius: p.base ? 11 : 9, color: '#fff', weight: 2, fillColor: p.base ? '#7b4fd1' : '#c8372d', fillOpacity: 1 }).addTo(layer);
      m.bindPopup(popupHtml(p, i), { maxWidth: 260, autoPanPadding: [20, 20] });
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
    if (p.ll) {
      var m = put(p.ll);
      if (p.geo) geocode(p.geo).then(function (ll) { if (ll) { p.ll = ll; m.setLatLng(ll); } });
    } else {
      geocode(p.q || p.n).then(function (ll) { if (ll) put(ll); });
    }
  }

  function open(city) {
    return fetch(city.data).then(function (r) { return r.json(); }).then(function (d) {
      if (!map) {
        map = L.map('map', { zoomControl: false, maxBoundsViscosity: 1 });
        L.control.zoom({ position: 'bottomright' }).addTo(map);
        L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(map);
        layer = L.layerGroup().addTo(map);
      }
      layer.clearLayers();
      map.invalidateSize();
      map.setMinZoom(d.minZoom || 11);
      map.setMaxBounds(d.bounds);
      map.setView(d.center, d.zoom);
      ALL = [];
      if (d.base) { d.base.base = true; ALL.push(d.base); }
      ALL = ALL.concat(d.places);
      ALL.forEach(addPoint);
    });
  }

  return { open: open, go: go };
})();
