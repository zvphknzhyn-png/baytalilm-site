/* Cartes « Tout est expliqué » des pages bots : chaque carte ouvre une feuille de détail
   (étapes, commandes, permissions) construite à partir du contenu déjà présent sur la page.
   Aucune dépendance, un seul jeu d'écouteurs par page, nettoyage à la fermeture. */
(function(){
function init(){
 var box=document.querySelector('.docs');if(!box||box.__btGuides)return;box.__btGuides=1;
 var cards=[].slice.call(box.querySelectorAll('.doc'));
 var reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 function sec(txt){var h=[].slice.call(document.querySelectorAll('h2')).filter(function(x){return x.textContent.indexOf(txt)>-1})[0];return h&&(h.closest('section')||null)}
 function go(el){if(!el)return;el.scrollIntoView({behavior:reduce?'auto':'smooth',block:'start'})}
 function clone(node){var c=node.cloneNode(true);[].forEach.call(c.querySelectorAll('[id]'),function(e){e.removeAttribute('id')});
  [].forEach.call(c.querySelectorAll('.rv'),function(e){e.classList.add('in')});[].forEach.call(c.querySelectorAll('script,.shead,.fx,svg.fx-waves'),function(e){e.remove()});return c}
 /* contenus de référence gardés hors de la page (GBBA-20) : <template id="gd-demarrage|gd-commandes"> */
 function tpl(id){var t=document.getElementById(id);if(!t||!t.content)return null;var w=t.content.querySelector('.wrap');return w?clone(w):null}
 var botName=(document.querySelector('h1')||{textContent:'Bot'}).textContent.trim();
 /* contenus disponibles sur la page */
 var G=[
  {k:'demarrage',t:'Guide de démarrage',s:'Trois étapes pour être opérationnel',build:function(){var t=tpl('gd-demarrage');if(t)return t;var s=sec('étapes')||sec('message privé');if(!s)return null;var w=s.querySelector('.wrap');return w?clone(w):null}},
  {k:'commandes',t:'Référence des commandes',s:'Toutes les commandes, avec leur effet',build:function(){var t=tpl('gd-commandes');if(t)return t;var s=document.getElementById('commandes');if(!s)return null;var w=s.querySelector('.wrap');return w?clone(w):null}},
  {k:'permissions',t:'Permissions et données',s:'Ce que le bot peut faire, ce qu’il conserve',build:function(){var qs=[].slice.call(document.querySelectorAll('.faq .q')),q=qs.filter(function(x){return x.textContent.toLowerCase().indexOf('permission')>-1})[0];
    var d=document.createElement('div');d.className='gd-perm';
    if(q&&q.nextElementSibling&&q.nextElementSibling.classList.contains('a')){var h=document.createElement('h3');h.className='serif';h.textContent=q.firstElementChild.textContent;var p=document.createElement('p');p.textContent=q.nextElementSibling.textContent;d.appendChild(h);d.appendChild(p)}
    var l=document.createElement('p');l.innerHTML='Les données conservées et vos droits sont détaillés dans la <a href="legal-confidentialite.html">politique de confidentialité</a>.';d.appendChild(l);return d}},
  {k:'nouveautes',t:'Nouveautés',s:'Historique des mises à jour',build:function(){var d=document.createElement('div');d.className='gd-soon';d.innerHTML='<div class="gd-moon"></div><h3 class="serif">Bientôt</h3><p>L’historique des mises à jour sera publié ici. En attendant, chaque ajout est annoncé sur le serveur Discord.</p><a class="btn btn-g btn-sm" href="https://discord.gg/x2zw7ed4nM" target="_blank" rel="noopener">Rejoindre le serveur</a>';return d}}
 ];
 var ov=null,cur=0,last=null,onKey=null;
 function render(i){cur=i;var g=G[i],body=ov.querySelector('.gd-body'),c=g.build();if(!c){c=document.createElement('p');c.textContent='Contenu en préparation.'}
  body.innerHTML='';body.appendChild(c);body.scrollTop=0;
  ov.querySelector('.gd-t').textContent=g.t;ov.querySelector('.gd-s').textContent=g.s;
  [].forEach.call(ov.querySelectorAll('.gd-tab'),function(b,j){b.classList.toggle('on',j===i);b.setAttribute('aria-selected',j===i?'true':'false')});
  ov.querySelector('.gd-prev').disabled=i===0;ov.querySelector('.gd-next').disabled=i===G.length-1}
 function close(){if(!ov)return;var o=ov;ov=null;document.removeEventListener('keydown',onKey);document.body.classList.remove('gd-lock');o.classList.remove('on');setTimeout(function(){o.remove()},reduce?0:320);if(last&&last.focus)last.focus()}
 function open(i){if(ov)return;last=document.activeElement;
  ov=document.createElement('div');ov.className='gd-ov';ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');ov.setAttribute('aria-label','Guide '+botName);
  ov.innerHTML='<div class="gd-sheet"><div class="gd-grab"></div><header class="gd-h"><div><div class="gd-bot"></div><h2 class="serif gd-t"></h2><p class="gd-s"></p></div><button type="button" class="gd-x" aria-label="Fermer">×</button></header><nav class="gd-tabs" role="tablist"></nav><div class="gd-body"></div><footer class="gd-f"><button type="button" class="btn btn-g btn-sm gd-prev">← Précédent</button><button type="button" class="btn btn-g btn-sm gd-next">Suivant →</button></footer></div>';
  ov.querySelector('.gd-bot').textContent=botName;
  var tabs=ov.querySelector('.gd-tabs');G.forEach(function(g,j){var b=document.createElement('button');b.type='button';b.className='gd-tab';b.setAttribute('role','tab');b.textContent=g.t;b.addEventListener('click',function(){render(j)});tabs.appendChild(b)});
  var edge=function(){tabs.classList.toggle('at-end',tabs.scrollLeft+tabs.clientWidth>=tabs.scrollWidth-2)};tabs.addEventListener('scroll',edge,{passive:true});setTimeout(edge,0);
  ov.addEventListener('click',function(e){if(e.target===ov)close()});ov.querySelector('.gd-x').addEventListener('click',close);
  ov.querySelector('.gd-prev').addEventListener('click',function(){render(Math.max(0,cur-1))});ov.querySelector('.gd-next').addEventListener('click',function(){render(Math.min(G.length-1,cur+1))});
  onKey=function(e){if(e.key==='Escape')close();else if(e.key==='ArrowRight'&&cur<G.length-1)render(cur+1);else if(e.key==='ArrowLeft'&&cur>0)render(cur-1)};document.addEventListener('keydown',onKey);
  document.body.appendChild(ov);document.body.classList.add('gd-lock');render(i);
  requestAnimationFrame(function(){requestAnimationFrame(function(){if(ov){ov.classList.add('on');ov.querySelector('.gd-x').focus()}})})}
 cards.forEach(function(c,i){if(!G[i])return;c.setAttribute('role','button');c.tabIndex=0;c.classList.add('doc-link');
  c.addEventListener('click',function(){open(i)});c.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();open(i)}})});
 window.__btGuideOpen=open;
 /* « Voir les commandes » (data-guide) et lien #reference-commandes : défile jusqu'à la carte puis ouvre la Référence des commandes */
 function openKey(k,fromLink){var i=G.map(function(g){return g.k}).indexOf(k);if(i<0)return;var card=cards[i];
  if(card){go(card);card.classList.add('doc-hi');setTimeout(function(){card.classList.remove('doc-hi')},1800)}
  setTimeout(function(){open(i)},fromLink&&!reduce?650:0)}
 document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('[data-guide],a[href="#reference-commandes"]');if(!a)return;e.preventDefault();
  try{history.replaceState(null,'','#reference-commandes')}catch(x){}openKey(a.getAttribute('data-guide')||'commandes',true)});
 if(location.hash==='#reference-commandes')setTimeout(function(){openKey('commandes',true)},350);
}
window.btGuidesInit=init;
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
