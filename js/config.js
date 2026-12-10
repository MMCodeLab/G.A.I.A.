// Impostazioni di Gaia e piccole funzioni usate da tutti i file.
var GAIA = {
  version: 'BETA 3',
  feedbackEmail: ''   // scrivi qui la tua email per ricevere i feedback anche via email
};
var DAYCOL = ['#e4572e', '#2e86e4', '#2a9d5c', '#7b4fd1', '#e0a100', '#d6336c', '#0ca678'];
var $ = function (i) { return document.getElementById(i); };
function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
function km(lat1, lng1, lat2, lng2) {
  var r = Math.PI / 180, a = (lat2 - lat1) * r, b = (lng2 - lng1) * r;
  var h = Math.sin(a / 2) * Math.sin(a / 2) + Math.cos(lat1 * r) * Math.cos(lat2 * r) * Math.sin(b / 2) * Math.sin(b / 2);
  return 12742 * Math.asin(Math.sqrt(h));
}
function jget(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
function jset(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
