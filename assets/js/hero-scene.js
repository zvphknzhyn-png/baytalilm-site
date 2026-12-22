/* BAYT AL-ILM — arrière-plan vidéo cinéma photoréaliste (accueil, #bt-bg).
   3 boucles fluides : jour, coucher (thème clair selon l'heure) et nuit (thème sombre).
   Respecte prefers-reduced-motion et met en pause lorsque l'onglet est masqué. */
(function () {
  'use strict';

  var BASE = 'assets/video/';
  var VARIANTS = {
    jour:    { mp4: BASE + 'bg-jour.mp4',    poster: BASE + 'bg-jour.webp' },
    coucher: { mp4: BASE + 'bg-coucher.mp4', poster: BASE + 'bg-coucher.webp' },
    nuit:    { mp4: BASE + 'bg-nuit.mp4',    poster: BASE + 'bg-nuit.webp' }
  };

  function isLightTheme() {
    var r = document.documentElement.getAttribute('data-theme');
    if (r === 'light') return true;
    if (r === 'dark') return false;
    var b = document.body && document.body.getAttribute('data-theme');
    return b === 'light';
  }

  function pickVariant() {
    if (!isLightTheme()) return 'nuit';
    var h = new Date().getHours();
    if ((h >= 5 && h < 7) || (h >= 17 && h < 20)) return 'coucher';
    return 'jour';
  }

  function getScrim(variant) {
    if (variant === 'nuit') {
      return 'linear-gradient(180deg, rgba(6,16,32,0.44) 0%, rgba(6,16,32,0.14) 36%, rgba(6,16,32,0.18) 70%, rgba(6,16,32,0.54) 100%)';
    }
    if (variant === 'coucher') {
      return 'radial-gradient(ellipse 68% 42% at 50% 44%, rgba(252,248,242,0.66) 0%, rgba(252,248,242,0.34) 56%, rgba(252,248,242,0) 100%), linear-gradient(180deg, rgba(250,246,240,0.64) 0%, rgba(250,246,240,0.36) 38%, rgba(250,246,240,0.08) 68%, rgba(250,246,240,0.20) 100%)';
    }
    return 'radial-gradient(ellipse 68% 42% at 50% 44%, rgba(247,250,253,0.70) 0%, rgba(247,250,253,0.38) 56%, rgba(247,250,253,0) 100%), linear-gradient(180deg, rgba(245,248,252,0.66) 0%, rgba(245,248,252,0.38) 38%, rgba(245,248,252,0.08) 68%, rgba(245,248,252,0.18) 100%)';
  }

  function mountVideoBg(host) {
    var dead = false;
    var reduceMQ = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
    var reduce = !!(reduceMQ && reduceMQ.matches);

    // Masquer les anciens canvas s'il y en a dans #bt-bg
    var oldCanvases = host.querySelectorAll('canvas');
    for (var i = 0; i < oldCanvases.length; i++) {
      oldCanvases[i].style.display = 'none';
    }

    // Nettoyer un éventuel précédent montage
    var prev = host.querySelector('.bt-photo-bg');
    if (prev) prev.remove();

    var wrap = document.createElement('div');
    wrap.className = 'bt-photo-bg';
    wrap.setAttribute('aria-hidden', 'true');
    wrap.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;overflow:hidden;pointer-events:none;';

    var posterImg = document.createElement('img');
    posterImg.alt = '';
    posterImg.decoding = 'async';
    posterImg.fetchPriority = 'high';
    posterImg.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center 55%;display:block;pointer-events:none;';
    wrap.appendChild(posterImg);

    var video = null;
    if (!reduce) {
      video = document.createElement('video');
      video.autoplay = true;
      video.muted = true;
      video.defaultMuted = true;
      video.loop = true;
      video.playsInline = true;
      video.preload = 'auto';
      video.setAttribute('autoplay', '');
      video.setAttribute('muted', '');
      video.setAttribute('loop', '');
      video.setAttribute('playsinline', '');
      video.setAttribute('webkit-playsinline', '');
      video.setAttribute('aria-hidden', 'true');
      video.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center 55%;display:block;pointer-events:none;opacity:0;transition:opacity 0.45s ease;';
      video.addEventListener('loadeddata', function () {
        if (!dead && video) video.style.opacity = '1';
      });
      video.addEventListener('playing', function () {
        if (!dead && video) video.style.opacity = '1';
      });
      wrap.appendChild(video);
    }

    var scrim = document.createElement('div');
    scrim.className = 'bt-photo-scrim';
    scrim.style.cssText = 'position:absolute;inset:0;pointer-events:none;transition:background 0.35s ease;';
    wrap.appendChild(scrim);

    host.insertBefore(wrap, host.firstChild);

    var currentVariant = null;

    function safePlay() {
      if (!video || dead || document.hidden || reduce) return;
      try {
        var p = video.play();
        if (p && typeof p.catch === 'function') p.catch(function () {});
      } catch (e) {}
    }

    function applyVariant(force) {
      if (dead) return;
      var v = pickVariant();
      if (!force && v === currentVariant) return;
      currentVariant = v;
      var info = VARIANTS[v] || VARIANTS.nuit;
      wrap.setAttribute('data-variant', v);
      posterImg.src = info.poster;
      scrim.style.background = getScrim(v);
      if (video && !reduce) {
        video.style.opacity = '0';
        video.poster = info.poster;
        if (video.getAttribute('src') !== info.mp4) {
          video.src = info.mp4;
          video.load();
        }
        safePlay();
      }
    }

    applyVariant(true);

    function onVisibility() {
      if (!video || dead) return;
      if (document.hidden) {
        try { video.pause(); } catch (e) {}
      } else {
        safePlay();
      }
    }
    document.addEventListener('visibilitychange', onVisibility);

    var mo = window.MutationObserver ? new MutationObserver(function () {
      applyVariant(false);
    }) : null;
    if (mo) {
      mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
      if (document.body) mo.observe(document.body, { attributes: true, attributeFilter: ['data-theme'] });
    }

    var onReduceChange = function (e) {
      reduce = !!e.matches;
      if (reduce && video) {
        try { video.pause(); } catch (err) {}
        video.style.opacity = '0';
      } else if (!reduce && video) {
        applyVariant(true);
      }
    };
    if (reduceMQ && reduceMQ.addEventListener) reduceMQ.addEventListener('change', onReduceChange);

    var timer = setInterval(function () { applyVariant(false); }, 300000);

    return function stop() {
      if (dead) return;
      dead = true;
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibility);
      if (mo) mo.disconnect();
      if (reduceMQ && reduceMQ.removeEventListener) reduceMQ.removeEventListener('change', onReduceChange);
      if (video) {
        try { video.pause(); video.removeAttribute('src'); video.load(); } catch (e) {}
      }
      if (wrap.parentNode) wrap.parentNode.removeChild(wrap);
    };
  }

  window.btHeroInit = function () {
    if (window.__btHeroStop) {
      try { window.__btHeroStop(); } catch (e) {}
      window.__btHeroStop = null;
    }
    if (document.body && document.body.dataset.bg === 'none') return;

    var host = document.getElementById('bt-bg');
    if (!host) {
      host = document.createElement('div');
      host.id = 'bt-bg';
      host.className = 'bt-bg';
      host.setAttribute('aria-hidden', 'true');
      document.body.prepend(host);
    }
    document.body.classList.add('has-bg');

    window.__btHeroStop = mountVideoBg(host);
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', window.btHeroInit);
  } else {
    window.btHeroInit();
  }
})();
