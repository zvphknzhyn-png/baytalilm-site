/* BAYT AL-ILM بيت العلم — configuration du site (un seul endroit à modifier)
   BAYT_API_BASE : URL de base de l'API Bayt Al-Ilm, sans « / » final (ex. "https://api.baytalilm.info").
   BAYT_API_KEY  : clé gratuite du site (X-API-Key), nécessaire quand BAYT_API_BASE est renseignée.
   Tant que BAYT_API_BASE est vide, le site lit ses données intégrées (assets/data/), qui sont celles de la radio du bot Discord.
   CONTACT_ENDPOINT : formulaire de contact (POST JSON) sur le backend du VPS ; messages lus dans admin.html.
   AUTH_API : backend des comptes (VPS, via Caddy). Inscription, connexion, Discord / Google / Telegram, admin, doc API privée.
   CONTACT_EMAIL : adresse qui reçoit le formulaire (mailto de secours). Confirmée par Adam. */
window.BAYT_CONFIG = window.BAYT_CONFIG || {
  BAYT_API_BASE: "",
  BAYT_API_KEY: "",
  AUTH_API: "https://api.baytalilm.info/api",
  CONTACT_ENDPOINT: "https://api.baytalilm.info/api/contact",
  CONTACT_EMAIL: "mawja.contact@gmail.com",
  CONTACT_TELEGRAM: "https://t.me/baytalilm1",
  TELEGRAM_BOT: "https://t.me/Mawjaassobot",
  DISCORD_ADD_BOT: "https://discord.com/oauth2/authorize?client_id=1533905375030415541&permissions=277028916288&integration_type=0&scope=bot%20applications.commands"
};

/* ===== Mode Premium du site (GBBA-20, 01/12/2026) =====
   false = mode gratuit : tout élément marqué data-premium-only est masqué (rien n'est supprimé),
           data-free-only est affiché, le simulateur cache /premium et les mentions 💎.
   true  = « active le mode premium » (ordre d'Adam) : tout réapparaît. Penser à incrémenter ?v= puis git push.
   Procédure complète (Discord + Telegram + Site) : VPS /root/backups/avant-mode-gratuit-20261201/COMMENT_REACTIVER_PREMIUM.md */
window.BAYT_PREMIUM_PUBLIC = false;
document.documentElement.setAttribute('data-premium-mode', window.BAYT_PREMIUM_PUBLIC ? 'on' : 'off');
