// Itinerari nel mondo - BETA 1
// Home = globo 3D. Scegli un punto -> si apre la città più vicina (#madrid).
var VERSION = 'BETA 1';
var MAX_KM = 3000;           // oltre questa distanza non c'è nessun itinerario "vicino"
var CITIES = [], globe;

function km(lat1, lng1, lat2, lng2) {
  var r = Math.PI / 180, dLat = (lat2 - lat1) * r, dLng = (lng2 - lng1) * r;
  var h = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(lat1 * r) * Math.cos(lat2 * r) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return 12742 * Math.asin(Math.sqrt(h));
}
function nearest(lat, lng) {
  var best = null;
  CITIES.forEach(function (c) {
    var d = km(lat, lng, c.lat, c.lng);
    if (!best || d < best.d) best = { c: c, d: d };
  });
  return best;
}
function toast(msg) {
  var t = document.getElementById('toast');
  t.textContent = msg; t.hidden = false;
  clearTimeout(toast.t); toast.t = setTimeout(function () { t.hidden = true; }, 3500);
}
function openCity(c) {
  if (globe) globe.pointOfView({ lat: c.lat, lng: c.lng, altitude: 0.5 }, 900);
  setTimeout(function () { location.hash = c.id; }, globe ? 950 : 0);
}

function initGlobe() {
  if (typeof Globe === 'undefined') return;   // offline senza cache: restano i bottoni delle città
  var el = document.getElementById('globe');
  var img = 'https://unpkg.com/three-globe/example/img/';
  globe = Globe()(el)
    .globeImageUrl(img + 'earth-blue-marble.jpg')
    .bumpImageUrl(img + 'earth-topology.png')
    .backgroundImageUrl(img + 'night-sky.png')
    .pointsData(CITIES).pointLat('lat').pointLng('lng').pointColor(function () { return '#ff5a4d'; }).pointAltitude(0.05).pointRadius(0.7)
    .labelsData(CITIES).labelLat('lat').labelLng('lng').labelText('name').labelSize(1.5).labelDotRadius(0.5).labelColor(function () { return '#ffffff'; })
    .onPointClick(openCity)
    .onLabelClick(openCity)
    .onGlobeClick(function (p) {
      var n = nearest(p.lat, p.lng);
      if (n && n.d <= MAX_KM) openCity(n.c);
      else toast('Nessun itinerario vicino a questo punto. Per ora: ' + CITIES.map(function (c) { return c.name; }).join(', '));
    });
  globe.controls().autoRotate = true;
  globe.controls().autoRotateSpeed = 0.5;
  globe.pointOfView({ lat: 35, lng: 0, altitude: 2.4 });
  function size() { globe.width(window.innerWidth).height(window.innerHeight); }
  size(); window.addEventListener('resize', size);
  // quando tocchi il globo smette di girare da solo
  el.addEventListener('pointerdown', function () { globe.controls().autoRotate = false; });
}

function route() {
  var id = location.hash.slice(1);
  var c = CITIES.filter(function (x) { return x.id === id; })[0];
  document.getElementById('home').hidden = !!c;
  document.getElementById('city').hidden = !c;
  document.title = c ? c.name + ' · Itinerari nel mondo' : 'Itinerari nel mondo';
  if (c) {
    document.getElementById('back').textContent = '← Globo · ' + c.name;
    Cities.open(c);
  } else if (globe) {
    globe.pointOfView({ altitude: 2.4 }, 600);
  }
}

fetch('data/cities.json').then(function (r) { return r.json(); }).then(function (list) {
  CITIES = list;
  var nav = document.getElementById('cities');
  list.forEach(function (c) {
    var b = document.createElement('button');
    b.textContent = c.name + ' · ' + c.country;
    b.onclick = function () { openCity(c); };
    nav.appendChild(b);
  });
  document.getElementById('back').onclick = function () { location.hash = ''; };
  window.addEventListener('hashchange', route);
  initGlobe();
  route();
});
