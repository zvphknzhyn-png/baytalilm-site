/* BAYT AL-ILM — scène d'accueil vivante v5 « Encre de nuit » (canvas 2D, vectoriel, FPS natif).
   Cycle jour/nuit réel (heure locale), soleil et lune qui traversent le ciel, vraies phases de lune,
   mer animée, bateaux calligraphiques + reflets de lanternes, campement bédouin avec feu et braises,
   poussière d'or portée par le vent, hirondelles/oiseaux marins, étoiles filantes, parallaxe souris PC.
   Thèmes clair / sombre. Respecte prefers-reduced-motion.
   Paramètres d'essai : ?h=18.5 (heure), ?vitesse=600 (temps accéléré), ?lune=0.5 (0 nouvelle, 0.5 pleine). */
(function(){
window.btHeroInit=function(){
if(window.__btHeroStop){try{window.__btHeroStop()}catch(e){}}

const heroBg=document.querySelector('.hero .m-bg');if(!heroBg)return;
/* la scène est l'arrière-plan fixe de TOUTE la page (caméra : légère parallaxe au défilement) */
let host=document.getElementById('bt-bg');if(!host){host=document.createElement('div');host.id='bt-bg';host.className='bt-bg';host.setAttribute('aria-hidden','true');document.body.prepend(host)}
heroBg.style.display='none';document.body.classList.add('has-bg');
let VH=0,KH=1.22,lastW=0,lastVH=0;
const cv=document.createElement('canvas');cv.className='skycv';cv.setAttribute('aria-hidden','true');host.prepend(cv);
const ctx=cv.getContext('2d');
const Q=new URLSearchParams(location.search);
const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
const isTouch=!!(window.__btTouch||matchMedia('(hover:none)').matches);
const finePtr=!isTouch&&matchMedia('(pointer:fine)').matches;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),mixn=(a,b,t)=>a+(b-a)*t,sstep=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)};
const hex=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];
const mixc=(a,b,t)=>[mixn(a[0],b[0],t),mixn(a[1],b[1],t),mixn(a[2],b[2],t)];
const rgba=(c,a)=>'rgba('+(c[0]|0)+','+(c[1]|0)+','+(c[2]|0)+','+a+')';
let seed=7;const rnd=()=>{seed=(seed*16807)%2147483647;return(seed-1)/2147483646};

/* ---------- temps ---------- */
const t0=performance.now();
const startH=Q.has('h')?parseFloat(Q.get('h')):null;
const speed=Q.has('vitesse')?parseFloat(Q.get('vitesse')):1;
function nowHours(){const d=new Date();let h=d.getHours()+d.getMinutes()/60+d.getSeconds()/3600;
 if(startH!=null)h=startH;
 const el=(performance.now()-t0)/1000*speed/3600;return((h+el)%24+24)%24}
function sunTimes(){const d=new Date();const doy=Math.floor((d-new Date(d.getFullYear(),0,0))/864e5);
 const decl=23.44*Math.sin(2*Math.PI*(doy-81)/365)*Math.PI/180,lat=44*Math.PI/180;
 const dl=24/Math.PI*Math.acos(clamp(-Math.tan(lat)*Math.tan(decl),-1,1));return[12.4-dl/2,12.4+dl/2]}
const [SR,SS]=sunTimes();
function moonPhase(){if(Q.has('lune'))return parseFloat(Q.get('lune'));const jd=Date.now()/864e5+2440587.5;return(((jd-2451550.1)/29.530588853)%1+1)%1}
const PH=moonPhase();

/* ---------- palettes (haut, milieu, horizon) + part de nuit ---------- */
const P={
 dark:{night:['#040b18','#09182f','#122a4a',1],pre:['#06132a','#10254a','#2b3f66',.8],dawn:['#0c2146','#33496f','#b98a52',.35],sunrise:['#16335c','#4a6b93','#e0b66b',.05],
  morning:['#1a3f70','#3d6c9d','#8eb0c8',0],noon:['#1d4a80','#4079ae','#a8c6da',0],after:['#1c4577','#4574a3','#b0c2c6',0],golden:['#17335d','#6a6c85','#e3a95b',.02],
  sunset:['#112849','#5a4a6c','#da8b4b',.12],dusk:['#091a35','#24335a','#7b5b63',.6]},
 light:{night:['#a9b8cf','#c3cfe0','#dee5ee',1],pre:['#b4c0d6','#d0d5e2','#e9dfd9',.8],dawn:['#c3cee0','#ebd8ce','#f3c9a0',.35],sunrise:['#cddbea','#f4e5d1','#f6d08f',.05],
  morning:['#bfd8ee','#dfecf7','#f6f0e4',0],noon:['#b6d3ec','#dceaf6','#f4f1e8',0],after:['#bcd6ec','#e1ebf4','#f6efe2',0],golden:['#c4d0e4','#f0ddc4','#f6c580',.02],
  sunset:['#cabdd5','#f1cfb4','#f2b57b',.12],dusk:['#b3bcd5','#d2c8d9','#e8cfc3',.6]}};
for(const th in P)for(const k in P[th]){const a=P[th][k];P[th][k]=[hex(a[0]),hex(a[1]),hex(a[2]),a[3]]}
function keys(){return[[SR-2.2,'night'],[SR-0.9,'pre'],[SR-0.3,'dawn'],[SR+0.4,'sunrise'],[SR+1.8,'morning'],[12.6,'noon'],[SS-2.2,'after'],[SS-1,'golden'],[SS-0.1,'sunset'],[SS+0.6,'dusk'],[SS+1.6,'night']]}
function skyAt(h,th){let ks=keys();ks=ks.map(k=>[k[0]-24,k[1]]).concat(ks,ks.map(k=>[k[0]+24,k[1]]));
 let i=0;while(i<ks.length-2&&ks[i+1][0]<=h)i++;
 const a=ks[i],b=ks[i+1],t=sstep(0,1,(h-a[0])/(b[0]-a[0])),pa=P[th][a[1]],pb=P[th][b[1]];
 return{top:mixc(pa[0],pb[0],t),mid:mixc(pa[1],pb[1],t),hor:mixc(pa[2],pb[2],t),night:mixn(pa[3],pb[3],t)}}

/* ---------- parallaxe souris subtile (desktop uniquement) ---------- */
let ptrX=0,ptrY=0,camX=0,camY=0;
function onPtrMove(e){
 const vw=Math.max(1,innerWidth),vh=Math.max(1,innerHeight);
 ptrX=clamp((e.clientX/vw-.5)*2,-1,1);
 ptrY=clamp((e.clientY/vh-.5)*2,-1,1);
}
function onPtrLeave(){ptrX=0;ptrY=0}
if(!reduce&&finePtr){
 addEventListener('pointermove',onPtrMove,{passive:true});
 document.addEventListener('pointerleave',onPtrLeave,{passive:true});
}

/* ---------- dimensions ---------- */
let W=0,H=0,hz=0,seaH=0,U=1,dpr=1;
function size(){
 const cw=host.clientWidth;
 dpr=Math.min(devicePixelRatio||1,(!isTouch&&cw>=768)?2.5:2);
 W=cw;VH=host.clientHeight;
 KH=isTouch?1:(W<760?1.16:1.22);
 H=Math.round(VH*KH);cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);
 cv.style.width=W+'px';cv.style.height=H+'px';
 seaH=clamp(H*.34,200,300);hz=H-seaH;U=clamp(W/1100,.55,1.15);
 ctx.setTransform(dpr,0,0,dpr,0,0);
 buildStars();buildRidge();buildMotes();buildEmbers();measureText();par()
}
function par(){if(!cv.isConnected)return;const mx=Math.max(0,H-VH),de=document.documentElement,p=Math.min(1,Math.max(0,scrollY/Math.max(1,de.scrollHeight-innerHeight)));cv.style.transform='translate3d(0,'+(-p*mx).toFixed(1)+'px,0)'}
var parT=0;function parQ(){if(!parT)parT=requestAnimationFrame(function(){parT=0;par()})}if(!isTouch)addEventListener('scroll',parQ,{passive:true});
let txT=0,txB=0;function measureText(){txT=txB=0;return}
const behindText=(y,r)=>txB>txT?1-.95*sstep(0,r*2.2,Math.min(y-(txT-r),(txB+r)-y)):1;

/* ---------- étoiles, crête de dunes, poussière d'or, braises ---------- */
let stars=[];
function buildStars(){
 seed=11;stars=[];
 const n=Math.round(clamp(W/7,75,215));
 for(let i=0;i<n;i++){
  const bright=rnd()<.11;
  stars.push({x:rnd()*W,y:rnd()*hz*.93,r:bright?(1.15+rnd()*.55):(.38+rnd()*.95),p:rnd()*6.3,s:.7+rnd()*1.9,g:rnd()<.18,b:bright});
 }
}
let ridge=[];
function buildRidge(){
 ridge=[];
 const n=Math.ceil((W+36)/6)+2;
 for(let i=0;i<n;i++){
  const x=(i-2)*6,u=clamp(x/Math.max(1,W),0,1);
  const edge=u<.5?Math.pow(Math.max(0,((.5-u)*2-.36)/.64),1.25):Math.pow(Math.max(0,Math.abs(u-.5)*2-.55)/.45,1.4);
  const dune=u<.5?(8+7*Math.sin(u*9+.6)+3*Math.sin(u*31+2)+1.5*Math.sin(u*77)):(7+5*Math.sin(u*23+1)+4*Math.sin(u*57+2)+3*Math.sin(u*111));
  const hgt=dune*U*edge*(u>.5?1.5:2.1);ridge.push(Math.max(0,hgt));
 }
}
const ridgeAt=x=>{const idx=Math.max(0,Math.min(ridge.length-1,Math.floor(x/6)+2));return ridge[idx]||0};

/* poussière d'or / brume sableuse portée par le vent */
let motes=[];
function buildMotes(){
 seed=41;motes=[];
 const n=W<760?16:28;
 for(let i=0;i<n;i++){
  const low=i<n*.58;
  motes.push({
   x:rnd()*W,
   y:low?(hz-rnd()*hz*.26):(hz*(.12+rnd()*.72)),
   r:(.65+rnd()*1.25)*Math.min(1.1,U+.15),
   vx:(5.5+rnd()*11)*U*(low?1.15:.75),
   vy:(-1.2+rnd()*2.4)*U,
   p:rnd()*6.3,
   sp:.65+rnd()*1.35,
   low
  });
 }
}

/* braises du feu de camp bédouin (oasis à droite) */
let embers=[];
function buildEmbers(){
 seed=73;embers=[];
 for(let i=0;i<12;i++){
  embers.push({life:rnd(),dur:1.9+rnd()*2.2,dx:(rnd()-.5)*14,sway:2.5+rnd()*4.5,ph:rnd()*6.3,r:.7+rnd()*.95});
 }
}

/* ---------- caravane (silhouettes) et oasis ---------- */
function camel(c,x,y,s,ph,col){c.save();c.translate(x,y);c.fillStyle=col;c.strokeStyle=col;c.lineCap='round';c.lineJoin='round';
 const sw=Math.sin(ph)*.07*s,sw2=Math.sin(ph+Math.PI)*.07*s;c.lineWidth=Math.max(1,s*.06);
 c.beginPath();c.moveTo(.22*s,-.5*s);c.lineTo(.22*s+sw,0);c.moveTo(.14*s,-.5*s);c.lineTo(.14*s+sw2,0);c.moveTo(-.24*s,-.5*s);c.lineTo(-.24*s+sw2,0);c.moveTo(-.32*s,-.5*s);c.lineTo(-.32*s+sw,0);c.stroke();
 c.beginPath();c.ellipse(-.02*s,-.58*s,.4*s,.15*s,0,0,7);c.fill();
 c.beginPath();c.ellipse(-.08*s,-.76*s,.13*s,.1*s,0,0,7);c.fill();
 c.lineWidth=Math.max(1.4,s*.1);c.beginPath();c.moveTo(.3*s,-.62*s);c.quadraticCurveTo(.46*s,-.74*s,.5*s,-.98*s);c.stroke();
 c.beginPath();c.ellipse(.55*s,-1*s,.1*s,.05*s,.35,0,7);c.fill();
 c.lineWidth=Math.max(.8,s*.04);c.beginPath();c.moveTo(-.4*s,-.62*s);c.quadraticCurveTo(-.46*s,-.5*s,-.43*s,-.38*s);c.stroke();c.restore()}
function walker(c,x,y,s,ph,col){c.save();c.translate(x,y);c.fillStyle=col;c.strokeStyle=col;c.lineCap='round';
 c.beginPath();c.moveTo(-.05*s,-.64*s);c.lineTo(.07*s,-.64*s);c.lineTo(.12*s,0);c.lineTo(-.12*s,0);c.closePath();c.fill();
 c.beginPath();c.arc(.01*s,-.74*s,.07*s,0,7);c.fill();c.lineWidth=Math.max(.9,s*.035);c.beginPath();c.moveTo(.17*s,-.9*s);c.lineTo(.2*s+Math.sin(ph)*.02*s,0);c.stroke();c.restore()}

/* ---------- nuages ---------- */
const clouds=[];seed=3;for(let i=0;i<9;i++)clouds.push({x:rnd(),y:.1+rnd()*.5,s:.6+rnd()*1.1,v:.004+rnd()*.008,k:rnd(),n:4+(rnd()*4|0),o:[...Array(8)].map(()=>[rnd()-.5,rnd()-.5,.5+rnd()*.7])});

/* ---------- bateaux : coque, voiles, mât (repère : ligne de flottaison y=0, proue vers +x) ---------- */
const BT={
 boutre:{L:104,draw(c,f,g){
  c.beginPath();c.moveTo(-50,-15);c.quadraticCurveTo(-47,3,-22,5);c.lineTo(30,5);c.quadraticCurveTo(50,3,62,-13);c.quadraticCurveTo(14,-5,-38,-7);c.lineTo(-50,-15);c.fillStyle=f;c.fill();
  c.beginPath();c.moveTo(-44,-9);c.quadraticCurveTo(10,-2,52,-8);c.strokeStyle=g;c.lineWidth=1.1;c.stroke();
  c.beginPath();c.moveTo(0,-6);c.lineTo(-4,-64);c.strokeStyle=f;c.lineWidth=1.7;c.stroke();
  c.beginPath();c.moveTo(58,-12);c.quadraticCurveTo(14,-17,-32,-12);c.quadraticCurveTo(-26,-42,-6,-66);c.quadraticCurveTo(26,-40,58,-12);c.fillStyle=f;c.fill();
  c.beginPath();c.moveTo(-6,-66);c.quadraticCurveTo(26,-40,58,-12);c.strokeStyle=g;c.lineWidth=1.2;c.stroke();
  c.beginPath();c.moveTo(-48,-15);c.lineTo(-50,-24);c.strokeStyle=f;c.lineWidth=1.5;c.stroke();return{lamp:[-49,-25]}}},
 felouque:{L:92,draw(c,f,g){
  c.beginPath();c.moveTo(-42,-8);c.quadraticCurveTo(-38,4,-18,4);c.lineTo(26,4);c.quadraticCurveTo(44,2,52,-9);c.quadraticCurveTo(4,-3,-40,-5);c.closePath();c.fillStyle=f;c.fill();
  c.beginPath();c.moveTo(-34,-6);c.quadraticCurveTo(6,-1,44,-7);c.strokeStyle=g;c.lineWidth=1;c.stroke();
  c.beginPath();c.moveTo(6,-5);c.lineTo(6,-70);c.strokeStyle=f;c.lineWidth=1.6;c.stroke();
  c.beginPath();c.moveTo(6,-70);c.quadraticCurveTo(-16,-36,-30,-9);c.lineTo(5,-9);c.closePath();c.fillStyle=f;c.fill();
  c.beginPath();c.moveTo(7,-64);c.quadraticCurveTo(26,-36,42,-9);c.lineTo(8,-9);c.closePath();c.fillStyle=f;c.globalAlpha*=.92;c.fill();c.globalAlpha/=.92;
  c.beginPath();c.moveTo(6,-70);c.quadraticCurveTo(-16,-36,-30,-9);c.strokeStyle=g;c.lineWidth=1;c.stroke();return{lamp:[-40,-9]}}},
 sambouk:{L:128,draw(c,f,g){
  c.beginPath();c.moveTo(-62,-24);c.quadraticCurveTo(-58,4,-30,6);c.lineTo(36,6);c.quadraticCurveTo(62,4,76,-16);c.quadraticCurveTo(10,-6,-46,-9);c.lineTo(-52,-12);c.lineTo(-62,-24);c.fillStyle=f;c.fill();
  c.beginPath();c.moveTo(-54,-14);c.quadraticCurveTo(10,-3,66,-12);c.strokeStyle=g;c.lineWidth=1.2;c.stroke();
  c.beginPath();c.moveTo(-14,-8);c.lineTo(-18,-76);c.moveTo(30,-8);c.lineTo(28,-58);c.strokeStyle=f;c.lineWidth=1.6;c.stroke();
  c.beginPath();c.moveTo(66,-14);c.quadraticCurveTo(18,-20,-40,-14);c.quadraticCurveTo(-34,-50,-18,-78);c.quadraticCurveTo(28,-48,66,-14);c.fillStyle=f;c.fill();
  c.beginPath();c.moveTo(66,-12);c.quadraticCurveTo(46,-16,24,-14);c.quadraticCurveTo(26,-40,28,-60);c.quadraticCurveTo(48,-34,66,-12);c.fillStyle=f;c.globalAlpha*=.9;c.fill();c.globalAlpha/=.9;
  c.beginPath();c.moveTo(-18,-78);c.quadraticCurveTo(28,-48,66,-14);c.strokeStyle=g;c.lineWidth=1.2;c.stroke();
  c.beginPath();c.moveTo(-18,-78);c.lineTo(-28,-82);c.lineTo(-18,-86);c.closePath();c.fillStyle=g;c.fill();return{lamp:[-60,-25]}}},
 pecheur:{L:60,draw(c,f,g){
  c.beginPath();c.moveTo(-30,-6);c.quadraticCurveTo(-24,5,-6,5);c.lineTo(14,5);c.quadraticCurveTo(30,3,38,-8);c.quadraticCurveTo(4,-3,-28,-4);c.closePath();c.fillStyle=f;c.fill();
  c.beginPath();c.moveTo(0,-4);c.lineTo(-1,-40);c.strokeStyle=f;c.lineWidth=1.3;c.stroke();
  c.beginPath();c.moveTo(-1,-40);c.quadraticCurveTo(14,-22,28,-7);c.lineTo(0,-7);c.closePath();c.fillStyle=f;c.fill();
  c.beginPath();c.moveTo(-26,-5);c.quadraticCurveTo(0,-1,30,-6);c.strokeStyle=g;c.lineWidth=.9;c.stroke();return{lamp:[-28,-8]}}},
 barque:{L:44,draw(c,f,g){
  c.beginPath();c.moveTo(-22,-5);c.quadraticCurveTo(-14,4,0,4);c.quadraticCurveTo(16,4,24,-6);c.quadraticCurveTo(0,-2,-22,-5);c.fillStyle=f;c.fill();
  c.beginPath();c.moveTo(-18,-4);c.quadraticCurveTo(0,-1,20,-5);c.strokeStyle=g;c.lineWidth=.8;c.stroke();
  c.beginPath();c.moveTo(-26,-9);c.lineTo(30,-3);c.strokeStyle=f;c.lineWidth=1;c.stroke();return{lamp:[-4,-6]}}}
};
const TYPES=Object.keys(BT);
let boats=[];
function spawn(init){const used=boats.map(b=>b.t);const pool=TYPES.filter(t=>!used.includes(t));const t=pool[(rnd()*pool.length)|0]||TYPES[(rnd()*TYPES.length)|0];
 const d=rnd(),dir=rnd()<.5?1:-1,sc=(.55+1.05*d)*U,L=BT[t].L*sc;
 const b={t,d,dir,sc,y:hz+7*U+d*seaH*.46,v:(7+15*d)*U*(.8+rnd()*.5),x:0,ph:rnd()*6.3};
 b.x=init?rnd()*W:(dir>0?-L:W+L);if(init&&rnd()<.5)b.x=W*(.15+rnd()*.7);boats.push(b)}
function initBoats(){boats=[];seed=21;for(let i=0;i<3;i++)spawn(true)}

/* ---------- oiseaux marins & hirondelles (jour et heure dorée) ---------- */
let birds=[],nextFlock=0;
function flock(init){
 const n=3+(rnd()*4|0),dir=rnd()<.5?1:-1,y0=hz*(.16+rnd()*.42),sz=(6.5+rnd()*5.5)*U,x0=init?W*(.18+rnd()*.6):(dir>0?-70:W+70);
 for(let i=0;i<n;i++){
  birds.push({
   x:x0-dir*(i*sz*3.1+rnd()*12),
   y:y0+((i%2)?1:-1)*i*sz*.85+rnd()*9,
   v:dir*(15+rnd()*8)*U,
   s:sz*(.75+rnd()*.4),
   p:rnd()*6.3,
   f:2.8+rnd()*1.3,
   b:rnd()*6.3,
   glide:rnd()<.45
  });
 }
}
function drawBird(c,b,t,col,ox,oy){
 const burst=b.glide?(Math.sin(t*.3+b.b)>.35?1:0):(Math.sin(t*.42+b.b)>-.18?1:0);
 const a=burst?Math.sin(t*b.f*Math.PI*2+b.p)*.88:.14*Math.sin(t*.9+b.p);
 const bank=Math.sin(t*.5+b.b)*.14;
 const s=b.s;
 c.save();
 c.translate(b.x+ox,b.y+oy+Math.sin(t*.65+b.b)*2.6);
 c.rotate(bank);
 c.beginPath();
 c.moveTo(-s*1.08,s*(.16-.58*a));
 c.quadraticCurveTo(-s*.48,-s*(.30+.40*a),0,0);
 c.quadraticCurveTo(s*.48,-s*(.30+.40*a),s*1.08,s*(.16-.58*a));
 c.strokeStyle=col;c.lineWidth=Math.max(1,s*.135);c.lineCap='round';c.lineJoin='round';c.stroke();
 c.restore();
}

/* ---------- soleil / lune ---------- */
function bodyPos(h,rise,set){let p=(h-rise)/(set-rise);if(p<0)p=(h+24-rise)/(set-rise);if(p>1&&p<1.2)return null;if(p<0||p>1)return null;
 const alt=Math.sin(Math.PI*p);return{p,alt,x:W*(.1+.8*p),y:hz-alt*hz*.5}}
function drawMoon(c,x,y,r,phi,glow,lit,dark){
 const g=c.createRadialGradient(x,y,r*.6,x,y,r*4.2);g.addColorStop(0,rgba(lit,.28*glow));g.addColorStop(1,rgba(lit,0));c.fillStyle=g;c.beginPath();c.arc(x,y,r*4.2,0,7);c.fill();
 c.save();c.translate(x,y);c.beginPath();c.arc(0,0,r,0,7);c.fillStyle=rgba(dark,.5);c.fill();
 const ph=phi<.5?phi:1-phi,k=Math.cos(2*Math.PI*ph);if(phi>=.5)c.scale(-1,1);
 c.beginPath();
 c.moveTo(0,-r);c.arc(0,0,r,-Math.PI/2,Math.PI/2,false);
 for(let i=0;i<=30;i++){const t=i/30*Math.PI;c.lineTo(k*r*Math.sin(t),r*Math.cos(t))}
 c.closePath();c.fillStyle=rgba(lit,1);c.fill();
 c.save();c.clip();c.fillStyle='rgba(110,118,140,.20)';[[-.32,-.28,.30,.22],[.18,-.42,.20,.16],[.30,.12,.26,.30],[-.2,.34,.22,.16],[-.52,.08,.14,.2],[.02,.0,.16,.12]].forEach(m=>{c.beginPath();c.ellipse(m[0]*r,m[1]*r,m[2]*r,m[3]*r,.5,0,7);c.fill()});
 const sh=c.createRadialGradient(-r*.25,-r*.25,r*.2,0,0,r*1.05);sh.addColorStop(0,'rgba(255,255,255,0)');sh.addColorStop(1,'rgba(90,100,130,.28)');c.fillStyle=sh;c.fillRect(-r,-r,2*r,2*r);c.restore();
 c.restore()}
function drawSun(c,x,y,r,low,t){
 const warm=mixc([255,236,180],[240,150,70],low);
 let g=c.createRadialGradient(x,y,r*.5,x,y,r*7);g.addColorStop(0,rgba(warm,.55));g.addColorStop(.35,rgba(warm,.16));g.addColorStop(1,rgba(warm,0));c.fillStyle=g;c.beginPath();c.arc(x,y,r*7,0,7);c.fill();
 for(let i=0;i<3;i++){const k=(t*.25+i/3)%1;c.beginPath();c.arc(x,y,r*(1.3+k*2.6),0,7);c.strokeStyle=rgba([232,196,120],.28*(1-k));c.lineWidth=1;c.stroke()}
 c.beginPath();c.arc(x,y,r,0,7);c.fillStyle=rgba(mixc(warm,[255,248,225],.35),1);c.fill();
 c.beginPath();c.arc(x,y,r*1.0,0,7);c.strokeStyle='rgba(201,164,92,.9)';c.lineWidth=1.2;c.stroke()}

/* ---------- rendu ---------- */
let shoot=null,nextShoot=4.5;
let lastM=-1;
let prevT=0;
const perf={frames:0,totalMs:0,avgMs:0,lastMs:0};
window.__btHeroPerf=perf;

function frame(now){
 const fStart=performance.now();
 const dt=prevT?Math.min(.05,Math.max(.001,(now-prevT)/1000)):1/60;prevT=now;
 const t=(now-t0)/1000,h=nowHours(),th=document.documentElement.dataset.theme==='light'?'light':'dark',L=th==='light';
 const S=skyAt(h,th),night=S.night,day=1-night;
 if(W<760&&(t|0)%4===0&&lastM!==(t|0)){lastM=t|0;measureText()}

 /* lissage parallaxe souris (PC) */
 if(!reduce&&finePtr){
  const k=Math.min(1,dt*3.8);
  camX+=(ptrX-camX)*k;camY+=(ptrY-camY)*k;
 }else{camX=0;camY=0}
 const pxFar=camX*3.2,pyFar=camY*2.0;
 const pxMid=camX*5.0,pyMid=camY*2.6;
 const pxLand=camX*6.8,pyLand=camY*2.8;
 const pxSea=camX*8.0;

 ctx.clearRect(0,0,W,H);
 /* ciel */
 let g=ctx.createLinearGradient(0,0,0,hz);g.addColorStop(0,rgba(S.top,1));g.addColorStop(.55,rgba(S.mid,1));g.addColorStop(1,rgba(S.hor,1));
 ctx.fillStyle=g;ctx.fillRect(0,0,W,hz+1);
 ctx.save();ctx.beginPath();ctx.rect(0,0,W,hz);ctx.clip();

 /* étoiles + étoiles filantes dorées */
 if(night>.04){
  for(const s of stars){
   const tw=.5+.5*Math.sin(t*s.s+s.p);
   const sx=s.x+pxFar,sy=s.y+pyFar;
   ctx.fillStyle=L?rgba([60,80,120],night*.52*tw):(s.g?rgba([236,200,124],night*tw):rgba([232,238,244],night*.9*tw));
   ctx.beginPath();ctx.arc(sx,sy,s.r,0,7);ctx.fill();
   if(s.b&&!L){
    const gl=night*(.14+.12*tw),gr=ctx.createRadialGradient(sx,sy,0,sx,sy,s.r*3.4);
    gr.addColorStop(0,s.g?rgba([245,214,142],gl):rgba([232,238,246],gl));
    gr.addColorStop(1,'rgba(255,255,255,0)');
    ctx.fillStyle=gr;ctx.beginPath();ctx.arc(sx,sy,s.r*3.4,0,7);ctx.fill();
   }
  }
  if(night>.45&&!reduce){
   nextShoot-=dt;
   if(!shoot&&nextShoot<0){
    const dir=rnd()<.75?1:-1;
    shoot={x:W*(.15+rnd()*.7),y:hz*(.06+rnd()*.28),vx:dir*(175+rnd()*85)*U,vy:(55+rnd()*35)*U,t:0,dur:.85+rnd()*.35};
    nextShoot=9+rnd()*11;
   }
   if(shoot){
    shoot.t+=dt;const k=shoot.t/shoot.dur;
    if(k>1)shoot=null;
    else{
     const fade=Math.sin(Math.PI*k);
     const x=shoot.x+k*shoot.vx+pxFar,y=shoot.y+k*shoot.vy+pyFar;
     const tx=x-shoot.vx*.46,ty=y-shoot.vy*.46;
     const gr=ctx.createLinearGradient(x,y,tx,ty);
     gr.addColorStop(0,rgba(L?[86,108,148]:[255,246,214],.95*fade));
     gr.addColorStop(.38,rgba(L?[120,136,170]:[224,186,106],.55*fade));
     gr.addColorStop(1,'rgba(255,255,255,0)');
     ctx.strokeStyle=gr;ctx.lineWidth=1.55;ctx.lineCap='round';
     ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(tx,ty);ctx.stroke();
     ctx.fillStyle=rgba(L?[76,96,136]:[255,252,235],.9*fade);
     ctx.beginPath();ctx.arc(x,y,1.5,0,7);ctx.fill();
    }
   }
  }
 }

 /* soleil, lune */
 const sun=bodyPos(h,SR,SS);let tm=(12+24*PH)%24;const mn=bodyPos(h,tm-6.2,tm+6.2)||bodyPos(h+24,tm-6.2,tm+6.2)||bodyPos(h-24,tm-6.2,tm+6.2);
 if(mn){const vis=sstep(0,.12,mn.alt)*(L?(.55+.45*night):(.35+.65*night))*behindText(mn.y,clamp(20*U,15,24));
  ctx.globalAlpha=vis;drawMoon(ctx,mn.x+pxFar,mn.y+pyFar,clamp(20*U,15,24),PH,.35+night*.65,L?(night>.5?[250,244,226]:[255,255,255]):[246,238,214],L?[120,140,175]:[20,40,72]);ctx.globalAlpha=1}
 let sunLow=0;
 if(sun){sunLow=1-sun.alt;const a=sstep(0,.04,sun.alt)*behindText(sun.y,clamp(24*U,17,28));ctx.globalAlpha=a;drawSun(ctx,sun.x+pxFar,sun.y+pyFar,clamp(24*U,17,28),clamp(sunLow*1.2,0,1),t);ctx.globalAlpha=1;
  /* lueur d'horizon */ const gl=ctx.createRadialGradient(sun.x+pxFar,hz,0,sun.x+pxFar,hz,W*.55);const wc=mixc(S.hor,[255,190,110],.6);gl.addColorStop(0,rgba(wc,.38*Math.pow(sunLow,1.5)*(L?.8:1)));gl.addColorStop(1,rgba(wc,0));ctx.fillStyle=gl;ctx.fillRect(0,hz-W*.55,W,W*.55)}

 /* nuages */
 for(const cl of clouds){const x=((cl.x+t*cl.v*(reduce?0:1))%1.3-.15)*W+pxMid,y=cl.y*hz+pyMid,s=cl.s*U;
  const col=L?mixc(S.hor,[255,255,255],.75):mixc(S.mid,S.hor,.55).map(v=>Math.min(255,v*1.28+8));const al=(L?.62:.30)*(.35+.65*day)+(night>.5?.07:0);
  for(const o of cl.o.slice(0,cl.n)){const cx=x+o[0]*190*s,cy=y+o[1]*26*s,rx=(55+60*o[2])*s,ry=rx*.17;
   ctx.save();ctx.translate(cx,cy);ctx.scale(1,ry/rx);const gr=ctx.createRadialGradient(0,0,0,0,0,rx);gr.addColorStop(0,rgba(col,al));gr.addColorStop(1,rgba(col,0));ctx.fillStyle=gr;ctx.beginPath();ctx.arc(0,0,rx,0,7);ctx.fill();ctx.restore()}}

 /* poussière d'or et particules atmosphériques portées par le vent */
 for(const m of motes){
  if(!reduce){
   m.x+=m.vx*dt;m.y+=Math.sin(t*m.sp+m.p)*4.2*dt+m.vy*dt;
   if(m.x>W+16){m.x=-12;m.y=m.low?(hz-rnd()*hz*.26):(hz*(.12+rnd()*.72))}
   if(m.y<8)m.y=hz*.6;if(m.y>hz-4)m.y=hz-6-rnd()*30;
  }
  const pulse=.35+.65*(.5+.5*Math.sin(t*m.sp*1.4+m.p));
  const ma=(L?.22:.36)*pulse*(m.low?(0.75+.25*day):(.45+.55*night));
  ctx.fillStyle=L?rgba([178,136,68],ma):rgba([236,204,132],ma);
  ctx.beginPath();ctx.arc(m.x+pxMid*.7,m.y+pyMid*.5,m.r,0,7);ctx.fill();
 }

 /* oiseaux marins & hirondelles (jour + heure dorée) */
 const birdCol=L?'rgba(28,48,78,.78)':'rgba(236,240,244,.82)';
 const dv=sstep(.28,.85,day)*(sun||(h>SR-.35&&h<SS+.55)?1:0);
 if(!reduce){nextFlock-=dt;if(nextFlock<0&&dv>.55&&birds.length<11){flock(false);nextFlock=30+rnd()*36}
  birds.forEach(b=>{b.x+=b.v*dt});birds=birds.filter(b=>b.x>-130&&b.x<W+130)}
 if(dv>.04){ctx.globalAlpha=dv;birds.forEach(b=>drawBird(ctx,b,t,birdCol,pxMid,pyMid));ctx.globalAlpha=1}

 /* îles lointaines + palmiers */
 const ink=L?mixc(S.hor,[70,92,128],.55):mixc(S.hor,[3,9,20],.78);
 ctx.fillStyle=rgba(ink,L?.55:.9);ctx.beginPath();ctx.moveTo(-24,hz+4);
 ridge.forEach((v,i)=>ctx.lineTo((i-2)*6+pxLand,hz-v+pyLand*.4));
 ctx.lineTo(W+24,hz+4);ctx.closePath();ctx.fill();

 const palm=(px,py,s,lean)=>{ctx.strokeStyle=rgba(ink,L?.8:1);ctx.lineWidth=Math.max(1.2,1.8*s/10);ctx.lineCap='round';ctx.beginPath();ctx.moveTo(px,py);ctx.quadraticCurveTo(px+lean*.4*s,py-s*.5,px+lean*s,py-s);ctx.stroke();
  const tx=px+lean*s,ty=py-s;for(let i=0;i<7;i++){const a=-Math.PI+i/6*Math.PI,sw=Math.sin(t*.85+i)*.055;ctx.beginPath();ctx.moveTo(tx,ty);ctx.quadraticCurveTo(tx+Math.cos(a)*s*.35,ty+Math.sin(a)*s*.35-s*.18,tx+Math.cos(a+sw)*s*.62,ty+Math.sin(a+sw)*s*.3+s*.1);ctx.stroke()}};
 [[.84,26,.18],[.885,34,-.1],[.93,22,.22],[.80,17,-.2],[.955,20,.15]].forEach(p=>{
  const bx=W*p[0];palm(bx+pxLand,hz-ridgeAt(bx)+1+pyLand*.4,p[1]*U,p[2]);
 });

 /* oasis : campement bédouin éclairé + feu de camp + braises montantes (crépuscule / nuit) */
 let campFireX=0,campGl=0;
 if(night>.22){
  const flick=.74+.16*Math.sin(t*6.8)+.10*Math.sin(t*13.1+1.4);
  const gl=sstep(.22,.6,night)*(.75+.25*Math.sin(t*1.7));
  campGl=gl*flick;
  [[.905,6.4],[.919,5.2]].forEach(p=>{
   const bx=W*p[0],px=bx+pxLand,py=hz-ridgeAt(bx)+1+pyLand*.4,s=p[1]*U;
   const g2=ctx.createRadialGradient(px,py-s*.5,0,px,py-s*.5,s*5.5);
   g2.addColorStop(0,'rgba(245,202,114,'+(.56*gl)+')');g2.addColorStop(1,'rgba(245,202,114,0)');
   ctx.fillStyle=g2;ctx.beginPath();ctx.arc(px,py-s*.5,s*5.5,0,7);ctx.fill();
   ctx.fillStyle=rgba(ink,1);ctx.beginPath();ctx.moveTo(px-s,py);ctx.lineTo(px,py-s*1.08);ctx.lineTo(px+s,py);ctx.closePath();ctx.fill();
   ctx.fillStyle='rgba(255,218,136,'+(.88*gl)+')';ctx.fillRect(px-s*.17,py-s*.52,s*.34,s*.52);
  });
  /* feu de camp bédouin sur la rive + braises */
  const fbx=W*.892,fx=fbx+pxLand,fy=hz-ridgeAt(fbx)+1+pyLand*.4;
  campFireX=fx;
  const fr=24*U*(.88+.16*flick);
  const fg=ctx.createRadialGradient(fx,fy-3*U,0,fx,fy-3*U,fr);
  fg.addColorStop(0,'rgba(255,196,96,'+(.72*campGl)+')');
  fg.addColorStop(.4,'rgba(232,140,58,'+(.30*campGl)+')');
  fg.addColorStop(1,'rgba(232,140,58,0)');
  ctx.fillStyle=fg;ctx.beginPath();ctx.arc(fx,fy-3*U,fr,0,7);ctx.fill();
  ctx.fillStyle='rgba(255,232,172,'+(.92*campGl)+')';
  ctx.beginPath();ctx.arc(fx,fy-1.8*U,1.7*U*(.85+.25*flick),0,7);ctx.fill();
  for(const em of embers){
   if(!reduce){em.life+=dt/em.dur;if(em.life>1)em.life-=1}
   const k=em.life,ea=Math.sin(Math.PI*k)*campGl*.85;
   const ex=fx+em.dx*U*k+Math.sin(t*2.4+em.ph)*em.sway*U*k;
   const ey=fy-2*U-k*(26+14*U);
   ctx.fillStyle='rgba(255,210,122,'+ea+')';
   ctx.beginPath();ctx.arc(ex,ey,em.r*(1-.45*k),0,7);ctx.fill();
  }
 }

 /* caravane qui longe la dune de gauche, sous une étoile */
 {const cs=clamp(24*U,13,26),gap=cs*.95,n=5,span=gap*n,x1=W*.34,x0=-span-gap,per=(x1-x0)/(7*U+2),pp=Q.has('car')?parseFloat(Q.get('car')):reduce?.35:((t/per)%1.25);const hd=x0+(x1-x0)*Math.min(pp,1.0);
  const colC=L?rgba(mixc(S.hor,[30,44,70],.85),.92):rgba(mixc(S.hor,[2,6,14],.9),1);
  for(let i=0;i<n;i++){const x=hd-i*gap;if(x<-cs||x>x1)continue;
   const rh=ridgeAt(x),al=clamp(rh/(5*U),0,1)*sstep(-cs,cs*.5,x);if(al<.04)continue;
   ctx.globalAlpha=al;const ph=t*3.2+i*.9;const yy=hz-rh+1+pyLand*.4;
   i===0?walker(ctx,x+pxLand,yy,cs*.95,ph,colC):camel(ctx,x+pxLand,yy,cs,ph,colC)}ctx.globalAlpha=1;
  if(night>.35&&!L||night>.6){const sx=W*.2+pxFar,sy=hz*.42+pyFar,k=.7+.3*Math.sin(t*1.3),a=night*k;
   const g3=ctx.createRadialGradient(sx,sy,0,sx,sy,26*U+10);g3.addColorStop(0,'rgba(255,244,205,'+(.7*a)+')');g3.addColorStop(1,'rgba(255,244,205,0)');ctx.fillStyle=g3;ctx.beginPath();ctx.arc(sx,sy,26*U+10,0,7);ctx.fill();
   ctx.fillStyle='rgba(255,250,230,'+a+')';ctx.beginPath();ctx.arc(sx,sy,2.2,0,7);ctx.fill();ctx.fillRect(sx-9*U-3,sy-.4,(18*U+6),.8);ctx.fillRect(sx-.4,sy-9*U-3,.8,(18*U+6))}}
 ctx.restore();

 /* mer */
 const seaTop=mixc(S.hor,L?[132,166,196]:[8,22,42],L?.45:.62),seaBot=L?mixc(S.mid,[96,132,168],.55):mixc(S.top,[4,12,26],.55);
 g=ctx.createLinearGradient(0,hz,0,H);g.addColorStop(0,rgba(seaTop,1));g.addColorStop(1,rgba(seaBot,1));ctx.fillStyle=g;ctx.fillRect(0,hz,W,seaH+1);

 /* reflets du soleil / de la lune (colonne de paillettes) */
 const refl=(x,col,str)=>{if(str<.03)return;ctx.fillStyle=rgba(col,1);for(let i=0;i<70;i++){const d=Math.pow(i/70,1.6),y=hz+2+d*(seaH-4),wd=(8+d*120)*U;const nz=Math.sin(t*(1.1+d)+i*7.3)*.5+.5,ox=Math.sin(t*.6+i*2.1)*(4+d*26)*U;
   ctx.globalAlpha=str*(.1+.5*nz)*(1-d*.55);ctx.fillRect(x+ox-wd/2,y,wd*(.4+nz*.6),1+d*1.6)}ctx.globalAlpha=1};
 if(sun)refl(sun.x+pxFar,mixc([255,222,150],[245,160,80],sunLow),sstep(0,.05,sun.alt)*(.55+.45*sunLow));
 if(mn&&PH>.08&&PH<.92)refl(mn.x+pxFar,L?[255,255,255]:[246,238,214],sstep(0,.12,mn.alt)*night*(.25+.75*Math.sin(Math.PI*PH)));

 /* reflet du feu de camp & des tentes sur l'eau */
 if(campGl>.06){
  ctx.fillStyle='rgba(255,204,116,1)';
  for(let i=0;i<16;i++){
   const d=i/16,ry=hz+3+d*seaH*.32,rw=(6+d*22)*U;
   const nz=.45+.55*Math.sin(t*(2.8+d*2)+i*3.7);
   const rox=Math.sin(t*1.6+i*2.3)*(2+d*8)*U;
   ctx.globalAlpha=campGl*(.30*nz)*(1-d*.78);
   ctx.fillRect(campFireX+rox-rw*.5,ry,rw*(.5+.5*nz),1.1+d*.9);
  }
  ctx.globalAlpha=1;
 }

 /* lignes de houle gravées */
 const N=Math.round(clamp(seaH/5.2,34,56));const lineCol=L?[34,66,112]:[190,214,236],gold=[201,164,92];
 for(let i=0;i<N;i++){const d=Math.pow((i+1)/N,1.75),y=hz+3+d*(seaH-4),A=(.35+2.8*d)*U,k=(.018-.011*d)/U,sp=.5+1.6*d;
  ctx.beginPath();for(let x=-12;x<=W+12;x+=9){const yy=y+A*Math.sin((x-pxSea*d)*k+t*sp+i*1.7)+A*.5*Math.sin((x-pxSea*d)*k*2.3-t*sp*.7+i);x===-12?ctx.moveTo(x,yy):ctx.lineTo(x,yy)}
  ctx.strokeStyle=rgba(i%7===3?gold:lineCol,(.07+.22*d)*(L?.9:(.55+.45*day)));ctx.lineWidth=.55+d*1.1;ctx.stroke()}

 /* bateaux + reflets de lanternes sur l'eau */
 const lampOn=night>.3;
 if(!reduce)for(const b of boats){b.x+=b.dir*b.v*dt}
 const gone=boats.filter(b=>b.x<-BT[b.t].L*b.sc*1.3||b.x>W+BT[b.t].L*b.sc*1.3);if(gone.length){boats=boats.filter(b=>!gone.includes(b));spawnT=setTimeout(()=>{if(!dead)spawn(false)},2500+rnd()*8000)}
 boats.slice().sort((a,b)=>a.d-b.d).forEach(b=>{const T=BT[b.t];const fill=L?mixc(S.hor,[22,40,68],.82):mixc(S.hor,[2,8,18],.84),gl=[201,164,92];
  const bx=b.x+pxSea*(.4+.6*b.d);
  const bob=Math.sin(t*.9+b.ph)*.022,hv=Math.sin(t*1.3+b.ph)*1.1*b.sc;
  // reflet bateau
  ctx.save();ctx.translate(bx,b.y+hv*.5);ctx.scale(b.dir*b.sc,-b.sc*.9);ctx.rotate(-bob);ctx.globalAlpha=L?.22:.26;T.draw(ctx,rgba(fill,1),rgba(gl,.6));ctx.restore();
  ctx.save();ctx.globalAlpha=1;for(let r=0;r<7;r++){const yy=b.y+2+r*3.4*b.sc+Math.sin(t*1.5+r)*.8;ctx.fillStyle=rgba(seaTop,.55);ctx.fillRect(bx-T.L*b.sc*.7,yy,T.L*b.sc*1.4,1.2+r*.1)}ctx.restore();
  // sillage calligraphique doré
  ctx.save();ctx.strokeStyle=rgba(gl,.35);ctx.lineWidth=.9;for(const o of[-1,1]){ctx.beginPath();const x0=bx-b.dir*T.L*b.sc*.45;ctx.moveTo(x0,b.y+1.5*b.sc);ctx.quadraticCurveTo(x0-b.dir*30*b.sc,b.y+(3+o*2.2)*b.sc,x0-b.dir*(70+20*b.d)*b.sc,b.y+(2.4+o*3.2)*b.sc);ctx.stroke()}ctx.restore();
  // bateau
  ctx.save();ctx.translate(bx,b.y+hv);ctx.scale(b.dir*b.sc,b.sc);ctx.rotate(bob);const info=T.draw(ctx,rgba(fill,1),rgba(gl,L?.95:.8));
  let lampWorldX=null;
  if(lampOn&&info&&info.lamp){
   const pulse=.82+.18*Math.sin(t*3.2+b.ph);
   const la=sstep(.3,.7,night)*pulse;
   const lg=ctx.createRadialGradient(info.lamp[0],info.lamp[1],0,info.lamp[0],info.lamp[1],16);
   lg.addColorStop(0,'rgba(255,216,132,'+(.88*la)+')');lg.addColorStop(1,'rgba(255,216,132,0)');
   ctx.fillStyle=lg;ctx.beginPath();ctx.arc(info.lamp[0],info.lamp[1],16,0,7);ctx.fill();
   ctx.fillStyle='rgba(255,240,198,'+la+')';ctx.beginPath();ctx.arc(info.lamp[0],info.lamp[1],1.7,0,7);ctx.fill();
   lampWorldX=bx+info.lamp[0]*b.dir*b.sc;
  }
  ctx.restore();
  // reflet doré de la lanterne sur l'eau
  if(lampWorldX!==null){
   const la=sstep(.3,.7,night)*(.8+.2*Math.sin(t*3.2+b.ph));
   ctx.fillStyle='rgba(255,214,130,1)';
   for(let r=0;r<7;r++){
    const k=r/7,ry=b.y+3+r*3.8*b.sc,rw=(4+k*10)*b.sc;
    const rox=Math.sin(t*2.4+r*2.1+b.ph)*(1.8+k*4)*b.sc;
    ctx.globalAlpha=la*.38*(1-k*.78);
    ctx.fillRect(lampWorldX+rox-rw*.5,ry,rw,1.1+k*.7);
   }
   ctx.globalAlpha=1;
  }
 });

 /* voile de brume à l'horizon */
 const hg=ctx.createLinearGradient(0,hz-26*U,0,hz+30*U);hg.addColorStop(0,rgba(S.hor,0));hg.addColorStop(.5,rgba(S.hor,L?.38:.22));hg.addColorStop(1,rgba(S.hor,0));ctx.fillStyle=hg;ctx.fillRect(0,hz-26*U,W,56*U);

 /* télémétrie perf légère */
 const fMs=performance.now()-fStart;
 perf.frames++;perf.totalMs+=fMs;perf.lastMs=fMs;perf.avgMs=perf.totalMs/perf.frames;
}

/* ---------- boucle native max-Hz (zéro plafond FPS) ---------- */
let running=false,last=0,vis=true;
let dead=false,ro,io,mo,rIv,spawnT;
function kill(){
 removeEventListener('scroll',parQ);
 removeEventListener('pointermove',onPtrMove);
 document.removeEventListener('pointerleave',onPtrLeave);
 dead=true;running=false;
 try{ro.disconnect();io.disconnect();mo.disconnect()}catch(e){}
 document.removeEventListener('visibilitychange',onVis);
 clearInterval(rIv);clearTimeout(spawnT);
 if(cv.parentNode)cv.remove();
}
const onVis=()=>{if(host.isConnected)document.hidden?stop():start();else kill()};
function loop(now){if(!running)return;if(dead||!host.isConnected){kill();return}requestAnimationFrame(loop);if(document.hidden)return;last=now;frame(now)}
function start(){if(dead||reduce||running||!vis||document.hidden)return;running=true;requestAnimationFrame(loop)}
function stop(){running=false}
window.__btHeroStop=kill;
size();lastW=host.clientWidth;lastVH=host.clientHeight;initBoats();birds=[];seed=5;flock(true);nextFlock=24;
ro=new ResizeObserver(()=>{if(dead)return;if(host.clientWidth===lastW&&Math.abs(host.clientHeight-lastVH)<150)return;lastW=host.clientWidth;lastVH=host.clientHeight;size();if(reduce||!running)frame(performance.now())});ro.observe(host);
io=new IntersectionObserver(e=>{if(dead)return;if(!host.isConnected){kill();return}vis=e[0].isIntersecting;vis?start():stop()});io.observe(host);
document.addEventListener('visibilitychange',onVis);
mo=new MutationObserver(()=>{if(dead)return;if(!host.isConnected){kill();return}if(!running)frame(performance.now())});mo.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
frame(performance.now());start();
if(reduce)rIv=setInterval(()=>{if(!host.isConnected){kill();return}frame(performance.now())},60000);

};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',window.btHeroInit);
else window.btHeroInit();
})();
