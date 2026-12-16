/* BAYT AL-ILM — données des récitateurs, faciles à compléter (16/12/2026).
   Réglage global : SHOW_RECITER_PHOTOS = false affiche le médaillon monogramme (sans visage) pour TOUS les récitateurs, sans toucher au code.
   Ajouter ou compléter un récitateur : une entrée dans RECITERS, clé = nom exact affiché dans la liste radio (sans « · Coran complet », « · Warsh »…).
     bio : [texte en français, titre de la page Wikipédia ou null, langue de la page ("en", "fr", "ar")]  → uniquement des faits sourcés
     p   : chemin de la photo dans le dépôt (assets/img/recitateurs/<nom>.webp), seulement si licence libre ou fournie par une source autorisée
     ps  : page source de la photo (ex. Wikimedia Commons), pl : licence (ex. "CC BY-SA 4.0")
     s   : liste des sources (URL https) affichées sous la fiche
   Les entrées d'ici complètent ou remplacent celles de assets/js/fiches.js. Sans biographie vérifiée, la fiche le dit honnêtement. */
window.BT_RECITERS = {
  SHOW_RECITER_PHOTOS: true,
  RECITERS: {
    /* Exemple :
    "Nom Exact": { bio: ["Phrase factuelle sourcée.", "Page_Wikipedia", "en"], p: "assets/img/recitateurs/nom-exact.webp",
                   ps: "https://commons.wikimedia.org/wiki/File:...", pl: "CC BY-SA 4.0", s: ["https://en.wikipedia.org/wiki/Page_Wikipedia"] }, */
  }
};
