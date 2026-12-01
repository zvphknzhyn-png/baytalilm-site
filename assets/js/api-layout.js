/* BAYT AL-ILM — mise en page « documentation » de la section « Tous les endpoints » (design uniquement).
   Barre latérale fixe (recherche, catégories, badges GET) + contenu à droite ; tiroir sur mobile.
   S'appuie sur le DOM construit par api.js (recherche #api-q, blocs .cblk, endpoints .ep) sans toucher à sa logique. */
(function(){
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function build(host,sec){
 if(host.dataset.lay)return;host.dataset.lay='1';
 var blocks=[].slice.call(host.querySelectorAll('.cblk')),bar=host.firstElementChild;
 if(bar&&!bar.classList.contains('cblk')&&bar.querySelector('#api-q'))bar.style.display='none';
 var wrap=host.parentElement,lay=document.createElement('div');lay.className='apix';
 var side=document.createElement('aside');side.className='apix-side';side.id='apix-side';side.setAttribute('aria-label','Documentation de l’API');
 var main=document.createElement('div');main.className='apix-main';
 var intro=document.createElement('div');intro.className='apix-intro';
 intro.innerHTML='<div class="gs" id="gs-overview"><h3 class="serif">Vue d’ensemble</h3><p class="muted">Une API REST en JSON : le Coran et son tafsîr, les hadiths avec leur source, les horaires de prière, les douas, les 99 noms d’Allah, la zakât et la radio.</p><div class="gs-base"><span>URL de base</span><a href="https://api.baytalilm.info/api/health" target="_blank" rel="noopener"><code>https://api.baytalilm.info</code></a></div><p class="faint" style="font-size:13px;margin-top:8px">Les routes de données sont sous <a href="https://api.baytalilm.info/api/v1" target="_blank" rel="noopener"><code>https://api.baytalilm.info/api/v1/…</code></a> avec votre clé dans l’en-tête <code>X-API-Key</code>.</p></div>'
  +'<div class="gs" id="gs-auth"><h3 class="serif">Authentification</h3><p class="muted">Envoyez votre clé dans l’en-tête <code>X-API-Key</code> (ou le paramètre <code>api_key</code>). <a href="dashboard.html">Créer une clé API</a>.</p></div>'
  +'<div class="gs" id="gs-limits"><h3 class="serif">Tokens et limites</h3><p class="muted">1 requête = 1 token API en moyenne, sans expiration. 100 tokens offerts à l’inscription ; au-delà, <a href="abonnements.html#packs">rechargez par packs</a>. Limite dépassée : <code>429</code>.</p></div>';
 /* barre latérale */
 var h='<div class="apix-top"><b class="serif">API</b><span class="apix-bdg">DOCS</span><button type="button" class="apix-x" aria-label="Fermer">×</button></div>'
  +'<label class="apix-s"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg><input id="apix-q" type="search" placeholder="Rechercher un endpoint…" autocomplete="off"></label>'
  +'<nav class="apix-nav"><div class="apix-g" data-g="gs"><div class="apix-gt">Premiers pas</div><a href="#gs-overview" data-t="gs-overview">Vue d’ensemble</a><a href="#gs-auth" data-t="gs-auth">Authentification</a><a href="#gs-limits" data-t="gs-limits">Tokens et limites</a></div>';
 blocks.forEach(function(b){var t=b.querySelector('.cblk-h h3'),eps=[].slice.call(b.querySelectorAll('.ep'));
  h+='<div class="apix-g" data-k="'+esc(b.dataset.k)+'"><div class="apix-gt" data-b="'+esc(b.dataset.k)+'">'+esc(t?t.textContent:b.dataset.k)+'<i>'+eps.length+'</i></div>'
   +eps.map(function(e){var m=e.querySelector('.ep-h em'),s=e.querySelector('.ep-h>span');return'<a href="#'+e.id+'" data-t="'+e.id+'" data-s="'+esc(e.dataset.s||'')+'"><em class="'+((m&&m.textContent==='POST')?'post':'get')+'">'+esc(m?m.textContent:'GET')+'</em><span>'+esc(s?s.textContent:e.id)+'</span></a>'}).join('')+'</div>'});
 h+='<p class="apix-none" hidden>Aucun endpoint trouvé.</p></nav>';
 side.innerHTML=h;
 var bd=document.createElement('div');bd.className='apix-bd';
 var fab=document.createElement('button');fab.type='button';fab.className='apix-fab';fab.innerHTML='<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 6h16M4 12h16M4 18h10"/></svg> Endpoints';
 wrap.insertBefore(lay,host);lay.appendChild(side);lay.appendChild(main);main.appendChild(intro);main.appendChild(host);lay.appendChild(bd);lay.appendChild(fab);
 var q=side.querySelector('#apix-q'),orig=document.getElementById('api-q'),none=side.querySelector('.apix-none'),links=[].slice.call(side.querySelectorAll('a[data-t]'));
 function drawer(o){side.classList.toggle('open',o);bd.classList.toggle('on',o);document.body.classList.toggle('apix-lock',o)}
 fab.addEventListener('click',function(){drawer(true)});bd.addEventListener('click',function(){drawer(false)});side.querySelector('.apix-x').addEventListener('click',function(){drawer(false)});
 /* recherche : relayée à la logique d'api.js */
 q.addEventListener('input',function(){var v=q.value.trim().toLowerCase();if(orig){orig.value=q.value;orig.dispatchEvent(new Event('input',{bubbles:true}))}
  var any=false;[].forEach.call(side.querySelectorAll('.apix-g'),function(g){if(g.dataset.g){g.hidden=!!v;return}var n=0;[].forEach.call(g.querySelectorAll('a'),function(a){var ok=!v||(a.dataset.s||'').indexOf(v)>-1;a.hidden=!ok;if(ok)n++});g.hidden=!n;if(n)any=true});none.hidden=any||!v});
 function go(el){if(!el)return;var y=el.getBoundingClientRect().top+scrollY-86;scrollTo({top:y,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})}
 side.addEventListener('click',function(e){var a=e.target.closest('a[data-t]'),g=e.target.closest('.apix-gt[data-b]');
  if(a){e.preventDefault();var t=document.getElementById(a.dataset.t);if(!t)return;if(t.hidden){q.value='';q.dispatchEvent(new Event('input'))}
   if(t.classList.contains('ep')&&!t.classList.contains('open')){var hd=t.querySelector('.ep-h');hd&&hd.click()}
   drawer(false);setTimeout(function(){go(t)},drawer?60:0);history.replaceState(null,'','#'+a.dataset.t)}
  else if(g){var b=host.querySelector('.cblk[data-k="'+g.dataset.b+'"]');drawer(false);setTimeout(function(){go(b)},60)}});
 /* lien direct api.html#ep-… : api.js ouvre déjà l'endpoint */
 /* surbrillance de la section courante */
 var eps=[].slice.call(host.querySelectorAll('.ep')),secs=[].slice.call(intro.querySelectorAll('.gs')),tick=0;
 function spy(){tick=0;var r=sec.getBoundingClientRect();side.classList.toggle('in',r.top<innerHeight*.6&&r.bottom>200);fab.classList.toggle('on',r.top<innerHeight*.5&&r.bottom>innerHeight*.5);
  var cur=null;secs.concat(eps).forEach(function(e){if(e.hidden||!e.offsetParent&&!e.getClientRects().length)return;if(e.getBoundingClientRect().top<150)cur=e});
  links.forEach(function(a){var on=cur&&a.dataset.t===cur.id;if(on!==a.classList.contains('cur')){a.classList.toggle('cur',on);if(on&&!side.classList.contains('open')||on){var nav=side.querySelector('.apix-nav'),ar=a.getBoundingClientRect(),nr=nav.getBoundingClientRect();if(ar.top<nr.top+20||ar.bottom>nr.bottom-20)nav.scrollTop+=ar.top-nr.top-nr.height/2}}})}
 addEventListener('scroll',function(){if(!tick)tick=requestAnimationFrame(spy)},{passive:true});addEventListener('resize',spy);spy();
}
function init(){var host=document.getElementById('api-docs'),sec=document.getElementById('catalogue');if(!host||!sec)return;
 if(host.querySelector('.cblk'))return build(host,sec);
 var mo=new MutationObserver(function(){if(host.querySelector('.cblk')){mo.disconnect();build(host,sec)}});mo.observe(host,{childList:true})}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
