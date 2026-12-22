/* BAYT AL-ILM — installation PWA.
   - Enregistre /sw.js (HTTPS ou localhost uniquement).
   - Android / Chrome / Edge / Opera (Windows, macOS, Linux) : utilise beforeinstallprompt.
   - iOS / iPadOS (Safari, Chrome iOS…) et macOS Safari : guide « Partager → Sur l'écran d'accueil / Ajouter au Dock ».
   Usage : n'importe quel élément avec l'attribut data-pwa-install (ex. <button data-pwa-install>Installer l'application</button>)
   ou window.btInstallPWA(). Aucun bouton n'est injecté automatiquement. */
(function () {
  'use strict';
  if (window.__btPwa) return; window.__btPwa = 1;
  var deferred = null;
  var ua = navigator.userAgent || '';
  var isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var isMac = !isIOS && /Macintosh/.test(ua);
  var isSafari = /Safari/.test(ua) && !/Chrome|CriOS|Chromium|Edg|OPR|FxiOS|Firefox|Android/.test(ua);
  var isFirefox = /Firefox|FxiOS/.test(ua);
  function standalone() {
    return (window.matchMedia && (matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: minimal-ui)').matches)) || navigator.standalone === true;
  }

  /* ---------- Service Worker ---------- */
  var secure = location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1';
  var top = (function () { try { return window.self === window.top; } catch (e) { return false; } })();
  if ('serviceWorker' in navigator && secure && top) {
    addEventListener('load', function () {
      navigator.serviceWorker.register('/sw.js', { scope: '/' }).then(function (reg) {
        if (reg && reg.update) setInterval(function () { reg.update().catch(function () {}); }, 60 * 60 * 1000);
      }).catch(function (e) { if (window.console) console.warn('[PWA] service worker non enregistré', e); });
    });
  }

  /* ---------- Boutons ---------- */
  function refresh() {
    var inst = standalone();
    document.querySelectorAll('[data-pwa-install]').forEach(function (b) {
      if (!b.dataset.pwaLabel) b.dataset.pwaLabel = b.textContent.trim() || "Installer l'application";
      if (inst) { b.textContent = 'Application installée'; b.setAttribute('aria-disabled', 'true'); b.classList.add('pwa-done'); }
      else { b.removeAttribute('aria-disabled'); b.classList.remove('pwa-done'); }
      b.hidden = false;
    });
    document.documentElement.classList.toggle('pwa-standalone', inst);
  }
  addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); deferred = e; refresh(); });
  addEventListener('appinstalled', function () { deferred = null; closeGuide(); refresh(); });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', refresh); else refresh();

  /* ---------- Guide ---------- */
  var CSS = '#pwa-guide{position:fixed;inset:0;z-index:2147483000;display:grid;place-items:end center;background:rgba(2,14,38,.62);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);padding:16px;padding-bottom:max(16px,env(safe-area-inset-bottom))}' +
    '@media (min-width:700px){#pwa-guide{place-items:center}}' +
    '#pwa-guide .pg{width:100%;max-width:430px;background:var(--bg2,#0D2440);color:var(--text,#E8EEF2);border:1px solid var(--line2,rgba(232,238,242,.18));border-radius:24px;padding:22px 22px 18px;box-shadow:0 40px 80px -30px rgba(0,0,0,.7);font-family:var(--sans,Inter,system-ui,sans-serif)}' +
    '#pwa-guide .ph{display:flex;align-items:center;gap:12px;margin-bottom:14px}#pwa-guide .ph img{width:46px;height:46px;border-radius:12px}' +
    '#pwa-guide .ph b{display:block;font-size:17px}#pwa-guide .ph span{font-size:13px;color:var(--muted,rgba(232,238,242,.66))}' +
    '#pwa-guide ol{margin:0;padding:0;list-style:none;counter-reset:s}#pwa-guide li{counter-increment:s;display:flex;gap:12px;align-items:flex-start;padding:10px 0;border-top:1px solid var(--line,rgba(232,238,242,.1));font-size:15px;line-height:1.45}' +
    '#pwa-guide li:before{content:counter(s);flex:none;width:26px;height:26px;border-radius:50%;display:grid;place-items:center;background:var(--acc,#C9A45C);color:#0B1E36;font-weight:700;font-size:13px}' +
    '#pwa-guide svg{vertical-align:-4px;color:var(--acc,#C9A45C)}#pwa-guide .pf{display:flex;justify-content:flex-end;margin-top:14px}' +
    '#pwa-guide .pf button{font:inherit;font-weight:600;cursor:pointer;border:0;border-radius:999px;padding:11px 22px;background:var(--btn,#C9A45C);color:var(--btn-t,#0B1E36)}';
  var SHARE = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12M7.5 7.5 12 3l4.5 4.5"/><path d="M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1"/></svg>';
  var PLUS = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path d="M12 8v8M8 12h8"/></svg>';
  function steps() {
    if (isIOS) return {
      t: "Sur l'écran d'accueil",
      s: [
        'Touchez le bouton <b>Partager</b> ' + SHARE + (isSafari ? ' en bas (iPhone) ou en haut à droite (iPad) de Safari.' : ' de votre navigateur (ou ouvrez cette page dans Safari).'),
        'Faites défiler puis touchez <b>Sur l\u2019écran d\u2019accueil</b> ' + PLUS + '.',
        'Touchez <b>Ajouter</b> : l\u2019icône Bayt Al-Ilm apparaît sur votre écran d\u2019accueil.'
      ]
    };
    if (isMac && isSafari) return {
      t: 'Ajouter au Dock',
      s: ['Dans Safari, cliquez sur <b>Partager</b> ' + SHARE + ' (ou le menu <b>Fichier</b>).', 'Choisissez <b>Ajouter au Dock</b>.', 'Cliquez sur <b>Ajouter</b> : Bayt Al-Ilm s\u2019ouvre comme une application.']
    };
    if (isFirefox) return {
      t: 'Installer l\u2019application',
      s: ['Firefox ne permet pas d\u2019installer les applications web sur ordinateur.', 'Ouvrez <b>baytalilm.info</b> dans <b>Chrome</b>, <b>Edge</b> ou <b>Safari</b>.', 'Cliquez ensuite sur <b>Installer l\u2019application</b>.']
    };
    return {
      t: 'Installer l\u2019application',
      s: ['Ouvrez le menu du navigateur (<b>⋮</b> ou <b>…</b>).', 'Choisissez <b>Installer Bayt Al-Ilm</b> / <b>Ajouter à l\u2019écran d\u2019accueil</b> (ou l\u2019icône d\u2019installation dans la barre d\u2019adresse).', 'Confirmez avec <b>Installer</b>.']
    };
  }
  var lastFocus = null;
  function closeGuide() { var g = document.getElementById('pwa-guide'); if (g) g.remove(); if (lastFocus && lastFocus.focus) lastFocus.focus(); }
  function openGuide() {
    closeGuide(); lastFocus = document.activeElement;
    if (!document.getElementById('pwa-guide-css')) { var st = document.createElement('style'); st.id = 'pwa-guide-css'; st.textContent = CSS; document.head.appendChild(st); }
    var k = steps(), g = document.createElement('div');
    g.id = 'pwa-guide'; g.setAttribute('role', 'dialog'); g.setAttribute('aria-modal', 'true'); g.setAttribute('aria-labelledby', 'pwa-guide-t');
    g.innerHTML = '<div class="pg"><div class="ph"><img src="/assets/img/apple-touch-icon.png" alt=""><div><b id="pwa-guide-t">' + k.t + '</b><span>BAYT AL-ILM · <bdi lang="ar">بيت العلم</bdi></span></div></div><ol>' +
      k.s.map(function (x) { return '<li><span>' + x + '</span></li>'; }).join('') + '</ol><div class="pf"><button type="button" data-pwa-close>J\u2019ai compris</button></div></div>';
    g.addEventListener('click', function (e) { if (e.target === g || e.target.closest('[data-pwa-close]')) closeGuide(); });
    document.body.appendChild(g);
    var b = g.querySelector('[data-pwa-close]'); if (b) b.focus();
  }
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeGuide(); });

  window.btPwaRefresh = refresh;
  window.btInstallPWA = function () {
    if (standalone()) return Promise.resolve('installed');
    if (deferred) {
      var d = deferred; deferred = null;
      d.prompt();
      return d.userChoice.then(function (c) { refresh(); return c && c.outcome; }).catch(function () { return 'error'; });
    }
    openGuide();
    return Promise.resolve('guide');
  };
  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest && e.target.closest('[data-pwa-install]');
    if (!b) return; e.preventDefault();
    if (b.getAttribute('aria-disabled') === 'true') return;
    window.btInstallPWA();
  });
})();
