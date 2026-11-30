/* Carrousel d'accueil : défilement horizontal continu, cartes séparées.
   Toute la banque (images gratuites, nettes) est mise en rotation : une carte qui sort à gauche
   est recyclée à droite avec une nouvelle image tirée au hasard, préchargée hors écran
   (jamais de carte vide, aucun total affiché). */
(function(){
window.btGalerieInit=function(){
if(!document.getElementById('gal2'))return;

const root=document.getElementById('gal2');if(!root)return;
const track=root.querySelector('.gtrack');if(!track)return;
const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
fetch('assets/data-banque.json').then(r=>r.json()).then(d=>{
 const free=d.items.filter(i=>i[2]);if(free.length<20)return;
 const pad=n=>String(n).padStart(3,'0');
 const src=it=>'assets/banque/'+it[0]+'-'+pad(it[1])+'.webp';
 // file d'attente mélangée (Fisher-Yates) : chaque image passe une fois avant qu'un tour ne recommence
 let queue=[];
 const next=()=>{if(!queue.length){queue=free.slice();for(let i=queue.length-1;i>0;i--){const j=(Math.random()*(i+1))|0;[queue[i],queue[j]]=[queue[j],queue[i]]}}return queue.pop()};
 const mk=()=>{const a=document.createElement('a');a.className='gt';a.href='banque-images.html';a.setAttribute('aria-label','Ouvrir la banque d’images');const im=new Image();im.alt='';im.width=640;im.height=360;im.decoding='async';a.appendChild(im);return a};
 const load=(card)=>new Promise(res=>{const it=next();const im=card.firstChild;let done=false;const fin=()=>{if(!done){done=true;res()}};im.onload=fin;im.onerror=()=>{ // image absente : on en tire une autre
   const it2=next();im.onerror=fin;im.src=src(it2)};im.src=src(it);setTimeout(fin,5000)});
 const vw=()=>root.clientWidth;
 const cw=()=>{const c=track.firstElementChild;return c?c.getBoundingClientRect().width:340};
 const gap=()=>parseFloat(getComputedStyle(track).columnGap)||20;
 const count=()=>Math.ceil(vw()/(cw()+gap()))+5;
 track.innerHTML='';
 const first=mk();track.appendChild(first);
 const n0=count();
 const cards=[first];for(let i=1;i<n0;i++){const c=mk();track.appendChild(c);cards.push(c)}
 Promise.all(cards.map(load)).then(()=>{
  if(reduce)return;
  let x=0,last=performance.now(),paused=false;
  const speed=()=>vw()<760?34:46; // px/s
  const fit=()=>{ // complète si la fenêtre s'agrandit
   while(track.children.length<count()){const c=mk();track.appendChild(c);load(c)}};
  const onVis=()=>{last=performance.now()};
  let io=null;
  const stopAll=()=>{removeEventListener('resize',onRs);document.removeEventListener('visibilitychange',onVis);if(io)io.disconnect()};
  const onRs=()=>{if(!root.isConnected){stopAll();return}fit()};
  addEventListener('resize',onRs);
  root.addEventListener('mouseenter',()=>paused=true);root.addEventListener('mouseleave',()=>paused=false);
  document.addEventListener('visibilitychange',onVis);
  io='IntersectionObserver' in window?new IntersectionObserver(e=>{paused=!e[0].isIntersecting},{rootMargin:'100px'}):null;if(io)io.observe(root);
  function tick(now){
   if(!root.isConnected){stopAll();return} // page quittée : on libère tout
   const dt=Math.min(.05,(now-last)/1000);last=now;
   if(!paused){x+=speed()*dt;
    const f=track.firstElementChild;const step=f.getBoundingClientRect().width+gap();
    if(x>=step){x-=step;track.appendChild(f);load(f)} // recyclage : nouvelle image, chargée hors écran
    track.style.transform='translate3d('+(-x).toFixed(2)+'px,0,0)'}
   requestAnimationFrame(tick)}
  requestAnimationFrame(tick);
 });
}).catch(()=>{});

};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',window.btGalerieInit);
else window.btGalerieInit();
})();
