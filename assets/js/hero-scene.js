/* BAYT AL-ILM — scène d'accueil vivante (canvas 2D, vectoriel, sans image).
   Cycle jour/nuit réel (heure locale), soleil et lune qui traversent le ciel, vraies phases de lune,
   mer animée, bateaux calligraphiques, oiseaux, nuages. Thèmes clair / sombre. Respecte prefers-reduced-motion.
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
  morning:['#cfe2f0','#e2eef5','#f2f6f7',0],noon:['#c2dcef','#dcebf5','#f4f8fa',0],after:['#c8dfee','#dfecf3','#f3f6f5',0],golden:['#d4dae8','#f3e0c9','#f5c98b',.02],
  sunset:['#cabdd5','#f1cfb4','#f2b57b',.12],dusk:['#b3bcd5','#d2c8d9','#e8cfc3',.6]}};
for(const th in P)for(const k in P[th]){const a=P[th][k];P[th][k]=[hex(a[0]),hex(a[1]),hex(a[2]),a[3]]}
function keys(){return[[SR-2.2,'night'],[SR-0.9,'pre'],[SR-0.3,'dawn'],[SR+0.4,'sunrise'],[SR+1.8,'morning'],[12.6,'noon'],[SS-2.2,'after'],[SS-1,'golden'],[SS-0.1,'sunset'],[SS+0.6,'dusk'],[SS+1.6,'night']]}
function skyAt(h,th){let ks=keys();ks=ks.map(k=>[k[0]-24,k[1]]).concat(ks,ks.map(k=>[k[0]+24,k[1]]));
 let i=0;while(i<ks.length-2&&ks[i+1][0]<=h)i++;
 const a=ks[i],b=ks[i+1],t=sstep(0,1,(h-a[0])/(b[0]-a[0])),pa=P[th][a[1]],pb=P[th][b[1]];
 return{top:mixc(pa[0],pb[0],t),mid:mixc(pa[1],pb[1],t),hor:mixc(pa[2],pb[2],t),night:mixn(pa[3],pb[3],t)}}

/* ---------- dimensions ---------- */
let W=0,H=0,hz=0,seaH=0,U=1,dpr=1;
function size(){dpr=Math.min(devicePixelRatio||1,1.5);W=host.clientWidth;VH=host.clientHeight;KH=W<760?1.16:1.22;H=Math.round(VH*KH);cv.width=W*dpr;cv.height=H*dpr;cv.style.width=W+'px';cv.style.height=H+'px';
 seaH=clamp(H*.34,200,300);hz=H-seaH;U=clamp(W/1100,.55,1.15);ctx.setTransform(dpr,0,0,dpr,0,0);buildStars();buildRidge();measureText();par()}
function par(){if(!cv.isConnected)return;const mx=Math.max(0,H-VH),de=document.documentElement,p=Math.min(1,Math.max(0,scrollY/Math.max(1,de.scrollHeight-innerHeight)));cv.style.transform='translate3d(0,'+(-p*mx).toFixed(1)+'px,0)'}
var parT=0;function parQ(){if(!parT)parT=requestAnimationFrame(function(){parT=0;par()})}addEventListener('scroll',parQ,{passive:true});
let txT=0,txB=0;function measureText(){txT=txB=0;return;const hb=host.getBoundingClientRect(),a=document.querySelector('.hero h1'),b=document.querySelector('.hero .lead');if(a&&b){txT=a.getBoundingClientRect().top-hb.top-26;txB=b.getBoundingClientRect().bottom-hb.top+16}}
const behindText=(y,r)=>txB>txT?1-.95*sstep(0,r*2.2,Math.min(y-(txT-r),(txB+r)-y)):1;
let stars=[],mwCv=null;function buildStars(){seed=11;stars=[];const n=Math.round(clamp(W/5.2,90,280));for(let i=0;i<n;i++){const q=rnd(),cc=rnd();stars.push({x:rnd()*W,y:rnd()*hz*.94,r:.3+Math.pow(rnd(),3)*1.7,p:rnd()*6.3,s:.5+rnd()*2.2,g:rnd()<.08,c:cc<.22?[188,208,255]:(cc>.84?[255,214,162]:[236,240,246])})}buildMW()}
function buildMW(){const w=Math.max(2,W>>1),h=Math.max(2,hz>>1),c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');let sd=77;const rr=()=>{sd=(sd*16807)%2147483647;return(sd-1)/2147483646};
 x.translate(w*.55,h*.45);x.rotate(-.5);const bw=h*.46;let g=x.createLinearGradient(0,-bw,0,bw);g.addColorStop(0,'rgba(170,190,235,0)');g.addColorStop(.5,'rgba(196,210,244,.2)');g.addColorStop(1,'rgba(170,190,235,0)');x.fillStyle=g;x.fillRect(-w,-bw,w*2,bw*2);
 for(let i=0;i<1300;i++){const gx=(rr()-.5)*w*1.7,gy=(rr()+rr()+rr()-1.5)*bw*.62,al=.1+rr()*.5;x.fillStyle='rgba('+(rr()<.2?'255,226,190':'226,234,255')+','+al+')';x.fillRect(gx,gy,.9+rr()*.7,.9+rr()*.7)}
 x.fillStyle='rgba(6,14,32,.14)';for(let i=0;i<9;i++){x.beginPath();x.ellipse((rr()-.5)*w*.8,(rr()-.5)*bw*.5,w*(.03+rr()*.04),bw*(.015+rr()*.03),(rr()-.5)*.3,0,7);x.fill()}
 mwCv=c}
let ridge=[];function buildRidge(){ridge=[];const n=Math.ceil(W/6)+2;for(let i=0;i<n;i++){const x=i*6,u=x/W;
 const edge=u<.5?Math.pow(Math.max(0,((.5-u)*2-.36)/.64),1.25):Math.pow(Math.max(0,Math.abs(u-.5)*2-.55)/.45,1.4);
 const dune=u<.5?(8+7*Math.sin(u*9+.6)+3*Math.sin(u*31+2)+1.5*Math.sin(u*77)):(7+5*Math.sin(u*23+1)+4*Math.sin(u*57+2)+3*Math.sin(u*111));
 const hgt=dune*U*edge*(u>.5?1.5:2.1);ridge.push(Math.max(0,hgt))}}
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
 boutre:{L:104,draw(c,f,g,L){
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

/* ---------- oiseaux ---------- */
let birds=[],nextFlock=0;
function flock(init){const n=3+(rnd()*3|0),dir=rnd()<.5?1:-1,y0=hz*(.18+rnd()*.35),sz=(7+rnd()*5)*U,x0=init?W*(.2+rnd()*.5):(dir>0?-60:W+60);
 for(let i=0;i<n;i++)birds.push({x:x0-dir*(i*sz*3.2+rnd()*10),y:y0+((i%2)?1:-1)*i*sz*.9+rnd()*8,v:dir*(16+rnd()*6)*U,s:sz*(.8+rnd()*.35),p:rnd()*6.3,f:3.2+rnd()*1.2,b:rnd()*6.3})}
function drawBird(c,b,t,col){const burst=Math.sin(t*.35+b.b)>-.2?1:0,a=burst?Math.sin(t*b.f*Math.PI*2/ (1)+b.p)*.9:.12;const s=b.s;
 c.save();c.translate(b.x,b.y+Math.sin(t*.6+b.b)*2);c.beginPath();
 c.moveTo(-s,s*(.12-.62*a));c.quadraticCurveTo(-s*.5,-s*(.28+.42*a),0,0);c.quadraticCurveTo(s*.5,-s*(.28+.42*a),s,s*(.12-.62*a));
 c.strokeStyle=col;c.lineWidth=Math.max(1,s*.14);c.lineCap='round';c.lineJoin='round';c.stroke();c.restore()}

/* ---------- soleil / lune ---------- */
function bodyPos(h,rise,set){let p=(h-rise)/(set-rise);if(p<0)p=(h+24-rise)/(set-rise);if(p>1&&p<1.2)return null;if(p<0||p>1)return null;
 const alt=Math.sin(Math.PI*p);return{p,alt,x:W*(.1+.8*p),y:hz-alt*hz*.5+ (1-alt)*0}}
const moonTexCache={};
function moonTex(r){const key=Math.round(r*2)+'@'+dpr;if(moonTexCache[key])return moonTexCache[key];
 const s=Math.ceil(r*2*dpr)+2,c=document.createElement('canvas');c.width=c.height=s;const x=c.getContext('2d'),R=s/2-1;let sd=303;const rr=()=>{sd=(sd*16807)%2147483647;return(sd-1)/2147483646};
 x.translate(s/2,s/2);x.beginPath();x.arc(0,0,R,0,7);x.clip();
 let g=x.createRadialGradient(-R*.28,-R*.28,R*.05,0,0,R*1.05);g.addColorStop(0,'#fffaf0');g.addColorStop(.55,'#ece4cd');g.addColorStop(1,'#c4bb9f');x.fillStyle=g;x.fillRect(-R,-R,2*R,2*R);
 for(let i=0;i<9;i++){const a=rr()*6.28,d=rr()*R*.62,mx=Math.cos(a)*d,my=Math.sin(a)*d,mr=R*(.14+rr()*.3),mg=x.createRadialGradient(mx,my,0,mx,my,mr);mg.addColorStop(0,'rgba(96,100,114,.46)');mg.addColorStop(.6,'rgba(96,100,114,.22)');mg.addColorStop(1,'rgba(96,100,114,0)');x.fillStyle=mg;x.beginPath();x.arc(mx,my,mr,0,7);x.fill()}
 for(let i=0;i<30;i++){const a=rr()*6.28,d=Math.sqrt(rr())*R*.9,cx=Math.cos(a)*d,cy=Math.sin(a)*d,cr=R*(.025+rr()*.07);
  x.lineWidth=Math.max(.6,R*.014);x.strokeStyle='rgba(70,74,86,.38)';x.beginPath();x.arc(cx+cr*.12,cy+cr*.12,cr,0,Math.PI*2);x.stroke();
  x.strokeStyle='rgba(255,255,250,.42)';x.beginPath();x.arc(cx-cr*.12,cy-cr*.12,cr,Math.PI*.85,Math.PI*1.75);x.stroke()}
 g=x.createRadialGradient(0,0,R*.7,0,0,R);g.addColorStop(0,'rgba(50,56,72,0)');g.addColorStop(1,'rgba(50,56,72,.38)');x.fillStyle=g;x.fillRect(-R,-R,2*R,2*R);
 return moonTexCache[key]=c}
function drawMoon(c,x,y,r,phi,glow,lit,dark){
 let g=c.createRadialGradient(x,y,r*.9,x,y,r*2.4);g.addColorStop(0,rgba(lit,.36*glow));g.addColorStop(1,rgba(lit,0));c.fillStyle=g;c.beginPath();c.arc(x,y,r*2.4,0,7);c.fill();
 g=c.createRadialGradient(x,y,r*.6,x,y,r*7.5);g.addColorStop(0,rgba(lit,.14*glow));g.addColorStop(.4,rgba(lit,.045*glow));g.addColorStop(1,rgba(lit,0));c.fillStyle=g;c.beginPath();c.arc(x,y,r*7.5,0,7);c.fill();
 g=c.createRadialGradient(x,y,r*4.3,x,y,r*5.6);g.addColorStop(0,'rgba(170,190,240,0)');g.addColorStop(.5,'rgba(170,190,240,'+(.05*glow)+')');g.addColorStop(1,'rgba(170,190,240,0)');c.fillStyle=g;c.beginPath();c.arc(x,y,r*5.6,0,7);c.fill();
 c.save();c.translate(x,y);c.beginPath();c.arc(0,0,r,0,7);c.fillStyle=rgba(dark,.55);c.fill();
 const ph=phi<.5?phi:1-phi,k=Math.cos(2*Math.PI*ph);if(phi>=.5)c.scale(-1,1);
 c.beginPath();c.moveTo(0,-r);c.arc(0,0,r,-Math.PI/2,Math.PI/2,false);
 for(let i=0;i<=30;i++){const t=i/30*Math.PI;c.lineTo(k*r*Math.sin(t),r*Math.cos(t))}
 c.closePath();c.save();c.clip();if(phi>=.5)c.scale(-1,1);const tx=moonTex(r);c.drawImage(tx,-r-1,-r-1,tx.width/dpr,tx.height/dpr);c.restore();
 c.restore()}
function drawSun(c,x,y,r,low,t){
 const warm=mixc([255,236,180],[240,150,70],low);
 let g=c.createRadialGradient(x,y,r*.5,x,y,r*7);g.addColorStop(0,rgba(warm,.55));g.addColorStop(.35,rgba(warm,.16));g.addColorStop(1,rgba(warm,0));c.fillStyle=g;c.beginPath();c.arc(x,y,r*7,0,7);c.fill();
 for(let i=0;i<3;i++){const k=(t*.25+i/3)%1;c.beginPath();c.arc(x,y,r*(1.3+k*2.6),0,7);c.strokeStyle=rgba([232,196,120],.28*(1-k));c.lineWidth=1;c.stroke()}
 c.beginPath();c.arc(x,y,r,0,7);c.fillStyle=rgba(mixc(warm,[255,248,225],.35),1);c.fill();
 c.beginPath();c.arc(x,y,r*1.0,0,7);c.strokeStyle='rgba(201,164,92,.9)';c.lineWidth=1.2;c.stroke()}

/* ---------- rendu ---------- */
let shoots=[],nextShoot=3,sat=null,nextSat=18,lanterns=[],nextLan=10,splashes=[],nextSplash=5;
let lastM=-1;
function frame(now){
 const t=(now-t0)/1000,h=nowHours(),th=document.documentElement.dataset.theme==='light'?'light':'dark',L=th==='light';
 const S=skyAt(h,th),night=S.night,day=1-night;
 if(W<760&&(t|0)%4===0&&lastM!==(t|0)){lastM=t|0;measureText()}
 ctx.clearRect(0,0,W,H);
 /* ciel */
 let g=ctx.createLinearGradient(0,0,0,hz);g.addColorStop(0,rgba(S.top,1));g.addColorStop(.55,rgba(S.mid,1));g.addColorStop(1,rgba(S.hor,1));
 ctx.fillStyle=g;ctx.fillRect(0,0,W,hz+1);
 ctx.save();ctx.beginPath();ctx.rect(0,0,W,hz);ctx.clip();
 /* étoiles */
 if(night>.04){if(mwCv){ctx.globalAlpha=night*(L?.22:.62);ctx.drawImage(mwCv,0,0,W,hz);ctx.globalAlpha=1}
 for(const s of stars){const tw=.5+.5*Math.sin(t*s.s+s.p);ctx.fillStyle=L?rgba([60,80,120],night*.55*tw):(s.g?rgba([232,196,120],night*tw):rgba(s.c,night*.92*tw));
  ctx.beginPath();ctx.arc(s.x,s.y,s.r,0,7);ctx.fill();if(s.r>1.1&&!L){ctx.fillStyle=rgba(s.c,night*.28*tw);ctx.fillRect(s.x-s.r*3.2,s.y-.4,s.r*6.4,.8);ctx.fillRect(s.x-.4,s.y-s.r*3.2,.8,s.r*6.4)}}
  if(night>.5&&!reduce){nextShoot-=1/30;if(nextShoot<0&&shoots.length<3){const big=rnd()<.12;shoots.push({x:W*(.05+rnd()*.9),y:hz*(.03+rnd()*.4),t:0,dur:big?1.7:.55+rnd()*.7,len:(big?230:90+rnd()*130)*U,ang:(rnd()<.5?.28:.5)+rnd()*.35,dir:rnd()<.5?1:-1,big,sp:(big?250:300+rnd()*300)*U});nextShoot=big?25+rnd()*30:2+rnd()*8}}
  for(let i=shoots.length-1;i>=0;i--){const s=shoots[i];s.t+=1/30;const k=s.t/s.dur;if(k>1){shoots.splice(i,1);continue}
   const d=s.sp*s.t,dx=Math.cos(s.ang)*s.dir,dy=Math.sin(s.ang),x=s.x+dx*d,y=s.y+dy*d,fade=Math.sin(Math.PI*Math.min(1,k*1.12));
   const gr=ctx.createLinearGradient(x,y,x-dx*s.len,y-dy*s.len);gr.addColorStop(0,rgba(L?[80,100,140]:(s.big?[255,236,190]:[255,250,232]),fade));gr.addColorStop(.3,rgba(L?[80,100,140]:[200,220,255],fade*.4));gr.addColorStop(1,'rgba(255,255,255,0)');
   ctx.strokeStyle=gr;ctx.lineWidth=s.big?2.2:1.3;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-dx*s.len,y-dy*s.len);ctx.stroke();
   if(s.big){const g2=ctx.createRadialGradient(x,y,0,x,y,10*U+4);g2.addColorStop(0,'rgba(255,240,200,'+fade*.8+')');g2.addColorStop(1,'rgba(255,240,200,0)');ctx.fillStyle=g2;ctx.beginPath();ctx.arc(x,y,10*U+4,0,7);ctx.fill()}}
  if(!reduce&&night>.6){nextSat-=1/30;if(!sat&&nextSat<0){sat={x:rnd()<.5?-5:W+5,y:hz*(.1+rnd()*.5)};sat.v=(sat.x<0?1:-1)*(22+rnd()*20)*U;nextSat=35+rnd()*60}}
  if(sat){sat.x+=sat.v/30;if(sat.x<-10||sat.x>W+10)sat=null;else{ctx.fillStyle=rgba([255,255,240],night*.85*(.6+.4*Math.sin(t*3+sat.x*.05)));ctx.fillRect(sat.x,sat.y,1.8,1.8)}}
  if(!reduce&&night>.5){nextLan-=1/30;if(nextLan<0&&lanterns.length<4){lanterns.push({x:W*(.1+rnd()*.8),y:hz-2,v:7+rnd()*7,p:rnd()*6.3,s:(3+rnd()*2.4)*U});nextLan=14+rnd()*35}}
  for(let i=lanterns.length-1;i>=0;i--){const l=lanterns[i];l.y-=l.v/30*U;l.x+=Math.sin(t*.6+l.p)*.25;if(l.y<hz*.12){lanterns.splice(i,1);continue}const a=night*sstep(0,.15,(hz-l.y)/hz)*(1-sstep(.7,.92,(hz-l.y)/hz))*(.75+.25*Math.sin(t*7+l.p));
   const lg=ctx.createRadialGradient(l.x,l.y,0,l.x,l.y,l.s*4);lg.addColorStop(0,'rgba(255,196,110,'+.7*a+')');lg.addColorStop(1,'rgba(255,170,80,0)');ctx.fillStyle=lg;ctx.beginPath();ctx.arc(l.x,l.y,l.s*4,0,7);ctx.fill();ctx.fillStyle='rgba(255,226,160,'+a+')';ctx.fillRect(l.x-l.s*.4,l.y-l.s*.55,l.s*.8,l.s*1.1)}
 }
 /* soleil, lune */
 const sun=bodyPos(h,SR,SS);let tm=(12+24*PH)%24;const mn=bodyPos(h,tm-6.2,tm+6.2)||bodyPos(h+24,tm-6.2,tm+6.2)||bodyPos(h-24,tm-6.2,tm+6.2);
 if(mn){const vis=sstep(0,.12,mn.alt)*(L?(.55+.45*night):(.35+.65*night))*behindText(mn.y,clamp(25*U,18,29));
  ctx.globalAlpha=vis;drawMoon(ctx,mn.x,mn.y,clamp(25*U,18,29),PH,.35+night*.65,L?(night>.5?[250,244,226]:[255,255,255]):[246,238,214],L?[120,140,175]:[20,40,72]);ctx.globalAlpha=1}
 let sunLow=0;
 if(sun){sunLow=1-sun.alt;const a=sstep(0,.04,sun.alt)*behindText(sun.y,clamp(24*U,17,28));ctx.globalAlpha=a;drawSun(ctx,sun.x,sun.y,clamp(24*U,17,28),clamp(sunLow*1.2,0,1),t);ctx.globalAlpha=1;
  /* lueur d'horizon */ const gl=ctx.createRadialGradient(sun.x,hz,0,sun.x,hz,W*.55);const wc=mixc(S.hor,[255,190,110],.6);gl.addColorStop(0,rgba(wc,.38*Math.pow(sunLow,1.5)*(L?.8:1)));gl.addColorStop(1,rgba(wc,0));ctx.fillStyle=gl;ctx.fillRect(0,hz-W*.55,W,W*.55)}
 /* nuages */
 for(const cl of clouds){const x=((cl.x+t*cl.v*(reduce?0:1))%1.3-.15)*W,y=cl.y*hz,s=cl.s*U;
  const col=L?mixc(S.hor,[255,255,255],.75):mixc(S.mid,S.hor,.55).map(v=>Math.min(255,v*1.28+8));const al=(L?.62:.30)*(.35+.65*day)+(night>.5?.07:0);
  for(const o of cl.o.slice(0,cl.n)){const cx=x+o[0]*190*s,cy=y+o[1]*26*s,rx=(55+60*o[2])*s,ry=rx*.17;
   ctx.save();ctx.translate(cx,cy);ctx.scale(1,ry/rx);const gr=ctx.createRadialGradient(0,0,0,0,0,rx);gr.addColorStop(0,rgba(col,al));gr.addColorStop(1,rgba(col,0));ctx.fillStyle=gr;ctx.beginPath();ctx.arc(0,0,rx,0,7);ctx.fill();ctx.restore()}}
 /* oiseaux (jour seulement) */
 const birdCol=L?'rgba(28,48,78,.78)':'rgba(236,240,244,.82)';const dv=sstep(.5,.9,day)*(sun?1:0);
 if(!reduce){nextFlock-=1/30;if(nextFlock<0&&dv>.8&&birds.length<9){flock(false);nextFlock=14+rnd()*34}
  birds.forEach(b=>{b.x+=b.v/30});birds=birds.filter(b=>b.x>-120&&b.x<W+120)}
 if(dv>.05){ctx.globalAlpha=dv;birds.forEach(b=>drawBird(ctx,b,t,birdCol));ctx.globalAlpha=1}
 /* îles lointaines + palmiers */
 const ink=L?mixc(S.hor,[70,92,128],.55):mixc(S.hor,[3,9,20],.78);
 ctx.fillStyle=rgba(ink,L?.55:.9);ctx.beginPath();ctx.moveTo(0,hz);ridge.forEach((v,i)=>ctx.lineTo(i*6,hz-v));ctx.lineTo(W+12,hz);ctx.closePath();ctx.fill();
 const palm=(px,py,s,lean)=>{ctx.strokeStyle=rgba(ink,L?.8:1);ctx.lineWidth=Math.max(1.2,1.8*s/10);ctx.lineCap='round';ctx.beginPath();ctx.moveTo(px,py);ctx.quadraticCurveTo(px+lean*.4*s,py-s*.5,px+lean*s,py-s);ctx.stroke();
  const tx=px+lean*s,ty=py-s;for(let i=0;i<7;i++){const a=-Math.PI+i/6*Math.PI,sw=Math.sin(t*.8+i)*.05;ctx.beginPath();ctx.moveTo(tx,ty);ctx.quadraticCurveTo(tx+Math.cos(a)*s*.35,ty+Math.sin(a)*s*.35-s*.18,tx+Math.cos(a+sw)*s*.62,ty+Math.sin(a+sw)*s*.3+s*.1);ctx.stroke()}};
 const ri=Math.min(ridge.length-1,Math.floor(W*.88/6));[[.84,26,.18],[.885,34,-.1],[.93,22,.22]].forEach(p=>{const idx=Math.floor(W*p[0]/6);palm(W*p[0],hz-(ridge[idx]||0)+1,p[1]*U,p[2])});
 /* oasis : palmiers supplémentaires et tentes éclairées (IMG_6861) */
 [[.80,17,-.2],[.955,20,.15]].forEach(p=>{const idx=Math.floor(W*p[0]/6);palm(W*p[0],hz-(ridge[idx]||0)+1,p[1]*U,p[2])});
 if(night>.25){const gl=night*(.65+.35*Math.sin(t*1.7));[[.905,6],[.918,5]].forEach(p=>{const px=W*p[0],idx=Math.floor(px/6),py=hz-(ridge[idx]||0)+1,s=p[1]*U;
  const g2=ctx.createRadialGradient(px,py-s*.5,0,px,py-s*.5,s*5);g2.addColorStop(0,'rgba(243,200,110,'+(.55*gl)+')');g2.addColorStop(1,'rgba(243,200,110,0)');ctx.fillStyle=g2;ctx.beginPath();ctx.arc(px,py-s*.5,s*5,0,7);ctx.fill();
  ctx.fillStyle=rgba(ink,1);ctx.beginPath();ctx.moveTo(px-s,py);ctx.lineTo(px,py-s*1.05);ctx.lineTo(px+s,py);ctx.closePath();ctx.fill();
  ctx.fillStyle='rgba(255,214,130,'+(.85*gl)+')';ctx.fillRect(px-s*.16,py-s*.5,s*.32,s*.5)})}
 /* caravane qui longe la dune de gauche, sous une étoile (IMG_6862) */
 {const cs=clamp(24*U,13,26),gap=cs*.95,n=5,span=gap*n,x1=W*.34,x0=-span-gap,per=(x1-x0)/(7*U+2),pp=Q.has('car')?parseFloat(Q.get('car')):reduce?.35:((t/per)%1.25);const hd=x0+(x1-x0)*Math.min(pp,1.0);
  const colC=L?rgba(mixc(S.hor,[30,44,70],.85),.92):rgba(mixc(S.hor,[2,6,14],.9),1);
  for(let i=0;i<n;i++){const x=hd-i*gap,idx=Math.max(0,Math.min(ridge.length-1,Math.floor(x/6)));if(x<-cs||x>x1)continue;
   const rh=ridge[idx]||0,al=clamp(rh/(5*U),0,1)*sstep(-cs,cs*.5,x);if(al<.04)continue;
   ctx.globalAlpha=al;const ph=t*3.2+i*.9;const yy=hz-rh+1+Math.abs(Math.sin(ph))*0;
   i===0?walker(ctx,x,yy,cs*.95,ph,colC):camel(ctx,x,yy,cs,ph,colC)}ctx.globalAlpha=1;
  if(night>.35&&!L||night>.6){const sx=W*.2,sy=hz*.42,k=.7+.3*Math.sin(t*1.3),a=night*k;
   const g3=ctx.createRadialGradient(sx,sy,0,sx,sy,26*U+10);g3.addColorStop(0,'rgba(255,244,205,'+(.7*a)+')');g3.addColorStop(1,'rgba(255,244,205,0)');ctx.fillStyle=g3;ctx.beginPath();ctx.arc(sx,sy,26*U+10,0,7);ctx.fill();
   ctx.fillStyle='rgba(255,250,230,'+a+')';ctx.beginPath();ctx.arc(sx,sy,2.2,0,7);ctx.fill();ctx.fillRect(sx-9*U-3,sy-.4,(18*U+6),.8);ctx.fillRect(sx-.4,sy-9*U-3,.8,(18*U+6))}}
 ctx.restore();
 /* mer */
 const seaTop=mixc(S.hor,L?[132,166,196]:[8,22,42],L?.45:.62),seaBot=L?mixc(S.mid,[96,132,168],.55):mixc(S.top,[4,12,26],.55);
 g=ctx.createLinearGradient(0,hz,0,H);g.addColorStop(0,rgba(seaTop,1));g.addColorStop(1,rgba(seaBot,1));ctx.fillStyle=g;ctx.fillRect(0,hz,W,seaH+1);
 /* reflets du soleil / de la lune (colonne de paillettes) */
 const glintC={};const glint=col=>{const k=col.join();if(glintC[k])return glintC[k];const c=document.createElement('canvas');c.width=64;c.height=2;const x=c.getContext('2d'),g=x.createLinearGradient(0,0,64,0);g.addColorStop(0,rgba(col,0));g.addColorStop(.5,rgba(col,1));g.addColorStop(1,rgba(col,0));x.fillStyle=g;x.fillRect(0,0,64,2);return glintC[k]=c};
 const refl=(x,col,str,rb)=>{if(str<.03)return;const sp=glint(col);ctx.save();
  const gg=ctx.createLinearGradient(0,hz,0,hz+seaH);gg.addColorStop(0,rgba(col,.34*str));gg.addColorStop(.6,rgba(col,.1*str));gg.addColorStop(1,rgba(col,0));ctx.fillStyle=gg;ctx.beginPath();ctx.ellipse(x,hz,Math.max(10,rb*1.1),seaH*.98,0,0,Math.PI);ctx.fill();
  for(let y=hz+1;y<hz+seaH-1;y+=1.7){const d=(y-hz)/seaH,w=rb*(1+d*1.5)+d*d*64*U,off=(Math.sin(y*.11+t*1.4)*(1.5+d*13)+Math.sin(y*.37-t*2.3)*(1+d*5))*U,nz=Math.abs(Math.sin(y*.83+t*2.1)*Math.sin(y*.21-t*.9+1.3)),a=Math.min(.9,str*(1-d*.82)*(.14+1.25*nz*nz)),wv=w*(.3+.7*nz);
   if(a<.02)continue;ctx.globalAlpha=a;ctx.drawImage(sp,x+off-wv/2,y,wv,1.3+d*1.3)}
  ctx.restore()};
 if(sun)refl(sun.x,mixc([255,222,150],[245,160,80],sunLow),sstep(0,.05,sun.alt)*(.55+.45*sunLow),clamp(24*U,17,28));
 if(mn&&PH>.08&&PH<.92)refl(mn.x,L?[255,255,255]:[246,238,214],sstep(0,.12,mn.alt)*night*(.25+.75*Math.sin(Math.PI*PH)),clamp(25*U,18,29));
/* poissons qui sautent : cercles qui s'élargissent */
 if(!reduce){nextSplash-=1/30;if(nextSplash<0&&splashes.length<4){splashes.push({x:W*(.08+rnd()*.84),y:hz+seaH*(.2+rnd()*.7),t:0});nextSplash=3+rnd()*9}}
 for(let i=splashes.length-1;i>=0;i--){const s=splashes[i];s.t+=1/30;if(s.t>2.2){splashes.splice(i,1);continue}const k=s.t/2.2,dd=(s.y-hz)/seaH;ctx.strokeStyle=rgba(L?[255,255,255]:[210,228,246],.55*(1-k)*(.5+dd*.5));ctx.lineWidth=1;
  for(let j=0;j<3;j++){const kk=Math.max(0,k-j*.12);if(!kk)continue;const rx=(4+kk*46*(.5+dd))*U;ctx.beginPath();ctx.ellipse(s.x,s.y,rx,rx*.22,0,0,7);ctx.stroke()}
  if(s.t<.5){ctx.fillStyle=rgba(L?[255,255,255]:[225,238,250],.8*(1-s.t*2));for(let j=0;j<5;j++){const a=-Math.PI*(.15+j*.17),d=(6+s.t*30)*U;ctx.fillRect(s.x+Math.cos(a)*d*.8,s.y+Math.sin(a)*d-s.t*10*U*(1-s.t),1.5,1.5)}}}
 /* lignes de houle gravées */
 const N=Math.round(clamp(seaH/5.2,34,56));const lineCol=L?[34,66,112]:[190,214,236],gold=[201,164,92];
 for(let i=0;i<N;i++){const d=Math.pow((i+1)/N,1.75),y=hz+3+d*(seaH-4),A=(.35+2.8*d)*U,k=(.018-.011*d)/U,sp=.5+1.6*d;
  ctx.beginPath();for(let x=-8;x<=W+8;x+=9){const yy=y+A*Math.sin(x*k+t*sp+i*1.7)+A*.5*Math.sin(x*k*2.3-t*sp*.7+i);x===-8?ctx.moveTo(x,yy):ctx.lineTo(x,yy)}
  ctx.strokeStyle=rgba(i%7===3?gold:lineCol,(.07+.22*d)*(L?.9:(.55+.45*day)));ctx.lineWidth=.55+d*1.1;ctx.stroke()}
 /* bateaux */
 const lampOn=night>.3;
 if(!reduce)for(const b of boats){b.x+=b.dir*b.v/30}
 const gone=boats.filter(b=>b.x<-BT[b.t].L*b.sc*1.3||b.x>W+BT[b.t].L*b.sc*1.3);if(gone.length){boats=boats.filter(b=>!gone.includes(b));spawnT=setTimeout(()=>{if(!dead)spawn(false)},2500+rnd()*8000)}
 boats.slice().sort((a,b)=>a.d-b.d).forEach(b=>{const T=BT[b.t];const fill=L?mixc(S.hor,[22,40,68],.82):mixc(S.hor,[2,8,18],.84),gl=[201,164,92];
  const bob=Math.sin(t*.9+b.ph)*.022,hv=Math.sin(t*1.3+b.ph)*1.1*b.sc;
  // reflet
  ctx.save();ctx.translate(b.x,b.y+hv*.5);ctx.scale(b.dir*b.sc,-b.sc*.9);ctx.rotate(-bob);ctx.globalAlpha=L?.22:.26;T.draw(ctx,rgba(fill,1),rgba(gl,.6));ctx.restore();
  ctx.save();ctx.globalAlpha=1;for(let r=0;r<7;r++){const yy=b.y+2+r*3.4*b.sc+Math.sin(t*1.5+r)*.8;ctx.fillStyle=rgba(seaTop,.55);ctx.fillRect(b.x-T.L*b.sc*.7,yy,T.L*b.sc*1.4,1.2+r*.1)}ctx.restore();
  // sillage calligraphique doré
  ctx.save();ctx.strokeStyle=rgba(gl,.35);ctx.lineWidth=.9;for(const o of[-1,1]){ctx.beginPath();const x0=b.x-b.dir*T.L*b.sc*.45;ctx.moveTo(x0,b.y+1.5*b.sc);ctx.quadraticCurveTo(x0-b.dir*30*b.sc,b.y+(3+o*2.2)*b.sc,x0-b.dir*(70+20*b.d)*b.sc,b.y+(2.4+o*3.2)*b.sc);ctx.stroke()}ctx.restore();
  // bateau
  ctx.save();ctx.translate(b.x,b.y+hv);ctx.scale(b.dir*b.sc,b.sc);ctx.rotate(bob);const info=T.draw(ctx,rgba(fill,1),rgba(gl,L?.95:.8));
  if(lampOn&&info&&info.lamp){const la=sstep(.3,.7,night);const lg=ctx.createRadialGradient(info.lamp[0],info.lamp[1],0,info.lamp[0],info.lamp[1],14);lg.addColorStop(0,'rgba(255,214,130,'+(.85*la)+')');lg.addColorStop(1,'rgba(255,214,130,0)');ctx.fillStyle=lg;ctx.beginPath();ctx.arc(info.lamp[0],info.lamp[1],14,0,7);ctx.fill();ctx.fillStyle='rgba(255,236,190,'+la+')';ctx.beginPath();ctx.arc(info.lamp[0],info.lamp[1],1.6,0,7);ctx.fill()}
  ctx.restore()});
 /* voile de brume à l'horizon */
 const hg=ctx.createLinearGradient(0,hz-26*U,0,hz+30*U);hg.addColorStop(0,rgba(S.hor,0));hg.addColorStop(.5,rgba(S.hor,L?.38:.22));hg.addColorStop(1,rgba(S.hor,0));ctx.fillStyle=hg;ctx.fillRect(0,hz-26*U,W,56*U);
}
/* ---------- boucle ---------- */
let running=false,last=0,vis=true;
let dead=false,ro,io,mo,rIv,spawnT;
function kill(){removeEventListener('scroll',parQ);dead=true;running=false;try{ro.disconnect();io.disconnect();mo.disconnect()}catch(e){}document.removeEventListener('visibilitychange',onVis);clearInterval(rIv);clearTimeout(spawnT);if(cv.parentNode)cv.remove()}
const onVis=()=>{if(host.isConnected)document.hidden?stop():start();else kill()};
function loop(now){if(!running)return;if(dead||!host.isConnected){kill();return}requestAnimationFrame(loop);if(now-last<33)return;last=now;frame(now)}
function start(){if(dead||reduce||running||!vis||document.hidden)return;running=true;requestAnimationFrame(loop)}
function stop(){running=false}
window.__btHeroStop=kill;
size();lastW=host.clientWidth;lastVH=host.clientHeight;initBoats();birds=[];seed=5;flock(true);nextFlock=8;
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
