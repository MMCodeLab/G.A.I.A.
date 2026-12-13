// G.A.I.A. - globo 3D, elenco itinerari, introduzione, impostazioni, posizione
var CITIES = [], globe, cur = null, me = null, idleT, busy = false, MAX_KM = 3000, geoId = null;
var MAPS = [['std', 'Standard'], ['relief', 'Rilievo'], ['sat', 'Satellite'], ['light', 'Chiara'], ['dark', 'Scura']];

function hydrate() { [].forEach.call(document.querySelectorAll('[data-ic]'), function (e) { e.innerHTML = ic(e.getAttribute('data-ic')); }); }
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
    { lat: me.lat, lng: me.lng, r: 1, c: '#0a84ff', alt: 0.0009 }] : []);
}
function openCity(c) {
  if (busy) return; busy = true;
  if (globe) { idle(false); globe.pointOfView({ lat: c.lat, lng: c.lng, altitude: 0.3 }, 1700); }
  setTimeout(function () { location.hash = c.id; busy = false; }, globe ? 1300 : 0);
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
      else toast('Nessun itinerario vicino a questo punto');
    });
  var ctl = globe.controls(); ctl.autoRotate = true; ctl.autoRotateSpeed = 0.7;
  function size() { globe.width(el.clientWidth).height(el.clientHeight); }
  size(); window.addEventListener('resize', size);
  globe.pointOfView({ lat: 20, lng: -60, altitude: 7 });
  setTimeout(function () { globe.pointOfView({ lat: 38, lng: 5, altitude: 2.4 }, 3200); }, 150);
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
  document.body.classList.toggle('incity', !!c);
  $('maps').hidden = true;
  if (c) {
    cur = c;
    document.title = c.name + ' · G.A.I.A.';
    Cities.open(c);
    $('home').classList.add('off'); $('city').classList.remove('off');
  } else {
    document.title = 'G.A.I.A.';
    // uscita: il globo riparte da sopra la città e si allontana
    if (globe && cur) globe.pointOfView({ lat: cur.lat, lng: cur.lng, altitude: 0.3 }, 0);
    $('city').classList.add('off'); $('home').classList.remove('off');
    if (globe) setTimeout(function () { globe.pointOfView({ altitude: 2.4 }, 2200); idle(true); }, 350);
    cur = null;
  }
}

function buildList() {
  $('items').innerHTML = '';
  CITIES.forEach(function (c, i) {
    var b = document.createElement('button'); b.className = 'item'; b.style.animationDelay = (250 + i * 50) + 'ms';
    b.innerHTML = '<span class="fl">' + c.flag + '</span><span class="t"><b>' + esc(c.name) + '</b><small>' + esc(c.country) + '</small></span>' + ic('chev-r');
    b.onclick = function () { openCity(c); };
    $('items').appendChild(b);
  });
}

/* ---------- posizione: la chiedo una volta; se accetti non te la richiedo più ---------- */
var Geo = {
  on: false,
  start: function () {
    if (Geo.on || !navigator.geolocation) return;
    Geo.on = true; jset('gaia.geo', 'yes'); $('loc').classList.add('on'); $('geoCard').hidden = true;
    geoId = navigator.geolocation.watchPosition(function (p) {
      me = { lat: p.coords.latitude, lng: p.coords.longitude }; updateMe(); Cities.setMe([me.lat, me.lng]); geoText();
    }, function (e) {
      if (e.code === 1) { Geo.stop(); jset('gaia.geo', 'no'); toast('Posizione non attiva: riattivala dalle impostazioni di Safari'); }
    }, { enableHighAccuracy: true, maximumAge: 15000 });
    geoText();
  },
  stop: function () {
    if (geoId != null) navigator.geolocation.clearWatch(geoId);
    geoId = null; Geo.on = false; me = null; $('loc').classList.remove('on'); updateMe(); geoText();
  },
  init: function () {
    if (!navigator.geolocation) return;
    var g = jget('gaia.geo', null);
    function decide(state) {
      if (state === 'granted') Geo.start();            // già concessa: parte senza chiedere
      else if (state !== 'denied' && g === 'no') $('geoCard').hidden = false;   // avevi detto no: te lo richiedo
      // se avevi detto sì ma il telefono richiede il permesso a ogni apertura (iPhone), non lo chiedo da solo: usa il pulsante in alto
    }
    if (navigator.permissions && navigator.permissions.query) navigator.permissions.query({ name: 'geolocation' }).then(function (r) { decide(r.state); }, function () { decide('prompt'); });
    else decide('prompt');
  }
};
function geoText() { var e = $('geoVal'); if (e) e.textContent = Geo.on ? 'Attiva' : 'Non attiva'; }

/* ---------- introduzione e consenso (solo alla prima apertura) ---------- */
function introStep(i) {
  [].forEach.call(document.querySelectorAll('#intro .step'), function (s, k) { s.hidden = k !== i; });
  [].forEach.call(document.querySelectorAll('#intro .dots i'), function (d, k) { d.classList.toggle('on', k === i); });
}
function introOpen() { introStep(0); $('intro').hidden = false; }
function introDone() { jset('gaia.intro', '4'); $('intro').hidden = true; }

/* ---------- impostazioni ---------- */
var TITLES = { pMain: 'Impostazioni', pVer: 'Versione', pPriv: 'Privacy', pCook: 'Cookie' };
function showPane(id) {
  ['pMain', 'pVer', 'pPriv', 'pCook'].forEach(function (p) { $(p).hidden = p !== id; });
  $('setT').textContent = TITLES[id]; $('setBack').hidden = id === 'pMain'; geoText();
}
function openSettings(p) { $('settings').hidden = false; showPane(p || 'pMain'); }
function buildSettings() {
  $('ver').textContent = GAIA.version; $('verVal').textContent = GAIA.version;
  $('about').textContent = 'G.A.I.A. · Global Atlas of Itineraries and Adventures · ' + GAIA.version + ' · mappe © OpenStreetMap · foto da Wikipedia';
  $('setMap').innerHTML = MAPS.map(function (m) { return '<option value="' + m[0] + '">' + m[1] + '</option>'; }).join('');
  $('setMap').value = jget('gaia.base', 'std');
  $('setMap').onchange = function () { Cities.setBase(this.value); };
  $('ver').onclick = function () { openSettings('pVer'); };
  $('gear').onclick = function () { openSettings(); };
  $('cVer').onclick = function () { showPane('pVer'); };
  $('cPriv').onclick = function () { showPane('pPriv'); };
  $('cCook').onclick = function () { showPane('pCook'); };
  $('cIntro').onclick = function () { $('settings').hidden = true; introOpen(); };
  $('setBack').onclick = function () { showPane('pMain'); };
  $('cGeo').onclick = function () { if (Geo.on) { Geo.stop(); jset('gaia.geo', 'no'); } else Geo.start(); };
  $('wipe').onclick = function () {
    if (!confirm('Cancellare itinerari, tappe visitate e preferenze da questo dispositivo?')) return;
    try { Object.keys(localStorage).filter(function (k) { return k.indexOf('gaia.') === 0; }).forEach(function (k) { localStorage.removeItem(k); }); } catch (e) {}
    location.reload();
  };
  fetch('versions.json').then(function (r) { return r.json(); }).then(function (list) {
    $('vers').innerHTML = '';
    list.forEach(function (v) {
      var b = document.createElement('button'); b.className = 'cell' + (v.path === './' ? ' on' : '');
      b.innerHTML = '<span><b>' + esc(v.name) + '</b><br><small class="foot" style="margin:0">' + esc(v.note || '') + '</small></span>' + (v.path === './' ? ic('checkon') : ic('chev-r'));
      b.onclick = function () { if (v.path === './') $('settings').hidden = true; else location.href = v.path; };
      $('vers').appendChild(b);
    });
  }).catch(function () { $('vers').innerHTML = '<div class="cell">Elenco versioni non disponibile</div>'; });
  $('fbMail').hidden = !GAIA.feedbackEmail;
  $('fbGit').onclick = function () {
    var t = $('fb').value.trim(); if (!t) { toast('Scrivi prima il tuo feedback'); return; }
    var m = location.hostname.match(/^(.+)\.github\.io$/), repo = location.pathname.split('/')[1];
    if (!m || !repo) { toast('Il feedback su GitHub funziona dal sito pubblicato'); return; }
    window.open('https://github.com/' + m[1] + '/' + repo + '/issues/new?title=' + encodeURIComponent('Feedback G.A.I.A. ' + GAIA.version) +
      '&body=' + encodeURIComponent(t + '\n\nVersione: ' + GAIA.version), '_blank');
  };
  $('fbMail').onclick = function () {
    var t = $('fb').value.trim(); if (!t) { toast('Scrivi prima il tuo feedback'); return; }
    location.href = 'mailto:' + GAIA.feedbackEmail + '?subject=' + encodeURIComponent('Feedback G.A.I.A. ' + GAIA.version) + '&body=' + encodeURIComponent(t);
  };
}

fetch('data/cities.json').then(function (r) { return r.json(); }).then(function (list) {
  CITIES = list;
  hydrate(); buildList(); buildSettings();
  $('back').onclick = function () { location.hash = ''; };
  $('tabGlobe').onclick = function () { if (location.hash) location.hash = ''; };
  $('loc').onclick = function () {
    if (!Geo.on) { Geo.start(); return; }
    if (document.body.classList.contains('incity')) Cities.locate();
    else if (globe && me) { idle(false); globe.pointOfView({ lat: me.lat, lng: me.lng, altitude: 1.6 }, 1200); idle(true); }
  };
  $('gcYes').onclick = function () { Geo.start(); };
  $('gcNo').onclick = function () { $('geoCard').hidden = true; };
  $('in1').onclick = function () { introStep(1); };
  $('in2').onclick = function () { jset('gaia.consent', new Date().toISOString()); introStep(2); };
  $('inPriv').onclick = function () { openSettings('pPriv'); };
  $('inGeoYes').onclick = function () { introDone(); Geo.start(); };
  $('inGeoNo').onclick = function () { jset('gaia.geo', 'no'); introDone(); };
  window.addEventListener('hashchange', route);
  initGlobe(); route(); geoText();
  if (jget('gaia.intro', null) !== '4') introOpen(); else Geo.init();
});
