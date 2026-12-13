// Impostazioni di G.A.I.A. e piccole funzioni usate da tutti i file.
var GAIA = {
  version: 'BETA 4',
  feedbackEmail: ''   // scrivi qui la tua email per ricevere i feedback anche via email
};
var DAYCOL = ['#e4572e', '#2e86e4', '#2a9d5c', '#7b4fd1', '#e0a100', '#d6336c', '#0ca678'];
var ICONS = {
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z"/>',
  medal: '<circle cx="12" cy="9" r="5.5"/><path d="M8.5 13.5L7 21l5-2.5 5 2.5-1.5-7.5"/>',
  sliders: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  locate: '<path d="M20 4L4 11l7 2 2 7z"/>',
  layers: '<path d="M12 3l9 5-9 5-9-5 9-5z"/><path d="M3 13l9 5 9-5"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13"/><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/>',
  'chev-l': '<path d="M15 5l-7 7 7 7"/>', 'chev-r': '<path d="M9 5l7 7-7 7"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>',
  share: '<path d="M12 15V3M8 7l4-4 4 4"/><path d="M5 11v9h14v-9"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>', up: '<path d="M12 19V5M6 11l6-6 6 6"/>', down: '<path d="M12 5v14M6 13l6 6 6-6"/>',
  checkon: '<circle cx="12" cy="12" r="9" fill="currentColor" stroke="none"/><path d="M8 12.5l3 3 5-6" stroke="#fff"/>', checkoff: '<circle cx="12" cy="12" r="9"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  shield: '<path d="M12 3l8 3v6c0 4.5-3.2 8.3-8 9-4.8-.7-8-4.5-8-9V6l8-3z"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
  map: '<path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14"/>',
  file: '<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  route: '<path d="M6 3v12a3 3 0 0 0 3 3h9"/><path d="M15 15l3 3-3 3"/><circle cx="6" cy="3.5" r="1.5"/>',
  chat: '<path d="M4 5h16v11H9l-5 4V5z"/>', home: '<path d="M4 11l8-7 8 7v9H4z"/>',
  pin: '<path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>'
};
function ic(n) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[n] || '') + '</svg>'; }
var $ = function (i) { return document.getElementById(i); };
function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
function km(lat1, lng1, lat2, lng2) {
  var r = Math.PI / 180, a = (lat2 - lat1) * r, b = (lng2 - lng1) * r;
  var h = Math.sin(a / 2) * Math.sin(a / 2) + Math.cos(lat1 * r) * Math.cos(lat2 * r) * Math.sin(b / 2) * Math.sin(b / 2);
  return 12742 * Math.asin(Math.sqrt(h));
}
function jget(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
function jset(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
