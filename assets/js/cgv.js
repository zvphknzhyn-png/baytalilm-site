/* BAYT AL-ILM — acceptation des CGV avant tout paiement (case obligatoire, mémorisée pour la session). Aucune règle de style ajoutée. */
(function(){
const KEY='bt-cgv-ok';
const PAY='a[href*="paiement.html"],a[href*="buy.stripe.com"],#pay-submit,#pm-applepay-btn,#pm-googlepay-btn,#pm-stripe-checkout-btn';
const ok=()=>{try{return sessionStorage.getItem(KEY)==='1'}catch(e){return false}};
let box=null;
/* emplacement : [data-cgv-slot] si la page en prévoit un ; abonnements : juste sous les offres payantes (#plans) ; sinon avant le premier bloc de paiement */
function place(row){const slot=document.querySelector('[data-cgv-slot]');if(slot){slot.appendChild(row);return true}
 const plans=document.getElementById('plans');if(plans&&plans.parentNode){plans.parentNode.insertBefore(row,plans.nextSibling);return true}
 const a=anchor();if(!a||!a.parentNode)return false;a.parentNode.insertBefore(row,a);return true}
function anchor(){return document.querySelector('#pay-root .ppanel')||(document.querySelector('.plan')||{}).parentElement||(document.querySelector('a.offer[href*="paiement.html"]')||{}).parentElement||document.querySelector(PAY)}
function sync(){const v=box?box.checked:ok();
 document.querySelectorAll(PAY).forEach(el=>{if(el.tagName==='BUTTON')el.disabled=!v;else el.setAttribute('aria-disabled',String(!v))})}
function init(){if(box||!document.querySelector(PAY))return;
 const row=document.createElement('div');row.className='arow';row.style.margin='14px 0 18px';
 row.innerHTML='<label><input type="checkbox" id="cgv-ok" required> J’accepte les <a href="legal-cgv.html" target="_blank" rel="noopener">CGV</a></label>';
 if(!place(row))return;box=row.querySelector('input');box.checked=ok();
 box.addEventListener('change',()=>{try{box.checked?sessionStorage.setItem(KEY,'1'):sessionStorage.removeItem(KEY)}catch(e){}box.setCustomValidity('');sync()});
 sync()}
/* clic bloqué tant que la case n'est pas cochée */
document.addEventListener('click',e=>{const t=e.target&&e.target.closest&&e.target.closest(PAY);if(!t||!box||box.checked)return;
 if(t.closest('.arow'))return;e.preventDefault();e.stopImmediatePropagation();
 box.closest('.arow').scrollIntoView({behavior:'smooth',block:'center'});
 box.setCustomValidity('Cochez cette case pour continuer vers le paiement.');setTimeout(()=>{box.focus({preventScroll:true});box.reportValidity()},350)},true);
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
addEventListener('load',()=>{init();sync()});
})();
