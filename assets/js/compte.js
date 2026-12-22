/* BAYT AL-ILM — comptes réels (backend sur le VPS : BAYT_CONFIG.AUTH_API).
   Session : jeton dans localStorage (« Rester connecté ») ou sessionStorage. Aucun mot de passe n'est gardé dans le navigateur.
   Pages : connexion / inscription (formulaire + Discord, Google, Telegram), dashboard (identité), admin (statistiques), documentation-api (doc privée). */
(function(){
const CFG=window.BAYT_CONFIG||{},API=(CFG.AUTH_API||'').replace(/\/$/,'');
const KEY='bt-session',RET='https://baytalilm.info/connexion.html';
const $=(s,r)=>(r||document).querySelector(s),$$=(s,r)=>[...(r||document).querySelectorAll(s)];
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const store={get(){try{return localStorage.getItem(KEY)||sessionStorage.getItem(KEY)||''}catch(e){return ''}},
 set(t,remember){try{localStorage.removeItem(KEY);sessionStorage.removeItem(KEY);(remember?localStorage:sessionStorage).setItem(KEY,t)}catch(e){}},
 clear(){try{localStorage.removeItem(KEY);sessionStorage.removeItem(KEY);localStorage.removeItem('bt-user');sessionStorage.removeItem('bt-me-ok')}catch(e){}}};
async function call(path,opt){opt=opt||{};const h={'Content-Type':'application/json'},t=store.get();if(t)h.Authorization='Bearer '+t;
 let r;try{r=await fetch(API+path,{method:opt.method||(opt.body?'POST':'GET'),headers:h,body:opt.body?JSON.stringify(opt.body):undefined})}catch(e){const x=new Error('Serveur injoignable. Vérifiez votre connexion et réessayez.');x.status=0;throw x}
 let j={};try{j=await r.json()}catch(e){}
 if(!r.ok){const x=new Error(j.error||'Erreur '+r.status);x.status=r.status;if(r.status===401&&t&&path!=='/auth/login')store.clear();throw x}
 return j}
let cfgP=null;const authCfg=()=>cfgP||(cfgP=call('/auth/config').catch(()=>({})));
const nextPage=u=>{const n=new URLSearchParams(location.search).get('next')||new URLSearchParams(location.search).get('retour')||sessionStorage.getItem('bt-next');sessionStorage.removeItem('bt-next');
 if(n&&/^[a-z0-9-]+\.html(\?offre=[\w-]+)?(#[\w-]*)?$/i.test(n))return n;return u&&u.role==='admin'?'admin.html':'dashboard.html'};
function cacheUser(u){try{localStorage.setItem('bt-user',JSON.stringify({name:u.name,role:u.role}))}catch(e){}}
function done(j,remember){store.set(j.token,remember!==false);cacheUser(j.user);location.href=nextPage(j.user)}
const rnd=()=>{const a=new Uint8Array(16);crypto.getRandomValues(a);return [...a].map(b=>b.toString(16).padStart(2,'0')).join('')};

/* ---------- fournisseurs ---------- */
async function provider(p){const UI=window.BaytAuthUI,c=await authCfg();
 const fail=m=>{if(UI){UI.loading(false);UI.error(m)}else alert(m)};
 if(p==='discord'){const st=rnd();sessionStorage.setItem('bt-oauth',JSON.stringify({p,st,next:sessionStorage.getItem('bt-next')||''}));
  location.href='https://discord.com/oauth2/authorize?'+new URLSearchParams({client_id:(c.discord&&c.discord.client_id)||'1533905375030415541',response_type:'token',redirect_uri:RET,scope:'identify email',state:st,prompt:'none'});return}
 if(p==='x'){if(!c.x||!c.x.enabled||!c.x.client_id)return fail('Connexion X bientôt disponible.');
  if(!(window.crypto&&crypto.subtle))return fail('Ce navigateur ne permet pas la connexion X sécurisée.');
  const st=rnd(),ver=rnd()+rnd()+rnd(),dig=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(ver)));
  const ch=btoa(String.fromCharCode(...dig)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
  sessionStorage.setItem('bt-oauth',JSON.stringify({p,st,ver,next:sessionStorage.getItem('bt-next')||''}));
  location.href='https://x.com/i/oauth2/authorize?'+new URLSearchParams({response_type:'code',client_id:c.x.client_id,redirect_uri:RET,scope:'users.read tweet.read',state:st,code_challenge:ch,code_challenge_method:'S256'});return}
 if(p==='google'){if(!c.google||!c.google.enabled)return fail('Connexion Google bientôt disponible.');const st=rnd(),nonce=rnd();
  sessionStorage.setItem('bt-oauth',JSON.stringify({p,st,nonce}));
  location.href='https://accounts.google.com/o/oauth2/v2/auth?'+new URLSearchParams({client_id:c.google.client_id,response_type:'id_token',redirect_uri:RET,scope:'openid email profile',state:st,nonce,prompt:'select_account'});return}
 if(p==='telegram'){if(!c.telegram||!c.telegram.enabled||!c.telegram.bot_id)return fail('Connexion Telegram bientôt disponible.');
  const go=()=>window.Telegram.Login.auth({bot_id:c.telegram.bot_id,request_access:'write',lang:'fr'},async d=>{if(!d)return fail('Connexion Telegram annulée.');
   try{UI&&UI.loading(true);const j=await call('/auth/telegram',{body:d});done(j,true)}catch(e){fail(e.message)}});
  if(window.Telegram&&window.Telegram.Login)return go();
  const s=document.createElement('script');s.src='https://telegram.org/js/telegram-widget.js?22';s.onload=go;s.onerror=()=>fail('Telegram est injoignable pour le moment.');document.head.appendChild(s)}}
window.BaytCompte={call,store,provider,me:()=>call('/me'),logout:async()=>{try{await call('/auth/logout',{body:{}})}catch(e){}store.clear();location.href='connexion.html'}};

/* retour Discord / Google sur connexion.html (#access_token / #id_token) */
async function oauthReturn(){const hh=new URLSearchParams(location.hash.slice(1)),qq=new URLSearchParams(location.search),inQ=!(hh.get('state')||hh.get('error'))&&!!qq.get('state'),h=inQ?qq:hh;if(!h.get('state')&&!h.get('error'))return false;
 const saved=JSON.parse(sessionStorage.getItem('bt-oauth')||'null');sessionStorage.removeItem('bt-oauth');history.replaceState(null,'',location.pathname+(inQ?'':location.search));
 const UI=window.BaytAuthUI;if(h.get('error'))return UI&&UI.error(h.get('error')==='access_denied'?'Connexion annulée.':'Connexion refusée par le fournisseur.'),true;
 if(!saved||saved.st!==h.get('state'))return UI&&UI.error('La connexion a expiré, recommencez.'),true;
 if(saved.next)sessionStorage.setItem('bt-next',saved.next);
 try{UI&&UI.loading(true);const j=saved.p==='x'?await call('/auth/x',{body:{code:h.get('code'),code_verifier:saved.ver}}):saved.p==='discord'?await call('/auth/discord',{body:{access_token:h.get('access_token')}}):await call('/auth/google',{body:{id_token:h.get('id_token'),nonce:saved.nonce}});done(j,true)}
 catch(e){UI&&(UI.loading(false),UI.error(e.message))}return true}

/* ---------- connexion / inscription ---------- */
document.addEventListener('bayt:auth:submit',async e=>{e.preventDefault();const d=e.detail,UI=window.BaytAuthUI;
 try{const j=d.mode==='signup'?await call('/auth/signup',{body:{name:d.name,email:d.email,password:d.password,remember:true}}):await call('/auth/login',{body:{email:d.email,password:d.password,remember:d.remember}});
  done(j,d.mode==='signup'?true:d.remember)}
 catch(x){UI.loading(false);UI.error(x.message,x.status===409?'auth-email':x.status===401?'auth-password':undefined)}});
document.addEventListener('bayt:auth:provider',e=>{e.preventDefault();provider(e.detail.provider)});

function initAuthPage(){const main=$('main[data-auth]');if(!main)return;
 const f=$('#auth-forgot');if(f){f.href='reinitialiser.html';f.removeAttribute('title')}
 const nx=new URLSearchParams(location.search).get('next')||new URLSearchParams(location.search).get('retour');if(nx)sessionStorage.setItem('bt-next',nx);
 const pc=$('#auth-provider-note');
 oauthReturn().then(handled=>{if(handled)return;if(store.get()&&!new URLSearchParams(location.search).get('lier'))call('/me').then(j=>location.replace(nextPage(j.user))).catch(()=>{});
  const l=new URLSearchParams(location.search).get('lier');if(l&&store.get())provider(l)});}

/* ---------- pages protégées ---------- */
function needLogin(){location.replace('connexion.html?next='+encodeURIComponent(location.pathname.split('/').pop()||'dashboard.html'))}
const initials=n=>String(n||'?').trim().split(/\s+/).map(w=>w[0]).join('').slice(0,2).toUpperCase();
const fmt=n=>typeof n==='number'?n.toLocaleString('fr-FR'):'—';
const plu=(n,one,many)=>{const v=Math.abs(Number(n));return v>1||v===0?many:one};   /* accord singulier/pluriel : « 1 serveur », « 3 serveurs » (plus de « serveur(s) ») */
const dt=s=>s?new Date(s).toLocaleString('fr-FR',{dateStyle:'short',timeStyle:'short'}):'—';
function fillIdentity(u){
 $$('.av,.pav,.avm').forEach(a=>{const dot=a.querySelector('.on-dot'),lab=a.querySelector('label');a.textContent=initials(u.name);if(lab)a.appendChild(lab);if(dot)a.appendChild(dot)});
 $$('.me b,.pbtn .pn b,.prof .ph b').forEach(b=>b.textContent=u.name);
 const sub=u.premium?u.premium.nom:'Compte gratuit';
 const me=$('.me .faint');if(me)me.innerHTML='<span style="color:#3ec27f">● En ligne</span> · '+esc(u.role==='admin'?'Administrateur':sub);
 const ph=$('.prof .ph .faint');if(ph)ph.textContent=(u.role==='admin'?'Administrateur · ':'')+sub+' · membre depuis '+new Date(u.created).toLocaleDateString('fr-FR',{month:'long',year:'numeric'});
 const pf=$$('.prof .pf');pf.forEach(p=>{const l=(p.querySelector('label')||{}).textContent||'',v=p.querySelector('.pin');if(!v)return;
  if(/Nom/.test(l))v.textContent=u.name;if(/e-mail/i.test(l))v.textContent=u.email||'— (aucune adresse)';if(/Téléphone/.test(l))p.remove();if(/Photo/.test(l))p.remove()});
 $$('a').forEach(a=>{if(/Se déconnecter/.test(a.textContent)){a.href='#';a.addEventListener('click',e=>{e.preventDefault();window.BaytCompte.logout()})}
  if(/^\s*Documentation\s*$/.test(a.textContent))a.href='documentation-api.html'});
 $$('[data-admin-only]').forEach(x=>x.hidden=u.role!=='admin');
 $$('[data-user-name]').forEach(x=>x.textContent=u.name);$$('[data-user-email]').forEach(x=>x.textContent=u.email||'— (aucune adresse)');
 $$('[data-user-plan]').forEach(x=>x.textContent=(u.role==='admin'?'Administrateur':(u.premium?u.premium.nom:'Compte gratuit'))+' · membre depuis '+new Date(u.created).toLocaleDateString('fr-FR',{month:'long',year:'numeric'}));
 $$('[data-initials]').forEach(x=>x.textContent=initials(u.name));
 /* photo de profil (users.avatar) dans l'en-tête, le popover et la carte Profil */
 const av=u.avatar&&/^(https:\/\/|data:image\/)/.test(u.avatar)?u.avatar:null;
 $$('.av,.pav,.avm,[data-initials],.pf-avatar').forEach(a=>{if(av){a.style.backgroundImage='url("'+av.replace(/"/g,'%22')+'")';a.style.backgroundSize='cover';a.style.backgroundPosition='center';a.classList.add('has-photo');[...a.childNodes].forEach(n=>{if(n.nodeType===3)n.nodeValue=''})}else{a.style.backgroundImage='';a.classList.remove('has-photo')}});
 /* popover profil : pas d'adresse e-mail (inutile ici, elle reste modifiable dans Paramètres) */
 $$('.prof .pf').forEach(p=>{if(/e-mail/i.test((p.querySelector('label')||{}).textContent||''))p.remove()});
 cacheUser(u);
}
/* ---------- tableau de bord membre : 100 % données réelles (/api/me/*) ---------- */
const TABS={overview:'apercu',bots:'bots',publications:'publications',radio:'radio',tokens:'tokens',keys:'cles',invoices:'factures',settings:'parametres'};
const TAB_BY_HASH=Object.fromEntries(Object.entries(TABS).map(([k,v])=>[v,k]));
const SIDE_TXT={'vue d’ensemble':'overview','mes bots':'bots','publications':'publications','radio':'radio','tokens api':'tokens','clés api':'keys','factures':'invoices','paramètres':'settings'};
const eur=c=>c==null?'—':(c/100).toLocaleString('fr-FR',{style:'currency',currency:'EUR'});
const day=s=>s?new Date(s).toLocaleDateString('fr-FR'):'—';
const ROW=(ic,b,sp,x)=>'<div class="h"><div class="cv">'+ic+'</div><div><b>'+b+'</b><span>'+sp+'</span></div>'+(x||'')+'</div>';
const TABLE=(head,rows)=>'<div class="tscroll"><table class="t tcompact" style="margin-top:4px"><tr>'+head.map(h=>'<th>'+h+'</th>').join('')+'</tr>'+rows.map(r=>'<tr>'+r.map(c=>'<td>'+c+'</td>').join('')+'</tr>').join('')+'</table></div>';
const EMPTY=(t,s)=>ROW('·',t,s||'');
function initDashboard(){const root=$('[data-page="dashboard"]');if(!root)return;if(!store.get())return needLogin();
 const D=k=>$('[data-d="'+k+'"],[data-list="'+k+'"]');const put=(k,v)=>{const e=D(k);if(e)e.innerHTML=v};const txt=(k,v)=>{const e=D(k);if(e)e.textContent=v};
 let me=null,data=null;
 function show(tab,push){if(!TABS[tab])tab='overview';$$('section[data-tab]').forEach(s=>s.hidden=s.dataset.tab!==tab);
  $$('.side a[data-tabk]').forEach(a=>a.classList.toggle('on',a.dataset.tabk===tab));$$('.mnav a[data-nav]').forEach(a=>a.classList.toggle('on',a.dataset.nav===tab));
  if(push!==false)history.replaceState(null,'',tab==='overview'?location.pathname:'#'+TABS[tab]);
  $$('section[data-tab="'+tab+'"] .rv').forEach(x=>x.classList.add('in'));scrollTo({top:0});
  if(tab==='keys')loadKeys();if(tab==='radio')radioPicker();if(tab==='tokens')loadTokens();if(tab==='invoices')loadInvoices()}
 $$('.side a').forEach(a=>{const k=SIDE_TXT[a.textContent.trim().toLowerCase()];if(k){a.dataset.tabk=k;a.href='#'+TABS[k]}});
 $$('.mnav a[data-nav]').forEach(a=>{if(TABS[a.dataset.nav])a.href='#'+TABS[a.dataset.nav]});
 document.addEventListener('click',e=>{const a=e.target.closest('.side a[data-tabk],.mnav a[data-nav],[data-goto]');if(!a)return;const k=a.dataset.tabk||a.dataset.nav||a.dataset.goto;if(!TABS[k])return;e.preventDefault();const p=$('#prof');if(p)p.classList.remove('open');show(k)});
 addEventListener('hashchange',()=>show(TAB_BY_HASH[location.hash.slice(1)]||'overview',false));
 const bell=$('.ibtn');if(bell){bell.href='#apercu';bell.addEventListener('click',e=>{e.preventDefault();e.stopImmediatePropagation();show('overview');const n=$('#notifs');if(n)setTimeout(()=>n.scrollIntoView({behavior:'smooth',block:'center'}),60);
  if(data&&data.non_lues)call('/me/notifications/read',{body:{}}).then(()=>{const nb=bell.querySelector('.nb');if(nb)nb.remove();data.non_lues=0}).catch(()=>{})},true)}
 function botsHtml(d,short){const b=d.bots;
  if(!b){return EMPTY('Aucune donnée pour l’instant','L’état des bots n’a pas pu être lu.')}
  const pr=b.processus||[],on=pr.filter(p=>p.statut==='online').length,wf=b.workflows||[];
  const pubw=wf.find(w=>/publication/i.test(w.nom)&&!/test/i.test(w.nom));
  const st=(ok,txt)=>'<span class="'+(ok?'bst-on':'bst-off')+'">'+txt+'</span>';
  const rows=[];
  rows.push(ROW(pr.length&&on===pr.length?'●':'○','Discord <small class="faint">V5.1.5</small>',(pr.length?st(on===pr.length,on===pr.length?'En ligne':on+'/'+pr.length+' en ligne'):st(false,'Aucune donnée pour l’instant'))+(b.discord?' · '+fmt(b.discord.serveurs)+' '+plu(b.discord.serveurs,'serveur','serveurs')+' · '+fmt(b.discord.membres)+' membres':'')));
  if(!short)pr.forEach(p=>rows.push(ROW(p.statut==='online'?'·':'○','<span class="faint">↳</span> '+esc(p.nom),(p.statut==='online'?'En ligne':'Arrêté ('+esc(p.statut)+')')+(p.depuis?' · depuis le '+dt(p.depuis):'')+(typeof p.redemarrages==='number'?' · '+fmt(p.redemarrages)+' '+plu(p.redemarrages,'redémarrage','redémarrages'):'')+(p.memoire_mo!=null?' · '+p.memoire_mo+' Mo':''))));
  const tg=b.telegram;rows.push(ROW(tg&&tg.actif!==false?'●':'○','Telegram <small class="faint">V4</small>',tg?st(tg.actif!==false,tg.actif===false?'Workflow arrêté':'En ligne')+' · '+fmt(tg.abonnes)+' '+plu(tg.abonnes,'abonné','abonnés')+' en MP':st(false,'Aucune donnée pour l’instant')));
  rows.push(ROW(pubw&&pubw.actif?'●':'○','X <small class="faint">V3</small>',pubw?st(pubw.actif,pubw.actif?'Actif':'Arrêté')+' · publications auto (n8n)'+(pubw.prochaine?' · prochaine : '+dt(pubw.prochaine):'')+' · '+fmt(pubw.executions_7j)+' sur 7 j':st(false,'Aucune donnée pour l’instant')));
  return rows.join('')}
 function render(d){data=d;const u=d.user;me=u;fillIdentity(u);
  if(u.role==='admin'){const side=$('.side .sh');if(side&&!$('.side a[href="admin.html"]')){const a=document.createElement('a');a.href='admin.html';a.innerHTML='<i>★</i>Administration';side.parentNode.insertBefore(a,side)}
   const nav=$('.mnav');if(nav&&!$('.mnav a[href="admin.html"]')){const a=document.createElement('a');a.href='admin.html';a.textContent='Administration';nav.insertBefore(a,nav.children[1]||null)}}
  const g=$('[data-greet]');if(g)g.textContent='Salam alaykoum, '+String(u.name).split(' ')[0]+'.';
  const td=$('[data-today]');if(td)td.textContent=new Date().toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long',year:'numeric'}).replace(/^./,c=>c.toUpperCase());
  const on=$('[data-online]');if(on)on.textContent=u.role==='admin'?'Administrateur · données en direct':(u.premium?u.premium.nom:'Compte gratuit')+' · connecté';
  // abonnement
  txt('plan',u.role==='admin'?'Administrateur':u.premium?u.premium.nom:'Compte gratuit');
  txt('plan-desc',u.premium?'Commandes illimitées et accès Premium aux bots.':u.role==='admin'?'Accès complet, tokens API illimités.':'Passez Premium pour les commandes illimitées et des tokens API inclus.');
  put('plan-pills',u.premium?'<span class="pill" style="color:#E8EEF2;border-color:rgba(232,238,242,.25)">'+(u.premium.fin?'Jusqu’au '+day(u.premium.fin):'Sans date de fin')+'</span>':'');
  const pb=D('plan-btn');if(pb){pb.textContent=u.premium?'Gérer l’abonnement':'Voir les abonnements';pb.href=u.role==='admin'?'admin.html':'abonnements.html';if(u.role==='admin')pb.textContent='Espace admin'}
  const tk=d.illimite?'Illimité':fmt(d.tokens_balance);txt('tokens',tk);txt('tokens2',tk);
  txt('req-month',fmt(d.usage.requetes_mois));txt('req-total',fmt(d.usage.total));txt('keys',fmt(d.cles));txt('latency',d.usage.latence_moy_ms==null?'Aucune donnée pour l’instant':d.usage.latence_moy_ms+' ms');{const le=D('latency');if(le)le.classList.toggle('nodata',d.usage.latence_moy_ms==null)}
  if(bell){const has=bell.querySelector('.nb');if(d.non_lues&&!has){const s=document.createElement('span');s.className='nb';bell.appendChild(s)}if(!d.non_lues&&has)has.remove();bell.title=d.non_lues?d.non_lues+' ':'Aucune notification'}
  put('notifs',d.notifications.length?d.notifications.map(n=>ROW(n.read_at?'✓':'✉',esc(n.title),esc(n.body||'')+' · '+dt(n.created_at))).join(''):EMPTY('Aucune notification','Vous serez prévenu ici des crédits de tokens et de vos achats.'));
  put('bots-short',botsHtml(d,true));put('bots',botsHtml(d,false));
  put('bots-add',d.bots?'':'<a class="btn btn-p btn-sm" href="'+esc(CFG.DISCORD_ADD_BOT||'bot-discord.html')+'" target="_blank" rel="noopener">Ajouter le bot Discord</a> <a class="btn btn-g btn-sm" href="bot-telegram.html">Bot Telegram</a>');
  // publications
  const pubs=d.publications;
  put('pubs',pubs&&pubs.length?pubs.map(w=>ROW(w.actif?'●':'○',esc(w.nom),(w.actif?'Actif':'Arrêté')+' · prochaine : '+(w.prochaine?dt(w.prochaine):'—')+' · dernière : '+(w.derniere?dt(w.derniere.date)+' ('+esc(w.derniere.statut)+')':'aucune')+' · '+fmt(w.executions_7j)+' sur 7 j')).join(''):EMPTY('Aucune publication planifiée','Les publications automatiques de vos bots apparaîtront ici.'));
  const allw=(d.bots&&d.bots.workflows)||pubs||[];
  if(allw.length&&allw[0].par_jour){const days=allw[0].par_jour.map(x=>x.jour);const sum=(L,i)=>(L||[]).reduce((a,w)=>a+(w.par_jour&&w.par_jour[i]?w.par_jour[i].n:0),0);
   put('freq',TABLE(['Jour','Publi.','Total n8n'],days.map((j,i)=>[new Date(j+'T12:00:00').toLocaleDateString('fr-FR',{weekday:'short',day:'2-digit',month:'2-digit'}),fmt(sum(pubs,i)),fmt(sum(allw,i))]))+
    '<p class="faint" style="font-size:12.5px;margin-top:10px">Source : base n8n du VPS (exécutions conservées 7 jours). Prochaine publication : '+(()=>{const n=(pubs||[]).map(w=>w.prochaine).filter(Boolean).sort()[0];return n?dt(n):'—'})()+'.</p>')}
  else put('freq',EMPTY('Aucune exécution cette semaine',''));
  // radio
  radioPicker();
  const r=d.radio;put('radio',r?ROW('📻',r.active?'En diffusion':'Arrêtée',esc(r.station||'—'))+ROW('🎧','Auditeurs dans le salon',r.active?(r.auditeurs_presents?'Au moins une personne en écoute':'Personne en ce moment'):'—'):EMPTY('Radio','Aucune donnée pour l’instant'));
  // paramètres
  const pn=$('#pf-name'),pe=$('#pf-email');if(pn&&!pn.value)pn.value=u.name;if(pe&&!pe.value)pe.value=u.email||'';
  const cw=D('pw-current-wrap');if(cw)cw.hidden=!u.has_password;
  const lk=$('[data-list="liaisons"]');if(lk){const have=Object.fromEntries(u.providers.map(x=>[x.provider,x]));
   lk.innerHTML=['discord','google','telegram','x'].map(p=>ROW(p[0].toUpperCase(),p[0].toUpperCase()+p.slice(1),have[p]?'Relié'+(have[p].username?' · '+esc(have[p].username):''):'<em class="nolink">Non relié</em>',have[p]?'':'<button class="btn btn-g btn-sm" type="button" data-link="'+p+'">Relier</button>')).join('')}
 }
 /* onglet Radio : choisir et écouter n'importe quel récitant ici même (la lecture continue d'une page à l'autre via la mini-barre) */
 let rpWired=false,rpQ='';
 function radioPicker(){const box=D('radio-pick');if(!box||!window.BaytRadio)return;const R=window.BaytRadio;
  const draw=()=>{const list=window.BaytRadioList||[];const cur=R.current&&R.current(),pl=R.playing&&R.playing();const q=rpQ.trim().toLowerCase();
   const nm=cur?esc(cur.n):'Aucune station';const ns=D('radio-now');if(ns)ns.innerHTML=cur?'<b>'+nm+'</b><span>'+(pl?'En écoute':'En pause')+' · '+(cur.t==='l'?'en direct 24h/24':'Coran préenregistré')+'</span>':'<b>Choisissez un récitateur ci-dessous</b><span>La lecture continue quand vous changez de page.</span>';
   const pp=D('radio-pp');if(pp){pp.textContent=pl?'❚❚ Pause':'▶ Écouter';pp.disabled=!cur}
   const cat=(D('radio-cat')||{}).value||'all';const POP=/Dosari|Sudais|Shuraim|Minshawi|Husary|Hussary|Afasy|Alafasy|Muaiqly|Ghamdi|Ajmi|Basfar|Abdul ?Basit|Abdelbasset|Shatri|Rifai|Qatami|Juhany|Jibreel/i;const okc=s=>cat==='all'||(cat==='theme'?(s.f||[]).includes('theme'):cat==='fav'?POP.test(s.n+' '+(s.a||'')):cat==='l'?s.t==='l'&&!(s.f||[]).includes('theme'):s.t!=='l');const items=list.filter(s=>okc(s)&&(!q||(s.n+' '+(s.a||'')).toLowerCase().includes(q))).slice(0,q||cat!=='all'?200:60);
   box.innerHTML=items.map(s=>'<button type="button" class="rp-it'+(cur&&cur.id===s.id?' on':'')+'" data-play-st="'+esc(s.id)+'"><span class="rp-n">'+esc(s.n)+'</span><span class="rp-t">'+(s.t==='l'?'Direct':'Préenregistré')+'</span></button>').join('')||'<p class="faint">Aucun résultat.</p>'};
  if(!rpWired){rpWired=true;
   const inp=D('radio-q');if(inp)inp.addEventListener('input',()=>{rpQ=inp.value;draw()});const sc=D('radio-cat');if(sc)sc.addEventListener('change',draw);
   document.addEventListener('click',e=>{const b=e.target.closest('[data-play-st]');if(b){R.play(b.dataset.playSt);setTimeout(draw,80);return}
    if(e.target.closest('[data-d="radio-pp"]')){R.toggle();setTimeout(draw,80)}});
   document.addEventListener('bt:playing',draw);if(R.audio){R.audio.addEventListener('pause',draw);R.audio.addEventListener('play',draw)}
   if(!window.BaytRadioList)fetch('assets/data/stations.json').then(r=>r.json()).then(j=>{window.BaytRadioList=j.stations||[];draw()}).catch(()=>{})}
  draw()}
 function loadKeys(){call('/me/keys').then(k=>{const act=k.cles;put('keys-table',act.length?TABLE(['Nom','Clé','Créée','Dernière utilisation','État',''],act.map(c=>[esc(c.name),'<code>'+esc(c.key_prefix)+'…</code>',day(c.created_at),c.last_used_at?dt(c.last_used_at):'jamais',c.revoked_at?'Révoquée le '+day(c.revoked_at):'Active',c.revoked_at?'':'<button class="btn btn-g btn-sm" type="button" data-revoke="'+c.id+'">Révoquer</button>'])):EMPTY('Aucune clé API','Créez votre première clé ci-dessus.'))}).catch(()=>put('keys-table',EMPTY('Clés indisponibles','réessayez dans un instant')))}
 function loadTokens(){call('/me/tokens').then(t=>{txt('tokens2',t.illimite?'Illimité':fmt(t.tokens_balance));txt('req-total',fmt(t.usage.total));
  put('ledger',t.mouvements.length?TABLE(['Date','Mouvement','Motif'],t.mouvements.map(m=>[dt(m.created_at),(m.delta>0?'+':'')+fmt(m.delta),esc(m.reason)])):EMPTY('Aucun mouvement','Vos achats de packs et crédits apparaîtront ici.'));
  put('usage',t.usage.dernieres.length?TABLE(['Date','Endpoint','Statut','Temps'],t.usage.dernieres.map(x=>[dt(x.created_at),'<code class="ep" title="'+esc(x.endpoint)+'">'+esc(String(x.endpoint).replace(/^\/api\/v1/,''))+'</code>',x.status_code,x.latency_ms+' ms'])):EMPTY('Aucune requête','Vos appels à l’API apparaîtront ici.'))}).catch(()=>{})}
 function loadInvoices(){call('/me/invoices').then(f=>put('invoices',f.factures.length?TABLE(['Date','Offre','Montant','Statut','Moyen'],f.factures.map(i=>[day(i.created_at),esc(i.offre),eur(i.amount_cents),esc(i.status),esc(i.source||'—')])):'<div class="empty-inv"><div class="ei-ic">🧾</div><b>Aucune facture pour le moment</b><p>Dès qu’un paiement Stripe (carte, Apple Pay, Google Pay) ou Telegram Stars est confirmé avec l’adresse e-mail de ce compte, sa facture apparaît ici automatiquement.</p><a class="btn btn-p btn-sm" href="abonnements.html">Voir les offres</a></div>')).catch(()=>put('invoices',EMPTY('Factures indisponibles','réessayez dans un instant')))}
 const refresh=()=>call('/me/dashboard').then(render).catch(e=>{if(e.status===401)needLogin();else{const on=$('[data-online]');if(on)on.textContent='Serveur injoignable, réessayez dans un instant'}});
 // photo de profil : image recadrée en carré 256 px, compressée en JPEG (≈ 20-40 Ko), stockée dans users.avatar
 document.addEventListener('change',e=>{const f=e.target.closest&&e.target.closest('input[data-avatar-file]');if(!f||!f.files||!f.files[0])return;const file=f.files[0];const msg=D('avatar-msg');
  if(!/^image\//.test(file.type)){if(msg)msg.textContent='Choisissez une image (JPEG, PNG, WebP, HEIC).';return}if(msg)msg.textContent='Envoi de la photo…';
  const img=new Image(),url=URL.createObjectURL(file);img.onload=()=>{const S=256,c=document.createElement('canvas');c.width=c.height=S;const m=Math.min(img.naturalWidth,img.naturalHeight);
   c.getContext('2d').drawImage(img,(img.naturalWidth-m)/2,(img.naturalHeight-m)/2,m,m,0,0,S,S);URL.revokeObjectURL(url);let q=.85,data=c.toDataURL('image/jpeg',q);while(data.length>190000&&q>.4){q-=.1;data=c.toDataURL('image/jpeg',q)}
   call('/me/profile',{method:'PATCH',body:{avatar:data}}).then(j=>{cacheUser(j.user);fillIdentity(j.user);if(msg)msg.textContent='Photo de profil mise à jour.'}).catch(x=>{if(msg)msg.textContent=x.message}).finally(()=>{f.value=''})};
  img.onerror=()=>{URL.revokeObjectURL(url);if(msg)msg.textContent='Image illisible, essayez une autre photo.'};img.src=url});
 document.addEventListener('click',e=>{if(!e.target.closest('[data-avatar-del]'))return;const msg=D('avatar-msg');call('/me/profile',{method:'PATCH',body:{avatar:null}}).then(j=>{cacheUser(j.user);fillIdentity(j.user);if(msg)msg.textContent='Photo retirée.'}).catch(x=>{if(msg)msg.textContent=x.message})});
 // formulaires
 document.addEventListener('submit',e=>{const f=e.target.closest('form[data-form]');if(!f)return;e.preventDefault();const fd=Object.fromEntries(new FormData(f));const btn=f.querySelector('button[type=submit]');if(btn)btn.disabled=true;const end=()=>{if(btn)btn.disabled=false};
  if(f.dataset.form==='newkey')call('/me/keys',{body:{name:fd.name}}).then(k=>{const box=D('newkey');txt('newkey-val',k.cle);if(box)box.hidden=false;const n=D('newkey-note');if(n)n.hidden=false;f.reset();loadKeys();refresh()}).catch(x=>alert(x.message)).finally(end);
  if(f.dataset.form==='profile')call('/me/profile',{method:'PATCH',body:{name:fd.name,email:fd.email}}).then(j=>{txt('profile-msg','Profil enregistré.');cacheUser(j.user);fillIdentity(j.user);const g=$('[data-greet]');if(g)g.textContent='Salam alaykoum, '+j.user.name.split(' ')[0]+'.'}).catch(x=>txt('profile-msg',x.message)).finally(end);
  if(f.dataset.form==='password')call('/me/password',{body:{current:fd.current||'',password:fd.password}}).then(()=>{txt('pw-msg','Mot de passe modifié.');f.reset()}).catch(x=>txt('pw-msg',x.message)).finally(end)});
 document.addEventListener('click',e=>{const c=e.target.closest('[data-copy-key]');if(c){const v=(D('newkey-val')||{}).textContent||'';(navigator.clipboard?navigator.clipboard.writeText(v):Promise.reject()).catch(()=>{const ta=document.createElement('textarea');ta.value=v;document.body.appendChild(ta);ta.select();try{document.execCommand('copy')}catch(x){}ta.remove()}).finally(()=>{c.textContent='Copié';setTimeout(()=>c.textContent='Copier',1500)});return}
  const r=e.target.closest('[data-revoke]');if(r){if(!confirm('Révoquer cette clé ? Les applications qui l’utilisent cesseront de fonctionner.'))return;r.disabled=true;call('/me/keys?id='+encodeURIComponent(r.dataset.revoke),{method:'DELETE'}).then(()=>{loadKeys();refresh()}).catch(x=>{alert(x.message);r.disabled=false})}
  const l=e.target.closest('[data-link]');if(l){if(l.dataset.link==='telegram')return provider('telegram');sessionStorage.setItem('bt-next','dashboard.html#parametres');provider(l.dataset.link)}});
 const base=D('api-base');if(base)base.textContent='https://api.baytalilm.info/api/v1';
 show(TAB_BY_HASH[location.hash.slice(1)]||'overview',false);refresh();setInterval(()=>{if(!document.hidden)refresh()},60000);
}

function initAdmin(){const root=$('[data-page="admin"]');if(!root)return;if(!store.get())return needLogin();
 const ND='Aucune donnée pour l’instant';const set=(k,v)=>$$('[data-stat-admin="'+k+'"]').forEach(x=>{x.textContent=v;x.classList.toggle('nodata',v===ND)});
 const hm=d=>new Date(d||Date.now()).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit',second:'2-digit'});
 const row=(ic,b,sp,x,cls)=>'<div class="h'+(cls?' '+cls:'')+'"><div class="cv">'+ic+'</div><div style="min-width:0"><b>'+b+'</b><span>'+sp+'</span></div>'+(x||'')+'</div>';
 const ico=(url,alt)=>url?'<img src="'+esc(url)+'" alt="'+esc(alt||'')+'" loading="lazy" referrerpolicy="no-referrer">':'#';
 const none=row('·','Aucune donnée pour l’instant','');
 /* vue globale : rafraîchie silencieusement toutes les 20 s (sans recharger la page) */
 const load=()=>call('/admin/stats').then(s=>{const c=s.comptes||{},p=s.premium,t=s.telegram||{},d=s.discord,r=s.radio;
  set('comptes',fmt(c.total));set('comptes-total2',fmt(c.total));set('comptes-semaine',fmt(c.semaine));set('comptes-actifs',fmt(c.actifs_30j));
  set('comptes-discord',fmt((c.par_fournisseur||{}).discord||0));set('comptes-google',fmt((c.par_fournisseur||{}).google||0));set('comptes-telegram',fmt((c.par_fournisseur||{}).telegram||0));set('comptes-mdp',fmt(c.mot_de_passe));
  set('premium',p?fmt(p.actifs):ND);set('achats',p?fmt(p.total_achats):ND);set('clients',p?fmt(p.clients_uniques):ND);
  set('telegram',typeof t.abonnes_mp==='number'?fmt(t.abonnes_mp):ND);set('telegram-canal',t.canal&&typeof t.canal.abonnes==='number'?fmt(t.canal.abonnes):ND);
  const pr=d&&d.principal;set('discord-principal',pr?fmt(pr.membres):ND);
  set('discord-detail',pr?(pr.humains!=null?fmt(pr.humains)+' humains + '+fmt(pr.bots)+' bots · '+fmt(pr.en_ligne)+' en ligne':fmt(pr.en_ligne)+' en ligne')+(d.serveurs>1?' · '+fmt(d.membres)+' sur les '+d.serveurs+' serveurs':''):ND);
  if(d){set('discord-serveurs',fmt(d.serveurs));set('discord-enligne',fmt(d.en_ligne))}else{const ds=$('[data-stat-admin="discord-serveurs"]');const sm=ds&&ds.closest('small');if(sm){sm.textContent=ND;sm.classList.add('nodata')}else set('discord-serveurs',ND)}
  set('annonces',s.annonces_mp?fmt(s.annonces_mp.abonnes):ND);
  set('radio-etat',r?(r.active?(r.serveur&&r.serveur.nom&&r.serveur.nom!=='Serveur officiel BAYT AL-ILM'?'En diffusion sur « '+r.serveur.nom+' »':'En diffusion'):'Arrêtée'):ND);set('radio-station',r&&r.station?'Station : '+r.station:ND);
  const ri=$('[data-stat-admin-ico="radio-serveur"]');if(ri)ri.innerHTML=r&&r.serveur&&r.serveur.icone?ico(r.serveur.icone,r.serveur.nom):'📻';
  set('radio-auditeurs',r?(r.active?(r.auditeurs_presents?'Oui, au moins une personne':'Personne en ce moment'):'Radio arrêtée'):ND);set('radio-vide',r?(r.vide_depuis?dt(r.vide_depuis):(r.active&&r.auditeurs_presents?'Le salon n’est pas vide en ce moment':ND)):ND);
  const ra=$('[data-list="radio-autres"]');if(ra)ra.innerHTML=r&&r.autres&&r.autres.length?r.autres.map(g=>row(ico(g.icone,g.nom),'Aussi en diffusion sur « '+esc(g.nom)+' »',esc(g.station||''))).join(''):'';
  const ul=$('[data-list="serveurs"]');if(ul)ul.innerHTML=d&&d.liste&&d.liste.length?d.liste.map(g=>row(ico(g.icone,g.nom),esc(g.nom)+(g.principal?' <small class="faint">· officiel</small>':''),
   fmt(g.membres)+' membres'+(g.humains!=null?' ('+fmt(g.humains)+' humains, '+fmt(g.bots)+' bots)':'')+' · '+fmt(g.en_ligne)+' en ligne')).join(''):none;
  const po=$('[data-list="offres"]');if(po)po.innerHTML=p?Object.entries(p.par_offre).map(([k,v])=>'<div class="ofr'+(v?'':' zero')+'"><span>'+esc(k)+'</span><b>'+fmt(v)+'</b></div>').join(''):none;
  LAST_USERS=c.derniers||[];renderDerniers();
  set('maj',hm());
 }).catch(e=>{if(e.status===401)needLogin();else if(e.status===403){location.replace('dashboard.html')}else set('maj','serveur injoignable ('+hm()+')')});
 /* notifications en direct des bots (modération, contact non lu, incidents) */
 const lvl={critique:'⛔',alerte:'⚠',info:'ℹ'},typ={moderation:'Modération',contact:'Contact',incident:'Incident'};
 const loadNotifs=()=>call('/admin/notifications').then(n=>{set('notifs-resume',n.alertes?n.alertes+' '+plu(n.alertes,'alerte','alertes')+' · '+n.total+' au total':n.total?n.total+' '+plu(n.total,'notification','notifications'):'rien à signaler');
  const bd=$('[data-stat-admin="notifs-badge"]');if(bd){bd.hidden=!n.alertes&&!n.total;bd.textContent=n.alertes||n.total||''}
  const box=$('[data-list="notifs"]');if(box)box.innerHTML=n.items.length?n.items.map(i=>'<div class="h"'+(i.type==='contact'&&i.ref?' data-open-msg="'+i.ref+'" style="cursor:pointer"':'')+'><div class="cv '+esc(i.niveau)+'">'+(lvl[i.niveau]||'·')+'</div><div style="min-width:0"><b>'+esc(i.titre)+'</b><span>'+esc(typ[i.type]||i.type)+' · '+(i.date?dt(i.date):ND)+(i.detail?' · '+esc(i.detail):'')+'</span></div></div>').join(''):row('✓','Rien à signaler','Les alertes de modération, messages non lus et incidents des bots apparaissent ici en direct.')}).catch(()=>set('notifs-resume','indisponible'));
 let ALL_USERS=[],LAST_USERS=[],PROV_FILTER='all';
 const hasProv=(u,p)=>{
  if(p==='all')return true;
  const ps=Array.isArray(u.providers)?u.providers.map(x=>typeof x==='string'?x.toLowerCase():(x&&x.provider||'').toLowerCase()):[];
  if(p==='email')return u.has_password===true||ps.includes('email')||ps.includes('password')||(!!u.email&&!ps.length);
  return ps.includes(p)||!!u[p]||!!u[p+'_id'];
 };
 const renderDerniers=()=>{
  const dl=$('[data-list="derniers"]');if(!dl)return;
  const src=(PROV_FILTER==='all'&&LAST_USERS.length)?LAST_USERS:(ALL_USERS.length?ALL_USERS:LAST_USERS);
  const list=src.filter(u=>hasProv(u,PROV_FILTER));
  dl.innerHTML=list.length?list.map(x=>{const sub=(x.email?esc(x.email)+' · ':'')+'inscrit le '+dt(x.created);return row(x.avatar?ico(x.avatar,x.name):esc(initials(x.name)),esc(x.name),sub)}).join(''):row('·','Aucun compte pour ce filtre','');
 };
 document.addEventListener('click',e=>{const b=e.target.closest('[data-filter-prov]');if(!b)return;const p=b.dataset.filterProv;PROV_FILTER=(PROV_FILTER===p&&p!=='all')?'all':p;$$('[data-filter-prov]').forEach(x=>x.classList.toggle('on',x.dataset.filterProv===PROV_FILTER));renderDerniers()});
 const loadUsers=()=>call('/admin/users').then(r=>{ALL_USERS=r.utilisateurs||[];renderDerniers();const box=$('[data-list="users"]');if(!box)return;
  box.innerHTML=ALL_USERS.length?'<table class="t"><tr><th>#</th><th>Nom</th><th>E-mail</th><th>Tokens</th><th>Clés</th><th>Requêtes</th><th>Inscrit</th></tr>'+ALL_USERS.map(x=>'<tr><td>'+x.id+'</td><td>'+esc(x.name)+(x.role==='admin'?' ★':'')+'</td><td>'+esc(x.email||'—')+'</td><td>'+(x.role==='admin'?'illimité':fmt(x.tokens_balance))+'</td><td>'+fmt(x.cles)+'</td><td>'+fmt(x.requetes)+'</td><td>'+dt(x.created)+'</td></tr>').join('')+'</table>':'<p class="faint">Aucun utilisateur.</p>'}).catch(()=>{});
 document.addEventListener('submit',e=>{const f=e.target.closest('form[data-form="credit"]');if(!f)return;e.preventDefault();const fd=Object.fromEntries(new FormData(f));const m=f.querySelector('[data-msg]');
  call('/admin/tokens',{body:{user_id:+fd.user_id,delta:+fd.delta,reason:fd.reason}}).then(r=>{if(m)m.textContent='Fait. Nouveau solde : '+fmt(r.tokens_balance)+' tokens.';f.reset();loadUsers()}).catch(x=>{if(m)m.textContent=x.message})});
 loadUsers();
 /* messages du formulaire de contact : liste compacte, un clic ouvre le message en grand */
 let MSG={};
 const loadMsg=()=>call('/admin/messages').then(m=>{set('messages-nonlus',fmt(m.non_lus)+' '+plu(m.non_lus,'non lu','non lus')+' · '+fmt(m.total)+' au total');MSG={};m.messages.forEach(x=>MSG[x.id]=x);const box=$('[data-list="messages"]');if(!box)return;
  box.innerHTML=m.messages.length?m.messages.map(x=>'<div class="h msg'+(x.lu?'':' unread')+'" data-open-msg="'+x.id+'" role="button" tabindex="0"'+(x.lu?' style="opacity:.7"':'')+'><div class="cv">'+(x.lu?'✓':'✉')+'</div><div style="min-width:0"><b>'+esc(x.subject)+' · '+esc(x.name)+'</b><span class="ex">'+dt(x.created)+' · '+esc(x.message.slice(0,140))+'</span></div></div>').join(''):row('·','Aucun message','Les messages envoyés depuis la page Contact arrivent ici.')}).catch(()=>set('messages-nonlus','indisponible'));
 const mm=$('#msg-modal');
 const dtM=v=>{try{return new Date(v).toLocaleString('fr-FR',{timeZone:'Europe/Madrid',weekday:'long',day:'numeric',month:'long',year:'numeric',hour:'2-digit',minute:'2-digit'})+' (heure de Madrid)'}catch(e){return dt(v)}};
 const openMsg=id=>{const x=MSG[id];if(!x||!mm)return;const q=k=>mm.querySelector('[data-mm="'+k+'"]');
  q('subject').textContent=x.subject||'(sans objet)';q('subject2').textContent=x.subject||'—';q('name').textContent=x.name||'—';q('email').textContent=x.email?'<'+x.email+'>':'';q('email').href='mailto:'+(x.email||'');q('date').textContent=dtM(x.created);
  const ex=x.extra&&Object.keys(x.extra).length?Object.entries(x.extra).map(([k,v])=>k+' : '+v).join(' · '):'';q('extra').textContent=ex;q('extra').hidden=!ex;q('extra-l').hidden=!ex;q('message').textContent=x.message||'';
  const quote='\n\n---\nLe '+dtM(x.created)+', '+(x.name||'')+' a écrit :\n'+String(x.message||'').split('\n').map(l=>'> '+l).join('\n');
  q('reply').href='mailto:'+(x.email||'')+'?subject='+encodeURIComponent('Re: '+(x.subject||''))+'&body='+encodeURIComponent(quote.slice(0,1500));const lb=q('lu');lb.dataset.id=x.id;lb.dataset.v=x.lu?'0':'1';lb.textContent=x.lu?'Marquer comme non lu':'Marquer comme lu';lb.disabled=false;const db=q('del');if(db){db.dataset.id=x.id;db.disabled=false}
  if(mm.open)return;try{if(typeof mm.showModal==='function'){mm.showModal();mm.scrollTop=0;return}}catch(e){}
  mm.classList.add('mm-fb');mm.setAttribute('open','');mm.scrollTop=0};
 if(mm){if(typeof mm.close!=='function')mm.close=()=>{mm.removeAttribute('open');mm.classList.remove('mm-fb')};
  mm.addEventListener('submit',e=>{if(!mm.showModal||mm.classList.contains('mm-fb')){e.preventDefault();mm.close()}})}
 document.addEventListener('click',e=>{const o=e.target.closest('[data-open-msg]');if(o){e.preventDefault();if(!MSG[o.dataset.openMsg])loadMsg().then(()=>openMsg(o.dataset.openMsg));else openMsg(o.dataset.openMsg);return}
  const b=e.target.closest('[data-mm="lu"]');if(b){b.disabled=true;call('/admin/messages/lu',{method:'POST',body:{id:+b.dataset.id,lu:b.dataset.v==='1'}}).then(()=>{if(mm.close)mm.close();loadMsg();loadNotifs()}).catch(()=>{b.disabled=false})}
  const db=e.target.closest('[data-mm="del"]');if(db){if(!confirm('Supprimer définitivement ce message de contact ?'))return;db.disabled=true;const id=db.dataset.id;call('/admin/contacts/'+encodeURIComponent(id),{method:'DELETE'}).then(()=>{delete MSG[id];if(mm.close)mm.close();loadMsg();loadNotifs()}).catch(err=>{db.disabled=false;alert((err&&err.message)||'Suppression impossible.')})}
  if(e.target===mm&&mm.close)mm.close()});
 document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches&&e.target.matches('[data-open-msg]')){e.preventDefault();openMsg(e.target.dataset.openMsg)}});
 const all=()=>Promise.all([load(),loadMsg(),loadNotifs()]);
 document.addEventListener('click',e=>{const b=e.target.closest('[data-refresh]');if(!b)return;b.classList.add('spin');all().finally(()=>b.classList.remove('spin'))});
 call('/me').then(({user:u})=>{if(u.role!=='admin')return location.replace('dashboard.html');fillIdentity(u);
  const lk=$('[data-list="liaisons"]');if(lk){const have=Object.fromEntries(u.providers.map(x=>[x.provider,x]));
   lk.innerHTML=['discord','google','telegram','x'].map(p=>'<div class="h"><div class="cv">'+p[0].toUpperCase()+'</div><div><b>'+(p==='x'?'X':p[0].toUpperCase()+p.slice(1))+'</b><span'+(have[p]?'':' class="nolink"')+'>'+(have[p]?'Relié'+(have[p].username?' · '+esc(have[p].username):''):'Non relié')+'</span></div>'+(have[p]?'':'<button class="btn btn-g btn-sm" type="button" data-link="'+p+'">Relier</button>')+'</div>').join('')}
  all();setInterval(()=>{if(!document.hidden)all()},20000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)all()})}).catch(e=>{if(e.status===401)needLogin()});
 document.addEventListener('click',e=>{const b=e.target.closest('[data-link]');if(!b)return;
  if(b.dataset.link==='telegram')return provider('telegram');sessionStorage.setItem('bt-next','admin.html');provider(b.dataset.link)});
}

function initDocs(){const root=$('[data-page="docs"]');if(!root)return;const gate=$('#docs-gate'),msg=$('#docs-msg');
 const show=(t,btns)=>{if(gate)gate.hidden=false;if(msg)msg.textContent=t;$$('[data-gate]').forEach(b=>b.hidden=!btns.includes(b.dataset.gate))};
 if(!store.get())return show('La documentation complète de l’API est réservée aux membres abonnés à l’API. Connectez-vous pour y accéder.',['login','packs']);
 call('/membre/docs').then(doc=>{if(gate)gate.hidden=true;window.BAYT_API_DOC=doc;if(window.btApiInit)window.btApiInit()})
  .catch(e=>{if(e.status===401)show('Votre session a expiré. Reconnectez-vous pour lire la documentation.',['login']);else if(e.status===403)show(e.message,['packs']);else show('Serveur injoignable pour le moment. Réessayez dans un instant.',[])})}


/* ---------- en-tête : jamais « Créer un compte » quand on est connecté (toutes les pages) ---------- */
function initHeader(){if(!store.get())return;let u=null;try{u=JSON.parse(localStorage.getItem('bt-user')||sessionStorage.getItem('bt-user')||'null')}catch(e){}
 const isSignup=a=>/(^|\/)inscription\.html([?#]|$)/.test(a.getAttribute('href')||''),isLogin=a=>/(^|\/)connexion\.html([?#]|$)/.test(a.getAttribute('href')||'');
 const apply=u=>{const adm=!!(u&&u.role==='admin'),href=adm?'admin.html':'dashboard.html',lab=adm?'Espace admin':'Mon espace';
  $$('a[href]').forEach(a=>{if(!isSignup(a)||a.closest('main[data-auth]'))return;if(/Créer un compte/.test(a.textContent)){a.textContent=lab+(/→/.test(a.textContent)?' →':'');a.setAttribute('href',href);a.dataset.hdrMember='1'}});
  $$('a[href]').forEach(a=>{if(!isLogin(a)||a.closest('main[data-auth]'))return;if(/Se connecter/.test(a.textContent))a.hidden=true})};
 /* session présente : on remplace tout de suite « Créer un compte » (même sans rôle en cache), puis /me précise admin ou membre */
 apply(u);if(!u||!sessionStorage.getItem('bt-me-ok'))call('/me').then(j=>{cacheUser(j.user);sessionStorage.setItem('bt-me-ok','1');apply(j.user)}).catch(e=>{if(e.status===401)location.reload()})}
document.addEventListener('click',e=>{const a=e.target.closest('[data-logout]');if(!a)return;e.preventDefault();e.stopImmediatePropagation();window.BaytCompte.logout()},true);
/* ---------- GBBA-23 : « Supprimer mon compte » (dashboard › Paramètres) ---------- */
function initDelete(){const z=$('#zone-sensible');if(!z)return;
 const box=$('[data-del-box]',z),inp=$('[data-del-input]',z),pw=$('[data-del-pw]',z),fin=$('[data-del-final]',z),msg=$('[data-d="del-msg"]',z),opn=$('[data-del-open]',z);
 let u=null;try{u=JSON.parse(localStorage.getItem('bt-user')||sessionStorage.getItem('bt-user')||'null')}catch(e){}
 const hasPw=()=>!u||u.has_password!==false;
 const sync=()=>{fin.disabled=inp.value.trim()!=='SUPPRIMER'||(hasPw()&&pw.value.length<1)};
 const say=(t,c)=>{msg.textContent=t;msg.className='faint'+(c?' '+c:'')};
 opn.addEventListener('click',()=>{try{u=JSON.parse(localStorage.getItem('bt-user')||sessionStorage.getItem('bt-user')||'null')}catch(e){}
  $('[data-del-pwrow]',z).hidden=!hasPw();$('[data-del-oauth]',z).hidden=hasPw();box.hidden=false;opn.hidden=true;inp.value='';pw.value='';sync();say('');(hasPw()?pw:inp).focus()});
 $('[data-del-cancel]',z).addEventListener('click',()=>{box.hidden=true;opn.hidden=false;inp.value='';pw.value='';fin.disabled=true;say('')});
 inp.addEventListener('input',sync);pw.addEventListener('input',sync);
 fin.addEventListener('click',async()=>{sync();if(fin.disabled)return;const t=store.get();if(!t){say('Session expirée : reconnectez-vous puis recommencez.','err');return}
  fin.disabled=true;fin.textContent='Suppression…';let r,j={};
  try{r=await fetch(API+'/auth/delete-account',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+t},body:JSON.stringify({confirm:'SUPPRIMER',password:pw.value})});try{j=await r.json()}catch(e){}}
  catch(e){fin.textContent='Supprimer définitivement';sync();say('Serveur injoignable. Vérifiez votre connexion et réessayez.','err');return}
  if(r.ok){store.clear();box.hidden=true;say('Votre compte a bien été supprimé. Redirection vers l’accueil…','ok');setTimeout(()=>location.replace('accueil.html'),1800);return}
  fin.textContent='Supprimer définitivement';pw.value='';sync();
  if(r.status===401){say('Session expirée : reconnectez-vous puis recommencez.','err');return}
  say(j.error||j.message||('Suppression impossible (erreur '+r.status+').'),'err')})}

/* ---------- accès (admin / Premium / À vie) partagé par tout le site : window.BAYT_ACCESS + événement « bayt:access » ---------- */
function accessOf(u){u=u||{};const p=u.premium&&typeof u.premium==='object'?u.premium:null;const off=String((p&&p.offre)||u.plan||'').toLowerCase();
 const admin=u.role==='admin',life=admin||['a_vie','a-vie','lifetime','vie'].includes(off);
 const premium=admin||life||!!p||['premium','annuel','mensuel'].includes(off)||u.premium===true||u.premium_actif===true;
 return {connected:!!u.id,admin,premium,life,offre:off,label:admin?'Administrateur':life?'Membre à vie':premium?((p&&p.nom)||'Premium'):''}}
function publishAccess(a){window.BAYT_ACCESS=a;try{document.dispatchEvent(new CustomEvent('bayt:access',{detail:a}))}catch(e){}}
function initAccess(){if(!store.get())return publishAccess(accessOf(null));call('/me').then(j=>publishAccess(accessOf(j.user||j))).catch(()=>publishAccess(accessOf(null)))}
window.BaytAccessOf=accessOf;

/* ---------- abonnements : bandeau « Accès complet actif » et plus de bouton pour racheter ce qu'on possède déjà ---------- */
function initAboAccess(){if(!$('#plans')||!$('#vie'))return;
 const onA=a=>{if(!a||!a.premium||$('#acc-banner'))return;const hero=$('.thero');
  const bn=document.createElement('div');bn.id='acc-banner';bn.className='acc-banner';bn.setAttribute('role','status');
  bn.innerHTML='<b>Accès complet actif · '+esc(a.label)+'</b><span>'+(a.life?'Toutes les fonctionnalités sont débloquées, à vie.':'Toutes les fonctionnalités Premium sont débloquées sur votre compte.')+'</span><a class="btn btn-g btn-sm" href="'+(a.admin?'admin.html':'dashboard.html')+'">'+(a.admin?'Espace admin':'Mon espace')+' →</a>';
  if(hero)hero.insertBefore(bn,hero.querySelector('h1')||hero.firstChild);
  const own=k=>a.life||k==='gratuit'||k===a.offre||(k!=='vie'&&(a.offre==='annuel'||a.offre==='mensuel'));
  const inc=b=>{if(!b)return;const t=document.createElement('span');t.className='btn btn-g acc-inc';t.setAttribute('aria-disabled','true');t.textContent=a.life||b.closest('[data-p="gratuit"]')?'Inclus dans votre accès':'Votre formule actuelle';b.replaceWith(t)};
  $$('#plans .plan').forEach(p=>{if(own(p.dataset.p))inc($$('a.btn',p).pop())});
  if(own('vie'))inc($('#vie .life a.btn'))};
 if(window.BAYT_ACCESS)onA(window.BAYT_ACCESS);document.addEventListener('bayt:access',e=>onA(e.detail))}

const boot=()=>{initHeader();initAuthPage();initDashboard();initAdmin();initDocs();initDelete();initAboAccess();initAccess()};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
})();
