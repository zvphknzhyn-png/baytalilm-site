/* Cartes « Tout est expliqué » des pages bots : chaque carte mène à la section correspondante.
   Aucune dépendance. Sans fuite : un seul écouteur délégué par page. */
(function(){
function init(){
 var box=document.querySelector('.docs');if(!box||box.__btGuides)return;box.__btGuides=1;
 var cards=[].slice.call(box.querySelectorAll('.doc'));
 function sec(txt){var h=[].slice.call(document.querySelectorAll('h2')).filter(function(x){return x.textContent.indexOf(txt)>-1})[0];return h&&(h.closest('section')||h)}
 function go(el){if(!el)return;el.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});
  el.classList.add('doc-flash');setTimeout(function(){el.classList.remove('doc-flash')},1600)}
 function faq(word){var qs=[].slice.call(document.querySelectorAll('.faq .q'));var q=qs.filter(function(x){return x.textContent.toLowerCase().indexOf(word)>-1})[0];if(!q)return false;
  var a=q.nextElementSibling;if(a&&a.classList.contains('a')&&getComputedStyle(a).display==='none')q.click();go(q);return true}
 var T=[function(){go(sec('étapes')||sec('Etapes'))},function(){go(document.getElementById('commandes'))},function(){if(!faq('permission'))go(document.querySelector('.faq'))},null];
 cards.forEach(function(c,i){
  if(T[i]){c.setAttribute('role','link');c.tabIndex=0;c.classList.add('doc-link');
   c.addEventListener('click',T[i]);c.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();T[i]()}})}
  else{c.classList.add('doc-soon');c.setAttribute('aria-disabled','true');var s=document.createElement('span');s.className='doc-badge';s.textContent='Bientôt';c.appendChild(s)}
 });
}
window.btGuidesInit=init;
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
