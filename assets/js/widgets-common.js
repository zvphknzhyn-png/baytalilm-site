/* BAYT AL-ILM — socle commun des mini-widgets (thème jour/nuit du site, mode intégré, ville sauvegardée). */
(function () {
  'use strict';
  var q = new URLSearchParams(location.search), root = document.documentElement;
  var embedded = q.get('embed') === '1' || (function () { try { return window.self !== window.top; } catch (e) { return true; } })();
  function theme() { var t = q.get('theme'); if (t !== 'light' && t !== 'dark') { try { t = localStorage.getItem('bt-theme'); } catch (e) {} } return t === 'light' ? 'light' : 'dark'; }
  root.setAttribute('data-theme', theme());
  if (embedded) root.classList.add('wg-embed');
  if (q.get('bg') === '0') root.classList.add('wg-clear');
  addEventListener('storage', function (e) { if (e.key === 'bt-theme' && !q.get('theme')) root.setAttribute('data-theme', theme()); if (e.key === CITYK && window.WG && WG.onCity) WG.onCity(WG.city()); });
  var CITYK = 'bt-pwa-city';
  var DEF = { name: 'Paris', lat: 48.8566, lng: 2.3522, tz: 'Europe/Paris' };
  var CITIES = { 'Paris': [48.8566, 2.3522, 'Europe/Paris'], 'Lyon': [45.764, 4.8357, 'Europe/Paris'], 'Marseille': [43.2965, 5.3698, 'Europe/Paris'], 'Bruxelles': [50.8503, 4.3517, 'Europe/Brussels'], 'Alger': [36.7538, 3.0588, 'Africa/Algiers'], 'Casablanca': [33.5731, -7.5898, 'Africa/Casablanca'], 'Médine': [24.4686, 39.6142, 'Asia/Riyadh'], 'Brest': [48.3904, -4.4861, 'Europe/Paris'] };
  window.WG = {
    q: q, embedded: embedded, CITIES: CITIES,
    $: function (s, r) { return (r || document).querySelector(s); },
    setTheme: function (t) { root.setAttribute('data-theme', t); try { localStorage.setItem('bt-theme', t); } catch (e) {} },
    toggleTheme: function () { WG.setTheme(root.getAttribute('data-theme') === 'light' ? 'dark' : 'light'); },
    /* ville : paramètre ?city=, ?lat=&lng=, sinon ville sauvegardée, sinon Paris */
    city: function () {
      var lat = parseFloat(q.get('lat')), lng = parseFloat(q.get('lng'));
      if (isFinite(lat) && isFinite(lng)) return { name: q.get('city') || 'Position', lat: lat, lng: lng, tz: q.get('tz') || '' };
      var c = q.get('city'); if (c && CITIES[c]) return { name: c, lat: CITIES[c][0], lng: CITIES[c][1], tz: CITIES[c][2] };
      try { var s = JSON.parse(localStorage.getItem(CITYK) || 'null'); if (s && isFinite(s.lat) && isFinite(s.lng)) return s; } catch (e) {}
      return DEF;
    },
    saveCity: function (c) { try { localStorage.setItem(CITYK, JSON.stringify({ name: c.name, lat: +c.lat, lng: +c.lng, tz: c.tz || '' })); } catch (e) {} },
    geocode: function (name) {
      if (CITIES[name]) return Promise.resolve({ name: name, lat: CITIES[name][0], lng: CITIES[name][1], tz: CITIES[name][2] });
      return fetch('https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&accept-language=fr&addressdetails=1&q=' + encodeURIComponent(name))
        .then(function (r) { return r.json(); })
        .then(function (j) { if (!j.length) return null; var a = j[0].address || {}; return { name: a.city || a.town || a.village || a.municipality || j[0].name || name, lat: +j[0].lat, lng: +j[0].lon, tz: '' }; })
        .catch(function () { return null; });
    },
    locate: function () {
      return new Promise(function (ok, ko) {
        if (!navigator.geolocation) return ko(new Error('nogeo'));
        navigator.geolocation.getCurrentPosition(function (p) { ok({ name: 'Ma position', lat: p.coords.latitude, lng: p.coords.longitude, tz: '' }); }, ko, { timeout: 12000, maximumAge: 600000 });
      });
    },
    /* formulaire ville commun : <form class="wg-city"><input><button type=button data-geo></form> */
    bindCity: function (form, cb) {
      if (!form) return;
      var inp = form.querySelector('input'), msg = form.querySelector('.wg-msg');
      var say = function (t) { if (msg) msg.textContent = t || ''; };
      form.addEventListener('submit', function (e) {
        e.preventDefault(); var v = inp.value.trim(); if (!v) return; say('Recherche…');
        WG.geocode(v).then(function (c) { if (!c) { say('Ville introuvable (ex. « Brest, France »).'); return; } say(''); inp.value = ''; inp.blur(); WG.saveCity(c); cb(c); });
      });
      var g = form.querySelector('[data-geo]');
      if (g) g.addEventListener('click', function () { say('Localisation…'); WG.locate().then(function (c) { say(''); WG.saveCity(c); cb(c); }, function () { say('Localisation refusée : saisissez une ville.'); }); });
    }
  };
})();

;(function(){if(window.__btUiMotionLoader)return;window.__btUiMotionLoader=1;var cs=document.currentScript,q=(cs&&cs.src&&cs.src.indexOf('?')>-1)?cs.src.slice(cs.src.indexOf('?')):'';var s=document.createElement('script');s.src='assets/js/ui-motion.js'+q;s.defer=true;(document.head||document.documentElement).appendChild(s);})();

/* § ANIM-OUVERTURE : charge assets/js/anim-ouverture.js (animations d'ouverture/fermeture des fenêtres, menus, tiroirs, toasts) */
(function(){if(window.__btAnimOuverture||document.querySelector('script[data-ao]'))return;var s=document.currentScript,src=s&&s.src?s.src.replace(/js\/[^\/]*$/,'js/anim-ouverture.js?v=20261222i'):'assets/js/anim-ouverture.js?v=20261222i';var n=document.createElement('script');n.src=src;n.setAttribute('data-ao','');(document.head||document.documentElement).appendChild(n)})();
