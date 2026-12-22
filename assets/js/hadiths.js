/* BAYT AL-ILM — Hadiths authentiques vérifiés par les savants */
(function(){
  const $ = id => document.getElementById(id);
  const app = $('h-app');
  if (!app) return;

  const PAGE_SIZE = 20;
  const state = {
    idx: null,
    colId: 'bukhari',
    colMeta: null,
    page: 1,
    query: '',
    section: '',
    grade: 'all',
    chunkCache: new Map(), // "colId:chunkNum" -> Array
    fullColCache: new Map(), // colId -> Array (loaded on demand when searching/filtering)
    filtered: null,
    searchToken: 0
  };

  function esc(s){
    return String(s || '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  }

  function toast(msg){
    const t = $('h-toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('on');
    clearTimeout(toast._t);
    toast._t = setTimeout(() => t.classList.remove('on'), 2200);
  }

  async function fetchJson(url){
    const r = await fetch(url);
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return r.json();
  }

  async function getChunk(colId, chunkNum){
    const key = colId + ':' + chunkNum;
    if (state.chunkCache.has(key)) return state.chunkCache.get(key);
    const fn = 'assets/data/hadiths/' + colId + '/c' + String(chunkNum).padStart(2, '0') + '.json?v=20261222p';
    const data = await fetchJson(fn);
    state.chunkCache.set(key, data);
    return data;
  }

  async function loadAllForCollection(colMeta, onProgress){
    if (state.fullColCache.has(colMeta.id)) return state.fullColCache.get(colMeta.id);
    const all = [];
    const batch = 4;
    for (let i = 1; i <= colMeta.chunks; i += batch) {
      const nums = [];
      for (let j = i; j < i + batch && j <= colMeta.chunks; j++) nums.push(j);
      const parts = await Promise.all(nums.map(n => getChunk(colMeta.id, n)));
      for (const p of parts) all.push(...p);
      if (onProgress) onProgress(Math.min(colMeta.chunks, i + batch - 1), colMeta.chunks);
    }
    state.fullColCache.set(colMeta.id, all);
    return all;
  }

  function renderCollections(){
    const box = $('h-cols');
    box.innerHTML = state.idx.collections.map(c =>
      '<button type="button" class="h-col' + (c.id === state.colId ? ' on' : '') + '" data-col="' + c.id + '">' +
        '<div class="h-col-top">' +
          '<span class="h-col-ar" lang="ar" dir="rtl">' + esc(c.ar) + '</span>' +
          '<span class="h-col-cnt">' + c.count.toLocaleString('fr-FR') + '</span>' +
        '</div>' +
        '<div class="h-col-name">' + esc(c.name) + '</div>' +
        '<div class="h-col-meta">' + (c.lang === 'fr' ? 'Français + Arabe' : 'Anglais + Arabe') + '</div>' +
      '</button>'
    ).join('');
    box.querySelectorAll('.h-col').forEach(btn => {
      btn.addEventListener('click', () => selectCollection(btn.dataset.col));
    });
  }

  function populateSections(){
    const sel = $('h-sec');
    const secs = state.colMeta.sections || [];
    if (!secs.length) {
      sel.innerHTML = '<option value="">Tous les chapitres</option>';
      sel.disabled = true;
      return;
    }
    sel.disabled = false;
    sel.innerHTML = '<option value="">Tous les chapitres (' + secs.length + ')</option>' +
      secs.map(s => '<option value="' + esc(s.id) + '">' + esc(s.id) + '. ' + esc(s.name) + ' (' + s.c + ')</option>').join('');
  }

  async function selectCollection(colId){
    state.colId = colId;
    state.colMeta = state.idx.collections.find(c => c.id === colId) || state.idx.collections[0];
    state.page = 1;
    state.query = '';
    state.section = '';
    state.grade = 'all';
    state.filtered = null;
    $('h-search').value = '';
    $('h-grade').value = 'all';
    renderCollections();
    populateSections();
    await renderCurrentView();
  }

  function isFiltered(){
    return !!(state.query.trim() || state.section || state.grade !== 'all');
  }

  async function applyFilters(){
    const tok = ++state.searchToken;
    const list = $('h-list');
    if (!isFiltered()) {
      state.filtered = null;
      state.page = 1;
      await renderCurrentView();
      return;
    }
    list.innerHTML = '<div class="h-loading" id="h-prog">Recherche dans ' + esc(state.colMeta.name) + '…</div>';
    try {
      const all = await loadAllForCollection(state.colMeta, (done, total) => {
        if (tok !== state.searchToken) return;
        const p = $('h-prog');
        if (p) p.textContent = 'Recherche en cours (' + done + '/' + total + ' blocs)…';
      });
      if (tok !== state.searchToken) return;
      const q = state.query.trim().toLowerCase();
      const sec = state.section;
      const gr = state.grade;
      state.filtered = all.filter(h => {
        if (sec && String(h.bn) !== sec) return false;
        if (gr === 'sahih' && h.gb !== 'sahih' && h.gb !== 'muttafaq') return false;
        if (gr === 'hasan' && h.gb !== 'hasan') return false;
        if (q) {
          if (String(h.n).toLowerCase() === q) return true;
          const hay = (String(h.n) + ' ' + (h.ti || '') + ' ' + (h.s || '') + ' ' + (h.t || '') + ' ' + (h.ar || '')).toLowerCase();
          return hay.includes(q);
        }
        return true;
      });
      state.page = 1;
      await renderCurrentView();
    } catch (err) {
      list.innerHTML = '<div class="h-loading">Erreur lors de la recherche. Veuillez réessayer.</div>';
    }
  }

  async function renderCurrentView(){
    const list = $('h-list');
    const col = state.colMeta;
    let pageItems = [];
    let totalCount = 0;

    if (state.filtered !== null) {
      totalCount = state.filtered.length;
      const start = (state.page - 1) * PAGE_SIZE;
      pageItems = state.filtered.slice(start, start + PAGE_SIZE);
    } else {
      totalCount = col.count;
      const startIdx = (state.page - 1) * PAGE_SIZE;
      const endIdx = Math.min(totalCount, startIdx + PAGE_SIZE);
      const firstChunk = Math.floor(startIdx / col.chunkSize) + 1;
      const lastChunk = Math.floor(Math.max(0, endIdx - 1) / col.chunkSize) + 1;
      list.innerHTML = '<div class="h-loading">Chargement des hadiths…</div>';
      try {
        const chunks = [];
        for (let c = firstChunk; c <= lastChunk; c++) chunks.push(await getChunk(col.id, c));
        const baseOffset = (firstChunk - 1) * col.chunkSize;
        const merged = chunks.flat();
        pageItems = merged.slice(startIdx - baseOffset, endIdx - baseOffset);
      } catch (err) {
        list.innerHTML = '<div class="h-loading">Erreur lors du chargement de ce recueil.</div>';
        return;
      }
    }

    const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
    const langTag = col.lang === 'en'
      ? '<span class="h-lang-note">Traduction anglaise + texte arabe</span>'
      : '<span class="h-lang-note">Français + texte arabe</span>';
    $('h-status').innerHTML =
      '<div><strong>' + esc(col.name) + '</strong> — ' + totalCount.toLocaleString('fr-FR') + ' hadiths authentifiés</div>' +
      langTag;

    if (!pageItems.length) {
      list.innerHTML = '<div class="h-loading">Aucun hadith ne correspond à votre recherche dans ce recueil.</div>';
      $('h-pag').innerHTML = '';
      return;
    }

    list.innerHTML = pageItems.map((h, i) => {
      const chap = h.s ? '<span>· ' + esc(h.s) + '</span>' : '';
      const title = h.ti ? '<h3 class="h-title">' + esc(h.ti) + '</h3>' : '';
      const arBlock = h.ar ? '<p class="h-ar" lang="ar" dir="rtl">' + esc(h.ar) + '</p>' : '';
      const expBlock = h.ex ? '<details class="h-exp"><summary>Explication du comité de savants (HadeethEnc)</summary><p style="margin:8px 0 0">' + esc(h.ex) + '</p></details>' : '';
      return (
        '<article class="h-card">' +
          '<div class="h-chead">' +
            '<div class="h-ref"><span class="h-num">' + esc(col.name.split(' (')[0]) + ' #' + esc(h.n) + '</span>' + chap + '</div>' +
            '<span class="h-grade ' + esc(h.gb || 'sahih') + '">✓ ' + esc(h.g || 'Sahih') + '</span>' +
          '</div>' +
          title +
          arBlock +
          '<p class="h-txt">' + esc(h.t) + '</p>' +
          expBlock +
          '<div class="h-cfoot">' +
            '<span>Authentification : ' + esc(h.by || col.desc) + '</span>' +
            '<button type="button" class="q-abtn h-copy" data-i="' + i + '">Copier</button>' +
          '</div>' +
        '</article>'
      );
    }).join('');

    list.querySelectorAll('.h-copy').forEach(btn => {
      btn.addEventListener('click', () => {
        const h = pageItems[+btn.dataset.i];
        if (!h) return;
        const txt = (h.ar ? h.ar + '\n\n' : '') + h.t + '\n— ' + col.name.split(' (')[0] + ' #' + h.n + ' [' + h.g + ']';
        navigator.clipboard?.writeText(txt).then(() => toast('Hadith copié !')).catch(() => toast('Copie non disponible'));
      });
    });

    $('h-pag').innerHTML =
      '<button type="button" class="btn btn-g btn-sm" id="h-prev"' + (state.page <= 1 ? ' disabled' : '') + '>← Précédent</button>' +
      '<span>Page ' + state.page + ' / ' + totalPages + '</span>' +
      '<button type="button" class="btn btn-p btn-sm" id="h-next"' + (state.page >= totalPages ? ' disabled' : '') + '>Suivant →</button>';

    $('h-prev')?.addEventListener('click', () => { if (state.page > 1) { state.page--; renderCurrentView(); window.scrollTo({top: 220, behavior: 'smooth'}); } });
    $('h-next')?.addEventListener('click', () => { if (state.page < totalPages) { state.page++; renderCurrentView(); window.scrollTo({top: 220, behavior: 'smooth'}); } });
  }

  // Events
  let searchTimer = null;
  $('h-search').addEventListener('input', e => {
    state.query = e.target.value;
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => applyFilters(), 320);
  });
  $('h-sec').addEventListener('change', e => { state.section = e.target.value; applyFilters(); });
  $('h-grade').addEventListener('change', e => { state.grade = e.target.value; applyFilters(); });
  $('h-reset').addEventListener('click', () => {
    state.query = ''; state.section = ''; state.grade = 'all'; state.filtered = null; state.page = 1;
    $('h-search').value = ''; $('h-sec').value = ''; $('h-grade').value = 'all';
    renderCurrentView();
  });

  // Boot
  fetchJson('assets/data/hadiths/index.json?v=20261222p').then(idx => {
    state.idx = idx;
    const totalEl = $('h-total-count');
    if (totalEl) totalEl.textContent = idx.total.toLocaleString('fr-FR');
    const p = new URLSearchParams(location.search);
    const initCol = p.get('c') || 'bukhari';
    selectCollection(initCol);
  }).catch(() => {
    $('h-list').innerHTML = '<div class="h-loading">Impossible de charger l’index des hadiths.</div>';
  });
})();
