/* Carrousel d'accueil : rotation dans toute la banque, avec animation de régénération
   (chargement → image → chargement → nouvelle image). Aucun total affiché. */
(function(){
const root=document.getElementById('gal2');if(!root)return;
const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
fetch('assets/data-banque.json').then(r=>r.json()).then(d=>{
 const items=d.items;const free=items.filter(i=>i[2]),prem=items.filter(i=>!i[2]);
 const seen=new Set();
 const pick=()=>{let it,n=0;do{const pool=Math.random()<.78?free:prem;it=pool[(Math.random()*pool.length)|0];n++}while(seen.has(it[0]+it[1])&&n<40);seen.add(it[0]+it[1]);if(seen.size>200)seen.clear();return it};
 const pad=n=>String(n).padStart(3,'0');
 const src=it=>'assets/banque/'+it[0]+'-'+pad(it[1])+(it[2]?'.webp':'-p.webp');
 const tiles=[...root.querySelectorAll('.gt')];
 const set=(t,it)=>{const img=t.querySelector('img');img.src=src(it);t.classList.toggle('prem',!it[2])};
 const regen=(t)=>{const it=pick();const pre=new Image();pre.src=src(it);
  t.classList.add('regen');
  setTimeout(()=>{const go=()=>{set(t,it);t.classList.remove('regen');t.classList.add('reveal');setTimeout(()=>t.classList.remove('reveal'),1100)};pre.complete?go():(pre.onload=go,pre.onerror=go)},1400)};
 tiles.forEach((t,i)=>{set(t,pick());if(!reduce)setTimeout(function loop(){regen(t);setTimeout(loop,6500+Math.random()*3500)},2500+i*2300)})
}).catch(()=>{});
})();
