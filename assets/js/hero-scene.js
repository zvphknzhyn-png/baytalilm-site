/* BAYT AL-ILM — scène d'accueil lavis v3 (mer au premier plan, désert à l'arrière-plan, calendrier lunaire saoudien).
   Thème clair : cycle aube/jour/coucher ; thème sombre : nuit. Respecte prefers-reduced-motion.
   Paramètres d'essai : ?h=18.5, ?vitesse=600, ?lune=0.5, ?vent=0.8, ?nuages=0.9, ?palmiers=1, ?camp=1 */
(function(){

/* === Lavis v3 Engine (mer premier plan, désert arrière-plan, calendrier lunaire Umm al-Qura) === */
function createLavisEngine(cv, host, opts) {
  opts = opts || {};
  var ctx = cv.getContext('2d', { alpha: false });
  if (!ctx) return null;
  var Q = new URLSearchParams(location.search);
  var reduce = matchMedia('(prefers-reduced-motion:reduce)').matches;
  var clamp = function(v, a, b) { return v < a ? a : v > b ? b : v; };
  var mix = function(a, b, t) { return a + (b - a) * t; };
  var sstep = function(a, b, v) { var t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  var BASE = 'assets/img/lavis-v3/';

  var SCENES = {
    jour: {
      hz: 500,
      ridge: [[0,500],[200,490],[266,486],[400,477],[506,466],[600,453],[666,442],[800,433],[866,426],[933,413],[1000,396],[1053,406],[1133,416],[1200,420],[1280,426]],
      palms: { x: 1037, y: 429, w: 243, h: 79, footX: 1158, footY: 502 },
      clouds: ['jour-cloud0-537.webp','jour-cloud1-298.webp','jour-cloud3-164.webp','jour-cloud4-135.webp','jour-cloud5-156.webp']
    },
    coucher: {
      hz: 523,
      ridge: [[0,522],[440,522],[600,482],[706,466],[800,460],[933,440],[973,420],[1040,440],[1133,440],[1280,440]],
      palms: { x: 1096, y: 335, w: 168, h: 205, footX: 1180, footY: 532 },
      clouds: ['coucher-cloud0-625.webp','coucher-cloud1-254.webp','coucher-cloud2-256.webp','coucher-cloud3-201.webp','coucher-cloud4-169.webp','coucher-cloud5-149.webp']
    },
    nuit: {
      hz: 513,
      ridge: [[0,513],[400,513],[533,490],[666,466],[800,446],[866,437],[933,424],[986,406],[1053,429],[1133,440],[1280,429]],
      palms: { x: 1036, y: 322, w: 244, h: 215, footX: 1165, footY: 530 },
      clouds: []
    }
  };

  var SP = {
    dhow1:  { x: 0,   y: 0,   w: 201, h: 177, foot: 176 },
    dhow2:  { x: 205, y: 0,   w: 157, h: 167, foot: 166 },
    dhow3:  { x: 366, y: 0,   w: 139, h: 43,  foot: 42  },
    cw0:    { x: 509, y: 0,   w: 170, h: 114, foot: 113 },
    cw1:    { x: 683, y: 0,   w: 181, h: 116, foot: 114 },
    cw2:    { x: 0,   y: 181, w: 178, h: 117, foot: 115 },
    cw3:    { x: 182, y: 181, w: 199, h: 118, foot: 116 },
    ck:     { x: 385, y: 181, w: 166, h: 67,  foot: 65  },
    bw0:    { x: 555, y: 181, w: 103, h: 119, foot: 117 },
    bw1:    { x: 662, y: 181, w: 95,  h: 118, foot: 117 },
    bw2:    { x: 761, y: 181, w: 105, h: 119, foot: 117 },
    bw3:    { x: 870, y: 181, w: 91,  h: 112, foot: 110 },
    bs:     { x: 0,   y: 304, w: 119, h: 81,  foot: 79  },
    tent1:  { x: 123, y: 304, w: 275, h: 134, foot: 132 },
    tent2:  { x: 402, y: 304, w: 207, h: 125, foot: 123 },
    fire:   { x: 613, y: 304, w: 121, h: 80,  foot: 79  },
    string: { x: 0,   y: 442, w: 415, h: 111, foot: 108 }
  };

  /* ---------- Saudi Umm al-Qura moon phase (0=new, 0.5=full, 1=new) ---------- */
  function getSaudiMoonPhase() {
    if (Q.has('lune')) return clamp(parseFloat(Q.get('lune')) || 0, 0, 1);
    try {
      var parts = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
        day: 'numeric', timeZone: 'Asia/Riyadh'
      }).formatToParts(new Date());
      for (var i = 0; i < parts.length; i++) {
        if (parts[i].type === 'day') {
          var d = parseInt(parts[i].value, 10);
          if (d >= 1 && d <= 30) return ((d - 1) % 29.53) / 29.53;
        }
      }
    } catch (e) {}
    var syn = 29.530588853;
    var days = (Date.now() - Date.UTC(2024, 0, 11, 11, 57)) / 86400000;
    return (((days % syn) + syn) % syn) / syn;
  }
  var MOON_PHASE = getSaudiMoonPhase();

  /* Pre-render painted gold-wash moon on offscreen canvas */
  var moonCanvas = document.createElement('canvas');
  moonCanvas.width = 128; moonCanvas.height = 128;
  (function buildMoon() {
    var mctx = moonCanvas.getContext('2d');
    var cx = 64, cy = 64, r = 34;
    // Disc on temporary canvas so shadow mask cuts cleanly
    var disc = document.createElement('canvas');
    disc.width = 128; disc.height = 128;
    var dc = disc.getContext('2d');
    var gr = dc.createRadialGradient(cx - r * 0.25, cy - r * 0.25, r * 0.1, cx, cy, r);
    gr.addColorStop(0, '#fff9e6');
    gr.addColorStop(0.55, '#f4dfad');
    gr.addColorStop(1, '#d8b46c');
    dc.fillStyle = gr;
    dc.beginPath(); dc.arc(cx, cy, r, 0, Math.PI * 2); dc.fill();
    // Subtle watercolor maria spots
    dc.save();
    dc.beginPath(); dc.arc(cx, cy, r, 0, Math.PI * 2); dc.clip();
    dc.fillStyle = 'rgba(155,122,68,0.16)';
    dc.beginPath(); dc.ellipse(cx - 8, cy - 6, 11, 8, 0.3, 0, Math.PI * 2); dc.fill();
    dc.beginPath(); dc.ellipse(cx + 9, cy + 5, 13, 7, -0.4, 0, Math.PI * 2); dc.fill();
    dc.beginPath(); dc.ellipse(cx - 3, cy + 12, 8, 5, 0.1, 0, Math.PI * 2); dc.fill();
    // Phase terminator mask
    var ph = MOON_PHASE; // 0=new, 0.25=first quarter (right lit), 0.5=full, 0.75=last quarter (left lit)
    var k = Math.cos(ph * Math.PI * 2); // 1 at new, 0 at quarter, -1 at full
    dc.globalCompositeOperation = 'destination-out';
    dc.fillStyle = 'rgba(0,0,0,1)';
    if (ph < 0.5) {
      // Waxing: shadow on the left
      dc.beginPath();
      dc.arc(cx, cy, r + 1, Math.PI * 0.5, Math.PI * 1.5, false);
      dc.ellipse(cx, cy, Math.abs(k) * r, r + 1, 0, -Math.PI * 0.5, Math.PI * 0.5, k < 0);
      dc.closePath();
      dc.fill();
    } else {
      // Waning: shadow on the right
      dc.beginPath();
      dc.arc(cx, cy, r + 1, -Math.PI * 0.5, Math.PI * 0.5, false);
      dc.ellipse(cx, cy, Math.abs(k) * r, r + 1, 0, Math.PI * 0.5, Math.PI * 1.5, k < 0);
      dc.closePath();
      dc.fill();
    }
    dc.restore();
    // Soft outer halo on main moonCanvas
    var halo = mctx.createRadialGradient(cx, cy, r * 0.5, cx, cy, 62);
    halo.addColorStop(0, 'rgba(248,224,162,0.20)');
    halo.addColorStop(0.5, 'rgba(232,196,120,0.07)');
    halo.addColorStop(1, 'rgba(232,196,120,0)');
    mctx.fillStyle = halo;
    mctx.fillRect(0, 0, 128, 128);
    mctx.drawImage(disc, 0, 0);
  })();

  /* ---------- Asset loader & pre-tinted sprite sheets ---------- */
  var isMobile = (Math.min(innerWidth, innerHeight) <= 780);
  var imgs = { plates: {}, palms: {}, cloudsJour: [], cloudsCoucher: [], spRaw: null, spDay: null, spSunset: null, spNight: null };
  var onReadyRedraw = null;

  function loadImg(src, cb) {
    var im = new Image();
    im.decoding = 'async';
    im.onload = function() { cb(im); if (onReadyRedraw) onReadyRedraw(); };
    im.src = BASE + src;
    return im;
  }

  function buildTintedSprites(raw) {
    var w = raw.naturalWidth || raw.width, h = raw.naturalHeight || raw.height;
    if (!w || !h) return;
    function makeSheet(tintCss, bedouinCss, keepFire) {
      var c = document.createElement('canvas');
      c.width = w; c.height = h;
      var g = c.getContext('2d');
      g.drawImage(raw, 0, 0);
      if (tintCss) {
        g.globalCompositeOperation = 'source-atop';
        g.fillStyle = tintCss;
        g.fillRect(0, 0, w, h);
      }
      // Enforce dark ink silhouette on bedouin sprites (no visible facial features)
      if (bedouinCss) {
        g.globalCompositeOperation = 'source-atop';
        g.fillStyle = bedouinCss;
        var bKeys = ['bw0','bw1','bw2','bw3','bs'];
        for (var i = 0; i < bKeys.length; i++) {
          var b = SP[bKeys[i]];
          g.fillRect(b.x, b.y, b.w, b.h);
        }
      }
      // Restore bright untinted campfire flame at sunset/night
      if (keepFire) {
        g.globalCompositeOperation = 'source-over';
        var f = SP.fire;
        g.clearRect(f.x, f.y, f.w, f.h);
        g.drawImage(raw, f.x, f.y, f.w, f.h, f.x, f.y, f.w, f.h);
      }
      g.globalCompositeOperation = 'source-over';
      return c;
    }
    imgs.spRaw = raw;
    imgs.spDay = makeSheet(null, 'rgba(24,30,42,0.55)', false);
    imgs.spSunset = makeSheet('rgba(235,142,68,0.34)', 'rgba(38,24,18,0.68)', true);
    imgs.spNight = makeSheet('rgba(16,32,62,0.66)', 'rgba(12,18,32,0.82)', true);
  }

  var pSuffix = isMobile ? '960.webp' : '1920.webp';
  loadImg('jour-plate-' + pSuffix, function(im) { imgs.plates.jour = im; });
  loadImg('coucher-plate-' + pSuffix, function(im) { imgs.plates.coucher = im; });
  loadImg('nuit-plate-' + pSuffix, function(im) { imgs.plates.nuit = im; });
  loadImg(isMobile ? 'jour-palms-182.webp' : 'jour-palms-364.webp', function(im) { imgs.palms.jour = im; });
  loadImg(isMobile ? 'coucher-palms-126.webp' : 'coucher-palms-252.webp', function(im) { imgs.palms.coucher = im; });
  loadImg(isMobile ? 'nuit-palms-183.webp' : 'nuit-palms-366.webp', function(im) { imgs.palms.nuit = im; });
  loadImg('sprites.webp', buildTintedSprites);
  SCENES.jour.clouds.forEach(function(s, i) { loadImg(s, function(im) { imgs.cloudsJour[i] = im; }); });
  SCENES.coucher.clouds.forEach(function(s, i) { loadImg(s, function(im) { imgs.cloudsCoucher[i] = im; }); });

  /* ---------- Geometry helpers ---------- */
  var W = 1280, H = 720, dpr = 1, sc = 1, ox = 0, oy = 0, visMinX = 0, visMaxX = 1280;
  function updateLayout(w, h) {
    W = Math.max(1, w); H = Math.max(1, h);
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.round(W * dpr);
    cv.height = Math.round(H * dpr);
    cv.style.width = W + 'px';
    cv.style.height = H + 'px';
    sc = Math.max(W / 1280, H / 720);
    // On portrait mobile, frame slightly right-of-center to show golden dunes, camp & sea
    var panX = W < H ? 0.62 : 0.5;
    ox = (W - 1280 * sc) * panX;
    oy = (H - 720 * sc) * 0.5;
    visMinX = clamp(-ox / sc, 0, 1280);
    visMaxX = clamp((W - ox) / sc, 0, 1280);
  }

  function ridgeYAt(sceneKey, sx) {
    var pts = SCENES[sceneKey].ridge;
    if (sx <= pts[0][0]) return pts[0][1];
    for (var i = 1; i < pts.length; i++) {
      if (sx <= pts[i][0]) {
        var t = (sx - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0]);
        return mix(pts[i - 1][1], pts[i][1], t);
      }
    }
    return pts[pts.length - 1][1];
  }

  /* ---------- Living random weather & scene state (varies per visit!) ---------- */
  var R = Math.random;
  var wind = Q.has('vent') ? clamp(parseFloat(Q.get('vent')) || 0, 0.05, 1) : (function() {
    var r = R();
    return r < 0.30 ? 0.10 + R() * 0.14 : (r < 0.72 ? 0.32 + R() * 0.24 : 0.66 + R() * 0.30);
  })();
  var windTarget = wind, nextWindShift = 28 + R() * 32;

  var hasPalms = Q.has('palmiers') ? Q.get('palmiers') !== '0' : (R() < 0.68);

  // Clouds: clear (0), few (2-3), cloudy (4-6)
  var cloudDensity = Q.has('nuages') ? clamp(parseFloat(Q.get('nuages')) || 0, 0, 1) : (function() {
    var r = R();
    return r < 0.24 ? 0 : (r < 0.70 ? 0.45 : 0.90);
  })();
  var clouds = [];
  (function initClouds() {
    var count = cloudDensity <= 0.05 ? 0 : (cloudDensity < 0.65 ? 2 + (R() < 0.5 ? 1 : 0) : 4 + Math.floor(R() * 3));
    for (var i = 0; i < count; i++) {
      clouds.push({
        idxJ: i % SCENES.jour.clouds.length,
        idxC: i % SCENES.coucher.clouds.length,
        x: -180 + (i / Math.max(1, count)) * 1550 + (R() - 0.5) * 180,
        y: 35 + R() * 235,
        scale: 0.55 + R() * 0.55,
        speed: 4.5 + R() * 7.5,
        alpha: 0.55 + R() * 0.35
      });
    }
  })();

  // Stars (strictly in sky above dune ridge)
  var stars = [];
  for (var si = 0; si < 95; si++) {
    var sx = R() * 1280;
    var maxY = ridgeYAt('nuit', sx) - 24;
    if (maxY < 40) continue;
    stars.push({
      x: sx,
      y: 12 + R() * (maxY - 12),
      r: 0.55 + R() * 1.15,
      sp: 0.8 + R() * 2.2,
      ph: R() * 6.28,
      gold: R() < 0.35
    });
  }
  var shoot = null, nextShoot = 10 + R() * 24;

  // Birds (day / sunset flocks)
  var birds = [], nextFlock = 6 + R() * 16;
  function spawnFlock() {
    var dir = R() < 0.5 ? 1 : -1;
    var n = 3 + Math.floor(R() * 4);
    var baseY = 75 + R() * 180;
    var startX = dir > 0 ? visMinX - 80 : visMaxX + 80;
    for (var i = 0; i < n; i++) {
      birds.push({
        x: startX - dir * i * (18 + R() * 16),
        y: baseY + (R() - 0.5) * 34,
        vx: dir * (28 + R() * 16 + wind * 14),
        phase: R() * 6.28,
        flap: 5.5 + R() * 2.5,
        sz: 4.5 + R() * 3.2
      });
    }
  }

  // Wind sand particles (visible when windy > 0.55)
  var sandMotes = [];
  for (var sm = 0; sm < 38; sm++) {
    sandMotes.push({ x: 350 + R() * 930, y: 410 + R() * 115, sp: 35 + R() * 55, sz: 1 + R() * 1.8, a: 0.12 + R() * 0.22 });
  }

  /* ---------- Foreground Sea Boats Scheduler ---------- */
  var boats = [], nextBoatSpawn = 8 + R() * 16;
  var dhowKeys = ['dhow1', 'dhow2', 'dhow3'];

  function createBoat(initial) {
    var dir = R() < 0.5 ? 1 : -1;
    var depth = R(); // 0=far near horizon, 1=close foreground
    var y = mix(548, 692, depth);
    var key = depth < 0.35 && R() < 0.45 ? 'dhow3' : (R() < 0.55 ? 'dhow1' : 'dhow2');
    var scale = key === 'dhow3' ? mix(0.42, 0.72, depth) : mix(0.32, 0.68, depth);
    var rMode = R();
    var mode = rMode < 0.48 ? 'sail' : (rMode < 0.78 ? 'anchor' : 'gust');
    var minX = Math.max(40, visMinX + 40), maxX = Math.min(1240, visMaxX - 40);
    var x = initial
      ? mix(minX, maxX, 0.15 + R() * 0.70)
      : (dir > 0 ? visMinX - 140 : visMaxX + 140);
    var anchorX = mix(minX, maxX, 0.25 + R() * 0.50);
    var gustX = mix(minX, maxX, 0.30 + R() * 0.40);
    return {
      key: key, dir: dir, x: x, y: y, depth: depth, scale: scale,
      baseSpeed: mix(10, 22, depth) * (0.8 + wind * 0.6),
      speed: mix(10, 22, depth),
      mode: mode,
      state: 'moving', // moving | anchored | gusting | departing
      anchorX: anchorX, anchorTimer: 18 + R() * 22,
      gustX: gustX, gustTimer: 0, gustDone: false,
      heel: 0, bobPh: R() * 6.28, wake: []
    };
  }

  (function initBoats() {
    var r = R();
    var n = opts.lite ? (r < 0.40 ? 0 : 1) : (r < 0.22 ? 0 : (r < 0.74 ? 1 : 2));
    for (var i = 0; i < n; i++) boats.push(createBoat(true));
    boats.sort(function(a, b) { return a.y - b.y; });
  })();

  /* ---------- Background Desert Caravan & Campment Scheduler ---------- */
  // States: 'empty' | 'caravan_pass' | 'caravan_to_camp' | 'camp_active' | 'caravan_leave'
  var desert = {
    state: 'empty',
    timer: 0,
    campX: 830 + (R() - 0.5) * 90,
    campAlpha: 0,
    tentKey: R() < 0.55 ? 'tent1' : 'tent2',
    hasString: R() < 0.5,
    caravan: [], // { type: 'camel'|'bedouin', offset: px, phase: rad }
    carX: 0,
    carDir: 1,
    carSpeed: 10,
    footprints: []
  };

  function setupCaravan(dir, startX) {
    desert.carDir = dir;
    desert.carX = startX;
    desert.carSpeed = 8.5 + R() * 4;
    desert.caravan = [];
    // Lead bedouin + 2 to 4 camels + optional trailing bedouin
    var nCamels = 2 + Math.floor(R() * 3);
    var pos = 0;
    desert.caravan.push({ type: 'bedouin', offset: pos, phase: R() * 4 });
    pos -= 26;
    for (var i = 0; i < nCamels; i++) {
      desert.caravan.push({ type: 'camel', offset: pos, phase: i * 1.1 + R() * 0.5 });
      pos -= (34 + R() * 8);
    }
    if (R() < 0.55) {
      desert.caravan.push({ type: 'bedouin', offset: pos, phase: R() * 4 });
    }
  }

  (function initDesert() {
    if (Q.get('camp') === '1') {
      desert.state = 'camp_active'; desert.campAlpha = 1; desert.timer = 65; return;
    }
    if (Q.get('camp') === '0') {
      desert.state = 'caravan_pass'; setupCaravan(1, Math.max(580, visMinX + 80)); return;
    }
    var r = R();
    if (r < 0.25) {
      desert.state = 'empty'; desert.timer = 14 + R() * 20;
    } else if (r < 0.58) {
      desert.state = 'caravan_pass';
      var dir = R() < 0.5 ? 1 : -1;
      setupCaravan(dir, mix(Math.max(580, visMinX + 60), Math.min(1080, visMaxX - 60), R()));
    } else if (r < 0.88) {
      desert.state = 'camp_active'; desert.campAlpha = 1; desert.timer = 45 + R() * 45;
    } else {
      desert.state = 'caravan_to_camp';
      setupCaravan(1, Math.max(580, visMinX + 20));
    }
  })();

  /* ---------- Time of day weights ---------- */
  var t0 = performance.now();
  var speedMult = Q.has('vitesse') ? clamp(parseFloat(Q.get('vitesse')) || 1, 1, 3600) : 1;
  function getHour(tSec) {
    if (Q.has('h')) return ((parseFloat(Q.get('h')) || 12) + (tSec * speedMult) / 3600) % 24;
    var d = new Date();
    return (d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600 + (tSec * (speedMult - 1)) / 3600) % 24;
  }

  function getWeights(h, isLight) {
    if (!isLight) {
      // Dark theme stays on night
      return { jour: 0, coucher: 0, nuit: 1 };
    }
    // Light theme follows the daytime cycle (dawn -> day -> sunset)
    // and stays readable if opened at night unless ?h is explicitly forced
    var wJ = 0, wC = 0, wN = 0;
    if (h >= 7.5 && h <= 16.8) {
      wJ = 1;
    } else if (h > 5.0 && h < 7.5) {
      // Dawn
      var p = (h - 5.0) / 2.5; // 0..1
      wC = Math.sin(p * Math.PI) * 0.85;
      wJ = sstep(0.2, 1.0, p);
      wN = (1 - sstep(0.0, 0.55, p)) * (Q.has('h') ? 1 : 0.25);
    } else if (h > 16.8 && h < 20.5) {
      // Sunset
      var p2 = (h - 16.8) / 3.7;
      wJ = 1 - sstep(0.0, 0.55, p2);
      wC = Math.sin(clamp(p2 * 1.1, 0, 1) * Math.PI);
      wN = sstep(0.55, 1.0, p2) * (Q.has('h') ? 1 : 0.22);
    } else {
      // Night hours on light theme: keep soft dawn/daylit readability unless ?h forced
      if (Q.has('h')) { wN = 1; }
      else { wJ = 0.72; wC = 0.18; wN = 0.10; }
    }
    var sum = wJ + wC + wN || 1;
    return { jour: wJ / sum, coucher: wC / sum, nuit: wN / sum };
  }

  /* ---------- Draw sprite helper (rigid transform only, NO warping!) ---------- */
  function drawSprite(sheet, key, sx, sy, scale, flipX, rotRad, alpha) {
    if (!sheet) return;
    var s = SP[key]; if (!s) return;
    ctx.save();
    if (alpha !== undefined && alpha < 1) ctx.globalAlpha *= alpha;
    ctx.translate(ox + sx * sc, oy + sy * sc);
    if (rotRad) ctx.rotate(rotRad);
    if (flipX) ctx.scale(-1, 1);
    var dw = s.w * scale * sc, dh = s.h * scale * sc;
    ctx.drawImage(sheet, s.x, s.y, s.w, s.h, -dw * 0.5, -s.foot * scale * sc, dw, dh);
    ctx.restore();
  }

  function pickSpriteSheet(w) {
    if (w.nuit >= 0.55) return imgs.spNight || imgs.spRaw;
    if (w.coucher >= 0.40) return imgs.spSunset || imgs.spRaw;
    return imgs.spDay || imgs.spRaw;
  }

  /* ---------- Update simulation ---------- */
  var lastTime = 0;
  function update(dt, tSec, w) {
    // Wind shifts slowly over time
    nextWindShift -= dt;
    if (nextWindShift <= 0) {
      var r = R();
      windTarget = r < 0.30 ? 0.10 + R() * 0.15 : (r < 0.72 ? 0.30 + R() * 0.25 : 0.65 + R() * 0.30);
      nextWindShift = 30 + R() * 35;
    }
    wind += (windTarget - wind) * Math.min(1, dt * 0.08);
    var gustWave = Math.max(0, Math.sin(tSec * 0.37) * Math.sin(tSec * 0.19)) * wind;

    // Clouds drift
    for (var i = 0; i < clouds.length; i++) {
      var c = clouds[i];
      c.x += c.speed * (0.28 + wind * 1.45) * dt;
      if (c.x > 1420) c.x = -380;
    }

    // Birds (day & sunset)
    if (w.nuit < 0.7) {
      nextFlock -= dt;
      if (nextFlock <= 0 && birds.length < 10) {
        spawnFlock();
        nextFlock = 18 + R() * 26;
      }
    }
    for (var bi = birds.length - 1; bi >= 0; bi--) {
      var b = birds[bi];
      b.x += b.vx * dt;
      b.y += Math.sin(tSec * 1.4 + b.phase) * 3.5 * dt;
      if (b.x < -160 || b.x > 1440) birds.splice(bi, 1);
    }

    // Shooting star (night)
    if (w.nuit > 0.65 && !reduce) {
      nextShoot -= dt;
      if (!shoot && nextShoot <= 0) {
        shoot = {
          x: mix(visMinX + 60, visMaxX - 180, R()),
          y: 35 + R() * 140,
          vx: (260 + R() * 140) * (R() < 0.3 ? -1 : 1),
          vy: 95 + R() * 65,
          t: 0, dur: 0.58
        };
        nextShoot = 18 + R() * 24;
      }
      if (shoot) {
        shoot.t += dt;
        if (shoot.t >= shoot.dur) shoot = null;
      }
    } else {
      shoot = null;
    }

    // Sand motes when windy
    if (wind > 0.55) {
      for (var sm = 0; sm < sandMotes.length; sm++) {
        var m = sandMotes[sm];
        m.x += m.sp * wind * dt;
        if (m.x > 1290) { m.x = 340 + R() * 120; m.y = 415 + R() * 105; }
      }
    }

    // Boats scheduler
    for (var k = boats.length - 1; k >= 0; k--) {
      var bt = boats[k];
      var targetSp = bt.baseSpeed * (0.75 + wind * 0.65);
      if (bt.mode === 'anchor' && bt.state === 'moving') {
        if ((bt.dir > 0 && bt.x >= bt.anchorX) || (bt.dir < 0 && bt.x <= bt.anchorX)) {
          bt.state = 'anchored';
        }
      } else if (bt.state === 'anchored') {
        targetSp = 0;
        bt.anchorTimer -= dt;
        if (bt.anchorTimer <= 0) bt.state = 'departing';
      }
      if (bt.mode === 'gust' && !bt.gustDone && bt.state === 'moving') {
        if ((bt.dir > 0 && bt.x >= bt.gustX) || (bt.dir < 0 && bt.x <= bt.gustX)) {
          bt.state = 'gusting'; bt.gustTimer = 0; bt.gustDone = true;
        }
      }
      bt.speed += (targetSp - bt.speed) * Math.min(1, dt * 1.4);
      bt.x += bt.dir * bt.speed * dt;

      // Heel / near-capsize gust roll (rigid rotation around waterline pivot!)
      var targetHeel = Math.sin(tSec * 1.3 + bt.bobPh) * (0.025 + wind * 0.045);
      if (bt.state === 'gusting') {
        bt.gustTimer += dt;
        var gDur = 4.6;
        if (bt.gustTimer < gDur) {
          var gp = Math.sin((bt.gustTimer / gDur) * Math.PI);
          // 25°–33° dramatic heel before recovering!
          targetHeel = bt.dir * (0.44 + wind * 0.14) * gp;
        } else {
          bt.state = 'moving';
        }
      } else if (wind > 0.7 && gustWave > 0.45) {
        targetHeel += bt.dir * 0.16 * gustWave;
      }
      bt.heel += (targetHeel - bt.heel) * Math.min(1, dt * 3.5);

      if ((bt.dir > 0 && bt.x > 1430) || (bt.dir < 0 && bt.x < -150)) {
        boats.splice(k, 1);
      }
    }
    var maxBoats = opts.lite ? 1 : 2;
    if (boats.length < maxBoats) {
      nextBoatSpawn -= dt;
      if (nextBoatSpawn <= 0) {
        if (R() < 0.78) {
          boats.push(createBoat(false));
          boats.sort(function(a, b) { return a.y - b.y; });
        }
        nextBoatSpawn = 12 + R() * 22;
      }
    }

    // Desert caravan & campment scheduler
    if (desert.state === 'empty') {
      desert.campAlpha = Math.max(0, desert.campAlpha - dt * 0.4);
      desert.timer -= dt;
      if (desert.timer <= 0) {
        var nr = R();
        if (nr < 0.55) {
          desert.state = 'caravan_pass';
          var d = R() < 0.5 ? 1 : -1;
          setupCaravan(d, d > 0 ? 560 : 1290);
        } else {
          desert.state = 'caravan_to_camp';
          desert.campX = 790 + (R() - 0.5) * 110;
          desert.tentKey = R() < 0.55 ? 'tent1' : 'tent2';
          setupCaravan(1, 560);
        }
      }
    } else if (desert.state === 'caravan_pass') {
      desert.carX += desert.carDir * desert.carSpeed * dt;
      if (R() < dt * 1.6) desert.footprints.push({ x: desert.carX, a: 0.35 });
      if ((desert.carDir > 0 && desert.carX > 1340) || (desert.carDir < 0 && desert.carX < 540)) {
        desert.state = 'empty'; desert.timer = 16 + R() * 28;
      }
    } else if (desert.state === 'caravan_to_camp') {
      desert.carX += desert.carSpeed * dt;
      if (desert.carX >= desert.campX - 24) {
        desert.state = 'camp_active'; desert.timer = 50 + R() * 45;
      }
    } else if (desert.state === 'camp_active') {
      desert.campAlpha = Math.min(1, desert.campAlpha + dt * 0.35);
      desert.timer -= dt;
      if (desert.timer <= 0) {
        desert.state = 'caravan_leave';
        setupCaravan(1, desert.campX + 10);
      }
    } else if (desert.state === 'caravan_leave') {
      desert.campAlpha = Math.max(0, desert.campAlpha - dt * 0.45);
      desert.carX += desert.carSpeed * dt;
      if (desert.carX > 1340) {
        desert.state = 'empty'; desert.timer = 18 + R() * 28;
      }
    }
    for (var fi = desert.footprints.length - 1; fi >= 0; fi--) {
      desert.footprints[fi].a -= dt * 0.04;
      if (desert.footprints[fi].a <= 0) desert.footprints.splice(fi, 1);
    }
  }

  /* ---------- Render frame ---------- */
  function render(now) {
    var tSec = (now - t0) / 1000;
    var dt = lastTime ? clamp((now - lastTime) / 1000, 0, 0.1) : 0.033;
    lastTime = now;

    var isLight = document.documentElement.dataset.theme === 'light';
    var h = getHour(tSec);
    var w = getWeights(h, isLight);
    if (!reduce) update(dt, tSec, w);

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Fallback base fill while plates load
    ctx.fillStyle = isLight ? '#d8e7f4' : '#0b1830';
    ctx.fillRect(0, 0, W, H);

    // 1. Base plates crossfade (sharp WebP cover)
    function drawPlate(im, alpha) {
      if (!im || alpha <= 0.005) return;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.drawImage(im, ox, oy, 1280 * sc, 720 * sc);
      ctx.restore();
    }
    // Draw dominant plate opaque first, then blend others cleanly
    if (w.jour >= w.coucher && w.jour >= w.nuit) {
      drawPlate(imgs.plates.jour, 1);
      drawPlate(imgs.plates.coucher, w.coucher);
      drawPlate(imgs.plates.nuit, w.nuit);
    } else if (w.coucher >= w.nuit) {
      drawPlate(imgs.plates.coucher, 1);
      drawPlate(imgs.plates.jour, w.jour);
      drawPlate(imgs.plates.nuit, w.nuit);
    } else {
      drawPlate(imgs.plates.nuit, 1);
      drawPlate(imgs.plates.coucher, w.coucher);
      drawPlate(imgs.plates.jour, w.jour);
    }

    // 2. Night stars & shooting star
    if (w.nuit > 0.15) {
      ctx.save();
      for (var i = 0; i < stars.length; i++) {
        var st = stars[i];
        var tw = 0.52 + 0.48 * Math.sin(tSec * st.sp + st.ph);
        var a = w.nuit * tw * 0.88;
        ctx.fillStyle = st.gold ? ('rgba(238,208,136,' + a + ')') : ('rgba(234,240,250,' + a + ')');
        ctx.beginPath();
        ctx.arc(ox + st.x * sc, oy + st.y * sc, st.r * sc, 0, Math.PI * 2);
        ctx.fill();
      }
      if (shoot) {
        var k = shoot.t / shoot.dur;
        var sx = ox + (shoot.x + shoot.vx * shoot.t) * sc;
        var sy = oy + (shoot.y + shoot.vy * shoot.t) * sc;
        var tx = sx - shoot.vx * 0.18 * sc;
        var ty = sy - shoot.vy * 0.18 * sc;
        var sa = Math.sin(k * Math.PI) * 0.95;
        var sg = ctx.createLinearGradient(sx, sy, tx, ty);
        sg.addColorStop(0, 'rgba(255,250,232,' + sa + ')');
        sg.addColorStop(1, 'rgba(255,250,232,0)');
        ctx.strokeStyle = sg;
        ctx.lineWidth = Math.max(1.2, 1.8 * sc);
        ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(tx, ty); ctx.stroke();
      }
      ctx.restore();
    }

    // 3. Saudi Umm al-Qura Moon (gold-wash night moon + faint daytime moon when appropriate)
    var moonAlpha = w.nuit > 0.15
      ? sstep(0.15, 0.55, w.nuit) * 0.96
      : (MOON_PHASE > 0.16 && MOON_PHASE < 0.84 ? 0.20 * w.jour : 0);
    if (moonAlpha > 0.02) {
      var isPort = W < H;
      var mx = isPort ? W * 0.16 : ox + mix(visMinX + 80, visMaxX - 80, 0.17) * sc;
      var my = isPort ? 210 : oy + 156 * sc;
      var mSize = isPort ? 56 : clamp(76 * sc, 52, 106);
      ctx.save();
      ctx.globalAlpha = moonAlpha;
      ctx.drawImage(moonCanvas, mx - mSize * 0.5, my - mSize * 0.5, mSize, mSize);
      ctx.restore();
    }

    // 4. Painted drifting clouds
    if (clouds.length > 0) {
      for (var ci = 0; ci < clouds.length; ci++) {
        var cl = clouds[ci];
        var cx = ox + cl.x * sc, cy = oy + cl.y * sc;
        var cImJ = imgs.cloudsJour[cl.idxJ];
        var cImC = imgs.cloudsCoucher[cl.idxC];
        if (w.jour > 0.05 && cImJ) {
          ctx.save();
          ctx.globalAlpha = cl.alpha * w.jour * 0.88;
          ctx.drawImage(cImJ, cx, cy, cImJ.naturalWidth * 0.72 * cl.scale * sc, cImJ.naturalHeight * 0.72 * cl.scale * sc);
          ctx.restore();
        }
        if (w.coucher > 0.05 && cImC) {
          ctx.save();
          ctx.globalAlpha = cl.alpha * w.coucher * 0.90;
          ctx.drawImage(cImC, cx, cy, cImC.naturalWidth * 0.72 * cl.scale * sc, cImC.naturalHeight * 0.72 * cl.scale * sc);
          ctx.restore();
        }
        if (w.nuit > 0.15 && cImJ) {
          // Subtle moonlit night clouds
          ctx.save();
          ctx.globalAlpha = cl.alpha * w.nuit * 0.14;
          ctx.drawImage(cImJ, cx, cy, cImJ.naturalWidth * 0.72 * cl.scale * sc, cImJ.naturalHeight * 0.72 * cl.scale * sc);
          ctx.restore();
        }
      }
    }

    // 5. Flapping ink-brush birds (day / sunset)
    if (birds.length > 0 && w.nuit < 0.75) {
      ctx.save();
      var bAlpha = (1 - w.nuit) * 0.65;
      ctx.strokeStyle = w.coucher > 0.4 ? ('rgba(72,42,28,' + bAlpha + ')') : ('rgba(46,56,74,' + bAlpha + ')');
      ctx.lineWidth = Math.max(1.1, 1.4 * sc);
      ctx.lineCap = 'round';
      for (var bi = 0; bi < birds.length; bi++) {
        var bd = birds[bi];
        var bx = ox + bd.x * sc, by = oy + bd.y * sc, bs = bd.sz * sc;
        var fl = Math.sin(tSec * bd.flap + bd.phase) * bs * 0.65;
        ctx.beginPath();
        ctx.moveTo(bx - bs, by + fl);
        ctx.quadraticCurveTo(bx - bs * 0.4, by - bs * 0.45, bx, by);
        ctx.quadraticCurveTo(bx + bs * 0.4, by - bs * 0.45, bx + bs, by + fl);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 6. Palms layer (optional per visit, rigid gentle wind sway around base)
    if (hasPalms) {
      var sway = (Math.sin(tSec * (0.9 + wind * 1.4)) * 0.018 + Math.sin(tSec * 2.1) * 0.006) * (0.25 + wind * 1.15);
      function drawPalm(key, alpha) {
        var im = imgs.palms[key];
        if (!im || alpha <= 0.02) return;
        var p = SCENES[key].palms;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(ox + p.footX * sc, oy + p.footY * sc);
        ctx.rotate(sway);
        ctx.drawImage(im, (p.x - p.footX) * sc, (p.y - p.footY) * sc, p.w * sc, p.h * sc);
        ctx.restore();
      }
      drawPalm('jour', w.jour);
      drawPalm('coucher', w.coucher);
      drawPalm('nuit', w.nuit);
    }

    // 7. Background Desert: footprints, campment, & walking caravan (small scale, rigid sprites!)
    var sheet = pickSpriteSheet(w);
    var hz = SCENES.jour.hz * w.jour + SCENES.coucher.hz * w.coucher + SCENES.nuit.hz * w.nuit;
    function duneFootY(sx) {
      var rJ = ridgeYAt('jour', sx), rC = ridgeYAt('coucher', sx), rN = ridgeYAt('nuit', sx);
      var ry = rJ * w.jour + rC * w.coucher + rN * w.nuit;
      // Sit naturally on the sandy slope below the ridge crest and above the sea
      return clamp(ry + 28, ry + 14, hz - 8);
    }

    // Subtle fading footprints
    if (desert.footprints.length > 0) {
      ctx.save();
      for (var fi = 0; fi < desert.footprints.length; fi++) {
        var fp = desert.footprints[fi];
        var fy = duneFootY(fp.x);
        ctx.fillStyle = w.nuit > 0.5 ? ('rgba(10,16,30,' + fp.a * 0.5 + ')') : ('rgba(115,82,42,' + fp.a + ')');
        ctx.fillRect(ox + fp.x * sc, oy + fy * sc, 2.2 * sc, 1.2 * sc);
      }
      ctx.restore();
    }

    // Campment (tent, kneeling camels, seated bedouin, campfire + warm glow)
    if (desert.campAlpha > 0.02 && sheet) {
      var ca = desert.campAlpha;
      var cx = desert.campX;
      var cy = duneFootY(cx);
      var cScale = 0.21;
      // Warm campfire glow on sand/tent at sunset & night
      var fireGlow = (w.nuit * 0.9 + w.coucher * 0.5 + 0.15) * ca;
      var flick = 0.85 + 0.15 * Math.sin(tSec * 13.5) * Math.cos(tSec * 7.2);
      if (fireGlow > 0.1) {
        var fx = ox + (cx + 18) * sc, fy = oy + (cy - 4) * sc;
        var fg = ctx.createRadialGradient(fx, fy, 1, fx, fy, 42 * sc * flick);
        fg.addColorStop(0, 'rgba(255,178,76,' + (0.48 * fireGlow) + ')');
        fg.addColorStop(0.5, 'rgba(240,120,40,' + (0.18 * fireGlow) + ')');
        fg.addColorStop(1, 'rgba(240,120,40,0)');
        ctx.save(); ctx.fillStyle = fg; ctx.fillRect(fx - 46 * sc, fy - 46 * sc, 92 * sc, 92 * sc); ctx.restore();
      }
      drawSprite(sheet, desert.tentKey, cx - 10, cy + 2, cScale * 1.08, false, 0, ca);
      drawSprite(sheet, 'ck', cx - 54, duneFootY(cx - 54) + 3, cScale * 0.92, false, 0, ca);
      if (desert.hasString) {
        drawSprite(sheet, 'string', cx - 96, duneFootY(cx - 96) + 2, cScale * 0.82, false, 0, ca);
      }
      drawSprite(sheet, 'bs', cx + 8, cy + 3, cScale * 0.85, false, 0, ca);
      // Campfire sprite (always warm!)
      drawSprite(imgs.spRaw || sheet, 'fire', cx + 22, cy + 3, cScale * (0.78 + 0.05 * flick), false, 0, ca);
      // Tiny rising embers at night/sunset
      if (fireGlow > 0.3 && !reduce) {
        ctx.save();
        for (var e = 0; e < 5; e++) {
          var ek = (tSec * 0.45 + e * 0.21) % 1;
          var ex = ox + (cx + 22 + Math.sin(tSec * 3 + e * 2) * 3.5 + wind * ek * 14) * sc;
          var ey = oy + (cy - 4 - ek * 24) * sc;
          ctx.fillStyle = 'rgba(255,205,115,' + ((1 - ek) * fireGlow * 0.85) + ')';
          ctx.fillRect(ex, ey, 1.5 * sc, 1.5 * sc);
        }
        ctx.restore();
      }
    }

    // Walking caravan (discrete frame-by-frame walk poses, rigid translation only!)
    if ((desert.state === 'caravan_pass' || desert.state === 'caravan_to_camp' || desert.state === 'caravan_leave') && sheet) {
      var flipCar = desert.carDir < 0;
      for (var ci2 = 0; ci2 < desert.caravan.length; ci2++) {
        var u = desert.caravan[ci2];
        var ux = desert.carX + u.offset * desert.carDir;
        if (ux < 545 || ux > 1300) continue;
        var uy = duneFootY(ux);
        var frameIdx = Math.floor(tSec * 4.4 + u.phase) % 4;
        var spKey = (u.type === 'camel' ? 'cw' : 'bw') + frameIdx;
        var stepBob = (frameIdx === 1 || frameIdx === 3) ? -0.8 : 0;
        drawSprite(sheet, spKey, ux, uy + stepBob, u.type === 'camel' ? 0.165 : 0.15, flipCar, 0, 0.94);
      }
    }

    // Subtle windblown sand wisps over dunes when windy
    if (wind > 0.58 && w.nuit < 0.85) {
      ctx.save();
      var sColor = w.coucher > 0.4 ? '240,185,120' : '236,214,174';
      for (var sm2 = 0; sm2 < sandMotes.length; sm2++) {
        var m2 = sandMotes[sm2];
        ctx.fillStyle = 'rgba(' + sColor + ',' + (m2.a * (wind - 0.5) * 1.4) + ')';
        ctx.fillRect(ox + m2.x * sc, oy + m2.y * sc, m2.sz * 5 * sc, m2.sz * 0.7 * sc);
      }
      ctx.restore();
    }

    // 8. Subtle Foreground Sea Shimmer (STRICTLY below hz + 5, never melting shoreline!)
    ctx.save();
    var seaTop = oy + (hz + 6) * sc;
    ctx.beginPath();
    ctx.rect(0, seaTop, W, H - seaTop);
    ctx.clip();
    var shimCol = w.nuit > 0.55 ? '210,224,248' : (w.coucher > 0.4 ? '255,212,148' : '255,255,255');
    var shimBaseA = w.nuit > 0.55 ? 0.10 : (w.coucher > 0.4 ? 0.16 : 0.15);
    for (var rw = 0; rw < 26; rw++) {
      var depthT = rw / 26;
      var ry = oy + mix(hz + 10, 712, depthT * depthT) * sc;
      var rx = ox + (((rw * 173 + tSec * (12 + wind * 24) * (0.4 + depthT)) % 1360) - 40) * sc;
      var rLen = (24 + depthT * 70) * sc;
      var pulse = 0.5 + 0.5 * Math.sin(tSec * (1.8 + wind) + rw * 1.7);
      ctx.fillStyle = 'rgba(' + shimCol + ',' + (shimBaseA * pulse) + ')';
      ctx.fillRect(rx, ry, rLen, Math.max(1, (1 + depthT * 1.2) * sc));
    }
    ctx.restore();

    // 9. Foreground Sea Boats (rigid sprites + water reflection + wake + night lantern)
    if (sheet && boats.length > 0) {
      for (var bk = 0; bk < boats.length; bk++) {
        var b = boats[bk];
        var bobY = Math.sin(tSec * (1.5 + wind * 0.8) + b.bobPh) * (1.4 + b.depth * 1.6);
        var flipB = b.dir < 0;
        var spDef = SP[b.key];

        // Subtle moving wake behind boat
        if (b.speed > 2) {
          ctx.save();
          var wx = ox + b.x * sc, wy = oy + (b.y + bobY) * sc;
          var wLen = clamp(b.speed * 3.8 * b.scale, 18, 95) * sc;
          var wg = ctx.createLinearGradient(wx, wy, wx - b.dir * wLen, wy);
          wg.addColorStop(0, 'rgba(255,252,244,' + (w.nuit > 0.5 ? 0.14 : 0.28) + ')');
          wg.addColorStop(1, 'rgba(255,252,244,0)');
          ctx.strokeStyle = wg;
          ctx.lineWidth = Math.max(1.2, 2.2 * b.scale * sc);
          ctx.beginPath();
          ctx.moveTo(wx - b.dir * 12 * b.scale * sc, wy);
          ctx.lineTo(wx - b.dir * wLen, wy + 3 * sc);
          ctx.moveTo(wx - b.dir * 12 * b.scale * sc, wy);
          ctx.lineTo(wx - b.dir * wLen * 0.85, wy - 2 * sc);
          ctx.stroke();
          ctx.restore();
        }

        // Soft vertical water reflection beneath waterline
        ctx.save();
        ctx.globalAlpha = w.nuit > 0.5 ? 0.18 : 0.22;
        ctx.translate(ox + b.x * sc, oy + (b.y + bobY + 1) * sc);
        ctx.scale(flipB ? -1 : 1, -0.34);
        ctx.rotate(-b.heel * 0.6);
        var rwB = spDef.w * b.scale * sc, rhB = spDef.h * b.scale * sc;
        ctx.drawImage(sheet, spDef.x, spDef.y, spDef.w, spDef.h, -rwB * 0.5, -spDef.foot * b.scale * sc, rwB, rhB);
        ctx.restore();

        // Main boat sprite (rigid translate + rotate around waterline!)
        drawSprite(sheet, b.key, b.x, b.y + bobY, b.scale, flipB, b.heel, 0.98);

        // Spray burst when heeling hard in a gust
        if (b.state === 'gusting' && Math.abs(b.heel) > 0.25) {
          ctx.save();
          var spX = ox + (b.x + b.dir * spDef.w * b.scale * 0.32) * sc;
          var spY = oy + (b.y + bobY - 2) * sc;
          ctx.fillStyle = 'rgba(255,255,255,' + (w.nuit > 0.5 ? 0.28 : 0.52) + ')';
          for (var p = 0; p < 5; p++) {
            ctx.beginPath();
            ctx.arc(spX + (Math.sin(tSec * 12 + p) * 6) * sc, spY - (p * 2.2) * sc, (1.5 + p * 0.4) * sc, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }

        // Flickering warm lantern glow at night
        if (w.nuit > 0.25) {
          var lFlick = 0.85 + 0.15 * Math.sin(tSec * 9.5 + b.bobPh);
          var lx = ox + (b.x + b.dir * spDef.w * b.scale * 0.26) * sc;
          var ly = oy + (b.y + bobY - spDef.h * b.scale * 0.24) * sc;
          var lr = 24 * b.scale * sc * lFlick;
          var lg = ctx.createRadialGradient(lx, ly, 0.5, lx, ly, lr);
          lg.addColorStop(0, 'rgba(255,222,135,' + (0.9 * w.nuit) + ')');
          lg.addColorStop(0.35, 'rgba(255,172,72,' + (0.35 * w.nuit) + ')');
          lg.addColorStop(1, 'rgba(255,160,60,0)');
          ctx.save();
          ctx.fillStyle = lg;
          ctx.beginPath(); ctx.arc(lx, ly, lr, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        }
      }
    }

    // 10. Subtle upper-sky readability gradient for hero text (never muddies dunes/sea!)
    if (!opts.noReadabilityVeil) {
      var rg = ctx.createLinearGradient(0, 0, 0, H * 0.52);
      if (isLight) {
        rg.addColorStop(0, 'rgba(248,244,234,0.34)');
        rg.addColorStop(0.55, 'rgba(248,244,234,0.14)');
        rg.addColorStop(1, 'rgba(248,244,234,0)');
      } else {
        rg.addColorStop(0, 'rgba(7,15,32,0.42)');
        rg.addColorStop(0.55, 'rgba(7,15,32,0.14)');
        rg.addColorStop(1, 'rgba(7,15,32,0)');
      }
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, W, H * 0.52);
    }

    ctx.restore();
  }

  return {
    resize: updateLayout,
    render: render,
    setOnReady: function(fn) { onReadyRedraw = fn; },
    reduce: reduce
  };
}


window.btHeroInit = function() {
  if (window.__btHeroStop) { try { window.__btHeroStop(); } catch (e) {} }
  var heroBg = document.querySelector('.hero .m-bg');
  if (!heroBg) return;

  var host = document.getElementById('bt-bg');
  if (!host) {
    host = document.createElement('div');
    host.id = 'bt-bg';
    host.className = 'bt-bg';
    host.setAttribute('aria-hidden', 'true');
    document.body.prepend(host);
  }
  heroBg.style.display = 'none';
  document.body.classList.add('has-bg');

  var cv = document.createElement('canvas');
  cv.className = 'skycv';
  cv.setAttribute('aria-hidden', 'true');
  host.prepend(cv);

  var eng = createLavisEngine(cv, host, { lite: false });
  if (!eng) return;

  var KH = 1.08, VH = 0, lastW = 0, lastVH = 0;
  function size() {
    var w = host.clientWidth || innerWidth;
    VH = host.clientHeight || innerHeight;
    var h = Math.round(VH * KH);
    eng.resize(w, h);
    par();
  }
  var parPend = false;
  function par() {
    if (eng.reduce) { cv.style.transform = ''; return; }
    var docH = Math.max(1, document.documentElement.scrollHeight - VH);
    var p = Math.max(0, Math.min(1, scrollY / docH));
    cv.style.transform = 'translate3d(0,' + (-p * VH * (KH - 1)).toFixed(1) + 'px,0)';
  }
  function parQ() {
    if (parPend) return;
    parPend = true;
    requestAnimationFrame(function() { parPend = false; par(); });
  }
  addEventListener('scroll', parQ, { passive: true });

  var running = false, last = 0, vis = true, dead = false, ro, io, mo, rIv;
  function kill() {
    removeEventListener('scroll', parQ);
    dead = true; running = false;
    try { ro && ro.disconnect(); io && io.disconnect(); mo && mo.disconnect(); } catch (e) {}
    document.removeEventListener('visibilitychange', onVis);
    clearInterval(rIv);
    if (cv.parentNode) cv.remove();
  }
  function onVis() {
    if (host.isConnected) document.hidden ? stop() : start();
    else kill();
  }
  function loop(now) {
    if (!running) return;
    if (dead || !host.isConnected) { kill(); return; }
    requestAnimationFrame(loop);
    if (now - last < 33) return;
    if (window.__btTouch && performance.now() - window.__btSc < 120) return;
    last = now;
    eng.render(now);
  }
  function start() {
    if (dead || eng.reduce || running || !vis || document.hidden) return;
    running = true;
    requestAnimationFrame(loop);
  }
  function stop() { running = false; }

  window.__btHeroStop = kill;
  eng.setOnReady(function() { if (!dead && (!running || eng.reduce)) eng.render(performance.now()); });

  size();
  lastW = host.clientWidth; lastVH = host.clientHeight;
  if (window.ResizeObserver) {
    ro = new ResizeObserver(function() {
      if (dead) return;
      if (host.clientWidth === lastW && Math.abs(host.clientHeight - lastVH) < 150) return;
      lastW = host.clientWidth; lastVH = host.clientHeight;
      size();
      if (eng.reduce || !running) eng.render(performance.now());
    });
    ro.observe(host);
  }
  if (window.IntersectionObserver) {
    io = new IntersectionObserver(function(e) {
      if (dead) return;
      if (!host.isConnected) { kill(); return; }
      vis = e[0].isIntersecting;
      vis ? start() : stop();
    });
    io.observe(host);
  }
  document.addEventListener('visibilitychange', onVis);
  if (window.MutationObserver) {
    mo = new MutationObserver(function() {
      if (dead) return;
      if (!host.isConnected) { kill(); return; }
      if (!running) eng.render(performance.now());
    });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  }
  eng.render(performance.now());
  start();
  if (eng.reduce) rIv = setInterval(function() { if (!host.isConnected) { kill(); return; } eng.render(performance.now()); }, 60000);
};

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', window.btHeroInit);
else window.btHeroInit();
})();
