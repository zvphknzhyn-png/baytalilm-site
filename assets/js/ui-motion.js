/* BAYT AL-ILM بيت العلم — Micro-interactions & UI Motion
   - Elastic sliding pill (leading-edge-first / trailing-edge-catch-up, DhIl99Eze9O #4)
   - Live gold fill on volume sliders
   - Crisp inline SVG upgrade for Discord Radio Card icons (admin / dashboard)
   - Subtle magnetic desktop buttons (DhIl99Eze9O #3)
   - Origin-aware guide sheet open (DhIl99Eze9O #7) */
(function () {
  if (window.__btUiMotion) return;
  window.__btUiMotion = 1;

  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia && window.matchMedia('(pointer: fine)').matches;

  /* 1. Elastic sliding pill for .pswitch (Mensuel / Annuel -30 % / À vie) & .bseg */
  function decorateSaveTags(sw) {
    if (!sw.classList.contains('pswitch')) return;
    sw.querySelectorAll('button').forEach(function (btn) {
      if (btn.querySelector('.bt-save-tag')) return;
      var txt = (btn.textContent || '').trim();
      var m = txt.match(/^(.*?)(\s*[−\-]\s*\d+\s*%)(.*)$/);
      if (m) {
        btn.textContent = '';
        btn.appendChild(document.createTextNode(m[1].trim() + ' '));
        var tag = document.createElement('span');
        tag.className = 'bt-save-tag';
        tag.textContent = m[2].trim();
        btn.appendChild(tag);
        if (m[3] && m[3].trim()) btn.appendChild(document.createTextNode(' ' + m[3].trim()));
      } else if (btn.getAttribute('data-offer') === 'annuel') {
        btn.appendChild(document.createTextNode(' '));
        var tag2 = document.createElement('span');
        tag2.className = 'bt-save-tag';
        tag2.textContent = '−30 %';
        btn.appendChild(tag2);
      }
    });
  }

  function initElasticSwitch(sw) {
    if (!sw || sw.__btGlider) return;
    sw.__btGlider = 1;
    decorateSaveTags(sw);

    var glider = document.createElement('span');
    glider.className = 'pswitch-glider';
    glider.setAttribute('aria-hidden', 'true');
    sw.insertBefore(glider, sw.firstChild);

    var lastRect = null;
    var settleTimer = 0;

    function position(animate) {
      var active = sw.querySelector('button.on, .bchip.on, [aria-selected="true"]') || sw.querySelector('button, .bchip');
      if (!active) return;
      var left = active.offsetLeft;
      var top = active.offsetTop;
      var width = active.offsetWidth;
      var height = active.offsetHeight;
      if (!width || !height) return;

      clearTimeout(settleTimer);
      if (!animate || reduce || !lastRect || (lastRect.left === left && lastRect.top === top && lastRect.width === width)) {
        glider.style.transition = 'none';
        glider.style.left = left + 'px';
        glider.style.top = top + 'px';
        glider.style.width = width + 'px';
        glider.style.height = height + 'px';
      } else if (lastRect.top === top) {
        /* Same row: DhIl99Eze9O #4 leading edge races ahead first, trailing edge catches up */
        var stretchLeft = Math.min(lastRect.left, left);
        var stretchRight = Math.max(lastRect.left + lastRect.width, left + width);
        glider.style.transition = 'left .16s cubic-bezier(.22,1,.36,1), width .16s cubic-bezier(.22,1,.36,1), top .24s cubic-bezier(.22,1,.36,1)';
        glider.style.left = stretchLeft + 'px';
        glider.style.top = top + 'px';
        glider.style.width = (stretchRight - stretchLeft) + 'px';
        glider.style.height = height + 'px';

        settleTimer = setTimeout(function () {
          glider.style.transition = 'left .28s cubic-bezier(.22,1,.36,1), width .28s cubic-bezier(.22,1,.36,1)';
          glider.style.left = left + 'px';
          glider.style.width = width + 'px';
        }, 105);
      } else {
        /* Cross-row smooth spring glide */
        glider.style.transition = 'left .32s cubic-bezier(.22,1,.36,1), top .32s cubic-bezier(.22,1,.36,1), width .32s cubic-bezier(.22,1,.36,1), height .32s cubic-bezier(.22,1,.36,1)';
        glider.style.left = left + 'px';
        glider.style.top = top + 'px';
        glider.style.width = width + 'px';
        glider.style.height = height + 'px';
      }

      lastRect = { left: left, top: top, width: width, height: height };
      sw.classList.add('has-glider');
      if (sw.scrollWidth > sw.clientWidth && active.scrollIntoView) {
        try { active.scrollIntoView({ behavior: animate && !reduce ? 'smooth' : 'auto', block: 'nearest', inline: 'center' }); } catch (e) {}
      }
    }

    function popPrice() {
      if (reduce) return;
      var el = document.getElementById('pay-total');
      if (!el) return;
      el.classList.remove('bt-price-pop');
      void el.offsetWidth;
      el.classList.add('bt-price-pop');
    }

    sw.addEventListener('click', function (e) {
      if (!e.target.closest('button, .bchip')) return;
      requestAnimationFrame(function () {
        position(true);
        popPrice();
      });
    });

    /* Watch class mutations in case paiement-ui.js switches .on programmatically */
    try {
      var mo = new MutationObserver(function () {
        requestAnimationFrame(function () { position(true); });
      });
      mo.observe(sw, { subtree: true, attributes: true, attributeFilter: ['class', 'aria-selected'] });
    } catch (e) {}

    window.addEventListener('resize', function () { position(false); });
    requestAnimationFrame(function () { position(false); });
    setTimeout(function () { position(false); }, 180);
  }

  /* 2. Volume slider live gold fill (--vol-pct) */
  function syncSlider(inp) {
    var min = parseFloat(inp.min || '0');
    var max = parseFloat(inp.max || '100');
    var val = parseFloat(inp.value || '0');
    var pct = max > min ? ((val - min) / (max - min)) * 100 : 0;
    inp.style.setProperty('--vol-pct', pct.toFixed(1) + '%');
  }

  function initSliders() {
    document.querySelectorAll('input[type="range"].vr, .rd-ctl input[type="range"]').forEach(function (inp) {
      if (inp.__btSlider) return;
      inp.__btSlider = 1;
      syncSlider(inp);
      inp.addEventListener('input', function () { syncSlider(inp); });
      inp.addEventListener('change', function () { syncSlider(inp); });
    });
  }

  /* 3. Discord Radio Card crisp inline SVG icons (replaces 📻 🎧 ⏱) */
  var SVG_ICONS = {
    radio: '<svg class="bt-ui-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4.9 19.1C1 15.2 1 8.8 4.9 4.9"/><path d="M7.8 16.2c-2.3-2.3-2.3-6.1 0-8.5"/><circle cx="12" cy="12" r="2" fill="currentColor" stroke="none"/><path d="M16.2 7.8c2.3 2.3 2.3 6.1 0 8.5"/><path d="M19.1 4.9C23 8.8 23 15.1 19.1 19"/></svg>',
    headphones: '<svg class="bt-ui-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 18v-6a9 9 0 0 1 18 0v6"/><path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z"/></svg>',
    timer: '<svg class="bt-ui-ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 1.5"/><path d="M9 2h6"/><path d="M12 2v3"/></svg>'
  };

  function upgradeRadioCardIcons() {
    document.querySelectorAll('.hist .h .cv').forEach(function (cv) {
      if (cv.querySelector('svg.bt-ui-ico')) return;
      var txt = (cv.textContent || '').trim();
      var key = null;
      if (cv.getAttribute('data-stat-admin-ico') === 'radio-serveur' || txt.indexOf('📻') !== -1) key = 'radio';
      else if (txt.indexOf('🎧') !== -1) key = 'headphones';
      else if (txt.indexOf('⏱') !== -1) key = 'timer';
      if (key) cv.innerHTML = SVG_ICONS[key];
    });
  }

  /* 4. Subtle magnetic pull on primary desktop buttons (DhIl99Eze9O #3) */
  function initMagneticButtons() {
    if (reduce || !finePointer) return;
    document.querySelectorAll('.btn-p, .btn-gold, .ctrl2 .pp').forEach(function (btn) {
      if (btn.__btMag) return;
      btn.__btMag = 1;
      btn.addEventListener('mousemove', function (e) {
        var r = btn.getBoundingClientRect();
        var dx = ((e.clientX - r.left) / r.width - 0.5) * 6;
        var dy = ((e.clientY - r.top) / r.height - 0.5) * 4;
        btn.style.transform = 'translate(' + dx.toFixed(1) + 'px, ' + (dy - 1.5).toFixed(1) + 'px)';
      });
      btn.addEventListener('mouseleave', function () {
        btn.style.transform = '';
      });
    });
  }

  /* 5. Origin-aware guide sheet open (DhIl99Eze9O #7) */
  function initGuideOrigin() {
    document.addEventListener('click', function (e) {
      var card = e.target && e.target.closest && e.target.closest('.docs .doc');
      if (!card) return;
      var r = card.getBoundingClientRect();
      var ox = ((r.left + r.width / 2) / Math.max(1, window.innerWidth)) * 100;
      var oy = ((r.top + r.height / 2) / Math.max(1, window.innerHeight)) * 100;
      document.documentElement.style.setProperty('--gd-ox', ox.toFixed(1) + '%');
      document.documentElement.style.setProperty('--gd-oy', oy.toFixed(1) + '%');
    }, true);
  }


  /* 6. Homepage Living Visuals & Editorial Motion (scoped strictly to index.html) */
  function isHomepage() {
    return !!(document.querySelector('.hero .m-bg, #bt-bg') && document.querySelector('.start3'));
  }

  var HOME_STEP_SVGS = [
    /* 1: Islamic geometric 8-point star + crescent shimmer */
    '<svg class="bt-step-art" viewBox="0 0 44 44" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<g class="bt-spin-slow"><rect x="13" y="13" width="18" height="18" rx="2" opacity=".45"/><rect x="13" y="13" width="18" height="18" rx="2" transform="rotate(45 22 22)" opacity=".75"/></g>' +
      '<circle cx="22" cy="22" r="4.5" class="bt-pulse-soft" fill="currentColor" fill-opacity=".18"/>' +
      '<circle cx="22" cy="22" r="1.6" fill="currentColor" stroke="none"/>' +
    '</svg>',
    /* 2: Connected bots beacon & signal nodes */
    '<svg class="bt-step-art" viewBox="0 0 44 44" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<circle cx="22" cy="22" r="9" class="bt-beacon" opacity=".55"/>' +
      '<circle cx="22" cy="22" r="5" fill="currentColor" fill-opacity=".14"/>' +
      '<circle cx="22" cy="22" r="1.8" fill="currentColor" stroke="none"/>' +
      '<path d="M12 14l6 4.5M32 14l-6 4.5M22 27v6" opacity=".6"/>' +
      '<circle cx="10.5" cy="13" r="2.2" class="bt-pulse-soft"/><circle cx="33.5" cy="13" r="2.2" class="bt-pulse-soft"/><circle cx="22" cy="34.5" r="2.2" class="bt-pulse-soft"/>' +
    '</svg>',
    /* 3: Sun-arc / prayer compass / daily reminders */
    '<svg class="bt-step-art" viewBox="0 0 44 44" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M8 29h28" opacity=".45"/>' +
      '<path d="M11 29a11 11 0 0 1 22 0" stroke-dasharray="2.5 3.5" opacity=".75"/>' +
      '<g class="bt-float-soft"><circle cx="22" cy="18" r="3.6" fill="currentColor" fill-opacity=".22"/><path d="M22 10.5v2M15.8 13.5l1.4 1.4M28.2 13.5l-1.4 1.4" opacity=".8"/></g>' +
      '<circle cx="22" cy="29" r="1.8" fill="currentColor" stroke="none"/>' +
    '</svg>'
  ];

  var HOME_CMD_SVGS = {
    radio: '<svg class="bt-cmd-ico" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" aria-hidden="true">' +
      '<rect class="bt-eq-1" x="3.5" y="5" width="2" height="9" rx="1" fill="currentColor" stroke="none"/>' +
      '<rect class="bt-eq-2" x="8" y="3" width="2" height="11" rx="1" fill="currentColor" stroke="none"/>' +
      '<rect class="bt-eq-3" x="12.5" y="6" width="2" height="8" rx="1" fill="currentColor" stroke="none"/>' +
    '</svg>',
    coran: '<svg class="bt-cmd-ico" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M2.5 4.8c2-.7 4.5-.5 6.5.9 2-1.4 4.5-1.6 6.5-.9v8.8c-2-.7-4.5-.5-6.5.9-2-1.4-4.5-1.6-6.5-.9V4.8z"/>' +
      '<path d="M9 5.7v8.8" opacity=".65"/>' +
      '<circle class="bt-pulse-soft" cx="9" cy="2.6" r="1.1" fill="currentColor" stroke="none"/>' +
    '</svg>',
    salat: '<svg class="bt-cmd-ico" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<circle cx="9" cy="9" r="6.5" opacity=".55"/>' +
      '<g class="bt-spin-slow"><polygon points="9,4.2 10.6,9 9,13.8 7.4,9" fill="currentColor" fill-opacity=".28"/></g>' +
      '<circle cx="9" cy="9" r="1.2" fill="currentColor" stroke="none"/>' +
    '</svg>',
    star: '<svg class="bt-cmd-ico" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<g class="bt-pulse-soft"><rect x="5" y="5" width="8" height="8" rx="1" opacity=".75"/><rect x="5" y="5" width="8" height="8" rx="1" transform="rotate(45 9 9)"/></g>' +
      '<circle cx="9" cy="9" r="1.3" fill="currentColor" stroke="none"/>' +
    '</svg>',
    dua: '<svg class="bt-cmd-ico" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path class="bt-float-soft" d="M12.8 11.4A5.4 5.4 0 0 1 6.6 5.2a5.5 5.5 0 1 0 6.2 6.2z" fill="currentColor" fill-opacity=".16"/>' +
      '<circle class="bt-pulse-soft" cx="13.2" cy="4.6" r="1.1" fill="currentColor" stroke="none"/>' +
    '</svg>',
    jeu: '<svg class="bt-cmd-ico" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path class="bt-pulse-soft" d="M9 2.4l1.7 4.2 4.3.4-3.3 2.8 1 4.2L9 11.8 5.3 14l1-4.2L3 7l4.3-.4L9 2.4z" fill="currentColor" fill-opacity=".18"/>' +
    '</svg>',
    spark: '<svg class="bt-cmd-ico" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<circle cx="9" cy="9" r="5.5" opacity=".45"/>' +
      '<path class="bt-pulse-soft" d="M9 5.5v7M5.5 9h7"/>' +
    '</svg>'
  };

  function pickCmdSvg(codeTxt) {
    var s = (codeTxt || '').toLowerCase();
    if (s.indexOf('/radio') === 0) return HOME_CMD_SVGS.radio;
    if (s.indexOf('/coran') === 0) return HOME_CMD_SVGS.coran;
    if (s.indexOf('/salat') === 0) return HOME_CMD_SVGS.salat;
    if (s.indexOf('/hadith') === 0) return HOME_CMD_SVGS.star;
    if (s.indexOf('/dua') === 0) return HOME_CMD_SVGS.dua;
    if (s.indexOf('/jeu') === 0) return HOME_CMD_SVGS.jeu;
    return HOME_CMD_SVGS.spark;
  }

  function animateCounter(el, target) {
    if (!el || isNaN(target) || target <= 0) return;
    if (reduce) {
      el.textContent = target.toLocaleString('fr-FR');
      return;
    }
    var from = Math.max(0, Math.round(target * 0.45));
    var dur = 900;
    var start = performance.now();
    el.__btAnimVal = target;
    function tick(now) {
      if (el.__btAnimVal !== target) return;
      var p = Math.min(1, (now - start) / dur);
      var eased = 1 - Math.pow(1 - p, 4);
      var val = Math.round(from + (target - from) * eased);
      el.textContent = val.toLocaleString('fr-FR');
      if (p < 1) requestAnimationFrame(tick);
      else el.textContent = target.toLocaleString('fr-FR');
    }
    requestAnimationFrame(tick);
  }

  function initHomeCounters() {
    var stats = document.querySelectorAll('[data-stat]');
    if (!stats.length) return;
    stats.forEach(function (el) {
      if (el.__btCounterInit) return;
      el.__btCounterInit = 1;
      var parseVal = function () {
        var raw = (el.textContent || '').replace(/[^\d]/g, '');
        return raw ? parseInt(raw, 10) : NaN;
      };
      var trigger = function () {
        if (el.__btCounted) return;
        var n = parseVal();
        if (!isNaN(n) && n > 0) {
          el.__btCounted = 1;
          animateCounter(el, n);
        }
      };
      if (reduce || !('IntersectionObserver' in window)) {
        return;
      }
      var io = new IntersectionObserver(function (entries) {
        if (entries[0] && entries[0].isIntersecting) {
          io.disconnect();
          trigger();
        }
      }, { threshold: 0.25 });
      io.observe(el);
    });
  }

  function initHomeReveals() {
    var items = Array.prototype.slice.call(document.querySelectorAll('.rv'));
    if (!items.length) return;
    if (reduce || !('IntersectionObserver' in window)) {
      items.forEach(function (el) { el.classList.add('in'); });
      return;
    }
    /* Immediately reveal elements already inside the initial viewport */
    var vh = window.innerHeight || 800;
    items.forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.top < vh * 0.96) {
        el.classList.add('in');
      }
    });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        var delay = Math.min(360, parseInt(el.getAttribute('data-d') || '0', 10) || 0);
        io.unobserve(el);
        if (delay > 0) {
          setTimeout(function () { el.classList.add('in'); }, Math.round(delay * 0.55));
        } else {
          el.classList.add('in');
        }
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.06 });

    items.forEach(function (el) {
      if (!el.classList.contains('in')) io.observe(el);
    });
  }

  function initHomeLiving() {
    if (!isHomepage()) return;
    document.body.classList.add('bt-home');

    /* Step cards living SVG emblems */
    var steps = document.querySelectorAll('.start3 .st3');
    steps.forEach(function (card, idx) {
      if (card.querySelector('.bt-step-art')) return;
      var svg = HOME_STEP_SVGS[idx % HOME_STEP_SVGS.length];
      if (svg) card.insertAdjacentHTML('beforeend', svg);
    });

    /* Command cards crisp living SVG micro-icons */
    document.querySelectorAll('.cmds .cmd').forEach(function (card) {
      if (card.querySelector('.bt-cmd-ico')) return;
      var codeEl = card.querySelector('code');
      var holder = codeEl && codeEl.parentElement;
      if (!holder) return;
      holder.insertAdjacentHTML('afterbegin', pickCmdSvg(codeEl.textContent));
    });

    /* Subtle fine-pointer golden sheen on hover */
    if (!reduce && finePointer) {
      document.querySelectorAll('.start3 .st3, .cmds .cmd').forEach(function (card) {
        if (card.__btSheen) return;
        card.__btSheen = 1;
        card.addEventListener('pointermove', function (e) {
          var r = card.getBoundingClientRect();
          card.style.setProperty('--bt-mx', (e.clientX - r.left).toFixed(0) + 'px');
          card.style.setProperty('--bt-my', (e.clientY - r.top).toFixed(0) + 'px');
        }, { passive: true });
      });
    }

    initHomeReveals();
    initHomeCounters();
  }

  function boot() {
    document.querySelectorAll('.pswitch, .bseg').forEach(initElasticSwitch);
    initSliders();
    upgradeRadioCardIcons();
    initMagneticButtons();
    initHomeLiving();
  }

  initGuideOrigin();
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }

  /* Observe late-rendered radio card icons or switches (e.g. dashboard/admin dynamic renders) */
  try {
    var rootObs = new MutationObserver(function () {
      upgradeRadioCardIcons();
      initSliders();
    });
    if (document.body) {
      rootObs.observe(document.body, { childList: true, subtree: true });
    } else {
      document.addEventListener('DOMContentLoaded', function () {
        if (document.body) rootObs.observe(document.body, { childList: true, subtree: true });
      });
    }
  } catch (e) {}
})();
