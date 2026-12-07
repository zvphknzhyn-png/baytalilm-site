/* BAYT AL-ILM — arrière-plan animé fixe, plein écran, sur les pages intérieures (design).
   Le désert (même scène que connexion/accueil, version « calme ») est derrière l'en-tête, le contenu et le pied de page ;
   le contenu flotte en verre dépoli (voir site.css, body.has-bg). Désactivable : <body data-bg="none">. */
(function(){
if(document.body.dataset.bg==='none'||document.getElementById('bt-bg'))return;
var d=document.createElement('div');d.className='bt-bg';d.id='bt-bg';d.setAttribute('aria-hidden','true');
d.innerHTML='<canvas class="desert" data-desert'+(document.body.dataset.bg==='full'?'':' data-lite data-soft')+'></canvas>';
document.body.prepend(d);document.body.classList.add('has-bg','bg-lite');if(!/(^|\/)(contact|accueil|index)?(\.html)?$/.test(location.pathname)&&!/contact/.test(location.pathname))document.body.classList.add('bg-veil');
var s=document.createElement('script');s.src='assets/js/desert-scene.js?v=20261207a';document.body.appendChild(s);
})();
