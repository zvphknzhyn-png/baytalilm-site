/* BAYT AL-ILM — 12 Mini-Jeux islamiques 100 % sourcés (6 Discord + 6 Web) */
(function () {
  "use strict";

  const V = "20261222o";
  const STORAGE_KEY = "bt_jeux_stats_v1";

  const GAMES = [
    { id: "quiz",       title: "Quiz islamique",            ar: "المسابقة",         origin: "discord", cat: ["discord"],          badge: "Discord",      countKey: "quiz",       desc: "Culture islamique vérifiée, comme le Quiz du jour sur notre bot Discord." },
    { id: "quisuisje",  title: "Qui suis-je ?",             ar: "من أنا؟",          origin: "discord", cat: ["discord", "hadith"], badge: "Discord",      countKey: "quisuisje",  desc: "Devinez un prophète, un compagnon ou une compagnonne avec 3 à 5 indices sourcés." },
    { id: "sira",       title: "Sîra & Compagnons",         ar: "السيرة والصحابة",   origin: "discord", cat: ["discord", "hadith"], badge: "Discord",      countKey: "sira",       desc: "Narrateurs de hadiths, compagnons, prophètes et salaf — fidèle au bot Discord." },
    { id: "sourate",    title: "Devine la sourate",         ar: "خَمّن السورة",      origin: "discord", cat: ["discord", "coran"],  badge: "Discord",      countKey: "sourate",    desc: "Un verset en arabe et en français : retrouvez la sourate correspondante." },
    { id: "verset",     title: "Devine le verset",          ar: "أكمل الآية",        origin: "discord", cat: ["discord", "coran"],  badge: "Discord",      countKey: "verset",     desc: "Complétez la suite d’un verset ou retrouvez le verset suivant (leurres réels)." },
    { id: "vraifaux",   title: "Vrai ou Faux ?",            ar: "صحيح أم ضعيف",      origin: "discord", cat: ["discord", "hadith"], badge: "Discord",      countKey: "vraifaux",   desc: "Distinguez les hadiths authentiques des paroles sans fondement qui circulent." },
    { id: "asma",       title: "Les 99 Noms d’Allah",       ar: "أسماء الله الحسنى", origin: "web",     cat: ["web"],               badge: "Nouveau · Web",countKey: "asma",       desc: "Associez chaque Nom arabe d’Allah à sa signification vérifiée et sa preuve." },
    { id: "recitateur", title: "Reconnaître le récitateur", ar: "تعرّف على القارئ",  origin: "web",     cat: ["web", "coran"],      badge: "Audio · Web",  countKey: "recitateur", desc: "Écoutez un extrait réel du Coran et identifiez le récitateur (portrait à la clé)." },
    { id: "completer",  title: "Compléter le verset",       ar: "إتمام الآيات",      origin: "web",     cat: ["web", "coran"],      badge: "Nouveau · Web",countKey: "completer",  desc: "84 versets célèbres (Juz ‘Amma, Al-Kahf, Yâ-Sîn…) en arabe Uthmani et français." },
    { id: "hadith",     title: "Source du Hadith",          ar: "مصدر الحديث",       origin: "web",     cat: ["web", "hadith"],     badge: "Nouveau · Web",countKey: "hadith",     desc: "Identifiez le recueil authentique (Bukhari, Muslim, Nawawi, Abu Dawud)." },
    { id: "ordre",      title: "Ordre & chiffres du Coran", ar: "ترتيب السور",       origin: "web",     cat: ["web", "coran"],      badge: "Nouveau · Web",countKey: "ordre",      desc: "Les 114 sourates : sourate suivante, mecquoise ou médinoise, nombre de versets." },
    { id: "marathon",   title: "Mode Défi · Marathon",      ar: "التحدي الشامل",     origin: "web",     cat: ["web"],               badge: "Défi · Mixte", countKey: "marathon",   desc: "Enchaînez les 11 jeux en aléatoire avec vies, série combo et record local." }
  ];

  const DIFF = {
    facile:        { label: "Facile",        sec: 35, lives: 5, mult: 1.0, len: 10 },
    intermediaire: { label: "Intermédiaire", sec: 25, lives: 3, mult: 1.2, len: 10 },
    avance:        { label: "Avancé",        sec: 15, lives: 3, mult: 1.5, len: 12 }
  };

  const CAT_LABELS = { prophete: "un prophète", compagnon: "un compagnon", compagnonne: "une compagnonne" };

  // Cache des banques JSON
  const cache = {};
  let manifest = {
    total_questions: 673,
    counts: { quiz: 35, quisuisje: 40, sira: 39, sourate: 41, verset: 58, vraifaux: 12, asma: 99, recitateur: 60, completer: 84, hadith: 91, ordre: 114, marathon: 673 }
  };

  // État global
  let stats = loadStats();
  let difficulty = "intermediaire";
  let chronoOn = false;
  let activeFilter = "all";
  let session = null;
  let timerId = null;
  let audioEl = new Audio();
  audioEl.preload = "none";

  // Helpers DOM
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const shuffle = (arr) => {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  };
  const normAr = (s) => String(s || "").replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\s]/g, "");
  const fmtTime = (sec) => {
    if (!isFinite(sec) || sec < 0) return "00:00";
    const m = Math.floor(sec / 60), s = Math.floor(sec % 60);
    return String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0");
  };

  function toast(msg) {
    const el = $("j-toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toast._t);
    toast._t = setTimeout(() => el.classList.remove("show"), 2600);
  }

  function loadStats() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return Object.assign({ score: 0, bestStreak: 0, answered: 0, correct: 0, games: 0, bestByGame: {} }, parsed);
      }
    } catch (_) {}
    return { score: 0, bestStreak: 0, answered: 0, correct: 0, games: 0, bestByGame: {} };
  }

  function saveStats() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(stats)); } catch (_) {}
    renderProfile();
  }

  function renderProfile() {
    $("st-score").textContent = stats.score.toLocaleString("fr-FR");
    $("st-streak").textContent = String(stats.bestStreak);
    $("st-acc").textContent = stats.answered ? Math.round((stats.correct / stats.answered) * 100) + " %" : "—";
    $("st-games").textContent = String(stats.games);
  }

  async function fetchBank(file) {
    if (cache[file]) return cache[file];
    const res = await fetch("assets/data/jeux/" + file + ".json?v=" + V);
    if (!res.ok) throw new Error("Impossible de charger " + file);
    const data = await res.json();
    cache[file] = data;
    return data;
  }

  async function ensureGameData(gameId) {
    if (["quiz", "quisuisje", "sira", "sourate", "verset", "vraifaux"].includes(gameId)) {
      return fetchBank("discord");
    }
    if (gameId === "marathon") {
      await Promise.all([
        fetchBank("discord"),
        fetchBank("asma"),
        fetchBank("recitateur"),
        fetchBank("completer"),
        fetchBank("hadith"),
        fetchBank("ordre")
      ]);
      return cache;
    }
    return fetchBank(gameId);
  }

  // Rendu du Hub des 12 jeux
  function renderHub() {
    const grid = $("j-grid");
    if (!grid) return;
    const list = GAMES.filter((g) => activeFilter === "all" || g.cat.includes(activeFilter));
    grid.innerHTML = list.map((g) => {
      const cnt = (manifest.counts && manifest.counts[g.countKey]) || 0;
      const best = stats.bestByGame[g.id] || 0;
      const pillClass = g.id === "recitateur" ? "j-pill-audio" : (g.origin === "discord" ? "j-pill-discord" : "j-pill-web");
      const unit = g.id === "asma" ? "noms" : g.id === "recitateur" ? "récitateurs" : g.id === "ordre" ? "sourates" : "questions";
      return (
        '<button type="button" class="j-gcard' + (g.id === "marathon" ? " is-marathon" : "") + '" data-game="' + g.id + '">' +
          '<div class="j-gcard-top">' +
            '<span class="j-pill ' + pillClass + '">' + esc(g.badge) + "</span>" +
            '<span class="j-pill-count">' + cnt + " " + unit + "</span>" +
          "</div>" +
          '<h3 class="serif">' + esc(g.title) + '<span class="j-g-ar" lang="ar" dir="rtl">' + esc(g.ar) + "</span></h3>" +
          "<p>" + esc(g.desc) + "</p>" +
          '<div class="j-gcard-foot">' +
            '<span class="j-best">' + (best ? "Record : <strong>" + best + " pts</strong>" : "Pas encore joué") + "</span>" +
            '<span class="j-play-cta">Jouer →</span>' +
          "</div>" +
        "</button>"
      );
    }).join("");

    grid.querySelectorAll(".j-gcard").forEach((btn) => {
      btn.addEventListener("click", () => startGame(btn.dataset.game));
    });
  }

  // Générateurs de questions normalisées pour chaque jeu
  // Format commun : { mode, tag, basePts, htmlBody, choices:[{label, isAr}], correct, singleCol, hints?, audio?, buildFeedback(ok) }
  function buildQuestion(mode, item) {
    if (mode === "quiz") {
      const choices = shuffle([item.reponse, ...(item.leurres || [])]);
      return {
        mode, tag: "Quiz islamique · Discord", basePts: 20,
        htmlBody: '<h2 class="j-q-title">' + esc(item.question) + "</h2>",
        choices: choices.map((c) => ({ label: c })),
        correct: choices.indexOf(item.reponse),
        buildFeedback: () =>
          "<div><strong>Réponse :</strong> " + esc(item.reponse) + "</div>" +
          '<div class="j-fb-src">Source vérifiée : ' + esc(item.source || "Banque vérifiée BAYT AL-ILM") + "</div>"
      };
    }

    if (mode === "quisuisje") {
      const bank = cache.discord.quisuisje.questions;
      const others = shuffle(bank.filter((x) => x.categorie === item.categorie && x.id !== item.id).map((x) => x.reponse)).slice(0, 3);
      const choices = shuffle([item.reponse, ...others]);
      const catTxt = CAT_LABELS[item.categorie] || "une personnalité de l’islam";
      return {
        mode, tag: "Qui suis-je ? · " + catTxt, basePts: 40,
        htmlBody: '<h2 class="j-q-title">Qui suis-je ? <span class="muted" style="font-size:.7em">C’est ' + esc(catTxt) + ".</span></h2>",
        hints: item.indices || [],
        hintIdx: 0,
        choices: choices.map((c) => ({ label: c })),
        correct: choices.indexOf(item.reponse),
        buildFeedback: () => {
          const list = (item.indices || []).map((h, i) =>
            "<div><strong>Indice " + (i + 1) + " :</strong> " + esc(h.texte) + ' <span class="muted">(' + esc(h.source) + ")</span></div>"
          ).join("");
          return "<div><strong>Identité :</strong> " + esc(item.reponse) + "</div>" + list;
        }
      };
    }

    if (mode === "sira") {
      const choices = shuffle([item.reponse, ...(item.leurres || [])]);
      const quote = item.citation ? '<blockquote class="j-q-quote">« ' + esc(item.citation) + " »</blockquote>" : "";
      return {
        mode, tag: "Sîra & Compagnons · Discord", basePts: 20,
        htmlBody: quote + '<h2 class="j-q-title">' + esc(item.question) + "</h2>",
        choices: choices.map((c) => ({ label: c })),
        correct: choices.indexOf(item.reponse),
        buildFeedback: () =>
          "<div><strong>Réponse :</strong> " + esc(item.reponse) + "</div>" +
          '<div class="j-fb-src">Source vérifiée : ' + esc(item.source) + "</div>"
      };
    }

    if (mode === "sourate") {
      const bank = cache.discord.sourate.questions;
      const uniqNames = Array.from(new Set(bank.map((x) => x.nom))).filter((n) => n !== item.nom);
      const choices = shuffle([item.nom, ...shuffle(uniqNames).slice(0, 3)]);
      return {
        mode, tag: "Devine la sourate · Discord", basePts: 20,
        htmlBody:
          '<div class="j-q-ar" lang="ar" dir="rtl">' + esc(item.ar) + "</div>" +
          '<blockquote class="j-q-quote">« ' + esc(item.fr) + " »</blockquote>" +
          '<p class="j-q-sub">De quelle sourate provient ce verset ?</p>',
        choices: choices.map((c) => ({ label: c })),
        correct: choices.indexOf(item.nom),
        buildFeedback: () =>
          "<div><strong>Sourate " + esc(item.nom) + "</strong> (n°" + item.sourate + ", verset " + item.verset + ")</div>" +
          '<div class="j-fb-src">Source : Le Saint Coran (' + item.sourate + ":" + item.verset + ') — <a href="coran.html#s=' + item.sourate + '" style="text-decoration:underline">Lire dans le Mushaf</a></div>'
      };
    }

    if (mode === "verset") {
      const bank = cache.discord.verset.questions;
      const type = item.type || "suite";
      const wc = (s) => String(s || "").split(/\s+/).length;
      const n = wc(item.fin);
      const cands = shuffle(bank.filter((x) => x.id !== item.id && (x.type || "suite") === type && normAr(x.fin) !== normAr(item.fin)));
      cands.sort((a, b) => Math.abs(wc(a.fin) - n) - Math.abs(wc(b.fin) - n));
      const leurres = [];
      for (const c of cands) {
        if (leurres.length === 3) break;
        if (!leurres.some((l) => normAr(l) === normAr(c.fin))) leurres.push(c.fin);
      }
      const choices = shuffle([item.fin, ...leurres]);
      const prompt = type === "suivant"
        ? "Quel est le verset suivant (n°" + item.verset_reponse + ") ?"
        : "Quelle est la suite exacte de ce verset ?";
      return {
        mode, tag: "Devine le verset · Discord", basePts: 25, singleCol: true,
        htmlBody:
          '<div class="j-q-ar" lang="ar" dir="rtl">' + esc(item.debut) + (type === "suite" ? " …" : "") + "</div>" +
          '<p class="j-q-sub">' + esc(prompt) + "</p>",
        choices: choices.map((c) => ({ label: c, isAr: true })),
        correct: choices.indexOf(item.fin),
        buildFeedback: () =>
          '<div class="j-q-ar" lang="ar" dir="rtl" style="font-size:22px;padding:12px 14px;margin:4px 0">' + esc(item.ar) + "</div>" +
          "<div>« " + esc(item.fr) + " »</div>" +
          '<div class="j-fb-src">Source : Sourate ' + esc(item.nom) + " (" + item.sourate + ":" + item.verset + (item.verset_reponse ? "–" + item.verset_reponse : "") + ') — <a href="coran.html#s=' + item.sourate + '" style="text-decoration:underline">Ouvrir dans le Coran</a></div>'
      };
    }

    if (mode === "vraifaux") {
      const intro = item.qudsi
        ? "Le Prophète ﷺ a-t-il vraiment rapporté cette parole dans un hadith qoudsî ?"
        : "Cette parole est-elle un hadith authentique du Prophète ﷺ ?";
      return {
        mode, tag: "Vrai ou Faux ? · Discord", basePts: 20,
        htmlBody:
          '<p class="j-q-sub" style="margin-bottom:12px">' + esc(intro) + "</p>" +
          '<blockquote class="j-q-quote">« ' + esc(item.texte) + " »</blockquote>",
        choices: [{ label: "Vrai — Hadith authentique" }, { label: "Faux — Non authentique / apocryphe" }],
        correct: item.vrai ? 0 : 1,
        buildFeedback: () => item.vrai
          ? "<div><strong>Vrai :</strong> " + (item.qudsi ? "Hadith qoudsî authentique." : "Hadith authentique du Prophète ﷺ.") + "</div>" +
            '<div class="j-fb-src">Source vérifiée : ' + esc(item.source) + "</div>"
          : "<div><strong>Faux :</strong> ce n’est pas une parole authentique du Prophète ﷺ, même si elle circule largement.</div>" +
            '<div class="j-fb-src">Jugement des savants : ' + esc(item.jugement || item.source) + "</div>"
      };
    }

    if (mode === "asma") {
      const bank = cache.asma.questions;
      const others = shuffle(bank.filter((x) => x.id !== item.id && x.fr !== item.fr)).slice(0, 3).map((x) => x.fr);
      const choices = shuffle([item.fr, ...others]);
      return {
        mode, tag: "Les 99 Noms d’Allah · Asma al-Husna", basePts: 20,
        htmlBody:
          '<div class="j-q-ar center" lang="ar" dir="rtl">' + esc(item.ar) + "</div>" +
          '<p class="j-q-sub" style="text-align:center"><strong>' + esc(item.tr) + "</strong> — Quelle est la signification de ce Nom d’Allah ?</p>",
        choices: choices.map((c) => ({ label: c })),
        correct: choices.indexOf(item.fr),
        buildFeedback: () =>
          "<div><strong>" + esc(item.ar) + " (" + esc(item.tr) + ") :</strong> " + esc(item.fr) + "</div>" +
          "<div>" + esc(item.exp) + "</div>" +
          (item.ev ? '<div class="j-fb-src">Preuve : ' + esc(item.ev) + " · " + esc(item.src) + "</div>" : '<div class="j-fb-src">' + esc(item.src) + "</div>")
      };
    }

    if (mode === "recitateur") {
      const bank = cache.recitateur.questions;
      const others = shuffle(bank.filter((x) => x.id !== item.id && x.n !== item.n)).slice(0, 3).map((x) => x.n);
      const choices = shuffle([item.n, ...others]);
      return {
        mode, tag: "Quiz Audio · Reconnaître le récitateur", basePts: 30,
        htmlBody: '<h2 class="j-q-title">Écoutez cette récitation et identifiez le récitateur</h2>',
        audio: { url: item.audio, surah: item.surah },
        choices: choices.map((c) => ({ label: c })),
        correct: choices.indexOf(item.n),
        buildFeedback: () =>
          '<div class="j-fb-rec">' +
            '<img src="' + esc(item.p) + '" alt="' + esc(item.n) + '" loading="lazy">' +
            "<div><strong>" + esc(item.n) + "</strong>" + (item.ar ? ' <span class="ar" lang="ar" dir="rtl">(' + esc(item.ar) + ")</span>" : "") +
            "<br><span class=\"muted\">" + esc(item.bio || "Récitateur référencé sur la Radio Coran BAYT AL-ILM.") + "</span></div>" +
          "</div>" +
          '<div class="j-fb-src">Extrait : Sourate ' + esc(item.surah) + ' — <a href="radio.html" style="text-decoration:underline">Écouter sur la Radio Coran</a></div>'
      };
    }

    if (mode === "completer") {
      const bank = cache.completer.questions;
      const askSurah = Math.random() < 0.35;
      if (askSurah) {
        const uniq = Array.from(new Set(bank.map((x) => x.nom))).filter((n) => n !== item.nom);
        const choices = shuffle([item.nom, ...shuffle(uniq).slice(0, 3)]);
        return {
          mode, tag: "Compléter le verset · Coran", basePts: 25,
          htmlBody:
            '<div class="j-q-ar" lang="ar" dir="rtl">' + esc(item.ar) + "</div>" +
            '<blockquote class="j-q-quote">« ' + esc(item.fr) + " »</blockquote>" +
            '<p class="j-q-sub">À quelle sourate appartient ce verset ?</p>',
          choices: choices.map((c) => ({ label: c })),
          correct: choices.indexOf(item.nom),
          buildFeedback: () =>
            "<div><strong>Sourate " + esc(item.nom) + "</strong> (" + item.sn + ":" + item.an + ")</div>" +
            '<div class="j-fb-src">Traduction : Rachid Maach (QuranEnc) — <a href="coran.html#s=' + item.sn + '" style="text-decoration:underline">Lire la sourate</a></div>'
        };
      }
      const cands = shuffle(bank.filter((x) => x.id !== item.id && normAr(x.fin) !== normAr(item.fin))).slice(0, 3).map((x) => x.fin);
      const choices = shuffle([item.fin, ...cands]);
      return {
        mode, tag: "Compléter le verset · Coran", basePts: 25, singleCol: true,
        htmlBody:
          '<div class="j-q-ar" lang="ar" dir="rtl">' + esc(item.debut) + " …</div>" +
          '<p class="j-q-sub">Retrouvez la fin exacte de ce verset de sourate <strong>' + esc(item.nom) + "</strong> :</p>",
        choices: choices.map((c) => ({ label: c, isAr: true })),
        correct: choices.indexOf(item.fin),
        buildFeedback: () =>
          '<div class="j-q-ar" lang="ar" dir="rtl" style="font-size:22px;padding:12px 14px;margin:4px 0">' + esc(item.ar) + "</div>" +
          "<div>« " + esc(item.fr) + " »</div>" +
          '<div class="j-fb-src">Source : Sourate ' + esc(item.nom) + " (" + item.sn + ":" + item.an + ') — <a href="coran.html#s=' + item.sn + '" style="text-decoration:underline">Lire dans le Coran</a></div>'
      };
    }

    if (mode === "hadith") {
      const ALL_COLS = ["Sahih al-Bukhari", "Sahih Muslim", "40 Hadiths d'an-Nawawi", "Sunan Abi Dawud"];
      const choices = shuffle(ALL_COLS);
      const arBlock = item.ar ? '<div class="j-q-ar" lang="ar" dir="rtl" style="font-size:23px">' + esc(item.ar) + "</div>" : "";
      return {
        mode, tag: "Source du Hadith authentique", basePts: 25,
        htmlBody:
          arBlock +
          '<blockquote class="j-q-quote">« ' + esc(item.t) + " »</blockquote>" +
          '<p class="j-q-sub">Dans quel recueil authentique se trouve ce hadith ?</p>',
        choices: choices.map((c) => ({ label: c })),
        correct: choices.indexOf(item.col),
        buildFeedback: () =>
          "<div><strong>" + esc(item.col) + "</strong> — Hadith n°" + esc(item.n) + (item.chap ? " · Chapitre : " + esc(item.chap) : "") + "</div>" +
          '<div class="j-fb-src">Statut : <strong>' + esc(item.g || "Sahih") + '</strong> — <a href="hadiths.html" style="text-decoration:underline">Explorer les Hadiths authentiques</a></div>'
      };
    }

    if (mode === "ordre") {
      const surahs = cache.ordre.surahs;
      const idx = surahs.findIndex((s) => s.n === item.n);
      const variant = Math.random();
      const sheet =
        "<div><strong>Sourate n°" + item.n + " — " + esc(item.fr) + "</strong> (<span class=\"ar\" lang=\"ar\" dir=\"rtl\">" + esc(item.ar) + "</span>) · « " + esc(item.m) + " »</div>" +
        '<div class="j-fb-src">' + esc(item.t) + " · " + item.c + " versets · Juz " + item.j + " · Pages Mushaf " + item.p + (item.pe !== item.p ? "–" + item.pe : "") + ' — <a href="coran.html#s=' + item.n + '" style="text-decoration:underline">Lire la sourate</a></div>';

      if (variant < 0.36 && idx < surahs.length - 1) {
        const nextS = surahs[idx + 1];
        const others = shuffle(surahs.filter((s) => s.n !== nextS.n && s.n !== item.n)).slice(0, 3).map((s) => s.fr);
        const choices = shuffle([nextS.fr, ...others]);
        return {
          mode, tag: "Ordre du Coran · 114 sourates", basePts: 20,
          htmlBody:
            '<h2 class="j-q-title">Quelle sourate suit immédiatement <strong>' + esc(item.fr) + "</strong> (n°" + item.n + ") dans le Mushaf ?</h2>" +
            '<div class="j-q-ar center" lang="ar" dir="rtl" style="font-size:30px">' + esc(item.ar) + "</div>",
          choices: choices.map((c) => ({ label: c })),
          correct: choices.indexOf(nextS.fr),
          buildFeedback: () =>
            "<div><strong>Réponse :</strong> Sourate n°" + nextS.n + " — " + esc(nextS.fr) + " (« " + esc(nextS.m) + " »)</div>" + sheet
        };
      }
      if (variant < 0.68) {
        return {
          mode, tag: "Lieu de révélation · 114 sourates", basePts: 15,
          htmlBody:
            '<h2 class="j-q-title">La sourate <strong>' + esc(item.fr) + "</strong> (n°" + item.n + ") est-elle Mecquoise ou Médinoise ?</h2>" +
            '<div class="j-q-ar center" lang="ar" dir="rtl" style="font-size:30px">' + esc(item.ar) + "</div>",
          choices: [{ label: "Mecquoise (المكية)" }, { label: "Médinoise (المدنية)" }],
          correct: item.t === "Mecquoise" ? 0 : 1,
          buildFeedback: () => sheet
        };
      }
      // Nombre de versets
      const cVal = item.c;
      const deltas = shuffle([-12, -7, -4, -2, 2, 4, 7, 11, 16]).filter((d) => cVal + d > 2);
      const fakeNums = [];
      for (const d of deltas) {
        const v = cVal + d;
        if (v !== cVal && !fakeNums.includes(v)) fakeNums.push(v);
        if (fakeNums.length === 3) break;
      }
      const choices = shuffle([String(cVal) + " versets", ...fakeNums.map((v) => String(v) + " versets")]);
      return {
        mode, tag: "Chiffres du Coran · 114 sourates", basePts: 25,
        htmlBody:
          '<h2 class="j-q-title">Combien de versets compte la sourate <strong>' + esc(item.fr) + "</strong> (n°" + item.n + ") ?</h2>" +
          '<div class="j-q-ar center" lang="ar" dir="rtl" style="font-size:30px">' + esc(item.ar) + "</div>",
        choices: choices.map((c) => ({ label: c })),
        correct: choices.indexOf(String(cVal) + " versets"),
        buildFeedback: () => sheet
      };
    }

    return null;
  }

  function buildQueue(gameId, dailyOnly) {
    const cfg = DIFF[difficulty];
    if (dailyOnly) {
      const bank = cache.discord.quiz.questions;
      const parisDate = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(new Date());
      let hash = 0;
      for (let i = 0; i < parisDate.length; i++) hash = (hash * 31 + parisDate.charCodeAt(i)) >>> 0;
      const q = bank[hash % bank.length];
      return [{ mode: "quiz", item: q, dailyDate: parisDate }];
    }

    if (gameId === "marathon") {
      const modes = ["quiz", "quisuisje", "sira", "sourate", "verset", "vraifaux", "asma", "recitateur", "completer", "hadith", "ordre"];
      const pool = [];
      for (const m of modes) {
        const arr = m === "ordre" ? cache.ordre.surahs : (["quiz", "quisuisje", "sira", "sourate", "verset", "vraifaux"].includes(m) ? cache.discord[m].questions : cache[m].questions);
        for (const it of shuffle(arr).slice(0, 6)) pool.push({ mode: m, item: it });
      }
      return shuffle(pool);
    }

    let arr;
    if (["quiz", "quisuisje", "sira", "sourate", "verset", "vraifaux"].includes(gameId)) {
      arr = cache.discord[gameId].questions;
    } else if (gameId === "ordre") {
      arr = cache.ordre.surahs;
    } else {
      arr = cache[gameId].questions;
    }
    return shuffle(arr).slice(0, Math.min(cfg.len, arr.length)).map((item) => ({ mode: gameId, item }));
  }

  function stopAudio() {
    try { audioEl.pause(); audioEl.currentTime = 0; } catch (_) {}
    if ($("j-audio-icon")) $("j-audio-icon").textContent = "▶";
    if ($("j-audio-lbl")) $("j-audio-lbl").textContent = "Écouter la récitation";
    if ($("j-audio-fill")) $("j-audio-fill").style.width = "0%";
    if ($("j-audio-time")) $("j-audio-time").textContent = "00:00";
  }

  function stopTimer() {
    if (timerId) { clearInterval(timerId); timerId = null; }
  }

  async function startGame(gameId, dailyOnly) {
    stopAudio();
    stopTimer();
    try {
      await ensureGameData(gameId);
    } catch (e) {
      toast("Erreur de chargement des données du jeu.");
      return;
    }
    const meta = GAMES.find((g) => g.id === gameId) || GAMES[0];
    const cfg = DIFF[difficulty];
    const queue = buildQueue(gameId, !!dailyOnly);
    const isMarathon = gameId === "marathon";

    session = {
      gameId,
      title: dailyOnly ? "Quiz du jour" : meta.title,
      isMarathon,
      dailyOnly: !!dailyOnly,
      queue,
      idx: 0,
      score: 0,
      okCount: 0,
      streak: 0,
      maxStreak: 0,
      lives: isMarathon ? cfg.lives : 0,
      answered: false,
      currentQ: null,
      timeLeft: cfg.sec
    };

    $("j-hub").classList.add("j-hidden");
    $("j-summary").classList.add("j-hidden");
    $("j-arena").classList.remove("j-hidden");
    $("j-game-badge").textContent = session.title + " · " + cfg.label;
    renderQuestion();
    $("j-arena").scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function renderHud() {
    const s = session;
    $("j-progress").textContent = s.isMarathon
      ? "Question " + (s.idx + 1) + " · Marathon"
      : "Question " + (s.idx + 1) + " / " + s.queue.length;
    $("j-score").textContent = s.score + " pts";
    $("j-streak").textContent = "Série : " + s.streak;
    $("j-streak").classList.toggle("hot", s.streak >= 3);
    $("j-lives").textContent = s.isMarathon ? ("♥ ".repeat(Math.max(0, s.lives)).trim() || "0 ♥") : "";
  }

  function renderHints() {
    const q = session.currentQ;
    const box = $("j-hints");
    if (!q.hints || !q.hints.length) {
      box.classList.add("j-hidden");
      return;
    }
    box.classList.remove("j-hidden");
    const shown = q.hints.slice(0, q.hintIdx + 1);
    $("j-hints-list").innerHTML = shown.map((h, i) =>
      "<li><strong>Indice " + (i + 1) + "/" + q.hints.length + " :</strong> " + esc(h.texte) + "</li>"
    ).join("");
    const moreBtn = $("j-more-hint");
    if (q.hintIdx + 1 < q.hints.length && !session.answered) {
      moreBtn.classList.remove("j-hidden");
      moreBtn.textContent = "Afficher l’indice " + (q.hintIdx + 2) + "/" + q.hints.length + " (−8 pts)";
    } else {
      moreBtn.classList.add("j-hidden");
    }
    const pts = Math.max(10, q.basePts - q.hintIdx * 8);
    $("j-q-pts").textContent = "+" + Math.round(pts * DIFF[difficulty].mult) + " pts";
  }

  function setupTimer() {
    stopTimer();
    const wrap = $("j-timer-wrap");
    const useTimer = chronoOn || session.isMarathon;
    if (!useTimer) {
      wrap.classList.add("j-hidden");
      return;
    }
    const total = DIFF[difficulty].sec;
    session.timeLeft = total;
    wrap.classList.remove("j-hidden");
    const bar = $("j-timer-bar");
    const txt = $("j-timer-txt");
    bar.style.width = "100%";
    bar.classList.remove("warn");
    txt.textContent = total + " s";

    timerId = setInterval(() => {
      if (!session || session.answered) { stopTimer(); return; }
      session.timeLeft = Math.max(0, +(session.timeLeft - 0.25).toFixed(2));
      const pct = (session.timeLeft / total) * 100;
      bar.style.width = pct + "%";
      bar.classList.toggle("warn", session.timeLeft <= 6);
      txt.textContent = Math.ceil(session.timeLeft) + " s";
      if (session.timeLeft <= 0) {
        stopTimer();
        handleAnswer(-1, true);
      }
    }, 250);
  }

  function renderQuestion() {
    stopAudio();
    const s = session;
    const entry = s.queue[s.idx];
    const q = buildQuestion(entry.mode, entry.item);
    s.currentQ = q;
    s.answered = false;

    renderHud();
    $("j-q-tag").textContent = entry.dailyDate ? "Quiz du jour · " + entry.dailyDate : q.tag;
    $("j-q-pts").textContent = "+" + Math.round(q.basePts * DIFF[difficulty].mult) + " pts";
    $("j-q-body").innerHTML = q.htmlBody;

    // Indices (Qui suis-je)
    renderHints();

    // Audio (Quiz Récitateur)
    const aBox = $("j-audio-box");
    if (q.audio) {
      aBox.classList.remove("j-hidden");
      $("j-audio-surah").textContent = "Sourate " + q.audio.surah;
      audioEl.src = q.audio.url;
    } else {
      aBox.classList.add("j-hidden");
      audioEl.removeAttribute("src");
    }

    // Choix
    const cWrap = $("j-choices");
    cWrap.classList.toggle("cols-1", !!q.singleCol);
    cWrap.innerHTML = q.choices.map((c, i) =>
      '<button type="button" class="j-choice' + (c.isAr ? " is-ar" : "") + '" data-idx="' + i + '">' +
        '<span class="j-key">' + (i + 1) + "</span>" +
        '<span' + (c.isAr ? ' lang="ar" dir="rtl"' : "") + ">" + esc(c.label) + "</span>" +
      "</button>"
    ).join("");

    cWrap.querySelectorAll(".j-choice").forEach((btn) => {
      btn.addEventListener("click", () => handleAnswer(Number(btn.dataset.idx), false));
    });

    $("j-feedback").classList.add("j-hidden");
    $("j-feedback").classList.remove("ok", "bad");
    setupTimer();
  }

  function handleAnswer(idx, timedOut) {
    if (!session || session.answered) return;
    session.answered = true;
    stopTimer();
    stopAudio();

    const s = session;
    const q = s.currentQ;
    const ok = !timedOut && idx === q.correct;

    // Calcul des points (avec bonus série & malus indices)
    let gained = 0;
    if (ok) {
      const base = q.hints ? Math.max(10, q.basePts - q.hintIdx * 8) : q.basePts;
      s.streak += 1;
      if (s.streak > s.maxStreak) s.maxStreak = s.streak;
      const streakBonus = Math.min(20, (s.streak - 1) * 4);
      gained = Math.round((base + streakBonus) * DIFF[difficulty].mult);
      s.score += gained;
      s.okCount += 1;
    } else {
      s.streak = 0;
      if (s.isMarathon) s.lives -= 1;
    }

    // Stats globales
    stats.answered += 1;
    if (ok) stats.correct += 1;
    stats.score += gained;
    if (s.maxStreak > stats.bestStreak) stats.bestStreak = s.maxStreak;
    saveStats();

    // Style des boutons
    $("j-choices").querySelectorAll(".j-choice").forEach((btn, i) => {
      btn.disabled = true;
      if (i === q.correct) btn.classList.add("is-ok");
      else if (i === idx) btn.classList.add("is-bad");
      else btn.classList.add("is-dim");
    });

    if (q.hints) $("j-more-hint").classList.add("j-hidden");

    // Retour vérifié
    const fb = $("j-feedback");
    fb.classList.remove("j-hidden");
    fb.classList.add(ok ? "ok" : "bad");
    $("j-fb-head").textContent = timedOut
      ? "Temps écoulé ! Voici la réponse vérifiée :"
      : (ok ? "Bonne réponse ! +" + gained + " pts" + (s.streak >= 3 ? " (Série ×" + s.streak + ")" : "") : "Mauvaise réponse — voici la source :");
    $("j-fb-body").innerHTML = q.buildFeedback(ok);

    const isLast = (s.isMarathon && s.lives <= 0) || (s.idx + 1 >= s.queue.length);
    $("j-next").textContent = isLast ? "Voir le résultat →" : "Question suivante →";
    renderHud();
  }

  function nextStep() {
    if (!session) return;
    const s = session;
    if ((s.isMarathon && s.lives <= 0) || s.idx + 1 >= s.queue.length) {
      finishGame();
      return;
    }
    s.idx += 1;
    renderQuestion();
  }

  function finishGame() {
    stopTimer();
    stopAudio();
    const s = session;
    stats.games += 1;
    const prevBest = stats.bestByGame[s.gameId] || 0;
    const isRecord = s.score > prevBest;
    if (isRecord) stats.bestByGame[s.gameId] = s.score;
    saveStats();
    renderHub();

    const totalPlayed = s.idx + 1;
    const pct = Math.round((s.okCount / totalPlayed) * 100);
    $("j-arena").classList.add("j-hidden");
    $("j-summary").classList.remove("j-hidden");
    $("j-sum-eyebrow").textContent = isRecord ? "Nouveau record personnel !" : "Partie terminée · " + s.title;
    $("j-sum-title").textContent = pct >= 80 ? "Excellent !" : pct >= 50 ? "Bien joué !" : "Continuez à apprendre !";
    $("j-sum-lead").textContent = "Vous avez obtenu " + pct + " % de bonnes réponses sur " + totalPlayed + " question" + (totalPlayed > 1 ? "s" : "") + " vérifiée" + (totalPlayed > 1 ? "s" : "") + ".";
    $("j-sum-score").textContent = s.score + " pts";
    $("j-sum-ok").textContent = s.okCount + " / " + totalPlayed;
    $("j-sum-streak").textContent = String(s.maxStreak);
    $("j-sum-best").textContent = (stats.bestByGame[s.gameId] || s.score) + " pts";
  }

  function backToHub() {
    stopTimer();
    stopAudio();
    session = null;
    $("j-arena").classList.add("j-hidden");
    $("j-summary").classList.add("j-hidden");
    $("j-hub").classList.remove("j-hidden");
    renderHub();
  }

  // Audio controls
  function bindAudio() {
    $("j-audio-play").addEventListener("click", () => {
      if (!audioEl.src) return;
      if (audioEl.paused) {
        // Met en pause la radio persistante si elle joue
        if (window.btRadio && typeof window.btRadio.pause === "function") {
          try { window.btRadio.pause(); } catch (_) {}
        }
        audioEl.play().then(() => {
          $("j-audio-icon").textContent = "❚❚";
          $("j-audio-lbl").textContent = "Lecture en cours…";
        }).catch(() => toast("Appuyez à nouveau pour lancer l’audio."));
      } else {
        audioEl.pause();
        $("j-audio-icon").textContent = "▶";
        $("j-audio-lbl").textContent = "Reprendre la récitation";
      }
    });
    $("j-audio-replay").addEventListener("click", () => {
      if (!audioEl.src) return;
      audioEl.currentTime = 0;
      audioEl.play().catch(() => {});
      $("j-audio-icon").textContent = "❚❚";
      $("j-audio-lbl").textContent = "Lecture en cours…";
    });
    audioEl.addEventListener("timeupdate", () => {
      if (!audioEl.duration) return;
      const pct = Math.min(100, (audioEl.currentTime / audioEl.duration) * 100);
      $("j-audio-fill").style.width = pct + "%";
      $("j-audio-time").textContent = fmtTime(audioEl.currentTime);
    });
    audioEl.addEventListener("ended", () => {
      $("j-audio-icon").textContent = "▶";
      $("j-audio-lbl").textContent = "Réécouter la récitation";
    });
  }

  // Événements globaux & raccourcis clavier
  function bindUI() {
    $("j-quick-marathon").addEventListener("click", () => startGame("marathon"));
    $("j-quick-daily").addEventListener("click", () => startGame("quiz", true));
    $("j-back").addEventListener("click", backToHub);
    $("j-sum-hub").addEventListener("click", backToHub);
    $("j-next").addEventListener("click", nextStep);
    $("j-replay").addEventListener("click", () => session && startGame(session.gameId, session.dailyOnly));
    $("j-go-marathon").addEventListener("click", () => startGame("marathon"));

    $("j-more-hint").addEventListener("click", () => {
      if (!session || session.answered || !session.currentQ.hints) return;
      if (session.currentQ.hintIdx + 1 < session.currentQ.hints.length) {
        session.currentQ.hintIdx += 1;
        renderHints();
      }
    });

    document.querySelectorAll(".j-seg-btn").forEach((b) => {
      b.addEventListener("click", () => {
        difficulty = b.dataset.diff;
        document.querySelectorAll(".j-seg-btn").forEach((x) => x.classList.toggle("on", x === b));
        toast("Difficulté : " + DIFF[difficulty].label);
      });
    });

    $("j-chrono-btn").addEventListener("click", () => {
      chronoOn = !chronoOn;
      $("j-chrono-btn").setAttribute("aria-pressed", String(chronoOn));
      $("j-chrono-btn").textContent = "Chrono : " + (chronoOn ? "On" : "Off");
    });

    $("j-reset-stats").addEventListener("click", () => {
      if (!confirm("Réinitialiser vos scores et statistiques locaux ?")) return;
      stats = { score: 0, bestStreak: 0, answered: 0, correct: 0, games: 0, bestByGame: {} };
      saveStats();
      renderHub();
      toast("Statistiques réinitialisées.");
    });

    document.querySelectorAll(".j-flt").forEach((b) => {
      b.addEventListener("click", () => {
        activeFilter = b.dataset.cat;
        document.querySelectorAll(".j-flt").forEach((x) => {
          const on = x === b;
          x.classList.toggle("on", on);
          x.setAttribute("aria-selected", String(on));
        });
        renderHub();
      });
    });

    // Raccourcis clavier (1–4, Entrée)
    document.addEventListener("keydown", (e) => {
      if (!session || $("j-arena").classList.contains("j-hidden")) return;
      if (e.target && ["INPUT", "TEXTAREA", "SELECT"].includes(e.target.tagName)) return;
      if (!session.answered && ["1", "2", "3", "4"].includes(e.key)) {
        const i = Number(e.key) - 1;
        if (i < session.currentQ.choices.length) handleAnswer(i, false);
      } else if (session.answered && e.key === "Enter") {
        e.preventDefault();
        nextStep();
      }
    });
  }

  async function init() {
    renderProfile();
    renderHub();
    bindAudio();
    bindUI();
    try {
      const m = await fetchBank("manifest");
      if (m && m.counts) {
        manifest = m;
        if ($("j-total-q")) $("j-total-q").textContent = String(m.total_questions || 673);
        renderHub();
      }
    } catch (_) {}
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
