/* BAYT AL-ILM — gabarit de la page de paiement (interface seulement).
   Points d'accroche pour le branchement réel (développeur) :
   - racine : #pay-root [data-plan] ; offre = ?offre=mensuel|annuel|vie|tokens-300|tokens-700|tokens-1500
   - résumé : #pay-plan-name #pay-amount #pay-period #pay-plan-desc #pay-features #pay-subtotal #pay-discount #pay-total #pay-submit-amount
   - promo : #pay-promo #pay-promo-apply (événement 'bayt:pay:promo' {code})
   - méthodes : .pm-opt[data-method=applepay|googlepay|card|stripe|sepa] ; panneaux #pm-panel-<méthode> ; mettre disabled sur un .pm-opt pour le désactiver
   - Stripe Elements : #stripe-card-element, #stripe-iban-element ; boutons #pm-applepay-btn, #pm-googlepay-btn, #pm-stripe-checkout-btn (lien hébergé)
   - envoi : #pay-submit ; événements 'bayt:pay:submit' {offer, method, email} (cancelable : preventDefault() = pris en charge par le JS réel)
   - états : #pay-status (aria-live, classe .err), .busy sur #pay-submit, succès : window.baytPaySuccess() ou retirer [hidden] de #pay-success, étape 3 : #pay-step-3.on */
(function(){
window.btPaiementInit=function(){

const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const STRIPE={mensuel:'https://buy.stripe.com/5kQ8wP3Z27P2cGY22Uc7u00',annuel:'https://buy.stripe.com/3cI7sLfHKfhucGY0YQc7u01',vie:'https://buy.stripe.com/4gM9AT2UY7P29uM0YQc7u02','tokens-300':'https://buy.stripe.com/28E5kD536b1ebCU0YQc7u03','tokens-700':'https://buy.stripe.com/bJe00jgLO6KY7mE36Yc7u04','tokens-1500':'https://buy.stripe.com/5kQ8wP9jm4CQ7mEePGc7u05'};
const OFFERS={
 mensuel:{n:'Premium mensuel',a:6.99,p:'/ mois',d:'Sans engagement, résiliable à tout moment.',f:['Commandes illimitées','Radio Coran : toutes les stations','Mini-jeux et rappels programmés','Support prioritaire']},
 annuel:{n:'Premium annuel',a:58.99,p:'/ an',d:'Soit 4,92 € par mois au lieu de 6,99 €.',f:['Commandes illimitées','Radio Coran : toutes les stations','5 000 tokens API offerts par an','Banque d’images']},
 vie:{n:'Accès à vie',a:149.99,p:'une seule fois',d:'Un seul règlement, sans renouvellement.',f:['Radio Coran 24h/24','Usage illimité','15 000 tokens API offerts','Banque d’images et accès anticipé']},
 'tokens-300':{n:'Pack 300 tokens API',a:1.99,p:'',d:'Tokens utilisables sur tous les endpoints.',f:['300 tokens','Sans expiration']},
 'tokens-700':{n:'Pack 700 tokens API',a:2.99,p:'',d:'Tokens utilisables sur tous les endpoints.',f:['700 tokens','Sans expiration']},
 'tokens-1500':{n:'Pack 1 500 tokens API',a:5.99,p:'',d:'Tokens utilisables sur tous les endpoints.',f:['1 500 tokens','Sans expiration']}};
const eur=v=>v.toFixed(2).replace('.',',')+' €';
let offer=new URLSearchParams(location.search).get('offre');if(!OFFERS[offer])offer='annuel';
let method='card',discount=0,promo='';
/* paiement réel : chaque moyen (carte, Apple Pay, Google Pay, SEPA, page Stripe) ouvre le lien de paiement Stripe de l'offre.
   Stripe Checkout gère lui-même la carte, Apple Pay, Google Pay, le prélèvement SEPA et les codes promo. */
function checkoutUrl(){const base=STRIPE[offer];if(!base)return '#';let u;try{u=new URL(base)}catch(e){return base}
 const em=(($('#pay-email')||{}).value||'').trim();if(/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em))u.searchParams.set('prefilled_email',em);
 if(promo)u.searchParams.set('prefilled_promo_code',promo);u.searchParams.set('locale','fr');
 try{const r=window.BaytPayRef&&window.BaytPayRef();if(r)u.searchParams.set('client_reference_id',r)}catch(e){}return u.toString()}
/* plus de faux champs de carte / IBAN : on explique que la saisie se fait sur la page sécurisée Stripe */
[['#stripe-card-element','Numéro de carte, date et CVC à saisir sur la page de paiement sécurisée Stripe, qui s’ouvre en cliquant sur « Payer ».'],['#stripe-iban-element','IBAN et mandat SEPA à saisir sur la page de paiement sécurisée Stripe, qui s’ouvre en cliquant sur « Payer ».']].forEach(([id,t])=>{const el=$(id);if(!el)return;const pf=el.closest('.pf')||el;const p=document.createElement('p');p.className='pnote';p.textContent=t;pf.replaceWith(p)});
function render(){const o=OFFERS[offer];$('#pay-root').dataset.plan=offer;
 $('#pay-plan-name').textContent=o.n;$('#pay-amount').textContent=eur(o.a);$('#pay-period').textContent=o.p;$('#pay-plan-desc').textContent=o.d;
 $('#pay-features').innerHTML=o.f.map(x=>'<li>'+x+'</li>').join('');
 const tot=Math.max(0,o.a-discount);$('#pay-subtotal').textContent=eur(o.a);$('#pay-total').textContent=eur(tot);$('#pay-submit-amount').textContent=eur(tot);
 $('#pay-line-disc').hidden=!discount;$('#pay-discount').textContent='−'+eur(discount);
 $$('#pay-offer-switch button').forEach(b=>b.classList.toggle('on',b.dataset.offer===offer));
 const l=$('#pm-stripe-checkout-btn');if(l){l.href=checkoutUrl();l.target='_self';l.removeAttribute('rel')}
 const s=$('#pay-summary');s.style.animation='none';s.offsetHeight;s.style.animation='ppin .5s var(--ease) both'}
function setMethod(m){method=m;$$('.pm-opt').forEach(b=>{const on=b.dataset.method===m;b.classList.toggle('on',on);b.setAttribute('aria-checked',on)});
 $$('.ppanel').forEach(p=>{p.hidden=p.dataset.panel!==m});
 const stripeLink=m==='stripe',wallet=m==='applepay'||m==='googlepay';
 $('#pay-submit').style.display=(stripeLink||wallet)?'none':'';
 document.dispatchEvent(new CustomEvent('bayt:pay:method',{detail:{method:m}}))}
$$('#pay-offer-switch button').forEach(b=>b.addEventListener('click',()=>{offer=b.dataset.offer;render()}));
$$('.pm-opt').forEach(b=>b.addEventListener('click',()=>{if(!b.disabled)setMethod(b.dataset.method)}));
$('#pay-promo-apply').addEventListener('click',()=>{const code=$('#pay-promo').value.trim().toUpperCase().replace(/[^A-Z0-9_-]/g,'').slice(0,40);promo=code;document.dispatchEvent(new CustomEvent('bayt:pay:promo',{detail:{code,setDiscount:v=>{discount=v;render()}}}));render();const st=$('#pay-status');st.className='pstatus';
 st.textContent=code?'Code « '+code+' » : il sera appliqué sur la page de paiement Stripe (la réduction s’affiche là-bas si le code est valide).':'';});
{const em=$('#pay-email');if(em)em.addEventListener('input',()=>{const l=$('#pm-stripe-checkout-btn');if(l)l.href=checkoutUrl()})}
function submit(){const st=$('#pay-status'),btn=$('#pay-submit');
 const ev=new CustomEvent('bayt:pay:submit',{cancelable:true,detail:{offer,method,email:$('#pay-email').value.trim()}});
 const handled=!document.dispatchEvent(ev);
 if(handled){btn.classList.add('busy');return}
 const url=checkoutUrl();if(url==='#'){st.className='pstatus err';st.textContent='Cette offre n’a pas encore de lien de paiement. Écrivez-nous depuis la page Contact.';return}
 btn.classList.add('busy');st.className='pstatus';st.textContent='Ouverture de la page de paiement sécurisée Stripe…';location.href=url}
['#pay-submit','#pm-applepay-btn','#pm-googlepay-btn'].forEach(s=>{const e=$(s);e&&e.addEventListener('click',submit)});
window.baytPaySuccess=function(){$('#pay-submit').classList.remove('busy');$('#pay-step-3').classList.add('on');$('#pay-success').hidden=false};
render();setMethod('card');

};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',window.btPaiementInit);
else window.btPaiementInit();
})();
