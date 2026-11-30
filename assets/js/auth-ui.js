/* BAYT AL-ILM — pages de connexion, d'inscription et de confirmation d'e-mail (interface seulement).
   Points d'accroche pour le branchement réel (développeur) :
   - mode : [data-auth="login|signup|confirm"] sur <main>
   - champs : #auth-name #auth-email #auth-password #auth-remember #auth-terms ; formulaire #auth-form[data-mode]
   - envoi : événement cancelable 'bayt:auth:submit' sur document, detail {mode, name, email, password, remember} ;
     preventDefault() = pris en charge par le JS réel (sinon l'interface affiche un message de démo)
   - fournisseurs : boutons [data-provider=discord|google|telegram] -> événement 'bayt:auth:provider' {provider}
   - erreurs / états : window.BaytAuthUI.error('message', ?champ) ; .loading(true|false) ; .success()
   - confirmation : cases #conf-code input (6) ; formulaire #conf-form ; événement 'bayt:auth:code' {code, email} ;
     renvoi : #conf-resend -> événement 'bayt:auth:resend' {email} ; délai : BaytAuthUI.startTimer(secondes) ;
     succès : window.BaytAuthUI.confirmed() affiche #conf-ok ; e-mail affiché : #conf-email (ou ?email=...) */
(function(){
window.btAuthInit=function(){
const main=document.querySelector('main[data-auth]');if(!main||main.dataset.ready)return;main.dataset.ready='1';
const mode=main.dataset.auth;
const $=(s,r)=>(r||document).querySelector(s),$$=(s,r)=>[...(r||document).querySelectorAll(s)];
const err=$('#auth-error');
let timer=0;
const UI=window.BaytAuthUI={
 error(msg,field){if(err){err.textContent=msg;err.classList.remove('on');void err.offsetWidth;err.classList.add('on')}
  if(field){const f=document.getElementById(field);const w=f&&f.closest('.afld');if(w){w.classList.remove('bad');void w.offsetWidth;w.classList.add('bad')}}},
 clear(){if(err)err.classList.remove('on');$$('.afld.bad').forEach(w=>w.classList.remove('bad'))},
 loading(on){const b=$('#auth-submit')||$('#conf-submit');if(b){b.classList.toggle('load',!!on);b.disabled=!!on}},
 success(){if(mode==='signup'){const q=new URLSearchParams({email:($('#auth-email')||{}).value||''});location.href='confirmation-email.html?'+q}else location.href='dashboard.html'},
 confirmed(){const w=$('#conf-wait'),o=$('#conf-ok');if(w)w.style.display='none';if(o)o.classList.add('on')},
 startTimer(n){const btn=$('#conf-resend'),t=$('#conf-timer');if(!btn)return;clearInterval(timer);let s=n||60;btn.disabled=true;
  const tick=()=>{if(!btn.isConnected){clearInterval(timer);return}if(s<=0){clearInterval(timer);btn.disabled=false;if(t)t.textContent='';return}if(t)t.textContent='('+s+' s)';s--};tick();timer=setInterval(tick,1000)}
};
/* afficher / masquer le mot de passe */
$$('[data-eye]').forEach(b=>b.addEventListener('click',()=>{const i=document.getElementById(b.dataset.eye);if(!i)return;const show=i.type==='password';i.type=show?'text':'password';b.setAttribute('aria-label',show?'Masquer le mot de passe':'Afficher le mot de passe');b.style.color=show?'var(--gold)':''}));
/* force du mot de passe */
const pw=$('#auth-password'),bar=$('#auth-strength i');
if(pw&&bar&&mode==='signup')pw.addEventListener('input',()=>{const v=pw.value;let s=0;if(v.length>=8)s++;if(v.length>=12)s++;if(/[A-Z]/.test(v)&&/[a-z]/.test(v))s++;if(/\d/.test(v))s++;if(/[^\w\s]/.test(v))s++;
 bar.style.width=(v?Math.max(12,s*20):0)+'%';bar.style.background=['#e2564f','#e2564f','#e8a24f','#C9A45C','#56c690','#56c690'][s]});
/* formulaire connexion / inscription */
const form=$('#auth-form');
if(form)form.addEventListener('submit',e=>{e.preventDefault();UI.clear();
 const d={mode,name:($('#auth-name')||{}).value||'',email:($('#auth-email')||{}).value.trim(),password:pw.value,remember:!!($('#auth-remember')||{}).checked};
 if(!/^\S+@\S+\.\S+$/.test(d.email))return UI.error('Entrez une adresse e-mail valide.','auth-email');
 if(mode==='signup'&&!d.name.trim())return UI.error('Indiquez un prénom ou un pseudo.','auth-name');
 if(d.password.length<(mode==='signup'?8:1))return UI.error(mode==='signup'?'Le mot de passe doit contenir au moins 8 caractères.':'Entrez votre mot de passe.','auth-password');
 if(mode==='signup'&&!($('#auth-terms')||{}).checked)return UI.error('Acceptez les conditions pour continuer.');
 UI.loading(true);
 const ev=new CustomEvent('bayt:auth:submit',{detail:d,cancelable:true});
 if(document.dispatchEvent(ev)){setTimeout(()=>{UI.loading(false);UI.error('Service de connexion bientôt disponible.')},900)}
});
$$('[data-provider]').forEach(b=>b.addEventListener('click',()=>{const ev=new CustomEvent('bayt:auth:provider',{detail:{provider:b.dataset.provider},cancelable:true});if(document.dispatchEvent(ev))UI.error('Connexion '+b.dataset.provider+' bientôt disponible.')}));
/* confirmation : saisie du code */
if(mode==='confirm'){
 const em=new URLSearchParams(location.search).get('email');if(em&&$('#conf-email'))$('#conf-email').textContent=em;
 const ins=$$('#conf-code input');
 ins.forEach((i,k)=>{
  i.addEventListener('input',()=>{i.value=i.value.replace(/\D/g,'').slice(-1);i.classList.toggle('f',!!i.value);if(i.value&&ins[k+1])ins[k+1].focus();if(ins.every(x=>x.value))$('#conf-form').requestSubmit?$('#conf-form').requestSubmit():0});
  i.addEventListener('keydown',e=>{if(e.key==='Backspace'&&!i.value&&ins[k-1]){ins[k-1].focus();ins[k-1].value='';ins[k-1].classList.remove('f')}if(e.key==='ArrowLeft'&&ins[k-1])ins[k-1].focus();if(e.key==='ArrowRight'&&ins[k+1])ins[k+1].focus()});
  i.addEventListener('paste',e=>{const t=(e.clipboardData||window.clipboardData).getData('text').replace(/\D/g,'').slice(0,6);if(!t)return;e.preventDefault();ins.forEach((x,j)=>{x.value=t[j]||'';x.classList.toggle('f',!!x.value)});(ins[Math.min(t.length,5)]).focus();if(t.length===6)$('#conf-form').requestSubmit()})});
 $('#conf-form').addEventListener('submit',e=>{e.preventDefault();UI.clear();const code=ins.map(x=>x.value).join('');
  if(code.length<6)return UI.error('Entrez les 6 chiffres du code.');
  UI.loading(true);const ev=new CustomEvent('bayt:auth:code',{detail:{code,email:$('#conf-email').textContent},cancelable:true});
  if(document.dispatchEvent(ev))setTimeout(()=>{UI.loading(false);UI.error('Confirmation bientôt disponible.')},900)});
 $('#conf-resend').addEventListener('click',()=>{document.dispatchEvent(new CustomEvent('bayt:auth:resend',{detail:{email:$('#conf-email').textContent}}));UI.startTimer(60)});
 UI.startTimer(30);setTimeout(()=>ins[0]&&ins[0].focus(),400);
}
};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',window.btAuthInit);
else window.btAuthInit();
})();
