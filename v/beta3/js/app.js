// Gaia - globo 3D, elenco itinerari, impostazioni
var CITIES = [], globe, cur = null, me = null, idleT, busy = false, MAX_KM = 3000;

function nearest(lat, lng) {
  var best = null;
  CITIES.forEach(function (c) { var d = km(lat, lng, c.lat, c.lng); if (!best || d < best.d) best = { c: c, d: d }; });
  return best;
}
function toast(msg) {
  var t = $('toast'); t.textContent = msg; t.hidden = false;
  clearTimeout(toast.t); toast.t = setTimeout(function () { t.hidden = true; }, 3500);
}
// il globo gira da solo; se lo tocchi si ferma e dopo 2,5 secondi riparte
function idle(on) {
  if (!globe) return;
  clearTimeout(idleT);
  if (on) idleT = setTimeout(function () { globe.controls().autoRotate = true; }, 2500);
  else globe.controls().autoRotate = false;
}
// unico puntino sul globo: la tua posizione (disco piatto, blu con bordo bianco)
function updateMe() {
  if (!globe) return;
  globe.pointsData(me ? [
    { lat: me.lat, lng: me.lng, r: 1.5, c: '#ffffff', alt: 0.0004 },
    { lat: me.lat, lng: me.lng, r: 1, c: '#2f80ff', alt: 0.0009 }] : []);
}
function watchMe() {
  if (!navigator.geolocation) return;
  navigator.geolocation.watchPosition(function (p) {
    me = { lat: p.coords.latitude, lng: p.coords.longitude };
    updateMe(); Cities.setMe([me.lat, me.lng]);
  }, function () {}, { enableHighAccuracy: true, maximumAge: 15000 });
}
function openCity(c) {
  if (busy) return; busy = true;
  if (globe) { idle(false); globe.pointOfView({ lat: c.lat, lng: c.lng, altitude: 0.35 }, 1500); }
  setTimeout(function () { location.hash = c.id; busy = false; }, globe ? 1200 : 0);
}

function initGlobe() {
  if (typeof Globe === 'undefined') return;   // senza internet né cache restano i pulsanti dell'elenco
  var el = $('globe'), img = 'https://unpkg.com/three-globe/example/img/';
  globe = Globe()(el)
    .globeImageUrl(img + 'earth-blue-marble.jpg')
    .bumpImageUrl(img + 'earth-topology.png')
    .backgroundImageUrl(img + 'night-sky.png')
    .pointLat('lat').pointLng('lng').pointColor('c').pointAltitude('alt').pointRadius('r')
    .onGlobeClick(function (p) {
      var n = nearest(p.lat, p.lng);
      if (n && n.d <= MAX_KM) openCity(n.c);
      else toast('Nessun itinerario vicino a questo punto. Per ora: ' + CITIES.map(function (c) { return c.name; }).join(', '));
    });
  var ctl = globe.controls(); ctl.autoRotate = true; ctl.autoRotateSpeed = 0.7;
  function size() { globe.width(el.clientWidth).height(el.clientHeight); }
  size(); window.addEventListener('resize', size);
  // entrata: il globo arriva da lontano e si ferma sull'Europa
  globe.pointOfView({ lat: 20, lng: -60, altitude: 7 });
  setTimeout(function () { globe.pointOfView({ lat: 38, lng: 5, altitude: 2.4 }, 3000); }, 150);
  el.addEventListener('pointerdown', function () { idle(false); });
  el.addEventListener('pointerup', function () { idle(true); });
  el.addEventListener('pointercancel', function () { idle(true); });
  el.addEventListener('wheel', function () { idle(false); idle(true); }, { passive: true });
  updateMe();
}

function route() {
  var raw = location.hash.slice(1), id = raw.split('~')[0], st = raw.split('~')[1];
  if (st) { Cities.importState(id, st); history.replaceState(null, '', location.pathname + '#' + id); toast('Itinerario ricevuto'); }
  var c = CITIES.filter(function (x) { return x.id === id; })[0];
  if (c) {
    cur = c;
    $('back').textContent = '← Globo · ' + c.name;
    document.title = c.name + ' · Gaia';
    Cities.open(c);
    $('home').classList.add('off'); $('city').classList.remove('off');
  } else {
    document.title = 'Gaia';
    // uscita: il globo riparte da sopra la città e si allontana
    if (globe && cur) globe.pointOfView({ lat: cur.lat, lng: cur.lng, altitude: 0.35 }, 0);
    $('city').classList.add('off'); $('home').classList.remove('off');
    if (globe) setTimeout(function () { globe.pointOfView({ altitude: 2.4 }, 2000); idle(true); }, 400);
    cur = null;
  }
}

function buildList() {
  $('items').innerHTML = '';
  CITIES.forEach(function (c) {
    var b = document.createElement('button'); b.className = 'item';
    b.innerHTML = '<span class="fl">' + c.flag + '</span><span><b>' + esc(c.name) + '</b><small>' + esc(c.country) + '</small></span>';
    b.onclick = function () { openCity(c); };
    $('items').appendChild(b);
  });
}

// impostazioni: versioni e feedback
function settings(open) { $('settings').hidden = !open; }
function buildSettings() {
  $('ver').textContent = GAIA.version;
  $('about').textContent = 'Gaia ' + GAIA.version + ' · mappe © OpenStreetMap · foto da Wikipedia';
  $('ver').onclick = $('gear').onclick = function () { settings(true); };
  $('close').onclick = function () { settings(false); };
  $('settings').onclick = function (e) { if (e.target === this) settings(false); };
  fetch('versions.json').then(function (r) { return r.json(); }).then(function (list) {
    $('vers').innerHTML = '';
    list.forEach(function (v) {
      var b = document.createElement('button'); b.className = 'vbtn';
      b.innerHTML = esc(v.name) + (v.path === './' ? ' · attuale' : '') + '<small>' + esc(v.note || '') + '</small>';
      b.onclick = function () { if (v.path === './') settings(false); else location.href = v.path; };
      $('vers').appendChild(b);
    });
  }).catch(function () { $('vers').textContent = 'Elenco versioni non disponibile.'; });
  $('fbMail').hidden = !GAIA.feedbackEmail;
  $('fbGit').onclick = function () {
    var t = $('fb').value.trim(); if (!t) { toast('Scrivi prima il tuo feedback'); return; }
    var m = location.hostname.match(/^(.+)\.github\.io$/), repo = location.pathname.split('/')[1];
    if (!m || !repo) { toast('Il feedback su GitHub funziona dal sito pubblicato'); return; }
    window.open('https://github.com/' + m[1] + '/' + repo + '/issues/new?title=' + encodeURIComponent('Feedback Gaia ' + GAIA.version) +
      '&body=' + encodeURIComponent(t + '\n\nVersione: ' + GAIA.version), '_blank');
  };
  $('fbMail').onclick = function () {
    var t = $('fb').value.trim(); if (!t) { toast('Scrivi prima il tuo feedback'); return; }
    location.href = 'mailto:' + GAIA.feedbackEmail + '?subject=' + encodeURIComponent('Feedback Gaia ' + GAIA.version) + '&body=' + encodeURIComponent(t);
  };
}

fetch('data/cities.json').then(function (r) { return r.json(); }).then(function (list) {
  CITIES = list;
  buildList(); buildSettings();
  $('back').onclick = function () { location.hash = ''; };
  window.addEventListener('hashchange', route);
  initGlobe(); route(); watchMe();
});
