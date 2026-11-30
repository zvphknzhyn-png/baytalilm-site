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
 clear(){try{localStorage.removeItem(KEY);sessionStorage.removeItem(KEY);localStorage.removeItem('bt-user')}catch(e){}}};
async function call(path,opt){opt=opt||{};const h={'Content-Type':'application/json'},t=store.get();if(t)h.Authorization='Bearer '+t;
 let r;try{r=await fetch(API+path,{method:opt.method||(opt.body?'POST':'GET'),headers:h,body:opt.body?JSON.stringify(opt.body):undefined})}catch(e){const x=new Error('Serveur injoignable. Vérifiez votre connexion et réessayez.');x.status=0;throw x}
 let j={};try{j=await r.json()}catch(e){}
 if(!r.ok){const x=new Error(j.error||'Erreur '+r.status);x.status=r.status;if(r.status===401&&t&&path!=='/auth/login')store.clear();throw x}
 return j}
let cfgP=null;const authCfg=()=>cfgP||(cfgP=call('/auth/config').catch(()=>({})));
const nextPage=u=>{const n=new URLSearchParams(location.search).get('next')||sessionStorage.getItem('bt-next');sessionStorage.removeItem('bt-next');
 if(n&&/^[a-z0-9-]+\.html(#[\w-]*)?$/i.test(n))return n;return u&&u.role==='admin'?'admin.html':'dashboard.html'};
function done(j,remember){store.set(j.token,remember!==false);try{localStorage.setItem('bt-user',JSON.stringify({name:j.user.name,role:j.user.role}))}catch(e){}location.href=nextPage(j.user)}
const rnd=()=>{const a=new Uint8Array(16);crypto.getRandomValues(a);return [...a].map(b=>b.toString(16).padStart(2,'0')).join('')};

/* ---------- fournisseurs ---------- */
async function provider(p){const UI=window.BaytAuthUI,c=await authCfg();
 const fail=m=>{if(UI){UI.loading(false);UI.error(m)}else alert(m)};
 if(p==='discord'){const st=rnd();sessionStorage.setItem('bt-oauth',JSON.stringify({p,st,next:sessionStorage.getItem('bt-next')||''}));
  location.href='https://discord.com/oauth2/authorize?'+new URLSearchParams({client_id:(c.discord&&c.discord.client_id)||'1533905375030415541',response_type:'token',redirect_uri:RET,scope:'identify email',state:st,prompt:'none'});return}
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
async function oauthReturn(){const h=new URLSearchParams(location.hash.slice(1));if(!h.get('state')&&!h.get('error'))return false;
 const saved=JSON.parse(sessionStorage.getItem('bt-oauth')||'null');sessionStorage.removeItem('bt-oauth');history.replaceState(null,'',location.pathname+location.search);
 const UI=window.BaytAuthUI;if(h.get('error'))return UI&&UI.error(h.get('error')==='access_denied'?'Connexion annulée.':'Connexion refusée par le fournisseur.'),true;
 if(!saved||saved.st!==h.get('state'))return UI&&UI.error('La connexion a expiré, recommencez.'),true;
 if(saved.next)sessionStorage.setItem('bt-next',saved.next);
 try{UI&&UI.loading(true);const j=saved.p==='discord'?await call('/auth/discord',{body:{access_token:h.get('access_token')}}):await call('/auth/google',{body:{id_token:h.get('id_token'),nonce:saved.nonce}});done(j,true)}
 catch(e){UI&&(UI.loading(false),UI.error(e.message))}return true}

/* ---------- connexion / inscription ---------- */
document.addEventListener('bayt:auth:submit',async e=>{e.preventDefault();const d=e.detail,UI=window.BaytAuthUI;
 try{const j=d.mode==='signup'?await call('/auth/signup',{body:{name:d.name,email:d.email,password:d.password,remember:true}}):await call('/auth/login',{body:{email:d.email,password:d.password,remember:d.remember}});
  done(j,d.mode==='signup'?true:d.remember)}
 catch(x){UI.loading(false);UI.error(x.message,x.status===409?'auth-email':x.status===401?'auth-password':undefined)}});
document.addEventListener('bayt:auth:provider',e=>{e.preventDefault();provider(e.detail.provider)});

function initAuthPage(){const main=$('main[data-auth]');if(!main)return;
 const f=$('#auth-forgot');if(f){f.href='contact.html';f.title='Écrivez-nous : nous réinitialisons votre mot de passe'}
 const nx=new URLSearchParams(location.search).get('next');if(nx)sessionStorage.setItem('bt-next',nx);
 const pc=$('#auth-provider-note');
 oauthReturn().then(handled=>{if(handled)return;if(store.get()&&!new URLSearchParams(location.search).get('lier'))call('/me').then(j=>location.replace(nextPage(j.user))).catch(()=>{});
  const l=new URLSearchParams(location.search).get('lier');if(l&&store.get())provider(l)});}

/* ---------- pages protégées ---------- */
function needLogin(){location.replace('connexion.html?next='+encodeURIComponent(location.pathname.split('/').pop()||'dashboard.html'))}
const initials=n=>String(n||'?').trim().split(/\s+/).map(w=>w[0]).join('').slice(0,2).toUpperCase();
const fmt=n=>typeof n==='number'?n.toLocaleString('fr-FR'):'—';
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
 $$('[data-user-name]').forEach(x=>x.textContent=u.name);
}
function initDashboard(){if(!/dashboard\.html$/.test(location.pathname)&&!$('[data-page="dashboard"]'))return;
 if(!store.get())return needLogin();
 call('/me').then(({user:u})=>{fillIdentity(u);const g=$('.greet h1');if(g)g.textContent='Salam alaykoum, '+u.name.split(' ')[0]+'.';
  const d=$('.top .faint');if(d)d.textContent=new Date().toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long',year:'numeric'}).replace(/^./,c=>c.toUpperCase());
  const amt=$('.card.sub .amt');if(amt){amt.textContent=u.premium?u.premium.nom:'Compte gratuit';const pills=$$('.card.sub .pill');
   if(u.premium){if(pills[0])pills[0].textContent=u.premium.fin?'Jusqu’au '+new Date(u.premium.fin).toLocaleDateString('fr-FR'):'Sans date de fin';if(pills[1])pills[1].remove()}
   else{pills.forEach(p=>p.remove());const p=$('.card.sub p');if(p)p.textContent='Passez Premium pour les commandes illimitées, les 471 stations et vos tokens API.';const b=$('.card.sub .btn');if(b){b.textContent='Voir les abonnements';b.href='abonnements.html'}}}
  if(u.role==='admin'){const side=$('.side .sh');if(side&&!$('.side a[href="admin.html"]')){const a=document.createElement('a');a.href='admin.html';a.innerHTML='<i>★</i>Administration';side.parentNode.insertBefore(a,side)}
   const nav=$('.mnav');if(nav&&!$('.mnav a[href="admin.html"]')){const a=document.createElement('a');a.href='admin.html';a.textContent='Administration';nav.insertBefore(a,nav.children[1]||null)}}
 }).catch(e=>{if(e.status===401)needLogin()})}

function initAdmin(){const root=$('[data-page="admin"]');if(!root)return;if(!store.get())return needLogin();
 const set=(k,v)=>$$('[data-stat-admin="'+k+'"]').forEach(x=>x.textContent=v);
 const load=()=>call('/admin/stats').then(s=>{const c=s.comptes||{},p=s.premium,t=s.telegram,d=s.discord,r=s.radio;
  set('comptes',fmt(c.total));set('comptes-semaine',fmt(c.semaine));set('comptes-actifs',fmt(c.actifs_30j));
  set('comptes-discord',fmt((c.par_fournisseur||{}).discord||0));set('comptes-google',fmt((c.par_fournisseur||{}).google||0));set('comptes-telegram',fmt((c.par_fournisseur||{}).telegram||0));set('comptes-mdp',fmt(c.mot_de_passe));
  set('premium',p?fmt(p.actifs):'—');set('packs',p?fmt(p.packs_api):'—');set('achats',p?fmt(p.total_achats):'—');set('clients',p?fmt(p.clients_uniques):'—');
  set('telegram',t?fmt(t.abonnes):'—');set('discord-serveurs',d?fmt(d.serveurs):'—');set('discord-membres',d?fmt(d.membres):'—');set('discord-enligne',d?fmt(d.en_ligne):'—');
  set('annonces',s.annonces_mp?fmt(s.annonces_mp.abonnes):'—');
  set('radio-etat',r?(r.active?'En diffusion':'Arrêtée'):'—');set('radio-station',r&&r.station||'—');
  set('radio-auditeurs',r?(r.active?(r.auditeurs_presents?'Oui, au moins une personne':'Personne en ce moment'):'—'):'—');set('radio-vide',r&&r.vide_depuis?dt(r.vide_depuis):'—');
  set('maj',dt(s.maj));
  const row=(ic,b,sp,x)=>'<div class="h"><div class="cv">'+ic+'</div><div><b>'+b+'</b><span>'+sp+'</span></div>'+(x||'')+'</div>',none=row('·','—','source indisponible');
  const ul=$('[data-list="serveurs"]');if(ul)ul.innerHTML=d&&d.liste.length?d.liste.map(g=>row('#',esc(g.nom),fmt(g.membres)+' membres · '+fmt(g.en_ligne)+' en ligne')).join(''):none;
  const po=$('[data-list="offres"]');if(po)po.innerHTML=p?Object.entries(p.par_offre).map(([k,v])=>row('★',esc(k),fmt(v)+' actif(s)')).join(''):none;
  const dl=$('[data-list="derniers"]');if(dl)dl.innerHTML=(c.derniers||[]).map(x=>row(esc(initials(x.name)),esc(x.name),'inscrit le '+dt(x.created))).join('')||none;
 }).catch(e=>{if(e.status===401)needLogin();else if(e.status===403){location.replace('dashboard.html')}else set('maj','Serveur injoignable')});
 /* messages du formulaire de contact (contact.html → /api/contact) */
 const loadMsg=()=>call('/admin/messages').then(m=>{set('messages-nonlus',fmt(m.non_lus)+' non lu(s) · '+fmt(m.total)+' au total');const box=$('[data-list="messages"]');if(!box)return;
  box.innerHTML=m.messages.length?m.messages.map(x=>'<div class="h" data-msg="'+x.id+'" style="align-items:flex-start'+(x.lu?';opacity:.65':'')+'"><div class="cv">'+(x.lu?'✓':'✉')+'</div><div style="min-width:0;flex:1"><b>'+esc(x.subject)+' · '+esc(x.name)+'</b><span><a href="mailto:'+esc(x.email)+'?subject='+encodeURIComponent('Re: '+x.subject)+'">'+esc(x.email)+'</a> · '+dt(x.created)+'</span><span style="display:block;white-space:pre-wrap;margin-top:6px">'+esc(x.message)+'</span></div><button class="btn btn-g btn-sm" type="button" data-lu="'+x.id+'" data-v="'+(x.lu?'0':'1')+'">'+(x.lu?'Non lu':'Lu')+'</button></div>').join(''):'<div class="h"><div class="cv">·</div><div><b>Aucun message</b><span>Les messages envoyés depuis la page Contact arrivent ici.</span></div></div>'}).catch(()=>set('messages-nonlus','indisponible'));
 document.addEventListener('click',e=>{const b=e.target.closest('[data-lu]');if(!b)return;b.disabled=true;call('/admin/messages/lu',{method:'POST',body:{id:+b.dataset.lu,lu:b.dataset.v==='1'}}).then(loadMsg).catch(()=>{b.disabled=false})});
 call('/me').then(({user:u})=>{if(u.role!=='admin')return location.replace('dashboard.html');fillIdentity(u);
  const lk=$('[data-list="liaisons"]');if(lk){const have=Object.fromEntries(u.providers.map(x=>[x.provider,x]));
   lk.innerHTML=['discord','google','telegram'].map(p=>'<div class="h"><div class="cv">'+p[0].toUpperCase()+'</div><div><b>'+p[0].toUpperCase()+p.slice(1)+'</b><span>'+(have[p]?'Relié'+(have[p].username?' · '+esc(have[p].username):''):'Pas encore relié')+'</span></div>'+(have[p]?'':'<button class="btn btn-g btn-sm" type="button" data-link="'+p+'">Relier</button>')+'</div>').join('')}
  load();loadMsg();setInterval(()=>{if(!document.hidden){load();loadMsg()}},60000)}).catch(e=>{if(e.status===401)needLogin()});
 document.addEventListener('click',e=>{const b=e.target.closest('[data-link]');if(!b)return;
  if(b.dataset.link==='telegram')return provider('telegram');sessionStorage.setItem('bt-next','admin.html');provider(b.dataset.link)});
 const lo=$('[data-logout]');if(lo)lo.addEventListener('click',e=>{e.preventDefault();window.BaytCompte.logout()});
}

function initDocs(){const root=$('[data-page="docs"]');if(!root)return;const gate=$('#docs-gate'),msg=$('#docs-msg');
 const show=(t,btns)=>{if(gate)gate.hidden=false;if(msg)msg.textContent=t;$$('[data-gate]').forEach(b=>b.hidden=!btns.includes(b.dataset.gate))};
 if(!store.get())return show('La documentation complète de l’API est réservée aux membres abonnés à l’API. Connectez-vous pour y accéder.',['login','packs']);
 call('/membre/docs').then(doc=>{if(gate)gate.hidden=true;window.BAYT_API_DOC=doc;if(window.btApiInit)window.btApiInit()})
  .catch(e=>{if(e.status===401)show('Votre session a expiré. Reconnectez-vous pour lire la documentation.',['login']);else if(e.status===403)show(e.message,['packs']);else show('Serveur injoignable pour le moment. Réessayez dans un instant.',[])})}

const boot=()=>{initAuthPage();initDashboard();initAdmin();initDocs()};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
})();
