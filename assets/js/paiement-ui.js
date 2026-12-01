/* BAYT AL-ILM — paiement intégré (GBBA-16) : Stripe Elements + Express Checkout (Apple Pay Face ID / Touch ID, Google Pay, Link, PayPal)
   + Payment Element (carte, SEPA, Klarna…), sans redirection ni pseudo tapé à la main.
   - L'utilisateur DOIT être connecté à son compte baytalilm.info : l'achat est relié au compte (et au Discord / Telegram relié) côté serveur.
   - Backend : GET https://api.baytalilm.info/api/stripe/config · POST /api/stripe/create-intent {offre} (Bearer session).
   - Abonnements (mensuel / annuel, 7 jours gratuits) : type 'setup' → stripe.confirmSetup ; achats uniques : type 'payment' → stripe.confirmPayment.
   - Retour : paiement.html?statut=ok&offre=… → écran de confirmation (crédits / Premium activés, reçu par e-mail). */
(function(){
const API='https://api.baytalilm.info/api',RET='https://baytalilm.info/paiement.html';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const SKU={mensuel:'mensuel',annuel:'annuel',vie:'a_vie','tokens-300':'pack_300','tokens-700':'pack_700','tokens-1500':'pack_1500'};
const OFFERS={
 mensuel:{n:'Premium mensuel',a:6.99,p:'/ mois',d:'Sans engagement, résiliable à tout moment.',f:['7 jours gratuits, puis 6,99 € / mois','Commandes illimitées','Radio Coran : toutes les stations','Mini-jeux et rappels programmés','Support prioritaire']},
 annuel:{n:'Premium annuel',a:58.99,p:'/ an',d:'Soit 4,92 € par mois au lieu de 6,99 €.',f:['7 jours gratuits, puis 58,99 € / an','Commandes illimitées','Radio Coran : toutes les stations','5 000 tokens API offerts par an','Banque d’images']},
 vie:{n:'Accès à vie',a:149.99,p:'une seule fois',d:'Un seul règlement, sans renouvellement.',f:['Radio Coran 24h/24','Usage illimité','15 000 tokens API offerts','Banque d’images et accès anticipé']},
 'tokens-300':{n:'Pack 300 tokens API',a:1.99,p:'',d:'Tokens utilisables sur tous les endpoints.',f:['300 tokens','Sans expiration']},
 'tokens-700':{n:'Pack 700 tokens API',a:2.99,p:'',d:'Tokens utilisables sur tous les endpoints.',f:['700 tokens','Sans expiration']},
 'tokens-1500':{n:'Pack 1 500 tokens API',a:5.99,p:'',d:'Tokens utilisables sur tous les endpoints.',f:['1 500 tokens','Sans expiration']}};
const APPEARANCE={theme:'night',variables:{colorPrimary:'#c9a45c',colorBackground:'#0b1b36',colorText:'#f4f7fc',colorDanger:'#ef4444',borderRadius:'12px',fontFamily:'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',spacingUnit:'4px'},
 rules:{'.Input':{border:'1px solid rgba(201,164,92,.28)'},'.Input:focus':{border:'1px solid #c9a45c',boxShadow:'0 0 0 2px rgba(201,164,92,.25)'},'.Tab':{border:'1px solid rgba(201,164,92,.25)'},'.Tab--selected':{border:'1px solid #c9a45c',boxShadow:'0 0 0 1px #c9a45c'}}};
const eur=v=>v.toFixed(2).replace('.',',')+' €';
const qs=new URLSearchParams(location.search);
let offer=qs.get('offre');if(!OFFERS[offer])offer='annuel';
let cfg=null,stripe=null,elements=null,ece=null,pel=null,user=null,busy=false,gen=0;
const typeOf=o=>{const c=cfg&&cfg.offres&&cfg.offres[SKU[o]];return c?c.type:(o==='mensuel'||o==='annuel'?'setup':'payment')};
const amountOf=o=>{const c=cfg&&cfg.offres&&cfg.offres[SKU[o]];return c?c.amount:Math.round(OFFERS[o].a*100)};
function status(t,err){const st=$('#pay-status');if(!st)return;st.className='pstatus'+(err?' err':'');st.textContent=t||''}
function token(){try{return (window.BaytCompte&&window.BaytCompte.store.get())||localStorage.getItem('bt-session')||sessionStorage.getItem('bt-session')||''}catch(e){return ''}}
async function api(path,opt){opt=opt||{};const h={'Content-Type':'application/json'},t=token();if(t)h.Authorization='Bearer '+t;
 const r=await fetch(API+path,{method:opt.method||(opt.body?'POST':'GET'),headers:h,body:opt.body?JSON.stringify(opt.body):undefined});
 let j={};try{j=await r.json()}catch(e){}if(!r.ok){const x=new Error(j.error||('Erreur '+r.status));x.status=r.status;throw x}return j}

function render(){const o=OFFERS[offer];$('#pay-root').dataset.plan=offer;
 $('#pay-plan-name').textContent=o.n;$('#pay-amount').textContent=eur(o.a);$('#pay-period').textContent=o.p;$('#pay-plan-desc').textContent=o.d;
 $('#pay-features').innerHTML=o.f.map(x=>'<li>'+esc(x)+'</li>').join('');
 $('#pay-subtotal').textContent=eur(o.a);
 const setup=typeOf(offer)==='setup';$('#pay-total').textContent=setup?'0,00 € aujourd’hui':eur(o.a);
 $('#pay-submit-label').textContent=setup?'Démarrer les 7 jours gratuits':'Payer';$('#pay-submit-amount').textContent=setup?'':eur(o.a);
 $$('#pay-offer-switch button').forEach(b=>{const on=b.dataset.offer===offer;b.classList.toggle('on',on);b.setAttribute('aria-selected',on)});
 const lb=$('#pay-login-btn'),sb=$('#pay-signup-btn'),ret=encodeURIComponent('paiement.html?offre='+offer);if(lb)lb.href='connexion.html?retour='+ret;if(sb)sb.href='inscription.html?retour='+ret;
 const s=$('#pay-summary');s.style.animation='none';s.offsetHeight;s.style.animation='ppin .5s var(--ease) both'}

function loadStripeJs(){return new Promise((ok,ko)=>{if(window.Stripe)return ok();const s=document.createElement('script');s.src='https://js.stripe.com/v3/';s.async=true;s.onload=()=>window.Stripe?ok():ko(new Error('Stripe.js indisponible'));s.onerror=()=>ko(new Error('Le module de paiement sécurisé n’a pas pu être chargé. Vérifiez votre connexion.'));document.head.appendChild(s)})}

function returnUrl(){return RET+'?statut=ok&offre='+encodeURIComponent(offer)}
async function createIntent(){return api('/stripe/create-intent',{body:{offre:offer}})}
async function confirm(r){const params={elements,clientSecret:r.clientSecret,confirmParams:{return_url:returnUrl()}};
 return r.type==='setup'?stripe.confirmSetup(params):stripe.confirmPayment(params)}
function fail(e){busy=false;const b=$('#pay-submit');b.classList.remove('busy');b.disabled=false;status((e&&e.message)||'Le paiement n’a pas abouti. Réessayez.',true)}

function mount(){const my=++gen;
 try{ece&&ece.destroy()}catch(e){}try{pel&&pel.destroy()}catch(e){}ece=pel=null;
 const type=typeOf(offer),o=OFFERS[offer];
 const opts=type==='setup'?{mode:'setup',currency:'eur',appearance:APPEARANCE,locale:'fr'}:{mode:'payment',amount:amountOf(offer),currency:'eur',appearance:APPEARANCE,locale:'fr'};
 elements=stripe.elements(opts);
 $('#pay-element').innerHTML='';$('#pay-express').innerHTML='';$('#pay-express-wrap').hidden=false;$('#pay-or').hidden=true;
 const submitBtn=$('#pay-submit');submitBtn.disabled=true;
 ece=elements.create('expressCheckout',{buttonHeight:52,buttonType:{applePay:type==='setup'?'subscribe':'buy',googlePay:type==='setup'?'subscribe':'buy'},
  buttonTheme:{applePay:'white',googlePay:'white'},layout:{maxColumns:2,maxRows:3,overflow:'never'},paymentMethodOrder:['apple_pay','google_pay','link','paypal']});
 ece.on('ready',ev=>{if(my!==gen)return;const av=ev.availablePaymentMethods;const any=av&&Object.values(av).some(Boolean);$('#pay-or').hidden=!any;$('#pay-express-wrap').hidden=!any});
 ece.on('loaderror',ev=>{if(my!==gen)return;$('#pay-express-wrap').hidden=true;console.warn('[paiement] express',ev&&ev.error&&ev.error.message)});
 ece.on('click',ev=>{ev.resolve({business:{name:'BAYT AL-ILM'},lineItems:[{name:o.n+(type==='setup'?' — 7 jours gratuits':''),amount:type==='setup'?0:amountOf(offer)}]})});
 ece.on('confirm',async ev=>{if(busy)return;busy=true;status('Validation du paiement…');
  try{const sub=await elements.submit();if(sub.error)throw sub.error;const r=await createIntent();const res=await confirm(r);if(res&&res.error){ev.paymentFailed&&ev.paymentFailed({reason:'fail'});throw res.error}}
  catch(e){try{ev.paymentFailed&&ev.paymentFailed({reason:'fail'})}catch(x){}fail(e)}});
 ece.mount('#pay-express');
 pel=elements.create('payment',{layout:{type:'tabs',defaultCollapsed:false},wallets:{applePay:'never',googlePay:'never'},business:{name:'BAYT AL-ILM'},
  defaultValues:{billingDetails:{email:(user&&user.email)||'',name:(user&&user.name)||''}},terms:{card:'never',sepaDebit:'auto'}});
 pel.on('ready',()=>{if(my!==gen)return;submitBtn.disabled=false});
 pel.on('loaderror',ev=>{if(my!==gen)return;const m=(ev&&ev.error&&ev.error.message)||'';console.error('[paiement] Payment Element',m);fallback()});
 pel.mount('#pay-element')}

async function submit(){if(busy)return;if($('#pay-submit').dataset.fallback==='1')return submitFallback();if(!elements)return;busy=true;const b=$('#pay-submit');b.classList.add('busy');b.disabled=true;status('Validation du paiement…');
 try{const sub=await elements.submit();if(sub.error)throw sub.error;const r=await createIntent();const res=await confirm(r);if(res&&res.error)throw res.error}
 catch(e){if(e&&e.status===401){showLogin();busy=false;return}fail(e)}}

/* secours tant que le paiement intégré ne peut pas se charger (ex. clé publique invalide) : page de paiement sécurisée créée par le serveur,
   déjà reliée au compte connecté (aucun pseudo à taper) — Apple Pay / Google Pay / carte / SEPA y restent disponibles. */
function fallback(msg){if($('#pay-submit').dataset.fallback==='1')return;gen++;
 $('#pay-express-wrap').hidden=true;[...$('#pay-element').children].forEach(c=>c.style.display='none');$('#pay-element').insertAdjacentHTML('beforeend','<p class="pnote pfb" style="justify-content:center;text-align:center">'+esc(msg||'Le paiement intégré est momentanément indisponible : vous serez redirigé vers la page de paiement sécurisée, déjà reliée à votre compte.')+'</p>');
 const b=$('#pay-submit');b.disabled=false;b.dataset.fallback='1';status('')}
async function submitFallback(){busy=true;const b=$('#pay-submit');b.classList.add('busy');b.disabled=true;status('Ouverture du paiement sécurisé…');
 try{const r=await api('/stripe/checkout',{body:{offre:offer}});if(!r.url)throw new Error('Paiement indisponible pour le moment.');location.href=r.url}
 catch(e){if(e&&e.status===401){showLogin();busy=false;return}fail(e)}}
function showLogin(){$('#pay-login').hidden=false;$('#pay-form').hidden=true;status('')}

async function showDone(){const o=OFFERS[offer],c=cfg&&cfg.offres&&cfg.offres[SKU[offer]],rs=qs.get('redirect_status');
 const piS=qs.get('payment_intent_client_secret'),siS=qs.get('setup_intent_client_secret');
 let st=rs||'succeeded';
 try{if(stripe&&piS){const r=await stripe.retrievePaymentIntent(piS);if(r.paymentIntent)st=r.paymentIntent.status}else if(stripe&&siS){const r=await stripe.retrieveSetupIntent(siS);if(r.setupIntent)st=r.setupIntent.status}}catch(e){}
 try{history.replaceState(null,'',location.pathname+'?offre='+offer)}catch(e){}
 if(/fail|requires_payment_method|canceled/.test(st)){status('Le paiement n’a pas abouti (refusé ou annulé). Aucun montant n’a été prélevé : vous pouvez réessayer ci-dessous.',true);return false}
 const cr=c&&c.credits||0,setup=typeOf(offer)==='setup',email=user&&user.email;
 const fin=new Date(Date.now()+7*864e5).toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:'numeric',timeZone:'Europe/Paris'});
 const lines=[];
 if(setup){lines.push('<p class="hl">💎 <b>'+esc(o.n)+'</b> activé sur votre compte : 7 jours gratuits.</p>');lines.push('<p class="muted">Aucun montant prélevé aujourd’hui. Première échéance le '+esc(fin)+' ('+esc(eur(o.a))+'), résiliable à tout moment depuis votre espace.</p>');if(cr)lines.push('<p class="muted">'+cr.toLocaleString('fr-FR')+' tokens API ajoutés à votre solde.</p>')}
 else if(offer==='vie'){lines.push('<p class="hl">♾️ <b>Accès à vie</b> activé sur votre compte.</p>');lines.push('<p class="muted">'+(cr||15000).toLocaleString('fr-FR')+' tokens API ajoutés à votre solde.</p>')}
 else lines.push('<p class="hl">⚡ <b>'+(cr||0).toLocaleString('fr-FR')+' tokens API</b> ajoutés à votre solde.</p>');
 if(/processing/.test(st))lines.push('<p class="muted">Paiement en cours de validation par votre banque (SEPA : quelques jours) : l’accès s’active automatiquement dès confirmation.</p>');
 else lines.push('<p class="muted">L’activation est instantanée (quelques secondes au plus). Rôle Premium relié à votre Discord si votre compte est connecté.</p>');
 lines.push('<p class="muted">'+(setup?'Votre reçu sera envoyé par e-mail à chaque échéance':'Un reçu vous a été envoyé par e-mail')+(email?' à <b>'+esc(email)+'</b>':'')+'.</p>');
 $('#pay-done-title').textContent='Merci, c’est confirmé';$('#pay-done-text').innerHTML=lines.join('');
 $('#pay-step-3').classList.add('on');$('#pay-success').hidden=false;return true}

async function init(){render();
 $$('#pay-offer-switch button').forEach(b=>b.addEventListener('click',()=>{if(busy||b.dataset.offer===offer)return;offer=b.dataset.offer;try{history.replaceState(null,'',location.pathname+'?offre='+offer)}catch(e){}render();status('');if(stripe&&user){$('#pay-submit').dataset.fallback='';mount()}}));
 $('#pay-submit').addEventListener('click',submit);
 const back=qs.get('statut')==='ok';
 if(!token()){showLogin();if(back)showDone();return}
 try{const j=await api('/me');user=j.user||j}catch(e){if(e.status===401){showLogin();return}status('Serveur injoignable pour le moment. Réessayez dans un instant.',true);return}
 const acc=$('#pay-account'),disc=(user.providers||[]).find(x=>x.provider==='discord'),tg=(user.providers||[]).find(x=>x.provider==='telegram');
 acc.innerHTML='<span class="ok">✓</span><span>Achat associé automatiquement à <b>'+esc(user.name||user.email||'votre compte')+'</b>'+(user.email?' · '+esc(user.email):'')+(disc?' · Discord <b>'+esc(disc.username||disc.pid)+'</b>':'')+(tg?' · Telegram relié':'')+'</span>';
 $('#pay-login').hidden=true;$('#pay-form').hidden=false;
 try{cfg=await api('/stripe/config')}catch(e){status('Paiement indisponible pour le moment. Réessayez dans un instant.',true);return}
 render();
 if(!cfg.elements||!cfg.publishableKey){fallback();return}
 try{await loadStripeJs();stripe=window.Stripe(cfg.publishableKey,{locale:'fr'})}catch(e){fallback();return}
 if(back&&await showDone())return;
 mount()}
window.baytPaySuccess=()=>{$('#pay-step-3').classList.add('on');$('#pay-success').hidden=false};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
