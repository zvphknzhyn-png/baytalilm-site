/* BAYT AL-ILM — Coran intégral (Sourates + Mushaf 604 pages + Tafasir reconnus) */
(function(){
  const $ = id => document.getElementById(id);
  const root = document.getElementById('q-app');
  if (!root) return;

  const TAFSIR_SOURCES = {
    'ibn-kathir-ar': {
      label: 'Tafsir Ibn Kathir (Arabe)',
      author: 'Al-Hafiz Ibn Kathir (m. 774 H) — Source reconnue',
      lang: 'ar',
      cdn: s => 'https://cdn.jsdelivr.net/gh/spa5k/tafsir_api@main/tafsir/ar-tafsir-ibn-kathir/' + s + '.json'
    },
    'ibn-kathir-en': {
      label: 'Tafsir Ibn Kathir (Anglais abrégé)',
      author: 'Ibn Kathir Abridged — Darussalam / Quran.com',
      lang: 'en',
      cdn: s => 'https://cdn.jsdelivr.net/gh/spa5k/tafsir_api@main/tafsir/en-tafisr-ibn-kathir/' + s + '.json'
    },
    'as-saadi-ar': {
      label: "Tafsir As-Sa'di (Arabe)",
      author: "Cheikh Abd ar-Rahman as-Sa'di (m. 1376 H) — Clair et reconnu",
      lang: 'ar',
      cdn: s => 'https://cdn.jsdelivr.net/gh/spa5k/tafsir_api@main/tafsir/ar-tafsir-as-saadi/' + s + '.json'
    },
    'muyassar-ar': {
      label: 'Tafsir Al-Muyassar (Arabe simplifié)',
      author: 'Complexe du Roi Fahd pour l’impression du Saint Coran — Local & instantané',
      lang: 'ar',
      local: true
    }
  };

  const state = {
    idx: null,
    mode: 'surah', // 'surah' | 'mushaf'
    surah: 1,
    page: 1,
    showFr: true,
    showTr: false,
    arSize: 36,
    surahCache: new Map(),
    bucketCache: new Map(),
    tafsirCache: new Map(),
    activeTafsirKey: 'ibn-kathir-ar',
    tafsirCtx: null, // {s, a, ar, fr, my}
    audio: new Audio(),
    playingGlobal: null,
    playQueue: [],
    playIdx: -1
  };

  const ARABIC_DIGITS = ['٠','١','٢','٣','٤','٥','٦','٧','٨','٩'];
  const toArNum = n => String(n).replace(/\d/g, d => ARABIC_DIGITS[+d]);

  function toast(msg){
    const t = $('q-toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('on');
    clearTimeout(toast._t);
    toast._t = setTimeout(() => t.classList.remove('on'), 2200);
  }

  function loadBookmark(){
    try { return JSON.parse(localStorage.getItem('bt-quran-bm') || 'null'); } catch(e){ return null; }
  }
  function saveBookmark(bm){
    try { localStorage.setItem('bt-quran-bm', JSON.stringify(bm)); } catch(e){}
    renderBookmarkBtn();
    toast('Marque-page enregistré (' + bm.label + ')');
  }
  function renderBookmarkBtn(){
    const bm = loadBookmark(), btn = $('q-resume');
    if (!btn) return;
    if (bm && bm.label) {
      btn.textContent = 'Reprendre : ' + bm.label;
      btn.classList.add('show');
    } else {
      btn.classList.remove('show');
    }
  }

  function applyPrefs(){
    root.classList.toggle('hide-fr', !state.showFr);
    root.classList.toggle('hide-tr', !state.showTr);
    document.documentElement.style.setProperty('--q-ar-size', state.arSize + 'px');
    $('btn-fr').classList.toggle('on', state.showFr);
    $('btn-tr').classList.toggle('on', state.showTr);
  }

  async function fetchJson(url){
    const r = await fetch(url);
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return r.json();
  }

  async function getSurah(n){
    if (state.surahCache.has(n)) return state.surahCache.get(n);
    const data = await fetchJson('assets/data/quran/surah/' + n + '.json');
    state.surahCache.set(n, data);
    return data;
  }

  async function getMushafPage(p){
    const b = Math.ceil(p / 10);
    const key = String(b).padStart(2, '0');
    if (!state.bucketCache.has(key)) {
      const data = await fetchJson('assets/data/quran/mushaf/' + key + '.json');
      state.bucketCache.set(key, data);
    }
    // Prefetch adjacent bucket silently
    const nextB = b + 1;
    if (nextB <= 61) {
      const nk = String(nextB).padStart(2, '0');
      if (!state.bucketCache.has(nk)) {
        fetchJson('assets/data/quran/mushaf/' + nk + '.json').then(d => state.bucketCache.set(nk, d)).catch(()=>{});
      }
    }
    return state.bucketCache.get(key)[String(p)];
  }

  function renderSurahList(filter){
    const q = (filter || '').trim().toLowerCase();
    const list = $('q-slist');
    const frag = document.createDocumentFragment();
    state.idx.surahs.forEach(s => {
      if (q) {
        const hay = (s.n + ' ' + s.fr + ' ' + s.m + ' ' + s.ar + ' ' + s.t).toLowerCase();
        if (!hay.includes(q)) return;
      }
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'q-sitem' + (s.n === state.surah ? ' on' : '');
      btn.dataset.s = s.n;
      btn.innerHTML =
        '<span class="q-snum">' + s.n + '</span>' +
        '<span class="q-sinfo"><b>' + esc(s.fr) + '</b><small>' + esc(s.m) + ' · ' + s.c + ' v.</small></span>' +
        '<span class="q-sar" lang="ar" dir="rtl">' + esc(s.ar.replace(/^سُورَةُ\s+/, '')) + '</span>';
      btn.addEventListener('click', () => openSurah(s.n));
      frag.appendChild(btn);
    });
    list.innerHTML = '';
    list.appendChild(frag);
  }

  function populateSelects(){
    const ms = $('q-mob-select');
    const mSurah = $('m-surah-sel');
    const mJuz = $('m-juz-sel');
    const opts = state.idx.surahs.map(s =>
      '<option value="' + s.n + '">' + s.n + '. ' + esc(s.fr) + ' — ' + esc(s.m) + ' (' + s.c + ' v.)</option>'
    ).join('');
    ms.innerHTML = opts;
    mSurah.innerHTML = opts;
    mJuz.innerHTML = state.idx.juz.map(j =>
      '<option value="' + j.p + '">Juz ' + j.j + ' (Page ' + j.p + ')</option>'
    ).join('');
  }

  async function openSurah(n, scrollToAyah){
    state.surah = Math.max(1, Math.min(114, +n || 1));
    $('q-mob-select').value = String(state.surah);
    document.querySelectorAll('.q-sitem').forEach(el => el.classList.toggle('on', +el.dataset.s === state.surah));
    const main = $('q-main');
    main.innerHTML = '<div class="q-loading">Chargement de la sourate…</div>';
    try {
      const s = await getSurah(state.surah);
      let html =
        '<div class="q-sbanner">' +
          '<div>' +
            '<h2 class="serif">' + s.n + '. ' + esc(s.fr) + ' <span class="ar" lang="ar" dir="rtl">' + esc(s.ar) + '</span></h2>' +
            '<div class="q-smeta"><span>' + esc(s.m) + '</span><span>·</span><span>' + esc(s.t) + '</span><span>·</span><span>' + s.ayahs.length + ' versets</span><span>·</span><span>Pages ' + s.p + '–' + s.pe + '</span></div>' +
          '</div>' +
          '<div class="q-sactions">' +
            '<button type="button" class="btn btn-p btn-sm" id="q-play-surah">▶ Écouter la sourate</button>' +
            '<button type="button" class="btn btn-g btn-sm" id="q-open-mushaf-here">Ouvrir en Mushaf (p. ' + s.p + ')</button>' +
          '</div>' +
        '</div>';
      if (s.n !== 1 && s.n !== 9) {
        html += '<div class="q-bism" lang="ar" dir="rtl">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</div>';
      }
      html += '<div class="q-ayahs">';
      for (const a of s.ayahs) {
        html +=
          '<article class="q-ayah" id="ayah-' + s.n + '-' + a.a + '" data-g="' + a.g + '">' +
            '<div class="q-ahead">' +
              '<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">' +
                '<span class="q-akey">' + s.n + ':' + a.a + '</span>' +
                '<span class="q-ameta">Page ' + a.p + ' · Juz ' + a.j + (a.sj ? ' · Prosternation' : '') + '</span>' +
              '</div>' +
              '<div class="q-aacts">' +
                '<button type="button" class="q-abtn" data-act="play" data-a="' + a.a + '" data-g="' + a.g + '">▶ Audio</button>' +
                '<button type="button" class="q-abtn" data-act="tafsir" data-a="' + a.a + '">Tafsir</button>' +
                '<button type="button" class="q-abtn" data-act="bm" data-a="' + a.a + '" data-p="' + a.p + '">★ Repère</button>' +
                '<button type="button" class="q-abtn" data-act="copy" data-a="' + a.a + '">Copier</button>' +
              '</div>' +
            '</div>' +
            '<p class="q-aar" lang="ar" dir="rtl">' + esc(a.ar) + ' <span class="m-end">﴿' + toArNum(a.a) + '﴾</span></p>' +
            '<p class="q-atr">' + esc(a.tr) + '</p>' +
            '<p class="q-afr">' + esc(a.fr) + '</p>' +
          '</article>';
      }
      html += '</div>';
      html += '<div class="q-snav">' +
        (s.n > 1 ? '<button type="button" class="btn btn-g" id="q-prev-s">← Sourate précédente</button>' : '<span></span>') +
        (s.n < 114 ? '<button type="button" class="btn btn-p" id="q-next-s">Sourate suivante →</button>' : '<span></span>') +
      '</div>';
      main.innerHTML = html;

      $('q-play-surah').addEventListener('click', () => playSurahFrom(s, 0));
      $('q-open-mushaf-here').addEventListener('click', () => { setMode('mushaf'); openPage(s.p); });
      if ($('q-prev-s')) $('q-prev-s').addEventListener('click', () => { openSurah(s.n - 1); window.scrollTo({top: 0, behavior: 'smooth'}); });
      if ($('q-next-s')) $('q-next-s').addEventListener('click', () => { openSurah(s.n + 1); window.scrollTo({top: 0, behavior: 'smooth'}); });

      main.querySelectorAll('.q-abtn').forEach(btn => {
        btn.addEventListener('click', () => {
          const an = +btn.dataset.a;
          const ayahObj = s.ayahs.find(x => x.a === an);
          if (!ayahObj) return;
          const act = btn.dataset.act;
          if (act === 'play') {
            const idx = s.ayahs.indexOf(ayahObj);
            playSurahFrom(s, idx);
          } else if (act === 'tafsir') {
            openTafsir({ s: s.n, sFr: s.fr, a: ayahObj.a, ar: ayahObj.ar, fr: ayahObj.fr, my: ayahObj.my });
          } else if (act === 'bm') {
            saveBookmark({ mode: 'surah', s: s.n, a: ayahObj.a, p: ayahObj.p, label: s.fr + ' ' + s.n + ':' + ayahObj.a });
          } else if (act === 'copy') {
            const txt = ayahObj.ar + '\n\n« ' + ayahObj.fr + ' »\n— Coran, ' + s.fr + ' (' + s.n + ':' + ayahObj.a + ')';
            navigator.clipboard?.writeText(txt).then(() => toast('Verset copié !')).catch(() => toast('Copie non disponible'));
          }
        });
      });

      if (scrollToAyah) {
        const el = $('ayah-' + s.n + '-' + scrollToAyah);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    } catch (err) {
      main.innerHTML = '<div class="q-loading">Erreur lors du chargement de la sourate. Veuillez réessayer.</div>';
    }
  }

  async function openPage(p){
    state.page = Math.max(1, Math.min(604, +p || 1));
    $('m-slider').value = String(state.page);
    $('m-page-input').value = String(state.page);
    $('m-pbadge').textContent = 'Page ' + state.page + ' / 604';
    const book = $('m-book');
    book.innerHTML = '<div class="q-loading">Chargement de la page ' + state.page + '…</div>';
    try {
      const pg = await getMushafPage(state.page);
      const firstSeg = pg.segs[0];
      $('m-surah-sel').value = String(firstSeg.s);

      let html =
        '<div class="m-book-top">' +
          '<span>Juz ' + pg.j + ' · Page ' + pg.p + ' / 604</span>' +
          '<span class="ar" lang="ar" dir="rtl">' + esc(firstSeg.sAr) + '</span>' +
        '</div>';

      const allVersesOnPage = [];
      html += '<div class="m-page-inner">';
      for (const seg of pg.segs) {
        if (seg.start) {
          html += '<div class="m-shead"><span class="ar" lang="ar" dir="rtl">' + esc(seg.sAr) + '</span><small>' + seg.s + '. ' + esc(seg.sFr) + ' — ' + esc(seg.sM) + '</small></div>';
          if (seg.bism) {
            html += '<div class="q-bism m-bism" lang="ar" dir="rtl">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</div>';
          }
        }
        html += '<div class="m-flow" lang="ar" dir="rtl">';
        for (const a of seg.ayahs) {
          allVersesOnPage.push({ s: seg.s, sFr: seg.sFr, ...a });
          html += '<span class="m-v" role="button" tabindex="0" data-s="' + seg.s + '" data-a="' + a.a + '" title="Toucher pour traduction, Tafsir et audio (' + seg.s + ':' + a.a + ')">' +
            esc(a.ar) + '<span class="m-end">﴿' + toArNum(a.a) + '﴾</span></span> ';
        }
        html += '</div>';
      }
      html += '</div>';

      html +=
        '<div class="m-inspect" id="m-inspect" aria-live="polite"></div>' +
        '<div class="m-book-foot">' +
          '<span>Page ' + pg.p + ' · Juz ' + pg.j + ' · Touchez un verset pour sa traduction, son Tafsir ou l’audio</span>' +
          '<button type="button" class="q-abtn" id="m-bm-page">★ Marquer cette page</button>' +
        '</div>';

      book.innerHTML = html;

      $('m-bm-page').addEventListener('click', () => {
        saveBookmark({ mode: 'mushaf', p: pg.p, s: firstSeg.s, label: 'Mushaf p. ' + pg.p + ' (' + firstSeg.sFr + ')' });
      });

      const inspectEl = $('m-inspect');
      function selectMushafVerse(el){
        const s = +el.dataset.s, a = +el.dataset.a;
        const v = allVersesOnPage.find(x => x.s === s && x.a === a);
        if (!v || !inspectEl) return;
        book.querySelectorAll('.m-v.sel').forEach(x => x.classList.remove('sel'));
        el.classList.add('sel');
        inspectEl.innerHTML =
          '<div class="m-ins-head">' +
            '<span class="q-akey">' + esc(v.sFr) + ' · ' + v.s + ':' + v.a + '</span>' +
            '<div class="m-ins-acts">' +
              '<button type="button" class="q-abtn" id="m-ins-play">▶ Écouter</button>' +
              '<button type="button" class="q-abtn" id="m-ins-taf">Tafsir</button>' +
              '<button type="button" class="q-abtn" id="m-ins-copy">Copier</button>' +
              '<button type="button" class="q-abtn" id="m-ins-close" aria-label="Fermer">✕</button>' +
            '</div>' +
          '</div>' +
          '<p class="m-ins-fr">' + esc(v.fr) + '</p>';
        inspectEl.classList.add('on');
        $('m-ins-play').addEventListener('click', () => playSingle(v.g, v.sFr + ' ' + v.s + ':' + v.a));
        $('m-ins-taf').addEventListener('click', () => openTafsir({ s: v.s, sFr: v.sFr, a: v.a, ar: v.ar, fr: v.fr, my: v.my }));
        $('m-ins-copy').addEventListener('click', () => {
          const txt = v.ar + '\n\n« ' + v.fr + ' »\n— Coran, ' + v.sFr + ' (' + v.s + ':' + v.a + ')';
          navigator.clipboard?.writeText(txt).then(() => toast('Verset copié !')).catch(() => toast('Copie non disponible'));
        });
        $('m-ins-close').addEventListener('click', () => {
          inspectEl.classList.remove('on');
          book.querySelectorAll('.m-v.sel').forEach(x => x.classList.remove('sel'));
        });
      }

      book.querySelectorAll('.m-v').forEach(el => {
        el.addEventListener('click', () => selectMushafVerse(el));
        el.addEventListener('keydown', e => {
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); selectMushafVerse(el); }
        });
      });
    } catch (err) {
      book.innerHTML = '<div class="q-loading">Erreur lors du chargement de la page ' + state.page + '.</div>';
    }
  }

  function setMode(mode){
    state.mode = mode;
    $('mode-surah').classList.toggle('on', mode === 'surah');
    $('mode-mushaf').classList.toggle('on', mode === 'mushaf');
    $('q-layout').classList.toggle('off', mode !== 'surah');
    $('m-wrap').classList.toggle('on', mode === 'mushaf');
    if (mode === 'mushaf') openPage(state.page);
  }

  // Audio player (Mishary Rashid Alafasy 128kbps)
  function playSingle(g, label){
    state.playQueue = [{ g, label }];
    state.playIdx = 0;
    startAudioTrack();
  }
  function playSurahFrom(surahObj, startIdx){
    state.playQueue = surahObj.ayahs.map(a => ({
      g: a.g,
      s: surahObj.n,
      a: a.a,
      label: surahObj.fr + ' — Verset ' + surahObj.n + ':' + a.a
    }));
    state.playIdx = startIdx;
    startAudioTrack();
  }
  function startAudioTrack(){
    const item = state.playQueue[state.playIdx];
    if (!item) { stopAudio(); return; }
    state.playingGlobal = item.g;
    state.audio.src = 'https://cdn.islamic.network/quran/audio/128/ar.alafasy/' + item.g + '.mp3';
    state.audio.play().catch(() => {});
    $('q-audio').classList.add('on');
    $('q-audio-title').textContent = item.label;
    $('q-audio-pp').textContent = '⏸';
    document.querySelectorAll('.q-ayah.playing').forEach(e => e.classList.remove('playing'));
    if (item.s && item.a) {
      const el = $('ayah-' + item.s + '-' + item.a);
      if (el) {
        el.classList.add('playing');
        el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    }
  }
  function stopAudio(){
    state.audio.pause();
    state.playingGlobal = null;
    $('q-audio').classList.remove('on');
    document.querySelectorAll('.q-ayah.playing').forEach(e => e.classList.remove('playing'));
  }
  state.audio.addEventListener('ended', () => {
    if (state.playIdx + 1 < state.playQueue.length) {
      state.playIdx++;
      startAudioTrack();
    } else {
      $('q-audio-pp').textContent = '▶';
    }
  });

  // Tafsir drawer
  async function openTafsir(ctx){
    state.tafsirCtx = ctx;
    $('t-back').classList.add('on');
    $('t-title').textContent = 'Tafsir — ' + ctx.sFr + ' (' + ctx.s + ':' + ctx.a + ')';
    $('t-verse-ar').textContent = ctx.ar;
    $('t-verse-fr').textContent = ctx.fr;
    await loadActiveTafsir();
  }

  async function loadActiveTafsir(){
    const ctx = state.tafsirCtx;
    if (!ctx) return;
    const key = state.activeTafsirKey;
    const src = TAFSIR_SOURCES[key];
    document.querySelectorAll('.t-tab').forEach(b => b.classList.toggle('on', b.dataset.t === key));
    $('t-src').textContent = src.label + ' · ' + src.author;
    const box = $('t-text');
    box.className = 't-text' + (src.lang === 'ar' ? ' ar' : '');
    if (src.local) {
      box.textContent = ctx.my || 'Texte non disponible pour ce verset.';
      return;
    }
    const cacheKey = key + ':' + ctx.s;
    box.textContent = 'Chargement du tafsir…';
    try {
      let arr = state.tafsirCache.get(cacheKey);
      if (!arr) {
        const raw = await fetchJson(src.cdn(ctx.s));
        arr = Array.isArray(raw) ? raw : (raw.ayahs || []);
        state.tafsirCache.set(cacheKey, arr);
      }
      // spa5k tafsir_api: each item has {ayah, surah, text}; sometimes multi-ayah commentary attaches to first ayah of group
      let found = arr.find(x => +x.ayah === ctx.a && x.text && x.text.trim());
      if (!found) {
        // Fallback: closest earlier ayah commentary in same surah (Ibn Kathir often groups consecutive verses)
        const earlier = arr.filter(x => +x.ayah <= ctx.a && x.text && x.text.trim()).sort((a,b) => b.ayah - a.ayah);
        if (earlier.length) found = earlier[0];
      }
      if (found && found.text) {
        const note = (+found.ayah !== ctx.a) ? ('[Commentaire groupé avec le verset ' + ctx.s + ':' + found.ayah + ']\n\n') : '';
        box.textContent = note + found.text.trim();
      } else {
        box.textContent = 'Commentaire non disponible pour ce verset dans cette édition. Essayez Tafsir Al-Muyassar ou As-Sa\'di.';
      }
    } catch (err) {
      box.textContent = 'Impossible de charger cette édition en ligne pour le moment. Vous pouvez consulter Tafsir Al-Muyassar (disponible hors ligne).';
    }
  }

  function esc(s){
    return String(s || '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  }

  // Bind UI events
  $('mode-surah').addEventListener('click', () => setMode('surah'));
  $('mode-mushaf').addEventListener('click', () => setMode('mushaf'));
  $('btn-fr').addEventListener('click', () => { state.showFr = !state.showFr; applyPrefs(); });
  $('btn-tr').addEventListener('click', () => { state.showTr = !state.showTr; applyPrefs(); });
  $('btn-az-minus').addEventListener('click', () => { state.arSize = Math.max(22, state.arSize - 2); applyPrefs(); });
  $('btn-az-plus').addEventListener('click', () => { state.arSize = Math.min(44, state.arSize + 2); applyPrefs(); });
  $('q-search').addEventListener('input', e => renderSurahList(e.target.value));
  $('q-mob-select').addEventListener('change', e => openSurah(+e.target.value));

  $('q-resume').addEventListener('click', () => {
    const bm = loadBookmark();
    if (!bm) return;
    if (bm.mode === 'mushaf') { setMode('mushaf'); openPage(bm.p); }
    else { setMode('surah'); openSurah(bm.s, bm.a); }
  });

  // Mushaf slider, jump & swipe
  $('m-slider').addEventListener('input', e => {
    $('m-pbadge').textContent = 'Page ' + e.target.value + ' / 604';
    $('m-page-input').value = e.target.value;
  });
  $('m-slider').addEventListener('change', e => openPage(+e.target.value));
  $('m-page-input').addEventListener('change', e => openPage(+e.target.value));
  $('m-surah-sel').addEventListener('change', e => {
    const s = state.idx.surahs.find(x => x.n === +e.target.value);
    if (s) openPage(s.p);
  });
  $('m-juz-sel').addEventListener('change', e => openPage(+e.target.value));
  $('m-prev').addEventListener('click', () => { if (state.page > 1) openPage(state.page - 1); });
  $('m-next').addEventListener('click', () => { if (state.page < 604) openPage(state.page + 1); });

  // Touch swipe on Mushaf book
  let touchX = 0, touchY = 0;
  $('m-book').addEventListener('touchstart', e => {
    if (e.touches.length === 1) { touchX = e.touches[0].clientX; touchY = e.touches[0].clientY; }
  }, { passive: true });
  $('m-book').addEventListener('touchend', e => {
    if (!e.changedTouches.length) return;
    const dx = e.changedTouches[0].clientX - touchX;
    const dy = e.changedTouches[0].clientY - touchY;
    if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.3) {
      // Swipe left => next page, swipe right => previous page
      if (dx < 0 && state.page < 604) openPage(state.page + 1);
      else if (dx > 0 && state.page > 1) openPage(state.page - 1);
    }
  }, { passive: true });

  // Keyboard navigation in Mushaf mode
  document.addEventListener('keydown', e => {
    if ($('t-back').classList.contains('on')) {
      if (e.key === 'Escape') $('t-back').classList.remove('on');
      return;
    }
    if (state.mode === 'mushaf' && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName || '')) {
      if (e.key === 'ArrowRight' && state.page < 604) openPage(state.page + 1);
      if (e.key === 'ArrowLeft' && state.page > 1) openPage(state.page - 1);
    }
  });

  // Tafsir modal controls
  $('t-close').addEventListener('click', () => $('t-back').classList.remove('on'));
  $('t-back').addEventListener('click', e => { if (e.target === $('t-back')) $('t-back').classList.remove('on'); });
  document.querySelectorAll('.t-tab').forEach(btn => {
    btn.addEventListener('click', () => {
      state.activeTafsirKey = btn.dataset.t;
      loadActiveTafsir();
    });
  });

  // Audio bar controls
  $('q-audio-pp').addEventListener('click', () => {
    if (state.audio.paused) { state.audio.play().catch(()=>{}); $('q-audio-pp').textContent = '⏸'; }
    else { state.audio.pause(); $('q-audio-pp').textContent = '▶'; }
  });
  $('q-audio-close').addEventListener('click', stopAudio);

  // Boot
  applyPrefs();
  renderBookmarkBtn();
  fetchJson('assets/data/quran/index.json').then(idx => {
    state.idx = idx;
    renderSurahList('');
    populateSelects();
    const params = new URLSearchParams(location.search);
    if (params.get('mode') === 'mushaf' || params.get('page')) {
      state.page = +(params.get('page') || 1);
      setMode('mushaf');
    } else {
      const s = +(params.get('s') || 1);
      openSurah(s);
    }
  }).catch(() => {
    $('q-main').innerHTML = '<div class="q-loading">Impossible de charger l’index du Coran.</div>';
  });
})();
