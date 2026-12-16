/* LAVIS — habillage « encre au lavis » commun aux scènes (hero-scene et desert-scene).
   Papier crème / bleu nuit, grain de papier tiré des deux peintures de référence, lavis à bords irréguliers,
   silhouettes au pinceau, lune en feuille d'or, révélation « l'encre se répand ». Aucune logique de scène ici. */
(function(){
if(window.LAVIS)return;
var me=document.currentScript, base=me&&me.src?me.src.replace(/[^\/]*(\?.*)?$/,''):'';
var Q=new URLSearchParams(location.search);
var reduce=matchMedia('(prefers-reduced-motion: reduce)').matches||Q.get('static')==='1';
var MOB=matchMedia('(max-width:760px)').matches||matchMedia('(hover:none)').matches;
function mul(a){return function(){a|=0;a=a+0x6D2B79F5|0;var t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function isLight(){return document.documentElement.dataset.theme==='light'}
var clamp=function(v,a,b){return Math.max(a,Math.min(b,v))};
var rgba=function(c,a){return'rgba('+(c[0]|0)+','+(c[1]|0)+','+(c[2]|0)+','+clamp(a,0,1)+')'};
var mixc=function(a,b,t){return[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]};
function lum(c){return .3*c[0]+.59*c[1]+.11*c[2]}

/* ---------- palettes papier / encre (relevées sur les peintures) ---------- */
var PAPER={light:[237,230,218],dark:[10,29,55]};
var INK={light:[27,45,70],dark:[214,224,232]};      /* encre principale : bleu nuit sur crème, blanc d'écume sur bleu nuit */
var INKM={light:[70,92,122],dark:[150,172,196]};    /* encre diluée */
var GOLD=[201,164,92],GOLDHI=[240,214,146],GOLDLO=[150,112,52];

/* ---------- grain de papier (textures tuilables synthétisées depuis les peintures) ---------- */
var grains={},pats={};
['clair','nuit'].forEach(function(k){var im=new Image();im.onload=function(){grains[k]=im;pats={};window.__lavisGrainReady=true};im.src='assets/img/lavis/grain-'+k+'.webp'});
function grainPattern(ctx,L){var k=L?'clair':'nuit';if(!grains[k])return null;if(!pats[k])pats[k]=ctx.createPattern(grains[k],'repeat');return pats[k]}

/* ---------- formes de lavis : blob irrégulier, bords de flaque, traces de pinceau sec ---------- */
var blobCache={};
function blobPath(seed,rough){var key=seed+'|'+rough;if(blobCache[key])return blobCache[key];
 var r=mul(seed*7919+3),p=new Path2D(),n=56,ph=[];for(var j=0;j<6;j++)ph.push(r()*6.28);
 for(var i=0;i<=n;i++){var a=i/n*Math.PI*2;
  var rr=1+rough*(.16*Math.sin(3*a+ph[0])+.11*Math.sin(5*a+ph[1])+.07*Math.sin(8*a+ph[2])+.045*Math.sin(13*a+ph[3])+.03*Math.sin(21*a+ph[4])+.02*Math.sin(34*a+ph[5]));
  var x=Math.cos(a)*rr,y=Math.sin(a)*rr;i?p.lineTo(x,y):p.moveTo(x,y)}
 p.closePath();blobCache[key]=p;return p}
/* un lavis : 3 passes (auréole diluée, corps, cœur) + liseré de pigment au bord */
function wash(c,x,y,rx,ry,rot,col,a,seed,o){o=o||{};var rough=o.rough==null?1:o.rough;
 c.save();c.translate(x,y);c.rotate(rot||0);
 var p=blobPath(seed,rough);
 c.save();c.scale(rx*1.08,ry*1.08);c.fillStyle=rgba(col,a*.28);c.fill(p);c.restore();
 c.save();c.scale(rx,ry);c.fillStyle=rgba(col,a*.62);c.fill(p);c.restore();
 c.save();c.scale(rx*.8,ry*.78);c.rotate(.3);c.fillStyle=rgba(col,a*.45);c.fill(blobPath(seed+11,rough));c.restore();
 if(o.rim!==false){c.save();c.scale(rx*1.02,ry*1.02);c.strokeStyle=rgba(col,a*.55);c.lineWidth=(o.rimW||1.2)/Math.max(1,Math.sqrt(rx*ry));c.stroke(p);c.restore()}
 if(o.dry){ /* touches de pinceau sec qui s'échappent du lavis */
  var r=mul(seed*31+7);c.strokeStyle=rgba(col,a*.5);c.lineCap='round';
  for(var k=0;k<o.dry;k++){var an=r()*6.28,d=.9+r()*.25,len=(.25+r()*.45),sx=Math.cos(an)*rx*d,sy=Math.sin(an)*ry*d;
   c.lineWidth=.6+r()*1.6;c.beginPath();c.moveTo(sx,sy);c.quadraticCurveTo(sx+Math.cos(an+.4)*rx*len*.5,sy+Math.sin(an+.4)*ry*len*.5,sx+Math.cos(an)*rx*len,sy+Math.sin(an)*ry*len);c.stroke()}}
 c.restore()}
/* coup de pinceau : trait effilé, légèrement irrégulier */
function stroke(c,x0,y0,x1,y1,w,col,a,seed){var r=mul((seed||1)*977),dx=x1-x0,dy=y1-y0,L=Math.hypot(dx,dy)||1,nx=-dy/L,ny=dx/L;
 var n=10,top=[],bot=[];for(var i=0;i<=n;i++){var t=i/n,cx=x0+dx*t,cy=y0+dy*t,ww=w*(Math.sin(Math.PI*Math.min(1,t*1.15))**.7)*(.75+.5*r())*.5+(i===n?0:0);
  top.push([cx+nx*ww,cy+ny*ww]);bot.push([cx-nx*ww,cy-ny*ww])}
 c.fillStyle=rgba(col,a);c.beginPath();c.moveTo(top[0][0],top[0][1]);top.forEach(function(p){c.lineTo(p[0],p[1])});for(var k=bot.length-1;k>=0;k--)c.lineTo(bot[k][0],bot[k][1]);c.closePath();c.fill()}

/* ---------- fond papier + lavis de ciel (mis en cache, recalculé seulement quand la lumière change) ---------- */
var skyCache=new WeakMap();
function skyLayer(cv,W,H,dpr,L,sky,night,day,warm,t,opt){
 opt=opt||{};var key=skyCache.get(cv);
 var q=Math.round(night*24)+'|'+Math.round(warm*12)+'|'+(L?1:0)+'|'+W+'x'+H+'|'+dpr;
 var drift=MOB?0:1;
 if(key&&key.q===q){return key}
 var c=document.createElement('canvas');c.width=Math.round(W*dpr);c.height=Math.round(H*dpr);var g=c.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);
 var paper=PAPER[L?'light':'dark'],ink=INK[L?'light':'dark'],inkm=INKM[L?'light':'dark'];
 /* le papier prend une pointe de la couleur du ciel d'origine (aube, couchant) pour garder le cycle lisible */
 var tint=sky?mixc(paper,sky,L?.10:.22):paper;
 g.fillStyle=rgba(tint,1);g.fillRect(0,0,W,H);
 var U=clamp(Math.min(W,H)/720,.5,1.4);
 var hz=opt.hz||H*.62;
 /* masse d'encre en haut à droite, comme sur les peintures */
 var dens=L?(.34+.30*night):(.30+.34*night);
 var dark=L?ink:mixc(paper,[2,8,20],.55);
 var pale=L?inkm:ink;
 /* jour : lavis bleu pâle léger ; nuit : masse plus dense */
 var cloudCol=L?mixc(inkm,[120,140,165],day*.5):mixc(pale,[150,170,195],.3);
 if(warm>.05){cloudCol=mixc(cloudCol,L?[150,110,70]:[214,170,110],warm*.45)}
 var R=mul(5),blobs=[];
 /* grande masse sombre en haut à droite */
 blobs.push([.93,-.02,.46,.40,dark,dens*1.05,1,{dry:MOB?0:7}]);
 blobs.push([.76,.10,.30,.26,dark,dens*.8,2,{dry:MOB?0:5}]);
 blobs.push([1.02,.30,.26,.30,dark,dens*.75,3,{}]);
 /* nuages clairs (encre diluée côté clair / blanc côté nuit) au centre droit */
 blobs.push([.62,.16,.26,.16,cloudCol,(L?.30:.46)*(.55+.45*day+.3*night),4,{dry:MOB?0:6,rough:1.3}]);
 blobs.push([.50,.30,.20,.12,cloudCol,(L?.24:.36)*(.55+.45*day+.3*night),5,{rough:1.3}]);
 blobs.push([.80,.40,.22,.12,cloudCol,(L?.22:.40),6,{rough:1.2}]);
 blobs.push([.40,.08,.18,.10,cloudCol,(L?.16:.26),7,{rough:1.4}]);
 /* éclaboussures */
 var nS=MOB?10:22;for(var s=0;s<nS;s++){var bx=.45+R()*.6,by=R()*.5,sz=.006+R()*.018;blobs.push([bx,by,sz*1.4,sz,R()<.5?dark:cloudCol,.25+R()*.35,20+s,{rim:false,rough:1.6}])}
 blobs.forEach(function(b){wash(g,b[0]*W,b[1]*H,b[2]*W,b[3]*H,(b[6]%3)*.4,b[4],b[5],b[6],b[7])});
 /* gauche : papier nu, juste quelques fibres et un voile très léger */
 wash(g,.08*W,.18*H,.22*W,.18*H,.2,cloudCol,L?.05:.07,31,{rim:false,rough:1.5});
 var out={q:q,c:c,blobs:blobs};skyCache.set(cv,out);return out}
function drawSky(ctx,cv,W,H,dpr,L,sky,night,day,warm,t,opt){
 var k=skyLayer(cv,W,H,dpr,L,sky,night,day,warm,t,opt);
 if(MOB||reduce){ctx.drawImage(k.c,0,0,W,H);return}
 /* respiration lente des lavis : très léger zoom + dérive */
 var s=1.012+.008*Math.sin(t*.05),dx=Math.sin(t*.037)*W*.006,dy=Math.cos(t*.029)*H*.004;
 ctx.save();ctx.translate(W*.7+dx,H*.2+dy);ctx.scale(s,s);ctx.translate(-W*.7,-H*.2);ctx.drawImage(k.c,0,0,W,H);ctx.restore()}

/* ---------- grain par-dessus toute la scène ---------- */
function grain(ctx,W,H,L,a){var p=grainPattern(ctx,L);if(!p)return;ctx.save();ctx.globalCompositeOperation=L?'multiply':'overlay';ctx.globalAlpha=a==null?(L?.55:.5):a;ctx.fillStyle=p;ctx.fillRect(0,0,W,H);ctx.restore()}

/* ---------- lune en feuille d'or, vraie phase conservée ---------- */
function moon(c,x,y,r,phi,glow,t,L){
 c.save();
 /* halo discret en lavis doré, pas de néon */
 if(glow>0){wash(c,x,y,r*2.6,r*2.4,.4,GOLD,(.10+.10*glow)*(L?.8:1),41,{rim:false,rough:1.2})}
 c.translate(x,y);c.beginPath();c.arc(0,0,r,0,7);c.fillStyle=rgba(L?[120,130,150]:[30,50,80],.28);c.fill();
 var ph=phi<.5?phi:1-phi,k=Math.cos(2*Math.PI*ph);if(phi>=.5)c.scale(-1,1);
 c.beginPath();c.moveTo(0,-r);c.arc(0,0,r,-Math.PI/2,Math.PI/2,false);for(var i=0;i<=30;i++){var tt=i/30*Math.PI;c.lineTo(k*r*Math.sin(tt),r*Math.cos(tt))}
 c.closePath();c.save();c.clip();
 var g=c.createLinearGradient(-r,-r,r,r);g.addColorStop(0,'#E9CE8C');g.addColorStop(.45,'#C9A45C');g.addColorStop(1,'#A8843F');c.fillStyle=g;c.fillRect(-r,-r,2*r,2*r);
 /* feuille d'or : éclats irréguliers */
 var rr=mul(9);for(var j=0;j<26;j++){var fx=(rr()-.5)*2*r,fy=(rr()-.5)*2*r,fs=r*(.06+rr()*.16);c.fillStyle=rr()<.5?'rgba(255,236,180,'+(.12+rr()*.22)+')':'rgba(120,84,30,'+(.08+rr()*.16)+')';c.beginPath();c.ellipse(fx,fy,fs,fs*(.4+rr()*.6),rr()*3,0,7);c.fill()}
 /* reflet qui balaie lentement */
 if(!reduce&&!MOB){var sw=((t||0)*.08)%1.6-.3,sx=-r+sw*2*r;var sg=c.createLinearGradient(sx-r*.35,0,sx+r*.35,0);sg.addColorStop(0,'rgba(255,246,214,0)');sg.addColorStop(.5,'rgba(255,246,214,.55)');sg.addColorStop(1,'rgba(255,246,214,0)');c.fillStyle=sg;c.fillRect(-r,-r,2*r,2*r)}
 c.restore();
 /* bord au pinceau */
 c.strokeStyle='rgba(120,86,34,.55)';c.lineWidth=Math.max(.8,r*.05);c.stroke();
 c.restore()}
/* soleil en lavis d'or, sans halo néon */
function sun(c,x,y,r,low,t,L){var warm=mixc([226,184,104],[214,140,70],low);
 wash(c,x,y,r*2.3,r*2.2,.2,warm,.16+.12*low,43,{rim:false});
 wash(c,x,y,r*1.02,r*.98,1.1,warm,.92,44,{rim:true,rimW:1.4,rough:.7});
 c.save();c.translate(x,y);c.strokeStyle=rgba(GOLDLO,.6);c.lineWidth=1;c.beginPath();c.arc(0,0,r*1.0,0,7);c.stroke();c.restore()}

/* ---------- étoile filante : coup de pinceau rapide ---------- */
function shootingStar(c,x,y,k,len,col){var a=Math.sin(Math.PI*Math.min(1,k*1.1));
 var tx=x-len,ty=y-len*.4;
 stroke(c,tx,ty,x,y,2.4,col,.85*a,3);
 c.fillStyle=rgba(col,.9*a);c.beginPath();c.arc(x,y,1.8,0,7);c.fill();
 /* éclaboussures derrière la tête */
 var r=mul(Math.floor(k*20)+2);for(var i=0;i<4;i++){var d=(.15+r()*.6)*len;c.fillStyle=rgba(col,.5*a*(1-d/len));c.beginPath();c.arc(x-d+(r()-.5)*4,y-d*.4+(r()-.5)*5,.5+r()*.8,0,7);c.fill()}}

/* ---------- silhouettes au pinceau ---------- */
/* chameau de profil, pattes animées comme l'original */
function camel(c,x,y,s,ph,col,load){c.save();c.translate(x,y);c.fillStyle=col;c.strokeStyle=col;c.lineCap='round';c.lineJoin='round';
 var sw=Math.sin(ph)*.075*s,sw2=Math.sin(ph+Math.PI)*.075*s;
 /* pattes : traits de pinceau */
 c.lineWidth=Math.max(1,s*.055);
 [[.22,sw,.0],[.15,sw2,.012],[-.23,sw2,.0],[-.31,sw,.012]].forEach(function(l){c.beginPath();c.moveTo(l[0]*s,-.48*s);c.quadraticCurveTo(l[0]*s+l[1]*.4,-.24*s,l[0]*s+l[1],-l[2]*s);c.stroke()});
 /* corps + bosse : contour irrégulier */
 c.beginPath();c.moveTo(-.42*s,-.60*s);c.quadraticCurveTo(-.36*s,-.72*s,-.22*s,-.70*s);c.quadraticCurveTo(-.17*s,-.88*s,-.06*s,-.87*s);c.quadraticCurveTo(.05*s,-.86*s,.08*s,-.70*s);
 c.quadraticCurveTo(.22*s,-.70*s,.30*s,-.62*s);c.quadraticCurveTo(.38*s,-.56*s,.30*s,-.47*s);c.quadraticCurveTo(.05*s,-.42*s,-.20*s,-.44*s);c.quadraticCurveTo(-.40*s,-.45*s,-.42*s,-.60*s);c.closePath();c.fill();
 if(load){c.beginPath();c.moveTo(-.30*s,-.74*s);c.lineTo(-.24*s,-.95*s);c.lineTo(.06*s,-.93*s);c.lineTo(.12*s,-.72*s);c.closePath();c.fill();
  c.save();c.globalAlpha*=.0;c.restore()}
 /* cou et tête */
 c.lineWidth=Math.max(1.4,s*.095);c.beginPath();c.moveTo(.28*s,-.60*s);c.quadraticCurveTo(.40*s,-.70*s,.46*s,-.86*s);c.quadraticCurveTo(.48*s,-.96*s,.52*s,-1.0*s);c.stroke();
 c.beginPath();c.moveTo(.47*s,-1.03*s);c.quadraticCurveTo(.58*s,-1.06*s,.66*s,-1.0*s);c.quadraticCurveTo(.60*s,-.95*s,.50*s,-.96*s);c.closePath();c.fill();
 /* queue */
 c.lineWidth=Math.max(.8,s*.035);c.beginPath();c.moveTo(-.41*s,-.62*s);c.quadraticCurveTo(-.48*s,-.52*s,-.44*s,-.36*s);c.stroke();
 /* poils secs sous le ventre */
 c.globalAlpha*=.55;c.lineWidth=Math.max(.6,s*.02);for(var i=0;i<4;i++){var bx=(-.3+i*.14)*s;c.beginPath();c.moveTo(bx,-.45*s);c.lineTo(bx+.02*s,-.40*s);c.stroke()}
 c.restore()}
/* bédouin : cape et capuche, vu de dos / profil, jamais de visage */
function bedouin(c,x,y,s,ph,col,dir){c.save();c.translate(x,y);c.fillStyle=col;c.strokeStyle=col;c.lineCap='round';
 var bob=Math.abs(Math.sin(ph))*.014*s;c.translate(0,-bob);var st=Math.sin(ph)*.03*s;
 /* cape ample jusqu'au sol, pan qui flotte */
 c.beginPath();c.moveTo(-.06*s,-.70*s);c.quadraticCurveTo(-.15*s,-.50*s,-.17*s-st,-.02*s);c.quadraticCurveTo(-.19*s,.01*s,-.12*s,0);c.lineTo(.12*s,0);c.quadraticCurveTo(.17*s,-.01*s,.15*s+st*.5,-.06*s);c.quadraticCurveTo(.13*s,-.45*s,.06*s,-.70*s);c.closePath();c.fill();
 /* capuche pointue */
 c.beginPath();c.moveTo(-.075*s,-.68*s);c.quadraticCurveTo(-.09*s,-.84*s,.0*s,-.90*s);c.quadraticCurveTo(.085*s,-.83*s,.075*s,-.68*s);c.quadraticCurveTo(0,-.64*s,-.075*s,-.68*s);c.closePath();c.fill();
 /* pli de cape */
 c.save();c.globalCompositeOperation='destination-out';c.globalAlpha=.35;c.lineWidth=Math.max(.6,s*.018);c.beginPath();c.moveTo(-.01*s,-.62*s);c.quadraticCurveTo(-.03*s,-.3*s,-.04*s,-.02*s);c.stroke();c.restore();
 /* bâton */
 c.lineWidth=Math.max(.9,s*.03);c.beginPath();c.moveTo(.19*s,-.86*s);c.lineTo(.21*s+Math.sin(ph)*.025*s,0);c.stroke();c.restore()}

/* ---------- révélation « l'encre se répand » ---------- */
function reveal(cv){if(reduce||Q.get('reveal')==='0')return;var host=cv.parentElement;if(!host||host.__lavisReveal)return;host.__lavisReveal=1;
 var L=isLight(),W=host.clientWidth,H=host.clientHeight;var sc=MOB?.16:.24;
 var mw=Math.max(8,Math.round(W*sc)),mh=Math.max(8,Math.round(H*sc));
 var nc=document.createElement('canvas');nc.width=mw;nc.height=mh;var ng=nc.getContext('2d');
 /* bruit fractal : somme d'octaves */
 var img=ng.createImageData(mw,mh),acc=new Float32Array(mw*mh),amp=1,tot=0;
 for(var o=0;o<4;o++){var f=3*Math.pow(2.1,o),gw=Math.ceil(f)+2,gh=Math.ceil(f*mh/mw)+2,r=mul(17+o*101),grd=new Float32Array(gw*gh);for(var i=0;i<grd.length;i++)grd[i]=r();
  for(var y=0;y<mh;y++)for(var x=0;x<mw;x++){var gx=x/mw*f,gy=y/mw*f,ix=Math.floor(gx),iy=Math.floor(gy),fx=gx-ix,fy=gy-iy;fx=fx*fx*(3-2*fx);fy=fy*fy*(3-2*fy);
   var v=grd[iy*gw+ix]*(1-fx)*(1-fy)+grd[iy*gw+ix+1]*fx*(1-fy)+grd[(iy+1)*gw+ix]*(1-fx)*fy+grd[(iy+1)*gw+ix+1]*fx*fy;acc[y*mw+x]+=v*amp}
  tot+=amp;amp*=.55}
 var mn=1e9,mx=-1e9;for(i=0;i<acc.length;i++){acc[i]/=tot;if(acc[i]<mn)mn=acc[i];if(acc[i]>mx)mx=acc[i]}
 for(i=0;i<acc.length;i++)acc[i]=(acc[i]-mn)/(mx-mn);
 var ov=document.createElement('canvas');ov.width=W;ov.height=H;ov.style.cssText='position:absolute;left:0;top:0;width:'+W+'px;height:'+H+'px;pointer-events:none;z-index:5';
 host.appendChild(ov);var og=ov.getContext('2d');
 var paper=PAPER[L?'light':'dark'],ink=INK[L?'light':'dark'];
 var t0=performance.now(),DUR=2500,last=-1;
 (function step(now){var k=clamp((now-t0)/DUR,0,1);if(!ov.isConnected)return;
  if(k>=1){ov.remove();return}
  var e=k*k*(3-2*k),thr=-.15+e*1.3,soft=.16;
  if(now-last>20){last=now;
   for(var p=0;p<acc.length;p++){var v=acc[p];var a=clamp((thr-v)/soft+1,0,1); /* a=1 : pas encore révélé */
    var edge=a>0&&a<1?1-Math.abs(a-.5)*2:0;
    var q=p*4;img.data[q]=paper[0]+(ink[0]-paper[0])*edge*.55;img.data[q+1]=paper[1]+(ink[1]-paper[1])*edge*.55;img.data[q+2]=paper[2]+(ink[2]-paper[2])*edge*.55;
    img.data[q+3]=Math.round(255*Math.max(a,edge*.0)*(k>.85?1-(k-.85)/.15:1))}
   ng.putImageData(img,0,0);og.clearRect(0,0,W,H);og.imageSmoothingEnabled=true;og.imageSmoothingQuality='high';og.drawImage(nc,0,0,W,H)}
  requestAnimationFrame(step)})(t0)}

window.LAVIS={MOB:MOB,reduce:reduce,PAPER:PAPER,INK:INK,INKM:INKM,GOLD:GOLD,rgba:rgba,mixc:mixc,wash:wash,stroke:stroke,drawSky:drawSky,grain:grain,moon:moon,sun:sun,shootingStar:shootingStar,camel:camel,bedouin:bedouin,reveal:reveal,isLight:isLight,base:base};
})();

/* BAYT AL-ILM — scène d'accueil vivante (canvas 2D, vectoriel, sans image).
   Cycle jour/nuit réel (heure locale), soleil et lune qui traversent le ciel, vraies phases de lune,
   mer animée, bateaux calligraphiques, oiseaux, nuages. Thèmes clair / sombre. Respecte prefers-reduced-motion.
   Paramètres d'essai : ?h=18.5 (heure), ?vitesse=600 (temps accéléré), ?lune=0.5 (0 nouvelle, 0.5 pleine). */
(function(){
const LV=window.LAVIS;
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
function size(){dpr=Math.min(devicePixelRatio||1,1.5);W=host.clientWidth;VH=host.clientHeight;KH=window.__btTouch||matchMedia('(hover:none)').matches?1:(W<760?1.16:1.22);H=Math.round(VH*KH);cv.width=W*dpr;cv.height=H*dpr;cv.style.width=W+'px';cv.style.height=H+'px';
 seaH=clamp(H*.34,200,300);hz=H-seaH;U=clamp(W/1100,.55,1.15);ctx.setTransform(dpr,0,0,dpr,0,0);buildStars();buildRidge();measureText();par()}
function par(){if(!cv.isConnected)return;const mx=Math.max(0,H-VH),de=document.documentElement,p=Math.min(1,Math.max(0,scrollY/Math.max(1,de.scrollHeight-innerHeight)));cv.style.transform='translate3d(0,'+(-p*mx).toFixed(1)+'px,0)'}
var parT=0;function parQ(){if(!parT)parT=requestAnimationFrame(function(){parT=0;par()})}if(!matchMedia('(hover:none)').matches)addEventListener('scroll',parQ,{passive:true});
let txT=0,txB=0;function measureText(){txT=txB=0;return;const hb=host.getBoundingClientRect(),a=document.querySelector('.hero h1'),b=document.querySelector('.hero .lead');if(a&&b){txT=a.getBoundingClientRect().top-hb.top-26;txB=b.getBoundingClientRect().bottom-hb.top+16}}
const behindText=(y,r)=>txB>txT?1-.95*sstep(0,r*2.2,Math.min(y-(txT-r),(txB+r)-y)):1;
let stars=[];function buildStars(){seed=11;stars=[];const n=Math.round(clamp(W/8,60,190));for(let i=0;i<n;i++)stars.push({x:rnd()*W,y:rnd()*hz*.92,r:.4+rnd()*1.1,p:rnd()*6.3,s:.6+rnd()*1.6,g:rnd()<.12})}
let ridge=[];function buildRidge(){ridge=[];const n=Math.ceil(W/6)+2;for(let i=0;i<n;i++){const x=i*6,u=x/W;
 const edge=u<.5?Math.pow(Math.max(0,((.5-u)*2-.36)/.64),1.25):Math.pow(Math.max(0,Math.abs(u-.5)*2-.55)/.45,1.4);
 const dune=u<.5?(8+7*Math.sin(u*9+.6)+3*Math.sin(u*31+2)+1.5*Math.sin(u*77)):(7+5*Math.sin(u*23+1)+4*Math.sin(u*57+2)+3*Math.sin(u*111));
 const hgt=dune*U*edge*(u>.5?1.5:2.1);ridge.push(Math.max(0,hgt))}}
/* ---------- caravane (silhouettes) et oasis ---------- */
function camel(){return LV.camel.apply(null,arguments)}
function camelOld(c,x,y,s,ph,col){c.save();c.translate(x,y);c.fillStyle=col;c.strokeStyle=col;c.lineCap='round';c.lineJoin='round';
 const sw=Math.sin(ph)*.07*s,sw2=Math.sin(ph+Math.PI)*.07*s;c.lineWidth=Math.max(1,s*.06);
 c.beginPath();c.moveTo(.22*s,-.5*s);c.lineTo(.22*s+sw,0);c.moveTo(.14*s,-.5*s);c.lineTo(.14*s+sw2,0);c.moveTo(-.24*s,-.5*s);c.lineTo(-.24*s+sw2,0);c.moveTo(-.32*s,-.5*s);c.lineTo(-.32*s+sw,0);c.stroke();
 c.beginPath();c.ellipse(-.02*s,-.58*s,.4*s,.15*s,0,0,7);c.fill();
 c.beginPath();c.ellipse(-.08*s,-.76*s,.13*s,.1*s,0,0,7);c.fill();
 c.lineWidth=Math.max(1.4,s*.1);c.beginPath();c.moveTo(.3*s,-.62*s);c.quadraticCurveTo(.46*s,-.74*s,.5*s,-.98*s);c.stroke();
 c.beginPath();c.ellipse(.55*s,-1*s,.1*s,.05*s,.35,0,7);c.fill();
 c.lineWidth=Math.max(.8,s*.04);c.beginPath();c.moveTo(-.4*s,-.62*s);c.quadraticCurveTo(-.46*s,-.5*s,-.43*s,-.38*s);c.stroke();c.restore()}
function walker(){return LV.bedouin.apply(null,arguments)}
function walkerOld(c,x,y,s,ph,col){c.save();c.translate(x,y);c.fillStyle=col;c.strokeStyle=col;c.lineCap='round';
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
let shoot=null,nextShoot=8;
let lastM=-1;
function frame(now){
 const t=(now-t0)/1000,h=nowHours(),th=document.documentElement.dataset.theme==='light'?'light':'dark',L=th==='light';
 const S=skyAt(h,th),night=S.night,day=1-night;
 if(W<760&&(t|0)%4===0&&lastM!==(t|0)){lastM=t|0;measureText()}
 ctx.clearRect(0,0,W,H);
 /* ciel */
 const warm=Math.max(sstep(SR-1.6,SR+.2,h)*(1-sstep(SR+.6,SR+2.4,h)),sstep(SS-2.2,SS-.4,h)*(1-sstep(SS+.2,SS+1.2,h)));
 LV.drawSky(ctx,cv,W,H,dpr,L,S.mid,night,day,warm,t,{hz:hz});
 ctx.save();ctx.beginPath();ctx.rect(0,0,W,hz);ctx.clip();
 /* étoiles */
 if(night>.04){for(const s of stars){const tw=.55+.45*Math.sin(t*s.s+s.p);ctx.fillStyle=L?rgba([60,80,120],night*.55*tw):(s.g?rgba([232,196,120],night*tw):rgba([232,238,242],night*.9*tw));
  ctx.beginPath();ctx.arc(s.x,s.y,s.r,0,7);ctx.fill();if(s.r>1.1&&!L){ctx.fillStyle=rgba([232,238,242],night*.25*tw);ctx.fillRect(s.x-3,s.y-.4,6,.8);ctx.fillRect(s.x-.4,s.y-3,.8,6)}}
  if(night>.7){nextShoot-=1/30;if(!shoot&&nextShoot<0){shoot={x:W*(.2+rnd()*.6),y:hz*(.05+rnd()*.25),t:0};nextShoot=22+rnd()*25}
   if(shoot){shoot.t+=1/30;const k=shoot.t/.9;if(k>1)shoot=null;else{const x=shoot.x+k*180*U,y=shoot.y+k*70*U;LV.shootingStar(ctx,x,y,k,90*U,L?[27,45,70]:[245,238,214])}}}}
 /* soleil, lune */
 const sun=bodyPos(h,SR,SS);let tm=(12+24*PH)%24;const mn=bodyPos(h,tm-6.2,tm+6.2)||bodyPos(h+24,tm-6.2,tm+6.2)||bodyPos(h-24,tm-6.2,tm+6.2);
 if(mn){const vis=sstep(0,.12,mn.alt)*(L?(.55+.45*night):(.35+.65*night))*behindText(mn.y,clamp(20*U,15,24));
  ctx.globalAlpha=vis;LV.moon(ctx,mn.x,mn.y,clamp(20*U,15,24),PH,.35+night*.65,t,L);ctx.globalAlpha=1}
 let sunLow=0;
 if(sun){sunLow=1-sun.alt;const a=sstep(0,.04,sun.alt)*behindText(sun.y,clamp(24*U,17,28));ctx.globalAlpha=a;LV.sun(ctx,sun.x,sun.y,clamp(24*U,17,28),clamp(sunLow*1.2,0,1),t,L);ctx.globalAlpha=1;
  LV.wash(ctx,sun.x,hz,W*.4,hz*.12,0,[222,176,100],.16*Math.pow(sunLow,1.5)*a,63,{rim:false,rough:1.4})}
 /* nuages */
 for(const cl of clouds){const x=((cl.x+t*cl.v*(reduce?0:1))%1.3-.15)*W,y=cl.y*hz,s=cl.s*U;
  const col=L?LV.INKM.light:LV.INKM.dark;const al=((L?.16:.22)*(.35+.65*day)+(night>.5?.05:0));
  for(const o of cl.o.slice(0,Math.min(cl.n,LV.MOB?2:3))){const cx=x+o[0]*190*s,cy=y+o[1]*26*s,rx=(55+60*o[2])*s,ry=rx*.2;
   LV.wash(ctx,cx,cy,rx,ry,o[0]*.3,col,al,70+Math.round(o[2]*10),{rim:false,rough:1.4})}}
 /* oiseaux (jour seulement) */
 const birdCol=L?'rgba(28,48,78,.78)':'rgba(236,240,244,.82)';const dv=sstep(.5,.9,day)*(sun?1:0);
 if(!reduce){nextFlock-=1/30;if(nextFlock<0&&dv>.8&&birds.length<9){flock(false);nextFlock=45+rnd()*50}
  birds.forEach(b=>{b.x+=b.v/30});birds=birds.filter(b=>b.x>-120&&b.x<W+120)}
 if(dv>.05){ctx.globalAlpha=dv;birds.forEach(b=>drawBird(ctx,b,t,birdCol));ctx.globalAlpha=1}
 /* îles lointaines + palmiers */
 const ink=L?[58,78,108]:[4,12,26];
 ctx.fillStyle=rgba(ink,L?.55:.9);ctx.beginPath();ctx.moveTo(0,hz);ridge.forEach((v,i)=>ctx.lineTo(i*6,hz-v));ctx.lineTo(W+12,hz);ctx.closePath();ctx.fill();
 const palm=(px,py,s,lean)=>{ctx.strokeStyle=rgba(ink,L?.8:1);ctx.lineWidth=Math.max(1.2,1.8*s/10);ctx.lineCap='round';ctx.beginPath();ctx.moveTo(px,py);ctx.quadraticCurveTo(px+lean*.4*s,py-s*.5,px+lean*s,py-s);ctx.stroke();
  const tx=px+lean*s,ty=py-s;for(let i=0;i<7;i++){const a=-Math.PI+i/6*Math.PI,sw=Math.sin(t*.8+i)*.05;ctx.beginPath();ctx.moveTo(tx,ty);ctx.quadraticCurveTo(tx+Math.cos(a)*s*.35,ty+Math.sin(a)*s*.35-s*.18,tx+Math.cos(a+sw)*s*.62,ty+Math.sin(a+sw)*s*.3+s*.1);ctx.stroke()}};
 const ri=Math.min(ridge.length-1,Math.floor(W*.88/6));[[.84,26,.18],[.885,34,-.1],[.93,22,.22]].forEach(p=>{const idx=Math.floor(W*p[0]/6);palm(W*p[0],hz-(ridge[idx]||0)+1,p[1]*U,p[2])});
 /* oasis : palmiers supplémentaires et tentes éclairées (IMG_6861) */
 [[.80,17,-.2],[.955,20,.15]].forEach(p=>{const idx=Math.floor(W*p[0]/6);palm(W*p[0],hz-(ridge[idx]||0)+1,p[1]*U,p[2])});
 if(night>.25){const gl=night*(.65+.35*Math.sin(t*1.7));[[.905,6],[.918,5]].forEach(p=>{const px=W*p[0],idx=Math.floor(px/6),py=hz-(ridge[idx]||0)+1,s=p[1]*U;
  LV.wash(ctx,px,py-s*.5,s*4,s*3,.3,[226,170,90],.3*gl,64,{rim:false});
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
   LV.wash(ctx,sx,sy,22*U,20*U,.5,[240,214,146],.25*a,65,{rim:false});
   ctx.fillStyle='rgba(255,250,230,'+a+')';ctx.beginPath();ctx.arc(sx,sy,2.2,0,7);ctx.fill();ctx.fillRect(sx-9*U-3,sy-.4,(18*U+6),.8);ctx.fillRect(sx-.4,sy-9*U-3,.8,(18*U+6))}}
 ctx.restore();
 /* mer */
 const seaTop=L?mixc([206,208,206],[120,140,166],night*.35):mixc([34,56,88],[22,40,68],night*.5),seaBot=L?mixc([150,164,182],[96,116,146],night*.3):mixc([10,24,46],[6,16,34],night*.5);
 ctx.fillStyle=rgba(seaTop,1);ctx.fillRect(0,hz,W,seaH+1);
 LV.wash(ctx,W*.55,hz+seaH*.55,W*.7,seaH*.55,.05,seaBot,L?.55:.7,66,{rim:false,rough:1.3});LV.wash(ctx,W*.2,H,W*.5,seaH*.5,0,seaBot,L?.5:.7,67,{rim:false,rough:1.3});
 LV.wash(ctx,W*.5,hz+2,W*.55,5*U,0,L?LV.INK.light:[200,214,226],L?.18:.22,68,{rim:false,rough:1.6});
 /* reflets du soleil / de la lune (colonne de paillettes) */
 const refl=(x,col,str)=>{if(str<.03)return;ctx.fillStyle=rgba(col,1);for(let i=0;i<70;i++){const d=Math.pow(i/70,1.6),y=hz+2+d*(seaH-4),wd=(8+d*120)*U;const nz=Math.sin(t*(1.1+d)+i*7.3)*.5+.5,ox=Math.sin(t*.6+i*2.1)*(4+d*26)*U;
   ctx.globalAlpha=str*(.1+.5*nz)*(1-d*.55);ctx.fillRect(x+ox-wd/2,y,wd*(.4+nz*.6),1+d*1.6)}ctx.globalAlpha=1};
 if(sun)refl(sun.x,mixc([255,222,150],[245,160,80],sunLow),sstep(0,.05,sun.alt)*(.55+.45*sunLow));
 if(mn&&PH>.08&&PH<.92)refl(mn.x,[226,196,124],sstep(0,.12,mn.alt)*night*(.25+.75*Math.sin(Math.PI*PH)));
 /* lignes de houle gravées */
 const N=Math.round(clamp(seaH/5.2,34,56))*(LV.MOB?.7:1)|0;const lineCol=L?[34,56,90]:[196,214,228],gold=[201,164,92];
 for(let i=0;i<N;i++){const d=Math.pow((i+1)/N,1.75),y=hz+3+d*(seaH-4),A=(.35+2.8*d)*U,k=(.018-.011*d)/U,sp=.5+1.6*d;
  ctx.beginPath();for(let x=-8;x<=W+8;x+=9){const yy=y+A*Math.sin(x*k+t*sp+i*1.7)+A*.5*Math.sin(x*k*2.3-t*sp*.7+i);x===-8?ctx.moveTo(x,yy):ctx.lineTo(x,yy)}
  ctx.strokeStyle=rgba(i%7===3?gold:lineCol,(.07+.22*d)*(L?.9:(.55+.45*day)));ctx.lineWidth=.55+d*1.1;ctx.stroke()}
 /* bateaux */
 const lampOn=night>.3;
 if(!reduce)for(const b of boats){b.x+=b.dir*b.v/30}
 const gone=boats.filter(b=>b.x<-BT[b.t].L*b.sc*1.3||b.x>W+BT[b.t].L*b.sc*1.3);if(gone.length){boats=boats.filter(b=>!gone.includes(b));spawnT=setTimeout(()=>{if(!dead)spawn(false)},2500+rnd()*8000)}
 boats.slice().sort((a,b)=>a.d-b.d).forEach(b=>{const T=BT[b.t];const fill=L?[24,40,66]:[8,18,36],gl=[201,164,92];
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
 LV.wash(ctx,W*.5,hz,W*.6,16*U,0,L?[237,230,218]:[150,172,196],L?.30:.12,69,{rim:false,rough:1.6});
 LV.grain(ctx,W,H,L);
}
/* ---------- boucle ---------- */
let running=false,last=0,vis=true;
let dead=false,ro,io,mo,rIv,spawnT;
function kill(){removeEventListener('scroll',parQ);dead=true;running=false;try{ro.disconnect();io.disconnect();mo.disconnect()}catch(e){}document.removeEventListener('visibilitychange',onVis);clearInterval(rIv);clearTimeout(spawnT);if(cv.parentNode)cv.remove()}
const onVis=()=>{if(host.isConnected)document.hidden?stop():start();else kill()};
function loop(now){if(!running)return;if(dead||!host.isConnected){kill();return}requestAnimationFrame(loop);if(now-last<33)return;if(window.__btTouch&&performance.now()-window.__btSc<120)return;last=now;frame(now)}
function start(){if(dead||reduce||running||!vis||document.hidden)return;running=true;requestAnimationFrame(loop)}
function stop(){running=false}
window.__btHeroStop=kill;
size();lastW=host.clientWidth;lastVH=host.clientHeight;initBoats();birds=[];seed=5;flock(true);nextFlock=30;
ro=new ResizeObserver(()=>{if(dead)return;if(host.clientWidth===lastW&&Math.abs(host.clientHeight-lastVH)<150)return;lastW=host.clientWidth;lastVH=host.clientHeight;size();if(reduce||!running)frame(performance.now())});ro.observe(host);
io=new IntersectionObserver(e=>{if(dead)return;if(!host.isConnected){kill();return}vis=e[0].isIntersecting;vis?start():stop()});io.observe(host);
document.addEventListener('visibilitychange',onVis);
mo=new MutationObserver(()=>{if(dead)return;if(!host.isConnected){kill();return}if(!running)frame(performance.now())});mo.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
frame(performance.now());start();LV.reveal(cv);
if(reduce)rIv=setInterval(()=>{if(!host.isConnected){kill();return}frame(performance.now())},60000);

};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',window.btHeroInit);
else window.btHeroInit();
})();
