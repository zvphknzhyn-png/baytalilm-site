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
const nextPage=u=>{const n=new URLSearchParams(location.search).get('next')||sessionStorage.getItem('bt-next');sessionStorage.removeItem('bt-next');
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
 $$('[data-user-name]').forEach(x=>x.textContent=u.name);$$('[data-user-email]').forEach(x=>x.textContent=u.email||'— (aucune adresse)');
 $$('[data-user-plan]').forEach(x=>x.textContent=(u.role==='admin'?'Administrateur':(u.premium?u.premium.nom:'Compte gratuit'))+' · membre depuis '+new Date(u.created).toLocaleDateString('fr-FR',{month:'long',year:'numeric'}));
 $$('[data-initials]').forEach(x=>x.textContent=initials(u.name));cacheUser(u);
}
/* ---------- tableau de bord membre : 100 % données réelles (/api/me/*) ---------- */
const TABS={overview:'apercu',bots:'bots',publications:'publications',radio:'radio',tokens:'tokens',keys:'cles',invoices:'factures',settings:'parametres'};
const TAB_BY_HASH=Object.fromEntries(Object.entries(TABS).map(([k,v])=>[v,k]));
const SIDE_TXT={'vue d’ensemble':'overview','mes bots':'bots','publications':'publications','radio':'radio','tokens api':'tokens','clés api':'keys','factures':'invoices','paramètres':'settings'};
const eur=c=>c==null?'—':(c/100).toLocaleString('fr-FR',{style:'currency',currency:'EUR'});
const day=s=>s?new Date(s).toLocaleDateString('fr-FR'):'—';
const ROW=(ic,b,sp,x)=>'<div class="h"><div class="cv">'+ic+'</div><div><b>'+b+'</b><span>'+sp+'</span></div>'+(x||'')+'</div>';
const TABLE=(head,rows)=>'<table class="t" style="margin-top:4px"><tr>'+head.map(h=>'<th>'+h+'</th>').join('')+'</tr>'+rows.map(r=>'<tr>'+r.map(c=>'<td>'+c+'</td>').join('')+'</tr>').join('')+'</table>';
const EMPTY=(t,s)=>ROW('·',t,s||'');
function initDashboard(){const root=$('[data-page="dashboard"]');if(!root)return;if(!store.get())return needLogin();
 const D=k=>$('[data-d="'+k+'"]');const put=(k,v)=>{const e=D(k);if(e)e.innerHTML=v};const txt=(k,v)=>{const e=D(k);if(e)e.textContent=v};
 let me=null,data=null;
 function show(tab,push){if(!TABS[tab])tab='overview';$$('section[data-tab]').forEach(s=>s.hidden=s.dataset.tab!==tab);
  $$('.side a[data-tabk]').forEach(a=>a.classList.toggle('on',a.dataset.tabk===tab));$$('.mnav a[data-nav]').forEach(a=>a.classList.toggle('on',a.dataset.nav===tab));
  if(push!==false)history.replaceState(null,'',tab==='overview'?location.pathname:'#'+TABS[tab]);
  $$('section[data-tab="'+tab+'"] .rv').forEach(x=>x.classList.add('in'));scrollTo({top:0});
  if(tab==='keys')loadKeys();if(tab==='tokens')loadTokens();if(tab==='invoices')loadInvoices()}
 $$('.side a').forEach(a=>{const k=SIDE_TXT[a.textContent.trim().toLowerCase()];if(k){a.dataset.tabk=k;a.href='#'+TABS[k]}});
 $$('.mnav a[data-nav]').forEach(a=>{if(TABS[a.dataset.nav])a.href='#'+TABS[a.dataset.nav]});
 document.addEventListener('click',e=>{const a=e.target.closest('.side a[data-tabk],.mnav a[data-nav],[data-goto]');if(!a)return;const k=a.dataset.tabk||a.dataset.nav||a.dataset.goto;if(!TABS[k])return;e.preventDefault();const p=$('#prof');if(p)p.classList.remove('open');show(k)});
 addEventListener('hashchange',()=>show(TAB_BY_HASH[location.hash.slice(1)]||'overview',false));
 const bell=$('.ibtn');if(bell){bell.href='#apercu';bell.addEventListener('click',e=>{e.preventDefault();e.stopImmediatePropagation();show('overview');const n=$('#notifs');if(n)setTimeout(()=>n.scrollIntoView({behavior:'smooth',block:'center'}),60);
  if(data&&data.non_lues)call('/me/notifications/read',{body:{}}).then(()=>{const nb=bell.querySelector('.nb');if(nb)nb.remove();data.non_lues=0}).catch(()=>{})},true)}
 function botsHtml(d,short){const b=d.bots;
  if(!b){return EMPTY('Aucun bot connecté','Ajoutez le bot Discord à votre serveur ou abonnez-vous au bot Telegram.')}
  const rows=[];(b.processus||[]).forEach(p=>rows.push(ROW(p.statut==='online'?'●':'○',esc(p.nom),(p.statut==='online'?'En ligne':'Arrêté ('+esc(p.statut)+')')+(p.depuis?' · depuis le '+dt(p.depuis):'')+(short?'':' · '+fmt(p.redemarrages)+' redémarrage(s) · '+(p.memoire_mo!=null?p.memoire_mo+' Mo':'—')))));
  if(!b.processus)rows.push(EMPTY('Processus des bots','état indisponible pour le moment'));
  rows.push(ROW('D','Discord',b.discord?fmt(b.discord.serveurs)+' serveur(s) · '+fmt(b.discord.membres)+' membres':'—'));
  rows.push(ROW('T','Telegram',b.telegram?fmt(b.telegram.abonnes)+' abonné(s)'+(b.telegram.actif===false?' · workflow arrêté':''):'—'));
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
  txt('req-month',fmt(d.usage.requetes_mois));txt('req-total',fmt(d.usage.total));txt('keys',fmt(d.cles));txt('latency',d.usage.latence_moy_ms==null?'— ms':d.usage.latence_moy_ms+' ms');
  if(bell){const has=bell.querySelector('.nb');if(d.non_lues&&!has){const s=document.createElement('span');s.className='nb';bell.appendChild(s)}if(!d.non_lues&&has)has.remove();bell.title=d.non_lues?d.non_lues+' notification(s) non lue(s)':'Aucune notification'}
  put('notifs',d.notifications.length?d.notifications.map(n=>ROW(n.read_at?'✓':'✉',esc(n.title),esc(n.body||'')+' · '+dt(n.created_at))).join(''):EMPTY('Aucune notification','Vous serez prévenu ici des crédits de tokens et de vos achats.'));
  put('bots-short',botsHtml(d,true));put('bots',botsHtml(d,false));
  put('bots-add',d.bots?'':'<a class="btn btn-p btn-sm" href="'+esc(CFG.DISCORD_ADD_BOT||'bot-discord.html')+'" target="_blank" rel="noopener">Ajouter le bot Discord</a> <a class="btn btn-g btn-sm" href="bot-telegram.html">Bot Telegram</a>');
  // publications
  const pubs=d.publications;
  put('pubs',pubs&&pubs.length?pubs.map(w=>ROW(w.actif?'●':'○',esc(w.nom),(w.actif?'Actif':'Arrêté')+' · prochaine : '+(w.prochaine?dt(w.prochaine):'—')+' · dernière : '+(w.derniere?dt(w.derniere.date)+' ('+esc(w.derniere.statut)+')':'aucune')+' · '+fmt(w.executions_7j)+' sur 7 j')).join(''):EMPTY('Aucune publication planifiée','Les publications automatiques de vos bots apparaîtront ici.'));
  if(pubs&&pubs.length){const days=pubs[0].par_jour.map(x=>x.jour);const tot=days.map((j,i)=>pubs.reduce((a,w)=>a+(w.par_jour[i]?w.par_jour[i].n:0),0));
   put('freq',TABLE(['Jour','Exécutions'],days.map((j,i)=>[new Date(j+'T12:00:00').toLocaleDateString('fr-FR',{weekday:'short',day:'numeric',month:'short'}),fmt(tot[i])])))}
  else put('freq',EMPTY('Aucune publication cette semaine',''));
  // radio
  const r=d.radio;put('radio',r?ROW('📻',r.active?'En diffusion':'Arrêtée',esc(r.station||'—'))+ROW('🎧','Auditeurs dans le salon',r.active?(r.auditeurs_presents?'Au moins une personne en écoute':'Personne en ce moment'):'—'):EMPTY('Radio','état indisponible'));
  // paramètres
  const pn=$('#pf-name'),pe=$('#pf-email');if(pn&&!pn.value)pn.value=u.name;if(pe&&!pe.value)pe.value=u.email||'';
  const cw=D('pw-current-wrap');if(cw)cw.hidden=!u.has_password;
  const lk=$('[data-list="liaisons"]');if(lk){const have=Object.fromEntries(u.providers.map(x=>[x.provider,x]));
   lk.innerHTML=['discord','google','telegram','x'].map(p=>ROW(p[0].toUpperCase(),p[0].toUpperCase()+p.slice(1),have[p]?'Relié'+(have[p].username?' · '+esc(have[p].username):''):'Pas encore relié',have[p]?'':'<button class="btn btn-g btn-sm" type="button" data-link="'+p+'">Relier</button>')).join('')}
 }
 function loadKeys(){call('/me/keys').then(k=>{const act=k.cles;put('keys-table',act.length?TABLE(['Nom','Clé','Créée','Dernière utilisation','État',''],act.map(c=>[esc(c.name),'<code>'+esc(c.key_prefix)+'…</code>',day(c.created_at),c.last_used_at?dt(c.last_used_at):'jamais',c.revoked_at?'Révoquée le '+day(c.revoked_at):'Active',c.revoked_at?'':'<button class="btn btn-g btn-sm" type="button" data-revoke="'+c.id+'">Révoquer</button>'])):EMPTY('Aucune clé API','Créez votre première clé ci-dessus.'))}).catch(()=>put('keys-table',EMPTY('Clés indisponibles','réessayez dans un instant')))}
 function loadTokens(){call('/me/tokens').then(t=>{txt('tokens2',t.illimite?'Illimité':fmt(t.tokens_balance));txt('req-total',fmt(t.usage.total));
  put('ledger',t.mouvements.length?TABLE(['Date','Mouvement','Motif'],t.mouvements.map(m=>[dt(m.created_at),(m.delta>0?'+':'')+fmt(m.delta),esc(m.reason)])):EMPTY('Aucun mouvement','Vos achats de packs et crédits apparaîtront ici.'));
  put('usage',t.usage.dernieres.length?TABLE(['Date','Endpoint','Statut','Temps'],t.usage.dernieres.map(x=>[dt(x.created_at),'<code>'+esc(x.endpoint)+'</code>',x.status_code,x.latency_ms+' ms'])):EMPTY('Aucune requête','Vos appels à l’API apparaîtront ici.'))}).catch(()=>{})}
 function loadInvoices(){call('/me/invoices').then(f=>put('invoices',f.factures.length?TABLE(['Date','Offre','Montant','Statut','Moyen'],f.factures.map(i=>[day(i.created_at),esc(i.offre),eur(i.amount_cents),esc(i.status),esc(i.source||'—')])):EMPTY('Aucune facture pour le moment','Vos achats (Stripe ou Telegram Stars) apparaîtront ici.'))).catch(()=>put('invoices',EMPTY('Factures indisponibles','réessayez dans un instant')))}
 const refresh=()=>call('/me/dashboard').then(render).catch(e=>{if(e.status===401)needLogin();else{const on=$('[data-online]');if(on)on.textContent='Serveur injoignable, réessayez dans un instant'}});
 // formulaires
 document.addEventListener('submit',e=>{const f=e.target.closest('form[data-form]');if(!f)return;e.preventDefault();const fd=Object.fromEntries(new FormData(f));const btn=f.querySelector('button[type=submit]');if(btn)btn.disabled=true;const end=()=>{if(btn)btn.disabled=false};
  if(f.dataset.form==='newkey')call('/me/keys',{body:{name:fd.name}}).then(k=>{const box=D('newkey');txt('newkey-val',k.cle);if(box)box.hidden=false;const n=D('newkey-note');if(n)n.hidden=false;f.reset();loadKeys();refresh()}).catch(x=>alert(x.message)).finally(end);
  if(f.dataset.form==='profile')call('/me/profile',{method:'PATCH',body:{name:fd.name,email:fd.email}}).then(j=>{txt('profile-msg','Profil enregistré.');cacheUser(j.user);fillIdentity(j.user);const g=$('[data-greet]');if(g)g.textContent='Salam alaykoum, '+j.user.name.split(' ')[0]+'.'}).catch(x=>txt('profile-msg',x.message)).finally(end);
  if(f.dataset.form==='password')call('/me/password',{body:{current:fd.current||'',password:fd.password}}).then(()=>{txt('pw-msg','Mot de passe modifié.');f.reset()}).catch(x=>txt('pw-msg',x.message)).finally(end)});
 document.addEventListener('click',e=>{const c=e.target.closest('[data-copy-key]');if(c){const v=(D('newkey-val')||{}).textContent||'';(navigator.clipboard?navigator.clipboard.writeText(v):Promise.reject()).catch(()=>{const ta=document.createElement('textarea');ta.value=v;document.body.appendChild(ta);ta.select();try{document.execCommand('copy')}catch(x){}ta.remove()}).finally(()=>{c.textContent='Copié ✓';setTimeout(()=>c.textContent='Copier',1500)});return}
  const r=e.target.closest('[data-revoke]');if(r){if(!confirm('Révoquer cette clé ? Les applications qui l’utilisent cesseront de fonctionner.'))return;r.disabled=true;call('/me/keys?id='+encodeURIComponent(r.dataset.revoke),{method:'DELETE'}).then(()=>{loadKeys();refresh()}).catch(x=>{alert(x.message);r.disabled=false})}
  const l=e.target.closest('[data-link]');if(l){if(l.dataset.link==='telegram')return provider('telegram');sessionStorage.setItem('bt-next','dashboard.html#parametres');provider(l.dataset.link)}});
 const base=D('api-base');if(base&&API)base.textContent=API+'/v1';
 show(TAB_BY_HASH[location.hash.slice(1)]||'overview',false);refresh();setInterval(()=>{if(!document.hidden)refresh()},60000);
}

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

 const loadUsers=()=>call('/admin/users').then(r=>{const box=$('[data-list="users"]');if(!box)return;
  box.innerHTML=r.utilisateurs.length?'<table class="t"><tr><th>#</th><th>Nom</th><th>E-mail</th><th>Tokens</th><th>Clés</th><th>Requêtes</th><th>Inscrit</th></tr>'+r.utilisateurs.map(x=>'<tr><td>'+x.id+'</td><td>'+esc(x.name)+(x.role==='admin'?' ★':'')+'</td><td>'+esc(x.email||'—')+'</td><td>'+(x.role==='admin'?'illimité':fmt(x.tokens_balance))+'</td><td>'+fmt(x.cles)+'</td><td>'+fmt(x.requetes)+'</td><td>'+dt(x.created)+'</td></tr>').join('')+'</table>':'<p class="faint">Aucun utilisateur.</p>'}).catch(()=>{});
 document.addEventListener('submit',e=>{const f=e.target.closest('form[data-form="credit"]');if(!f)return;e.preventDefault();const fd=Object.fromEntries(new FormData(f));const m=f.querySelector('[data-msg]');
  call('/admin/tokens',{body:{user_id:+fd.user_id,delta:+fd.delta,reason:fd.reason}}).then(r=>{if(m)m.textContent='Fait. Nouveau solde : '+fmt(r.tokens_balance)+' tokens.';f.reset();loadUsers()}).catch(x=>{if(m)m.textContent=x.message})});
 loadUsers();
 /* messages du formulaire de contact (contact.html → /api/contact) */
 const loadMsg=()=>call('/admin/messages').then(m=>{set('messages-nonlus',fmt(m.non_lus)+' non lu(s) · '+fmt(m.total)+' au total');const box=$('[data-list="messages"]');if(!box)return;
  box.innerHTML=m.messages.length?m.messages.map(x=>'<div class="h" data-msg="'+x.id+'" style="align-items:flex-start'+(x.lu?';opacity:.65':'')+'"><div class="cv">'+(x.lu?'✓':'✉')+'</div><div style="min-width:0;flex:1"><b>'+esc(x.subject)+' · '+esc(x.name)+'</b><span><a href="mailto:'+esc(x.email)+'?subject='+encodeURIComponent('Re: '+x.subject)+'">'+esc(x.email)+'</a> · '+dt(x.created)+'</span><span style="display:block;white-space:pre-wrap;margin-top:6px">'+esc(x.message)+'</span></div><button class="btn btn-g btn-sm" type="button" data-lu="'+x.id+'" data-v="'+(x.lu?'0':'1')+'">'+(x.lu?'Non lu':'Lu')+'</button></div>').join(''):'<div class="h"><div class="cv">·</div><div><b>Aucun message</b><span>Les messages envoyés depuis la page Contact arrivent ici.</span></div></div>'}).catch(()=>set('messages-nonlus','indisponible'));
 document.addEventListener('click',e=>{const b=e.target.closest('[data-lu]');if(!b)return;b.disabled=true;call('/admin/messages/lu',{method:'POST',body:{id:+b.dataset.lu,lu:b.dataset.v==='1'}}).then(loadMsg).catch(()=>{b.disabled=false})});
 call('/me').then(({user:u})=>{if(u.role!=='admin')return location.replace('dashboard.html');fillIdentity(u);
  const lk=$('[data-list="liaisons"]');if(lk){const have=Object.fromEntries(u.providers.map(x=>[x.provider,x]));
   lk.innerHTML=['discord','google','telegram','x'].map(p=>'<div class="h"><div class="cv">'+p[0].toUpperCase()+'</div><div><b>'+p[0].toUpperCase()+p.slice(1)+'</b><span>'+(have[p]?'Relié'+(have[p].username?' · '+esc(have[p].username):''):'Pas encore relié')+'</span></div>'+(have[p]?'':'<button class="btn btn-g btn-sm" type="button" data-link="'+p+'">Relier</button>')+'</div>').join('')}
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


/* ---------- en-tête : jamais « Créer un compte » quand on est connecté (toutes les pages) ---------- */
function initHeader(){if(!store.get())return;let u=null;try{u=JSON.parse(localStorage.getItem('bt-user')||'null')}catch(e){}
 const apply=u=>{if(!u)return;const adm=u.role==='admin',href=adm?'admin.html':'dashboard.html',lab=adm?'Espace admin':'Mon espace';
  $$('a[href="inscription.html"]').forEach(a=>{if(a.closest('main[data-auth]'))return;if(/Créer un compte/.test(a.textContent)){a.textContent=lab+(/→/.test(a.textContent)?' →':'');a.href=href}});
  $$('a[href="connexion.html"]').forEach(a=>{if(a.closest('main[data-auth]'))return;if(/Se connecter/.test(a.textContent))a.hidden=true})};
 apply(u);if(!u||!sessionStorage.getItem('bt-me-ok'))call('/me').then(j=>{cacheUser(j.user);sessionStorage.setItem('bt-me-ok','1');apply(j.user)}).catch(e=>{if(e.status===401)location.reload()})}
document.addEventListener('click',e=>{const a=e.target.closest('[data-logout]');if(!a)return;e.preventDefault();e.stopImmediatePropagation();window.BaytCompte.logout()},true);
/* ---------- paiement : relier l'achat au compte Discord (client_reference_id = bayt[_u<compte>][_d<id Discord>][_p<pseudo>]) ---------- */
function initPay(){const root=$('#pay-root'),em=$('#pay-email'),pf=em&&em.closest('.pf');if(!root||!pf)return;
 const box=document.createElement('div');box.className='pf';box.id='pay-discord';
 box.innerHTML='<label for="pay-discord-id">Relier mon compte Discord</label><p class="pnote" data-pd="state">Vérification de votre compte…</p>'+
  '<div data-pd="manual" hidden><button type="button" class="btn btn-g btn-sm" data-pd="connect" style="margin:2px 0 10px">Connecter Discord</button>'+
  '<input id="pay-discord-id" type="text" autocomplete="off" autocapitalize="none" spellcheck="false" maxlength="40" placeholder="ou votre pseudo Discord (ex. adam_92) / identifiant numérique"></div>'+
  '<p class="pnote" data-pd="help">Votre achat sera relié automatiquement à ce compte Discord : rôle Premium et crédits sur le serveur, sans démarche de votre part.</p>';
 pf.before(box);
 const P=k=>$('[data-pd="'+k+'"]',box),inp=$('#pay-discord-id',box);let user=null,did='';
 const norm=v=>String(v||'').trim().replace(/^@+/,'').replace(/#\d{4}$/,'').toLowerCase();
 const valid=v=>!v||/^(\d{15,21}|[a-z0-9_.]{2,32})$/.test(v);
 const refresh=()=>{try{em.dispatchEvent(new Event('input'))}catch(e){}};
 window.BaytPayRef=()=>{let r='bayt';if(user)r+='_u'+user.id;if(did)r+='_d'+did;else{const v=norm(inp.value);if(/^\d{15,21}$/.test(v))r+='_d'+v;else if(valid(v)&&v)r+='_p'+v.replace(/\./g,'-')}return r==='bayt'?'':r};
 const showManual=msg=>{P('state').innerHTML=msg;P('manual').hidden=false};
 const apply=()=>{const d=user&&(user.providers||[]).find(x=>x.provider==='discord');
  if(d&&d.pid){did=String(d.pid);P('manual').hidden=true;P('state').innerHTML='✓ Compte Discord connecté : <b>'+esc(d.username||d.pid)+'</b>';}
  else{did='';if(user&&user.discord_pseudo&&!inp.value)inp.value=user.discord_pseudo;
   showManual(user?'Connecté en tant que <b>'+esc(user.name)+'</b>. Reliez Discord en un clic, ou indiquez votre pseudo.':'Connectez Discord en un clic (cela ouvre aussi votre espace BAYT AL-ILM), ou indiquez simplement votre pseudo Discord.')}
  if(user&&user.email&&!em.value.trim())em.value=user.email;refresh()};
 P('connect').addEventListener('click',()=>{sessionStorage.setItem('bt-next','paiement.html?offre='+encodeURIComponent(root.dataset.plan||'annuel'));provider('discord')});
 let saveT=0;inp.addEventListener('input',()=>{const v=norm(inp.value);inp.setCustomValidity(valid(v)?'':'Pseudo Discord invalide');P('help').textContent=valid(v)?'Votre achat sera relié automatiquement à ce compte Discord : rôle Premium et crédits sur le serveur, sans démarche de votre part.':'Pseudo Discord : lettres minuscules, chiffres, « _ » et « . » (2 à 32), ou l’identifiant numérique.';refresh();
  if(user&&valid(v)){clearTimeout(saveT);saveT=setTimeout(()=>call('/me/profile',{method:'PATCH',body:{discord_pseudo:v}}).then(j=>{user=j.user}).catch(()=>{}),900)}});
 document.addEventListener('click',e=>{const b=e.target.closest('#pay-submit,#pm-stripe-checkout-btn,#pm-applepay-btn,#pm-googlepay-btn');if(!b)return;
  const l=$('#pm-stripe-checkout-btn');if(l&&l.href&&l.href!=='#'&&window.BaytPayRef){try{const u=new URL(l.href);const r=window.BaytPayRef();if(r)u.searchParams.set('client_reference_id',r);l.href=u.toString()}catch(x){}}
  if(!valid(norm(inp.value))&&!did){e.preventDefault();e.stopImmediatePropagation();inp.focus();P('help').textContent='Corrigez le pseudo Discord (ou laissez le champ vide) avant de payer.'}},true);
 if(!store.get()){apply();return}
 call('/me').then(j=>{user=j.user||j;cacheUser(user);apply()}).catch(()=>{user=null;apply()})}

const boot=()=>{initHeader();initAuthPage();initDashboard();initAdmin();initDocs();initPay()};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
})();
